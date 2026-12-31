import os
from contextlib import closing
import subprocess
from datetime import datetime
from functools import wraps
from urllib.parse import quote

from flask import Flask, render_template, request, redirect, url_for, session, send_file, abort, Response

import psycopg2

app = Flask(__name__)
from link_downloads import links
app.register_blueprint(links)
app.secret_key = os.environ.get("SECRET_KEY", os.urandom(24).hex())
app.config.update(
    SESSION_COOKIE_SECURE=os.environ.get("SESSION_COOKIE_SECURE", "false").lower() == "true",
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
)
_web_pw = os.environ.get("WEB_PASSWORD") or os.environ.get("DB_PASSWORD")
if not _web_pw:
    raise RuntimeError("WEB_PASSWORD or DB_PASSWORD must be set")
WEB_PASSWORD = _web_pw

DOWNLOAD_DIR = os.environ.get("DOWNLOAD_DIR", "downloads")


def _fmt_duration(seconds: float) -> str:
    seconds = int(seconds)
    if seconds < 60:
        return f"{seconds} 秒"
    if seconds < 3600:
        return f"{seconds // 60} 分钟"
    return f"{seconds / 3600:.1f} 小时"


def _connect():
    return psycopg2.connect(
        host=os.environ.get("DB_HOST", "localhost"),
        port=os.environ.get("DB_PORT", "5432"),
        database=os.environ.get("DB_NAME", "live_recorder"),
        user=os.environ.get("DB_USER", "postgres"),
        password=os.environ["DB_PASSWORD"],
    )


def login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if not session.get("logged_in"):
            return redirect(url_for("login"))
        return f(*args, **kwargs)

    return decorated


@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "GET" and session.get("logged_in"):
        return redirect(url_for("dashboard"))
    error = None
    if request.method == "POST":
        if request.form.get("password") == WEB_PASSWORD:
            session["logged_in"] = True
            return redirect(url_for("dashboard"))
        error = "密码错误"
    # 公开聚合统计：访客可见总时长等汇总数据，主播名单仍需登录
    stats = {"total_hours": "0 小时", "total_recordings": 0, "recent_hours": "0 小时", "streamer_count": 0}
    try:
        conn = _connect()
        cur = conn.cursor()
        cur.execute("SELECT total_seconds, total_recordings FROM t_record_stats WHERE id = 1")
        total_seconds, total_recordings = cur.fetchone() or (0, 0)
        cur.execute(
            "SELECT COALESCE(SUM(EXTRACT(EPOCH FROM (end_time - start_time))), 0) FROM t_record_log WHERE status = 'SUCCESS' AND end_time IS NOT NULL"
        )
        recent_seconds = cur.fetchone()[0]
        cur.execute("SELECT COUNT(*) FROM t_streamer_config")
        streamer_count = cur.fetchone()[0]
        cur.close()
        conn.close()
        stats = {
            "total_hours": _fmt_duration(total_seconds),
            "total_recordings": total_recordings,
            "recent_hours": _fmt_duration(recent_seconds),
            "streamer_count": streamer_count,
        }
    except Exception:
        # 统计是装饰性的：DB 异常（如未跑 init_db 建表）不能挡住登录入口
        pass
    return render_template("login.html", error=error, stats=stats)


@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("login"))


@app.route("/")
@login_required
def dashboard():
    conn = _connect()
    cur = conn.cursor()
    cur.execute("SELECT room_id, streamer_name, platform, current_status, is_monitored FROM t_streamer_config ORDER BY platform, streamer_name")
    streamers = cur.fetchall()
    # 累计统计：单行累加表，不随 7 天日志清理而丢失
    cur.execute("SELECT total_seconds, total_recordings FROM t_record_stats WHERE id = 1")
    total_seconds, total_recordings = cur.fetchone() or (0, 0)
    # 近 7 天时长：直接汇总仍保留在 t_record_log 里的记录
    cur.execute(
        "SELECT COALESCE(SUM(EXTRACT(EPOCH FROM (end_time - start_time))), 0) FROM t_record_log WHERE status = 'SUCCESS' AND end_time IS NOT NULL"
    )
    recent_seconds = cur.fetchone()[0]
    cur.close()
    conn.close()
    return render_template(
        "dashboard.html",
        streamers=streamers,
        total_hours=_fmt_duration(total_seconds),
        total_recordings=total_recordings,
        recent_hours=_fmt_duration(recent_seconds),
        recording_count=sum(1 for s in streamers if s[3] == "RECORDING"),
    )


STREAMER_QUERY = """
    SELECT s.room_id, s.streamer_name, s.platform, s.is_monitored, s.current_status,
           r.id, EXTRACT(EPOCH FROM (LOCALTIMESTAMP - r.start_time)), r.stop_requested
    FROM t_streamer_config s LEFT JOIN LATERAL (
        SELECT id, start_time, stop_requested FROM t_record_log
        WHERE room_id=s.room_id AND status='RECORDING' ORDER BY id DESC LIMIT 1
    ) r ON TRUE
"""


