#!/bin/sh
# Starts Django online: tables up to date, then the web server.
set -e

python manage.py migrate --noinput
python manage.py createcachetable

# DAILY_JOBS_THREAD: the daily reminders run inside this server (community/scheduler.py).
# Each worker checks, but the database lets only one of them send.
exec env DAILY_JOBS_THREAD=1 gunicorn core.wsgi:application \
    --bind 0.0.0.0:8000 \
    --workers "${WEB_WORKERS:-2}" \
    --threads "${WEB_THREADS:-4}" \
    --timeout 120 \
    --worker-tmp-dir /dev/shm \
    --access-logfile - \
    --error-logfile -
