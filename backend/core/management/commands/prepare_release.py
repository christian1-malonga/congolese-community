from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import connection


class Command(BaseCommand):
    help = 'Applies pending application migrations and verifies first-admin provisioning under a database advisory lock.'

    def handle(self, *args, **options):
        lock_name = 'congose_web_schema_migration'
        lock_acquired = False
        try:
            if connection.vendor == 'mysql':
                with connection.cursor() as cursor:
                    cursor.execute('SELECT GET_LOCK(%s, %s)', [lock_name, 120])
                    result = cursor.fetchone()
                if not result or result[0] != 1:
                    raise CommandError('Could not acquire the schema-migration lock within two minutes.')
                lock_acquired = True

            call_command('migrate', interactive=False, verbosity=1)
            call_command('bootstrap_president', verbosity=1)
        finally:
            try:
                if lock_acquired:
                    with connection.cursor() as cursor:
                        cursor.execute('SELECT RELEASE_LOCK(%s)', [lock_name])
                        cursor.fetchone()
            finally:
                connection.close()