@app.route("/streamers", methods=["GET"])
@login_required
def streamers_page():
    conn = _connect()
    cur = conn.cursor()
    cur.execute(STREAMER_QUERY + " ORDER BY s.platform, s.streamer_name")
    streamers = cur.fetchall()
    # 每位主播近 7 天录制时长/场次（来自 t_record_log 现存记录）
    cur.execute(
        """
        SELECT room_id, COALESCE(SUM(EXTRACT(EPOCH FROM (end_time - start_time))), 0), COUNT(*)
        FROM t_record_log
        WHERE status = 'SUCCESS' AND end_time IS NOT NULL
        GROUP BY room_id
        """
    )
    recent_stats = {r[0]: f"{_fmt_duration(r[1])} · {r[2]} 场" for r in cur.fetchall()}
    cur.close()
    conn.close()
    return render_template("streamers.html", streamers=streamers, recent_stats=recent_stats)


@app.route("/streamers/<room_id>", methods=["GET"], endpoint="streamer_detail")
@login_required
def streamer_detail(room_id):
    conn = _connect()
    try:
        with conn.cursor() as cur:
            cur.execute(STREAMER_QUERY + " WHERE s.room_id=%s", (room_id,))
            streamer = cur.fetchone()
            if not streamer:
                abort(404)
            cur.execute("SELECT id, start_time, end_time, status FROM t_record_log WHERE room_id=%s ORDER BY start_time DESC LIMIT 20", (room_id,))
            recordings = cur.fetchall()
    finally:
        conn.close()
    origin = 'dashboard' if request.args.get('from') == 'dashboard' else 'streamers'
    return render_template('streamer_detail.html', s=streamer, recordings=recordings, origin=origin)


@app.route("/api/streamers/add", methods=["POST"])
@login_required
def api_add_streamer():
    room_id = request.form.get("room_id", "").strip()
    name = request.form.get("name", "").strip()
    platform = request.form.get("platform", "").strip()

    if not room_id or not name or platform not in ("bilibili", "twitch"):
        return "参数错误", 400

    conn = _connect()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO t_streamer_config (room_id, streamer_name, platform) VALUES (%s, %s, %s) ON CONFLICT (room_id) DO NOTHING",
        (room_id, name, platform),
    )
    conn.commit()
    cur.close()
    conn.close()
    return redirect(url_for("streamers_page"))


@app.route("/api/streamers/edit", methods=["POST"])
@login_required
def api_edit_streamer():
    room_id = request.form.get("room_id", "").strip()
    name = request.form.get("name", "").strip()
    monitor = request.form.get("monitor")

    if not room_id:
        return "缺少 room_id", 400

    with closing(_connect()) as conn, conn, conn.cursor() as cur:
        cur.execute("SELECT is_monitored FROM t_streamer_config WHERE room_id=%s FOR UPDATE", (room_id,))
        config = cur.fetchone()
        if not config:
            abort(404)
        if monitor == '0':
            cur.execute("SELECT id FROM t_record_log WHERE room_id=%s AND status='RECORDING' FOR UPDATE", (room_id,))
            active = cur.fetchone()
            choice = request.form.get('pause_action')
            if active:
                if request.form.get('record_id') != str(active[0]) or choice not in ('stop', 'finish'):
                    return "录制状态已变化，请刷新主播页面后重新选择。", 409
                if choice == 'stop':
                    cur.execute("UPDATE t_record_log SET stop_requested=TRUE WHERE id=%s", active)
            elif choice:
                return "本场录制已结束，请刷新主播页面后重试。", 409
        if monitor is not None:
            if monitor not in ('0', '1'):
                abort(400)
            cur.execute("UPDATE t_streamer_config SET is_monitored=%s WHERE room_id=%s", (monitor == '1', room_id))
        if name:
            cur.execute("UPDATE t_streamer_config SET streamer_name=%s WHERE room_id=%s", (name, room_id))
    if request.form.get('return_detail') == '1':
        origin = 'dashboard' if request.form.get('origin') == 'dashboard' else 'streamers'
        return redirect(url_for('streamer_detail', room_id=room_id, **{'from': origin}))
    return redirect(url_for("streamers_page"))


@app.route("/api/streamers/delete", methods=["POST"])
@login_required
def api_delete_streamer():
    room_id = request.form.get("room_id", "").strip()
    if not room_id:
        return "缺少 room_id", 400
    with closing(_connect()) as conn, conn, conn.cursor() as cur:
        cur.execute("SELECT current_status FROM t_streamer_config WHERE room_id=%s FOR UPDATE", (room_id,))
        row = cur.fetchone()
        if row and row[0] in ('RECORDING', 'FINALIZING'):
            return "请先停止录制，等待保存完成后再移除主播。", 409
        cur.execute("DELETE FROM t_streamer_config WHERE room_id=%s", (room_id,))
    return redirect(url_for("streamers_page"))


