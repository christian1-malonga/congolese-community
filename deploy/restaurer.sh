#!/bin/sh
# Puts a backup in place: the database, and the photos if a .tar file is given.
#   ./restaurer.sh sauvegardes/neuca-….dump [sauvegardes/neuca-….tar]
# What the site holds now is replaced. A copy of the current database is saved first.
set -eu
cd "$(dirname "$0")"

dump="${1:-}"
files="${2:-}"
if [ ! -f "$dump" ]; then echo "Usage : ./restaurer.sh fichier.dump [fichier.tar]"; exit 1; fi
if [ -n "$files" ] && [ ! -f "$files" ]; then echo "Fichier introuvable : $files"; exit 1; fi

# < /dev/null: otherwise docker would swallow what is typed for the question below.
sql() { docker compose exec -T db psql -U neuca -d neuca -v ON_ERROR_STOP=1 -Atqc "$1" < /dev/null; }

docker compose up --detach --wait db
# Refuse a damaged file before touching anything.
docker compose exec -T db pg_restore --list < "$dump" > /dev/null

members=0
if [ "$(sql "SELECT to_regclass('public.auth_user') IS NOT NULL")" = t ]; then
    members="$(sql 'SELECT count(*) FROM auth_user')"
fi
if [ "$members" != 0 ]; then
    printf 'Le site contient déjà %s comptes. Tout sera remplacé. Écris REMPLACER pour continuer : ' "$members"
    read -r answer || answer=
    if [ "$answer" != REMPLACER ]; then echo "Rien n'a changé."; exit 1; fi
    docker compose run --rm --no-deps sauvegarde python manage.py backup_database < /dev/null
fi

docker compose stop site web sauvegarde
# One transaction: if anything fails, the old data stays.
docker compose exec -T db sh -c '
    set -e
    trap "rm -f /tmp/restore.dump /tmp/restore.sql" EXIT
    cat > /tmp/restore.dump
    echo "DROP SCHEMA public CASCADE; CREATE SCHEMA public;" > /tmp/restore.sql
    pg_restore --no-owner --file=- /tmp/restore.dump >> /tmp/restore.sql
    PGOPTIONS="-c client_min_messages=warning" psql -U neuca -d neuca -v ON_ERROR_STOP=1 --single-transaction --quiet --file=/tmp/restore.sql > /dev/null
' < "$dump"

if [ -n "$files" ]; then
    docker compose run --rm --no-deps -T --user root web \
        sh -c 'tar -xf - -C /app --no-same-owner media private_media && chown -R app:app media private_media' < "$files"
fi

docker compose up --detach --wait
echo "Restauration faite : $(sql 'SELECT count(*) FROM auth_user') comptes."
