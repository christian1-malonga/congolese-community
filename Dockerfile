# syntax=docker/dockerfile:1
FROM node:22.17.0-bookworm-slim AS frontend-build
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.12.12-slim-bookworm AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1
WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates build-essential pkg-config default-libmysqlclient-dev \
    && rm -rf /var/lib/apt/lists/*
COPY backend/requirements.txt /app/backend/requirements.txt
RUN python -m pip install --no-cache-dir --upgrade pip \
    && python -m pip install --no-cache-dir -r /app/backend/requirements.txt
COPY backend/manage.py /app/backend/manage.py
COPY backend/census/ /app/backend/census/
COPY backend/chatbot/ /app/backend/chatbot/
COPY backend/communications/ /app/backend/communications/
COPY backend/content/ /app/backend/content/
COPY backend/core/ /app/backend/core/
COPY backend/gallery/ /app/backend/gallery/
COPY backend/marketplace/ /app/backend/marketplace/
COPY --from=frontend-build /src/frontend/dist/ /app/static-site/
# Runtime media is intentionally kept outside the public repository.
RUN mkdir -p /app/backend/media
# collectstatic needs no production credentials or database; the runtime key is supplied only at start.
RUN cd /app/backend \
    && DATABASE_URL=sqlite:///:memory: DJANGO_DEBUG=1 DJANGO_SECRET_KEY=build-only-placeholder python manage.py collectstatic --noinput
COPY backend/startup.sh /app/startup.sh
RUN chmod 755 /app/startup.sh
EXPOSE 3000
ENTRYPOINT ["/bin/sh", "/app/startup.sh"]