@app.route("/recordings")
@login_required
def recordings_page():
    conn = _connect()
    cur = conn.cursor()
    cur.execute(
        "SELECT id, room_id, start_time, end_time, file_path, audio_path, status, audio_status, audio_error FROM t_record_log ORDER BY start_time DESC LIMIT 100"
    )
    rows = cur.fetchall()
    cur.close()
    conn.close()

    recordings = []
    listed_seconds = 0
    listed_count = 0
    for row in rows:
        r = dict(zip(["id", "room_id", "start_time", "end_time", "file_path", "audio_path", "status", "audio_status", "audio_error"], row))
        r["filename"] = os.path.basename(r["file_path"] or "")
        r["audio_filename"] = os.path.basename(r["audio_path"] or "")
        r["completed"] = r["status"] == "SUCCESS" and r["file_path"] and os.path.exists(r["file_path"])
        r["has_audio"] = bool(r["audio_path"] and os.path.exists(r["audio_path"]))
        if r["status"] == "SUCCESS" and r["start_time"] and r["end_time"]:
            listed_seconds += (r["end_time"] - r["start_time"]).total_seconds()
            listed_count += 1
        recordings.append(r)

    summary = f"已完成 {listed_count} 场 · 合计 {_fmt_duration(listed_seconds)}"
    return render_template("recordings.html", recordings=recordings, summary=summary)


@app.route("/download/<path:subpath>")
@login_required
def download_file(subpath):
    # Security: prevent directory traversal
    safe = os.path.normpath(subpath).lstrip("/")
    file_path = os.path.join(DOWNLOAD_DIR, safe)
    real_download = os.path.realpath(DOWNLOAD_DIR)
    real_file = os.path.realpath(file_path)
    if os.path.commonpath([real_download, real_file]) != real_download:
        abort(403)
    if not os.path.isfile(file_path):
        abort(404)
    if os.environ.get("CADDY_DOWNLOADS", "false").lower() == "true":
        relative = os.path.relpath(real_file, real_download).replace(os.sep, "/")
        response = Response(status=200)
        response.headers["X-Accel-Redirect"] = "/" + quote(relative, safe="/")
        response.headers["Content-Disposition"] = (
            "attachment; filename=download; filename*=UTF-8''"
            + quote(os.path.basename(real_file), safe="")
        )
        response.headers["Cache-Control"] = "private, no-store"
        return response
    return send_file(file_path, as_attachment=True)


@app.route("/api/recordings/delete/<int:rec_id>", methods=["POST"])
@login_required
def api_delete_recording(rec_id):
    conn = _connect()
    cur = conn.cursor()
    cur.execute("SELECT file_path, audio_path, audio_status, status FROM t_record_log WHERE id = %s FOR UPDATE", (rec_id,))
    row = cur.fetchone()
    if not row:
        cur.close()
        conn.close()
        return "记录不存在", 404

    file_path, audio_path, audio_status, status = row
    if status in ('RECORDING', 'FINALIZING'):
        cur.close()
        conn.close()
        return "录制或保存中，暂时无法删除", 409
    if audio_status in ("QUEUED", "RUNNING"):
        cur.close()
        conn.close()
        return "音频转换中，请完成后再删除", 409
    # Delete video file
    if file_path and os.path.isfile(file_path):
        os.remove(file_path)
    # Delete audio file if exists
    if audio_path and os.path.isfile(audio_path):
        os.remove(audio_path)

    cur.execute("DELETE FROM t_record_log WHERE id = %s", (rec_id,))
    conn.commit()
    cur.close()
    conn.close()
    return redirect(url_for("recordings_page"))


@app.route("/api/recordings/convert/<int:rec_id>", methods=["POST"])
@login_required
def api_convert_recording(rec_id):
    conn = _connect()
    cur = conn.cursor()
    cur.execute("SELECT file_path, status, audio_path, audio_status FROM t_record_log WHERE id = %s FOR UPDATE", (rec_id,))
    row = cur.fetchone()
    if not row:
        cur.close()
        conn.close()
        return "记录不存在", 404

    file_path = row[0]
    if row[3] in ("QUEUED", "RUNNING") or (row[2] and os.path.isfile(row[2])):
        cur.close()
        conn.close()
        return redirect(url_for("recordings_page"))
    if row[1] != "SUCCESS":
        cur.close()
        conn.close()
        return "录制尚未完成", 409
    if not file_path or not os.path.isfile(file_path):
        cur.close()
        conn.close()
        return "源文件不存在", 404

    cur.execute(
        "UPDATE t_record_log SET audio_status = 'QUEUED', audio_error = NULL WHERE id = %s",
        (rec_id,),
    )
    conn.commit()
    cur.close()
    conn.close()
    return redirect(url_for("recordings_page"))


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)
