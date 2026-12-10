# Live Recorder

Bilibili / Twitch 全自动直播录制监控系统，单 Docker 容器部署。

## 架构

```
┌─────────── live_recorder ───────────┐
│  startup.sh                         │
│  ├─ pg_ctl start (PostgreSQL 16)   │
│  ├─ 等待就绪 → init_db.py 建表    │
│  ├─ monitor.py & (60s 轮询扫描)    │
│  │    ├─ yt-dlp → B 站直播流拉取   │
│  │    └─ streamlink → Twitch 拉取   │
│  └─ Gunicorn     (Flask :5000)     │
│       └─ Web 管理面板               │
│                                     │
│  ← 5432 (PostgreSQL)               │
│  ← 8080 (Web 面板)                 │
│  ← ./postgres_data (数据持久化)    │
│  ← ./downloads (录播文件)          │
└─────────────────────────────────────┘
```

## 部署

### 方式一：源码构建

```bash
git clone https://github.com/Zsf111/live_recorder.git
cd live_recorder
echo "DB_PASSWORD=你的密码" > .env
# 编辑 .env，增加独立 WEB_PASSWORD，以及下面命令生成的 SECRET_KEY
python3 -c 'import secrets; print(secrets.token_hex(32))'
docker compose up -d
```

### 方式二：Docker Hub 镜像

无需 clone 源码，直接拉镜像运行：

```bash
docker run -d --name live_recorder \
  -p 8080:5000 \
  -e DB_PASSWORD=你的密码 \
  -e SECRET_KEY=替换为随机生成的固定密钥 \
  -v /你的路径/数据:/var/lib/postgresql/data \
  -v /你的路径/下载:/app/downloads \
  onedosanshi/live_recorder:latest
```

