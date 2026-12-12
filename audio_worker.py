"""Single durable audio queue consumer, independent of Gunicorn workers."""
import os
import subprocess
import tempfile
import time
import threading

from init_db import _connect


def execute(sql, params=(), fetch=False):
    conn = _connect()
    try:
        with conn:
            with conn.cursor() as cur:
                cur.execute(sql, params)
                return cur.fetchone() if fetch else None
    finally:
        conn.close()


def convert(rec_id, source):
    # Never expose a partially written file as completed audio.
    output = os.path.splitext(source)[0] + ".m4a"
    temporary = os.path.splitext(source)[0] + f".audio-{rec_id}.partial.m4a"
    try:
        with tempfile.TemporaryFile(mode="w+b") as log:
            result = subprocess.run(
                ["ffmpeg", "-nostdin", "-y", "-i", source, "-vn", "-acodec", "copy", temporary],
                stdout=subprocess.DEVNULL, stderr=log, timeout=21600,
            )
            if result.returncode:
                log.seek(0, os.SEEK_END)
                log.seek(max(0, log.tell() - 2000))
                raise RuntimeError(log.read().decode("utf-8", errors="replace"))
        os.replace(temporary, output)
        execute("UPDATE t_record_log SET audio_path=%s, audio_status='SUCCESS', audio_error=NULL WHERE id=%s", (output, rec_id))
    except Exception as error:
        print(f"[audio] Conversion {rec_id} failed: {error}", flush=True)
        execute("UPDATE t_record_log SET audio_status='FAILED', audio_error=%s WHERE id=%s", (str(error)[-2000:], rec_id))
    finally:
        if os.path.isfile(temporary):
            os.remove(temporary)


def main():
    from link_downloads import worker
    threading.Thread(target=worker, name='link-downloads', daemon=True).start()
    # One consumer per container. Interrupted jobs survive deployment and retry.
    execute("UPDATE t_record_log SET audio_status='QUEUED' WHERE audio_status='RUNNING'")
    while True:
        try:
            job = execute("""
                UPDATE t_record_log SET audio_status='RUNNING'
                WHERE id=(SELECT id FROM t_record_log WHERE audio_status='QUEUED'
                          ORDER BY id FOR UPDATE SKIP LOCKED LIMIT 1)
                RETURNING id, file_path
            """, fetch=True)
            if job:
                convert(*job)
            else:
                time.sleep(3)
        except Exception as error:
            print(f"[audio] Queue error: {error}", flush=True)
            time.sleep(5)


if __name__ == "__main__":
    main()
