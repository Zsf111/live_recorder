import fcntl
import os
import queue
import signal
import subprocess
import tempfile
import threading
import time
from contextlib import closing, contextmanager
from datetime import datetime
from pathlib import Path
from typing import Any

import psycopg2

DOWNLOAD_DIR = os.environ.get("DOWNLOAD_DIR", "downloads")
PROXY = os.environ.get("HTTP_PROXY", "")
RECORD_RETENTION_DAYS = int(os.environ.get("RECORD_RETENTION_DAYS", "30"))
if RECORD_RETENTION_DAYS < 1:
    raise ValueError("RECORD_RETENTION_DAYS must be positive")

# Only the control loop mutates this mapping.
recording_processes = {}
last_report_time = time.time()
last_cleanup_time = time.time()


def _connect():
    return psycopg2.connect(
        host=os.environ.get("DB_HOST", "localhost"),
        port=os.environ.get("DB_PORT", "5432"),
        database=os.environ.get("DB_NAME", "live_recorder"),
        user=os.environ.get("DB_USER", "postgres"),
        password=os.environ["DB_PASSWORD"],
    )


def get_monitored_streamers() -> list[tuple[Any, ...]]:
    connection = _connect()
    cursor = connection.cursor()
    cursor.execute(
        "SELECT room_id, streamer_name, platform FROM t_streamer_config WHERE is_monitored = TRUE"
    )
    streamers = cursor.fetchall()
    cursor.close()
    connection.close()
    return streamers


launches = queue.SimpleQueue()
stopping = False
shutdown = threading.Event()
drained = threading.Event()
work_ready = threading.Event()


@contextmanager
def transaction():
    with closing(_connect()) as conn, conn, conn.cursor() as cur:
        yield cur


def check_live_status(room_id: str, platform: str) -> bool:
    try:
        if platform.lower() == "bilibili":
            url = f"https://live.bilibili.com/{room_id}"
            result = subprocess.run(
                ["yt-dlp", "-g", url],
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                timeout=15,
            )
        elif platform.lower() == "twitch":
            url = f"https://www.twitch.tv/{room_id}"
            cmd = ["streamlink"]
            if PROXY:
                cmd += ["--http-proxy", PROXY]
            cmd += [url, "best", "--stream-url"]
            result = subprocess.run(
                cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                timeout=15,
            )
        else:
            return False

        if result.returncode == 0 and (
            "m3u8" in result.stdout or "http" in result.stdout
        ):
            return True
        return False
    except Exception:
        return False


