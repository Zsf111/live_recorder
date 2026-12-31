#!/bin/bash
set -e

# Every Gunicorn worker must use the same session signing key.
: "${SECRET_KEY:?SECRET_KEY must be set to a fixed random value}"

# Map POSTGRES_* env vars (standard postgres image) to DB_* env vars (used by Python app)
export DB_NAME="${DB_NAME:-${POSTGRES_DB:-live_recorder}}"
export DB_USER="${DB_USER:-${POSTGRES_USER:-postgres}}"
export DB_PASSWORD="${DB_PASSWORD:-${POSTGRES_PASSWORD?required}}"
export DB_HOST="${DB_HOST:-localhost}"
export DB_PORT="${DB_PORT:-5432}"

# Initialize PostgreSQL data directory if empty (first run)
if [ ! -f "$PGDATA/PG_VERSION" ]; then
    echo "[init] Initializing PostgreSQL data directory..."
    initdb -D "$PGDATA" -U "$DB_USER" --pwfile=<(echo "$DB_PASSWORD")
    echo "host all all 0.0.0.0/0 md5" >> "$PGDATA/pg_hba.conf"
    echo "listen_addresses='*'" >> "$PGDATA/postgresql.conf"
fi

# Start PostgreSQL in background
echo "[pg] Starting PostgreSQL..."
pg_ctl -D "$PGDATA" -l "$PGDATA/logfile" start

export PGPASSWORD="$DB_PASSWORD"

# Wait until PostgreSQL accepts connections
until pg_isready -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres; do
    echo "[pg] Waiting for PostgreSQL..."
    sleep 1
done

# Create application database on first run
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -tc \
    "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" | grep -q 1 || \
    psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -c \
    "CREATE DATABASE $DB_NAME OWNER $DB_USER;"

echo "[init] Running database migrations..."
python3 /app/init_db.py

# Trap termination signals to cleanly stop PostgreSQL
cleanup() {
    trap - SIGTERM SIGINT
    kill "$web_pid" "$monitor_pid" "$audio_pid" 2>/dev/null || true
    wait "$web_pid" "$monitor_pid" "$audio_pid" 2>/dev/null || true
    echo "[pg] Stopping PostgreSQL..."
    pg_ctl -D "$PGDATA" stop -m fast
    exit "${1:-0}"
}
trap cleanup SIGTERM SIGINT

# Run monitor in background and wait (the container init forwards signals and reaps orphaned grandchildren)
echo "[app] Starting live monitor..."
python3 -u /app/monitor.py &
monitor_pid=$!
python3 -u /app/audio_worker.py &
audio_pid=$!

# Start web panel
echo "[web] Starting Gunicorn on :5000..."
gunicorn --chdir /app --bind 0.0.0.0:5000 --workers 2 \
    --access-logfile - --error-logfile - web:app &
web_pid=$!
# Restart the container if either long-running application process exits.
set +e
wait -n "$monitor_pid" "$web_pid" "$audio_pid"
app_status=$?
set -e
cleanup "$app_status"
