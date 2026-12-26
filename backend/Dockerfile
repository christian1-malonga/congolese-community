# Django in production: used by deploy/compose.yaml.
FROM python:3.13-slim-trixie

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 PIP_DISABLE_PIP_VERSION_CHECK=1

# pg_dump, for the backups. Its version (17) must be the same as the database in deploy/compose.yaml.
RUN apt-get update \
    && apt-get install -y --no-install-recommends postgresql-client-17 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt constraints.txt ./
RUN pip install -r requirements.txt gunicorn -c constraints.txt

COPY . .
# The pages of /admin/ need their styles; these values only serve this step.
RUN DJANGO_DEBUG=false DJANGO_ALLOWED_HOSTS=build DJANGO_SECRET_KEY=only-used-while-building-the-image-0000 \
    python manage.py collectstatic --noinput

# The site never runs as root.
RUN useradd --uid 1000 --create-home app \
    && mkdir -p media private_media sauvegardes \
    && chown app:app media private_media sauvegardes \
    && chmod +x entrypoint.sh
USER app

EXPOSE 8000
CMD ["./entrypoint.sh"]