def start_recording(room_id: str, name: str, platform: str) -> None:
    if platform.lower() not in ("bilibili", "twitch"):
        return
    # Serialize launch with pause/delete. Commit a recoverable row before spawning.
    with transaction() as cur:
        cur.execute("SELECT streamer_name, platform, is_monitored FROM t_streamer_config WHERE room_id=%s FOR UPDATE", (room_id,))
        config = cur.fetchone()
        if not config or not config[2] or config[1] != platform or stopping:
            return
        cur.execute("SELECT 1 FROM t_record_log WHERE room_id=%s AND status IN ('RECORDING','FINALIZING')", (room_id,))
        if cur.fetchone():
            return
        name = os.path.basename(config[0]).replace('%', '_')
        now = datetime.now()
        output_path = os.path.join(DOWNLOAD_DIR, f"{name}_{now:%Y%m%d_%H%M%S_%f}.mp4")
        cur.execute("""INSERT INTO t_record_log (room_id,start_time,file_path,status)
                       VALUES (%s,%s,%s,'RECORDING') RETURNING id""", (room_id, now, output_path))
        log_id = cur.fetchone()[0]
        cur.execute("UPDATE t_streamer_config SET current_status='RECORDING' WHERE room_id=%s", (room_id,))

    print(f"Preparing to start background recording for [{name}]...")

    if platform.lower() == "bilibili":
        url = f"https://live.bilibili.com/{room_id}"
        # Use the tested traditional HTTP live stream filter command
        cmd = ["yt-dlp", "--retries", "infinite", "--retry-sleep", "30", "-f", "best[protocol^=http]", "-o", output_path, url]

    elif platform.lower() == "twitch":
        url = f"https://www.twitch.tv/{room_id}"
        cmd = ["streamlink"]
        if PROXY:
            cmd += ["--http-proxy", PROXY]
        cmd += [url, "best", "-o", output_path]
    info = recording_processes[room_id] = {"process": None, "log_id": log_id}
    try:
        info["process"] = subprocess.Popen(
            cmd, start_new_session=True, stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        print(f"Recording {log_id} started: {output_path}")
    except (ValueError, OSError) as error:
        print(f"Recording {log_id} failed to start: {error}")


def cleanup_old_records() -> None:
    from datetime import timedelta

    cutoff = datetime.now() - timedelta(days=RECORD_RETENTION_DAYS)
    root = os.path.realpath(DOWNLOAD_DIR)

    def remove_media(path):
        if not path:
            return
        resolved = os.path.realpath(path)
        if os.path.commonpath([root, resolved]) != root or resolved == root or os.path.islink(path):
            raise ValueError(f"Refusing cleanup outside download directory: {path}")
        try:
            os.remove(path)
            print(f"[Cleanup] Deleted media: {path}")
        except FileNotFoundError:
            pass

    conn = _connect()
    try:
        with conn:
            with conn.cursor() as cur:
                # Prevent enqueue/delete races while checking file ownership.
                cur.execute("LOCK TABLE t_record_log IN SHARE ROW EXCLUSIVE MODE")
                cur.execute("""
                    SELECT id, file_path, audio_path FROM t_record_log
                    WHERE end_time < %s AND status NOT IN ('RECORDING','FINALIZING')
                    AND COALESCE(audio_status, '') NOT IN ('QUEUED', 'RUNNING')
                """, (cutoff,))
                expired = cur.fetchall()
                cur.execute("SELECT id, file_path, audio_path FROM t_record_log")
                records = cur.fetchall()
                for rec_id, video, audio in expired:
                    paths = [path for path in (video, audio) if path]
                    shared = any(
                        other_id != rec_id and any(
                            os.path.realpath(path) == os.path.realpath(other)
                            for path in paths for other in (other_video, other_audio) if other
                        ) for other_id, other_video, other_audio in records
                    )
                    if shared:
                        print(f"[Cleanup] Skipping shared files for record {rec_id}")
                        continue
                    try:
                        for path in paths:
                            remove_media(path)
                    except (OSError, ValueError) as error:
                        print(f"[Cleanup] Retaining record {rec_id}: {error}")
                        continue
                    cur.execute("DELETE FROM t_record_log WHERE id=%s", (rec_id,))

                # Historical orphan files have no end_time: use their last modification.
                cur.execute("SELECT file_path, audio_path FROM t_record_log")
                referenced = set()
                for video, audio in cur.fetchall():
                    for path in (video, audio):
                        if path:
                            referenced.add(os.path.realpath(path))
                    if video:
                        referenced.add(os.path.realpath(os.path.join(DOWNLOAD_DIR, "completed", os.path.basename(video))))
                        referenced.add(os.path.realpath(os.path.splitext(video)[0] + '.m4a'))
                completed = os.path.join(DOWNLOAD_DIR, 'completed')
                if os.path.isdir(completed) and not os.path.islink(completed):
                    with os.scandir(completed) as entries:
                        for entry in entries:
                            if (entry.name.startswith('.finalizing-') or not entry.is_file(follow_symlinks=False)
                                or os.path.splitext(entry.name)[1].lower() not in ('.mp4', '.m4a', '.mkv', '.flv')
                                or os.path.realpath(entry.path) in referenced
                                or entry.stat(follow_symlinks=False).st_mtime >= cutoff.timestamp()):
                                continue
                            try:
                                remove_media(entry.path)
                            except (OSError, ValueError) as error:
                                print(f"[Cleanup] Retaining orphan {entry.name}: {error}")
    finally:
        conn.close()


def report_current_status(streamers: list[tuple[Any, ...]]) -> None:
    """
    Periodic status report every 10 minutes
    """
    print("\n" + "=" * 20 + " 10-Minute Status Report " + "=" * 20)
    current_time_str = time.strftime("%Y-%m-%d %H:%M:%S")
    print(f"汇报时间: {current_time_str}")
    print(f"当前总录制任务数: {len(recording_processes)}")
    print("-" * 50)

    for room_id, name, platform in streamers:
        status = "RECORDING" if room_id in recording_processes else "OFFLINE"
        print(
            f" [{platform.upper()}]  {name:<12} (房间号: {room_id:<8}) ──> 状态: {status}"
        )
    print("=" * 60 + "\n")


def stop_group(info):
    """Escalate only the process group created for this recording."""
    proc = info['process']
    now = time.monotonic()
    if proc is None or now < info.get('deadline', 0):
        return
    step = info.get('step', 0)
    sig, delay = [(signal.SIGINT, 15), (signal.SIGTERM, 5), (signal.SIGKILL, 5)][min(step, 2)]
    try:
        os.killpg(proc.pid, sig)
    except ProcessLookupError:
        return
    info.update(step=step + 1, deadline=now + delay)
    print(f"[Stop] Recording {info['log_id']}: {sig.name}")


def reap_recordings():
    for room, info in list(recording_processes.items()):
        proc = info['process']
        if proc is not None and proc.poll() is None:
            continue
        # A downloader can exit before its ffmpeg child has flushed the file.
        if proc is not None:
            try:
                os.killpg(proc.pid, 0)
            except ProcessLookupError:
                pass
            else:
                stop_group(info)
                continue
        end = info.setdefault('end', datetime.now())
        with transaction() as cur:
            cur.execute("UPDATE t_streamer_config SET current_status='FINALIZING' WHERE room_id=%s", (room,))
            cur.execute("""UPDATE t_record_log SET status='FINALIZING',end_time=%s
                           WHERE id=%s AND status='RECORDING'""", (end, info['log_id']))
        del recording_processes[room]
        work_ready.set()


def recover_recordings():
    # A single monitor owns the container. No child from its predecessor survives restart.
    with transaction() as cur:
        cur.execute("""SELECT id,start_time,file_path,end_time FROM t_record_log
                       WHERE status IN ('RECORDING','INTERRUPTED') FOR UPDATE""")
        for log_id, start, path, end in cur.fetchall():
            if not end:
                end = start
                for candidate in (path, (path or '') + '.part'):
                    if candidate and valid_source(candidate):
                        end = max(start, min(datetime.now(), datetime.fromtimestamp(os.path.getmtime(candidate))))
                        break
            cur.execute("UPDATE t_record_log SET status='FINALIZING',end_time=%s WHERE id=%s", (end, log_id))
        cur.execute("""UPDATE t_streamer_config s SET current_status=CASE WHEN EXISTS
                       (SELECT 1 FROM t_record_log r WHERE r.room_id=s.room_id AND r.status='FINALIZING')
                       THEN 'FINALIZING' ELSE 'OFFLINE' END""")
    work_ready.set()


def valid_source(path):
    p = Path(path)
    return (p.parent.resolve() == Path(DOWNLOAD_DIR).resolve() and not p.is_symlink()
            and p.is_file() and p.stat().st_size > 0)


def finalize(row):
    log_id, room, start, end, path = row
    completed = Path(DOWNLOAD_DIR) / 'completed'
    destination = completed / Path(path or '').name
    temp = completed / f'.finalizing-{log_id}.mp4'
    source = None
    status = 'FAILED'
    try:
        if not path or not path.endswith(".mp4") or completed.is_symlink() or Path(path).parent.resolve() != Path(DOWNLOAD_DIR).resolve():
            raise ValueError('Invalid recording path')
        source = next((p for p in (path, path + '.part') if valid_source(p)), None)
        completed.mkdir(exist_ok=True)
        # Keep the hard link until commit. Same inode proves this job published the file.
        if destination.exists():
            if (destination.is_symlink() or temp.is_symlink() or not temp.is_file()
                    or not temp.samefile(destination) or not temp.stat().st_size):
                raise FileExistsError(destination)
        else:
            if not source:
                raise FileNotFoundError(path)
            temp.unlink(missing_ok=True)
            with tempfile.TemporaryFile() as log:
                result = subprocess.run(
                    ['ffmpeg', '-nostdin', '-n', '-i', source, '-map', '0:v:0', '-map', '0:a:0?',
                     '-c', 'copy', '-movflags', '+faststart', str(temp)],
                    stdout=subprocess.DEVNULL, stderr=log, timeout=21600,
                )
                if result.returncode or not temp.stat().st_size:
                    log.seek(max(0, log.tell() - 2000))
                    raise RuntimeError(log.read().decode(errors='replace'))
            os.link(temp, destination)
        status = 'SUCCESS'
    except Exception as error:
        print(f'[Finalize] #{log_id} failed, retaining source: {error}')

    with transaction() as cur:
        cur.execute("SELECT room_id FROM t_streamer_config WHERE room_id=%s FOR UPDATE", (room,))
        cur.execute("""UPDATE t_record_log SET status=%s,file_path=%s
                       WHERE id=%s AND status='FINALIZING'""",
                    (status, str(destination) if status == 'SUCCESS' else source or path, log_id))
        if not cur.rowcount:
            return
        cur.execute("""UPDATE t_record_stats SET total_seconds=total_seconds+%s,
                       total_recordings=total_recordings+1, updated_at=CURRENT_TIMESTAMP WHERE id=1""",
                    (max(0, int((end-start).total_seconds())),))
        cur.execute("""UPDATE t_streamer_config SET current_status='OFFLINE' WHERE room_id=%s
                       AND NOT EXISTS (SELECT 1 FROM t_record_log WHERE room_id=%s
                       AND status IN ('RECORDING','FINALIZING'))""", (room, room))
    print(f'[Finalize] #{log_id} {status}')
    if not completed.is_symlink():
        temp.unlink(missing_ok=True)
    if status == 'SUCCESS' and source:
        Path(source).unlink(missing_ok=True)


def finalize_loop():
    while True:
        work_ready.wait(3)
        work_ready.clear()
        try:
            while True:
                stopping = drained.is_set()
                with transaction() as cur:
                    cur.execute("""SELECT id,room_id,start_time,end_time,file_path FROM t_record_log
                                   WHERE status='FINALIZING' ORDER BY id LIMIT 1""")
                    row = cur.fetchone()
                if not row:
                    if stopping:
                        return
                    break
                finalize(row)
        except Exception as error:
            print(f"[Finalize] Worker error: {error}")
            if drained.is_set():
                return
            time.sleep(3)


def patrol():
    global last_report_time, last_cleanup_time
    while not shutdown.is_set():
        try:
            streamers = get_monitored_streamers()
            for room_id, name, platform in streamers:
                if shutdown.is_set():
                    return
                if room_id not in recording_processes and check_live_status(room_id, platform):
                    # Only the control loop may launch or stop a recording.
                    launches.put((room_id, name, platform))
            if time.time() - last_report_time >= 600:
                report_current_status(streamers)
                last_report_time = time.time()
            if time.time() - last_cleanup_time >= 3600:
                cleanup_old_records()
                last_cleanup_time = time.time()
        except Exception as error:
            print(f"[Patrol] {error}")
        shutdown.wait(60)


def start_monitoring_loop():
    def request_shutdown(*_):
        global stopping
        stopping = True

    signal.signal(signal.SIGTERM, request_shutdown)
    signal.signal(signal.SIGINT, request_shutdown)
    recover_recordings()
    worker = threading.Thread(target=finalize_loop, daemon=True)
    worker.start()
    threading.Thread(target=patrol, daemon=True).start()
    while not stopping:
        try:
            reap_recordings()
            if recording_processes:
                with transaction() as cur:
                    cur.execute("SELECT id FROM t_record_log WHERE status='RECORDING' AND stop_requested")
                    stops = {row[0] for row in cur.fetchall()}
                for info in recording_processes.values():
                    if info['log_id'] in stops:
                        stop_group(info)
            while not launches.empty() and not stopping:
                start_recording(*launches.get_nowait())
        except Exception as error:
            print(f"[Control] {error}")
        if not stopping:
            time.sleep(3)

    shutdown.set()
    # PostgreSQL remains available until startup.sh finishes waiting for this process.
    deadline = time.monotonic() + 60
    while recording_processes and time.monotonic() < deadline:
        for info in recording_processes.values():
            stop_group(info)
        try:
            reap_recordings()
        except Exception as error:
            print(f"[Shutdown] {error}")
        if recording_processes:
            time.sleep(.5)
    drained.set()
    work_ready.set()
    worker.join(max(0, deadline - time.monotonic()))


if __name__ == "__main__":
    Path(DOWNLOAD_DIR).mkdir(parents=True, exist_ok=True)
    # Never recover recordings while another manager owns the same downloads.
    with open(Path(DOWNLOAD_DIR) / '.monitor.lock', 'a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        start_monitoring_loop()
