#!/bin/sh
set -eu
cd /app/backend

# Release preparation acquires a shared MySQL advisory lock so overlapping rollout instances
# cannot run schema migrations concurrently; it never resets an existing admin password.
python manage.py prepare_release

exec gunicorn core.wsgi:application \
  --bind "0.0.0.0:${PORT:-3000}" \
  --workers "${GUNICORN_WORKERS:-2}" \
  --timeout "${GUNICORN_TIMEOUT:-60}" \
  --access-logfile - \
  --error-logfile -