> 镜像地址：[hub.docker.com/r/onedosanshi/live_recorder](https://hub.docker.com/r/onedosanshi/live_recorder)

## Web 管理面板

部署后访问 `http://公网IP:8080`，登录密码为 `DB_PASSWORD`。可在浏览器中完成仪表盘查看、主播管理、录播下载等操作。未登录访客可在登录页查看累计录制时长、场次等聚合统计；主播名单与录播文件需登录后查看。

## 已部署服务器升级到 Gunicorn

本版本使用 Gunicorn 的两个工作进程运行 Web，监控进程仍独立运行。
需要为所有工作进程设置相同的 `SECRET_KEY`，否则登录状态可能不稳定。

1. 将本地改动提交并推送到自己的仓库，然后在服务器项目目录运行 `git pull`。
   如果服务器有本地修改，先处理冲突，不要强制覆盖。
2. 运行下面的命令生成密钥，将输出保存到服务器 `.env` 文件中。
   已有 `SECRET_KEY` 时保留原值，不要每次升级重新生成。

```bash
python3 -c 'import secrets; print(secrets.token_hex(32))'
nano .env
```

保留原有 `DB_PASSWORD`，增加下面两项（替换示例值，不要提交 `.env`）：

```dotenv
WEB_PASSWORD=独立的网站强密码
SECRET_KEY=上一步生成的随机密钥
```

3. 检查配置并重新构建容器：

```bash
docker compose config --quiet
docker compose up -d --build live-recorder
docker compose logs --tail=80 live-recorder
docker compose top live-recorder
```

日志应包含 `Starting gunicorn` 和两个 `Booting worker`，进程列表应包含
Gunicorn 主进程、工作进程和 `monitor.py`，不再包含 `python3 -u /app/web.py`。
打开网站登录，切换页面或刷新，确认登录状态正常。

重建会短暂中断 Web 和正在进行的录制，请选择没有录制任务时操作。
现有 `postgres_data` 和 `downloads` 挂载保持不变；不要删除这两个目录或运行清理数据的命令。
首次更换会话密钥后需要重新登录。

如果当前使用的是 Docker Hub 镜像，需先构建并发布新镜像，或者改用本仓库的
Compose 源码构建方式；仅重启旧镜像不会获得此更新。

此次升级仍使用原来的 HTTP 入口，HTTPS 需另行配置 Caddy 和证书。

## Caddy 公网 IP HTTPS

要求固定公网 IP、Docker Compose 2.24.4+ 和当前 Caddy 2 镜像。
先确认服务器 80/443 没有其他程序占用，并在云安全组及主机防火墙放行 TCP 80/443。
证书通过 Let's Encrypt 的 shortlived profile 申请，Caddy 自动续期。

在服务器 `.env` 中增加（保留已有密码与密钥）：

```dotenv
PUBLIC_IP=你的服务器公网IPv4地址
COMPOSE_FILE=docker-compose.yaml:compose.https.yaml
```

同步包含 HTTPS 配置的代码后，运行：

```bash
docker compose version
docker compose config --quiet
docker compose pull caddy
docker compose run --rm --no-deps caddy caddy validate --config /etc/caddy/Caddyfile
docker compose up -d --build
docker compose logs --tail=100 caddy
```

最后一次命令会重建应用容器，应在录制空闲时执行。之后 Actions 会自动识别并更新 Caddy。
首次申请证书需要等待，启动成功不代表证书已签发。打开 `https://你的公网IP/login`，
确认浏览器无证书警告，再重新登录；不要忽略证书错误。
也可以执行 `curl -I https://你的公网IP/login` 验证，不要使用 `-k` 跳过证书验证。
`http://你的公网IP` 应自动跳转 HTTPS。

HTTPS 配置会把 8080 和数据库端口绑定到本机，同时启用 Secure 会话 Cookie。
成功后移除安全组中的公网 8080 放行规则，80/443 保持可达以便验证及续期。
`caddy_data` 卷保存证书和账户信息，不要删除。
如果 80/443 已有其他服务，先处理端口归属，不能直接启动第二个占用相同端口的服务。

## CLI 管理主播

### HTTPS 大文件下载

HTTPS 部署使用 `CADDY_DOWNLOADS=true`：Flask 只验证登录、检查文件路径，
Caddy 在收到上游内部响应头后才提供文件，支持 Range 断点续传。
下载目录只读挂载到 Caddy，没有独立公开的静态文件入口。
不启用 HTTPS Compose 时保留 Flask 下载方式。

此功能首次部署后，在服务器运行下面命令，确保新挂载和 Caddyfile 生效：

```bash
cd /root/live_recorder
docker compose up -d --no-deps --force-recreate caddy
docker compose exec -T caddy caddy validate --config /etc/caddy/Caddyfile
```

用无痕窗口访问下载链接应跳转登录；登录后测试中文文件名、大文件连续下载及暂停后恢复。
若修改了应用的 DOWNLOAD_DIR，Caddy 的 `/srv/downloads` 挂载也必须指向同一实际目录。


```bash
docker exec live_recorder python3 /app/add_streamer.py add -id 11899478 -n OLDnannan -p bilibili
docker exec live_recorder python3 /app/add_streamer.py ls
docker exec live_recorder python3 /app/add_streamer.py edit -id 11899478 -n 新名字
docker exec live_recorder python3 /app/add_streamer.py edit -id 11899478 --no-monitor
docker exec live_recorder python3 /app/add_streamer.py rm -id 11899478
```

## 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `DB_PASSWORD` | 数据库密码 | 无，必填 |
| `WEB_PASSWORD` | 独立的网站登录密码，建议设置 | 回退到 DB_PASSWORD |
| `SECRET_KEY` | 固定随机会话签名密钥，Docker 启动必填 | 无 |
| `DB_HOST` | 数据库地址 | localhost |
| `DB_PORT` | 数据库端口 | 5432 |
| `HTTP_PROXY` | Twitch 代理 | 空（不用） |
| `DOWNLOAD_DIR` | 录播输出路径 | downloads |
| `RECORD_RETENTION_DAYS` | 记录及视频、音频保留天数 | 30 |

每小时清理结束时间超过保留期的记录及对应文件，跳过等待或正在转换的任务。
`downloads/completed/` 中无数据库关联的媒体文件，按最后修改时间保留 30 天后清理。
文件删除不可恢复，请提前下载需要保存的录播；累计统计不会被清除。

## 本地同步

录制完成后，文件自动移入 `downloads/completed/`。在本地执行 `sync.sh` 拉取：

```bash
# 1. 编辑 sync.sh，填好 SERVER / USER / 路径
# 2. 执行拉取（拉完自动删除服务器源文件）
./sync.sh

# 3. 定时自动拉取（每 30 分钟）
crontab -e
# 添加：
*/30 * * * * /path/to/sync.sh >> /path/to/sync.log 2>&1
```

> 拉取依赖 SSH 免密登录。先执行 `ssh-copy-id root@你的服务器IP`。

## 数据库

- `t_streamer_config` — 主播配置（room_id, name, platform, 监控开关, 状态）
- `t_record_log` — 录制日志（起止时间, 文件路径, 状态）
- `t_record_stats` — 累计统计（单行：总时长/总场次，不随日志清理删除）
