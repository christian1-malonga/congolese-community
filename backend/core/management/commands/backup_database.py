"""Save the whole PostgreSQL database in one file: `python manage.py backup_database`.

--with-files   also saves the photos, videos and receipts, in a second file (.tar)
--keep-days N  then deletes the backups older than N days

The files go in backend/sauvegardes/ (never sent to GitHub). To put a backup back:
- online: deploy/restaurer.sh
- on this computer: pg_restore --clean --if-exists --no-owner --dbname=<DATABASE_URL> <file>"""

import os
import shutil
import subprocess
import tarfile
import time
from datetime import datetime
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import connection


def _pg_dump():
    found = shutil.which('pg_dump')
    if found:
        return found
    # Windows: PostgreSQL is often installed without being on the PATH. The newest version comes first.
    folder = Path(os.environ.get('ProgramFiles', 'C:/Program Files')) / 'PostgreSQL'
    programs = sorted(folder.glob('*/bin/pg_dump.exe'), key=lambda p: p.parts[-3].zfill(4), reverse=True)
    if not programs:
        raise CommandError('Le programme pg_dump est introuvable : PostgreSQL est-il installé ?')
    return str(programs[0])


class Command(BaseCommand):
    help = 'Save the PostgreSQL database in backend/sauvegardes/.'

    def add_arguments(self, parser):
        parser.add_argument('--with-files', action='store_true', help='Also save the photos, videos and receipts.')
        parser.add_argument('--keep-days', type=int, help='Delete the backups older than this many days.')

    def handle(self, *args, **options):
        if options['keep_days'] is not None and options['keep_days'] < 1:
            raise CommandError('--keep-days doit être 1 ou plus.')
        if connection.vendor != 'postgresql':
            raise CommandError('Le site utilise SQLite : pour le sauvegarder, copie le fichier db.sqlite3.')
        database = connection.settings_dict
        folder = Path(settings.BASE_DIR) / 'sauvegardes'
        folder.mkdir(exist_ok=True)
        name = f'neuca-{datetime.now():%Y-%m-%d-%Hh%M%S}'
        target = folder / f'{name}.dump'
        command = [_pg_dump(), '--format=custom', '--no-owner', f'--file={target}', f'--dbname={database["NAME"]}']
        for option, key in (('host', 'HOST'), ('port', 'PORT'), ('username', 'USER')):
            if database.get(key):
                command.append(f'--{option}={database[key]}')
        # The password goes through the environment: on the command line, other programs could read it.
        result = subprocess.run(
            [*command, '--no-password'], env={**os.environ, 'PGPASSWORD': str(database.get('PASSWORD') or '')},
            capture_output=True, text=True, errors='replace',
        )
        if result.returncode:
            target.unlink(missing_ok=True)
            raise CommandError(f'La sauvegarde a échoué : {result.stderr.strip()}')
        self.stdout.write(self.style.SUCCESS(f'Sauvegarde faite : {target} ({target.stat().st_size // 1024} Ko)'))
        if options['with_files']:
            self._save_files(folder / f'{name}.tar')
        # Only after a successful backup: a broken one must never erase the good ones.
        if options['keep_days']:
            limit = time.time() - options['keep_days'] * 86400
            for old in folder.glob('neuca-*.*'):
                if old.suffix in {'.dump', '.tar'} and old.stat().st_mtime < limit:
                    old.unlink()
                    self.stdout.write(f'Ancienne sauvegarde supprimée : {old.name}')

    def _save_files(self, target):
        partial = target.with_suffix('.partiel')
        try:
            # No compression: photos and videos are already compressed.
            with tarfile.open(partial, 'w') as archive:
                for name, folder in (('media', settings.MEDIA_ROOT), ('private_media', settings.PRIVATE_MEDIA_ROOT)):
                    if Path(folder).is_dir():
                        archive.add(folder, arcname=name)
            partial.replace(target)
        finally:
            partial.unlink(missing_ok=True)
        self.stdout.write(self.style.SUCCESS(f'Photos et fichiers : {target} ({target.stat().st_size // 1024 ** 2} Mo)'))
