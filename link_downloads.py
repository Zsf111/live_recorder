"""Bilibili link normalization and durable metadata/download queue."""
import os
import re
import shutil
import time
import tempfile
from urllib.parse import parse_qs, urlsplit

from flask import Blueprint, jsonify, render_template, request, session
from yt_dlp import YoutubeDL

from init_db import _connect

links = Blueprint('links', __name__)
ROOT = os.path.join(os.environ.get('DOWNLOAD_DIR', 'downloads'), 'links')


def normalize(text):
    for candidate in re.findall(r'https?://[^\s<>"\u300c\u300d]+', text):
        try:
            url = urlsplit(candidate.rstrip('。，、；）)]}'))
            if url.hostname not in ('bilibili.com', 'www.bilibili.com', 'm.bilibili.com'):
                continue
            if url.username or url.password or url.port not in (None, 80, 443):
                continue
        except ValueError:
            continue
        params = parse_qs(url.query)
        match = re.fullmatch(r'/video/(BV[A-Za-z0-9]{10}|av[0-9]+)/?', url.path)
        video_id = match.group(1) if match else params.get('bvid', [''])[0]
        if not re.fullmatch(r'BV[A-Za-z0-9]{10}|av[0-9]+', video_id):
            continue
        page = params.get('p', ['1'])[0]
        if not re.fullmatch(r'[0-9]{1,5}', page) or not 1 <= int(page) <= 10000:
            raise ValueError('分 P 参数无效')
        return 'https://www.bilibili.com/video/' + video_id + '?p=' + str(int(page))
    raise ValueError('请粘贴包含视频地址或 bvid 参数的 Bilibili 分享内容')


def query(sql, params=(), fetch=False):
    conn = _connect()
    try:
        with conn:
            with conn.cursor() as cur:
                cur.execute(sql, params)
                if fetch:
                    columns = [column[0] for column in cur.description]
                    return [dict(zip(columns, row)) for row in cur.fetchall()]
    finally:
        conn.close()


@links.before_request
def authenticate():
    if not session.get('logged_in'):
        return jsonify(error='请重新登录'), 401


@links.route('/links')
def page():
    return render_template('links.html')


@links.route('/api/links', methods=['GET', 'POST'])
def tasks():
    if request.method == 'GET':
        return jsonify(query('SELECT id, title, url, status, media_type, progress, error, filename, size, duration FROM t_link_task ORDER BY id DESC LIMIT 100', fetch=True))
    try:
        url = normalize(str((request.get_json(silent=True) or {}).get('text', ''))[:10000])
    except ValueError as error:
        return jsonify(error=str(error)), 400
    rows = query("INSERT INTO t_link_task (url) VALUES (%s) RETURNING id", (url,), True)
    return jsonify(rows[0]), 202


@links.route('/api/links/<int:task_id>/start', methods=['POST'])
def start(task_id):
    kind = (request.get_json(silent=True) or {}).get('type', 'audio')
    if kind not in ('audio', 'video'):
        return jsonify(error='格式无效'), 400
    rows = query("""UPDATE t_link_task SET media_type=%s, status='QUEUED', progress=0, error=NULL
                    WHERE id=%s AND status IN ('READY','FAILED') RETURNING id""", (kind, task_id), True)
    if not rows:
        return jsonify(error='任务不存在或正在处理'), 409
    return jsonify(rows[0]), 202


@links.post('/api/links/<int:task_id>/repeat')
def repeat(task_id):
    rows = query("""INSERT INTO t_link_task (url, title, duration, media_type, status)
                    SELECT url, title, duration, media_type, 'QUEUED' FROM t_link_task
                    WHERE id=%s AND status='SUCCESS' RETURNING id""", (task_id,), True)
    if not rows:
        return jsonify(error='找不到已完成的任务'), 409
    return jsonify(rows[0]), 202


def remove_directory(task_id):
    directory = os.path.join(ROOT, str(task_id))
    if os.path.islink(ROOT) or os.path.islink(directory):
        raise OSError('Unexpected symbolic link')
    if os.path.exists(directory):
        shutil.rmtree(directory)


@links.post('/api/links/delete')
def delete_tasks():
    payload = request.get_json(silent=True)
    ids = payload.get('ids') if isinstance(payload, dict) else None
    if (not isinstance(ids, list) or not 1 <= len(ids) <= 100
            or any(type(i) is not int or not 0 < i <= 2147483647 for i in ids)):
        return jsonify(error='任务编号无效'), 400
    # Commit each deletion separately so a filesystem error cannot roll back
    # records for files already removed from disk.
    removed = []
    conn = _connect()
    try:
        for task_id in sorted(set(ids)):
            with conn, conn.cursor() as cur:
                cur.execute('SELECT status FROM t_link_task WHERE id=%s FOR UPDATE', (task_id,))
                row = cur.fetchone()
                allowed = ('SUCCESS',) if len(ids) > 1 else ('SUCCESS', 'READY', 'FAILED')
                if not row or row[0] not in allowed:
                    continue
                try:
                    remove_directory(task_id)
                except OSError:
                    continue
                cur.execute('DELETE FROM t_link_task WHERE id=%s', (task_id,))
                removed.append(task_id)
    finally:
        conn.close()
    return jsonify(removed=removed)


