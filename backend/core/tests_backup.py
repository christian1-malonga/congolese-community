import os
import tarfile
import time
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import patch

from django.core.management import CommandError, call_command
from django.test import SimpleTestCase, override_settings

COMMAND = 'core.management.commands.backup_database'


class BackupTests(SimpleTestCase):
    """pg_dump is replaced by a stand-in: these tests check what the command does around it."""

    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.backups = self.root / 'sauvegardes'
        self.fails = False
        settings = override_settings(BASE_DIR=self.root, MEDIA_ROOT=self.root / 'media', PRIVATE_MEDIA_ROOT=self.root / 'private_media')
        settings.enable()
        self.addCleanup(settings.disable)
        database = {'NAME': 'neuca', 'HOST': '127.0.0.1', 'PORT': 5432, 'USER': 'neuca', 'PASSWORD': 'very-secret'}
        for name, value in (
            ('connection', SimpleNamespace(vendor='postgresql', settings_dict=database)),
            ('_pg_dump', lambda: 'pg_dump'),
        ):
            patcher = patch(f'{COMMAND}.{name}', value)
            patcher.start()
            self.addCleanup(patcher.stop)
        patcher = patch(f'{COMMAND}.subprocess.run', side_effect=self._pg_dump)
        self.run_program = patcher.start()
        self.addCleanup(patcher.stop)

    def _pg_dump(self, command, env, **options):
        target = next(part.split('=', 1)[1] for part in command if part.startswith('--file='))
        Path(target).write_bytes(b'dump')
        return SimpleNamespace(returncode=1 if self.fails else 0, stderr='no space left')

    def _old_backup(self, name, days):
        self.backups.mkdir(exist_ok=True)
        path = self.backups / name
        path.write_bytes(b'old')
        moment = time.time() - days * 86400
        os.utime(path, (moment, moment))
        return path

    def _backup(self, *options):
        call_command('backup_database', *options, stdout=StringIO())

    def test_password_is_not_on_the_command_line(self):
        self._backup()
        command, options = self.run_program.call_args
        self.assertNotIn('very-secret', ' '.join(command[0]))
        self.assertEqual(options['env']['PGPASSWORD'], 'very-secret')

    def test_files_are_saved_with_their_folders(self):
        for folder in ('media', 'private_media'):
            (self.root / folder).mkdir()
            (self.root / folder / 'a.jpg').write_bytes(folder.encode())
        self._backup('--with-files')
        with tarfile.open(next(self.backups.glob('*.tar'))) as archive:
            names = {name for name in archive.getnames() if name.endswith('.jpg')}
        self.assertEqual(names, {'media/a.jpg', 'private_media/a.jpg'})
        self.assertEqual(list(self.backups.glob('*.partiel')), [])

    def test_only_old_backups_are_deleted(self):
        old, recent = self._old_backup('neuca-old.dump', 20), self._old_backup('neuca-recent.dump', 3)
        other = self._old_backup('mes-notes.txt', 20)
        self._backup('--keep-days', '14')
        self.assertFalse(old.exists())
        self.assertTrue(recent.exists() and other.exists())
        self.assertEqual(len(list(self.backups.glob('*.dump'))), 2)

    def test_a_failed_backup_deletes_nothing(self):
        old, self.fails = self._old_backup('neuca-old.dump', 20), True
        with self.assertRaisesMessage(CommandError, 'no space left'):
            self._backup('--keep-days', '14')
        self.assertEqual(list(self.backups.iterdir()), [old])
