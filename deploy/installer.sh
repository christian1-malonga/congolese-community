#!/bin/sh
# Installs the site, or updates it after a `git pull`. The data is never touched.
#   first time : ./installer.sh neuca.org
#   update     : ./installer.sh
set -eu
cd "$(dirname "$0")"

if [ ! -f .env ]; then
    if [ -z "${1:-}" ]; then
        echo "Donne l'adresse du site, par exemple : ./installer.sh neuca.org"
        exit 1
    fi
    umask 077
    sed -e "s/^SITE_DOMAIN=.*/SITE_DOMAIN=$1/" \
        -e "s/^DJANGO_SECRET_KEY=.*/DJANGO_SECRET_KEY=$(openssl rand -hex 32)/" \
        -e "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 32)/" \
        exemple.env > .env
    echo "deploy/.env est créé. Complète les clés (Nika, Google, e-mails), puis relance ./installer.sh"
    exit 0
fi

# Django writes the backups as user 1000, not as root.
mkdir -p sauvegardes
if [ "$(id -u)" = 0 ]; then chown 1000:1000 sauvegardes; fi

docker compose up --detach --build --wait
docker compose ps
echo "Le site tourne."