def process(task):
    task_id = task['id']
    metadata = task['status'] == 'PARSING'
    directory = os.path.join(ROOT, str(task_id))
    os.makedirs(directory, exist_ok=True)
    last_update = 0

    def progress(data):
        nonlocal last_update
        if time.monotonic() - last_update < 2:
            return
        last_update = time.monotonic()
        total = data.get('total_bytes') or data.get('total_bytes_estimate')
        percent = min(99, int(data.get('downloaded_bytes', 0) * 100 / total)) if total else 0
        query('UPDATE t_link_task SET progress=%s WHERE id=%s', (percent, task_id))

    options = {
        'noplaylist': True, 'socket_timeout': 20, 'retries': 3,
        'quiet': True, 'outtmpl': os.path.join(directory, '%(id)s.%(ext)s'),
        'progress_hooks': [progress],
    }
    if not metadata:
        if task['media_type'] == 'audio':
            options.update(format='bestaudio[ext=m4a]/bestaudio', postprocessors=[{'key': 'FFmpegExtractAudio', 'preferredcodec': 'm4a'}])
        else:
            options.update(format='bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]', merge_output_format='mp4')
    # yt-dlp writes updated cookies on exit. Use a private temporary copy so
    # the mounted credentials remain read-only and never enter downloads.
    with tempfile.TemporaryDirectory(prefix='bilibili-session-') as temporary:
        cookie_file = os.environ.get('BILIBILI_COOKIE_FILE', '')
        if cookie_file:
            if not os.path.isfile(cookie_file) or not os.access(cookie_file, os.R_OK):
                raise ValueError('Bilibili Cookie 文件不存在或不可读取，请检查服务器配置')
            copied = os.path.join(temporary, 'cookies.txt')
            shutil.copyfile(cookie_file, copied)
            os.chmod(copied, 0o600)
            options['cookiefile'] = copied
        with YoutubeDL(options) as downloader:
            info = downloader.extract_info(task['url'], download=not metadata)
    if info.get('_type') in ('playlist', 'multi_video') or info.get('is_live'):
        raise ValueError('请提供单个已发布视频或指定分 P')
    if metadata:
        query("UPDATE t_link_task SET title=%s, duration=%s, status='READY' WHERE id=%s", (info.get('title', ''), info.get('duration'), task_id))
        return
    extension = '.m4a' if task['media_type'] == 'audio' else '.mp4'
    candidates = [entry for entry in os.scandir(directory) if entry.is_file() and entry.name.endswith(extension)]
    if len(candidates) != 1:
        raise ValueError('未找到完整输出文件')
    output = candidates[0]
    filename = str(task_id) + '/' + output.name
    query("UPDATE t_link_task SET status='SUCCESS', progress=100, filename=%s, size=%s, title=%s WHERE id=%s", (filename, output.stat().st_size, info.get('title', ''), task_id))


def cleanup():
    days = int(os.environ.get('RECORD_RETENTION_DAYS', '30'))
    conn = _connect()
    try:
        with conn:
            with conn.cursor() as cur:
                cur.execute("SELECT id FROM t_link_task WHERE created_at < NOW() - %s * INTERVAL '1 day' AND status IN ('READY','FAILED','SUCCESS') FOR UPDATE", (days,))
                for (task_id,) in cur.fetchall():
                    try:
                        remove_directory(task_id)
                    except OSError as error:
                        print(f'[Links] Cleanup skipped #{task_id}: {error}')
                        continue
                    cur.execute('DELETE FROM t_link_task WHERE id=%s', (task_id,))
    finally:
        conn.close()


def worker():
    query("UPDATE t_link_task SET status=CASE WHEN status='PARSING' THEN 'NEW' ELSE 'QUEUED' END WHERE status IN ('PARSING','RUNNING')")
    last_cleanup = time.monotonic()
    while True:
        try:
            if time.monotonic() - last_cleanup > 3600:
                cleanup()
                last_cleanup = time.monotonic()
            tasks = query("""UPDATE t_link_task SET status=CASE WHEN status='NEW' THEN 'PARSING' ELSE 'RUNNING' END
                WHERE id=(SELECT id FROM t_link_task WHERE status IN ('NEW','QUEUED') ORDER BY id FOR UPDATE SKIP LOCKED LIMIT 1)
                RETURNING *""", fetch=True)
            if tasks:
                task = tasks[0]
                try:
                    process(task)
                except Exception as error:
                    query("UPDATE t_link_task SET status='FAILED', error=%s WHERE id=%s", (str(error)[-1000:], task['id']))
            else:
                time.sleep(3)
        except Exception as error:
            print(f'[links] Queue error: {error}', flush=True)
            time.sleep(5)
