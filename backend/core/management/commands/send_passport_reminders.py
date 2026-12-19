from django.core.management.base import BaseCommand

from core.passports import send_passport_reminders


class Command(BaseCommand):
    help = 'Envoie les rappels de renouvellement de passeport à six mois.'

    def add_arguments(self, parser):
        parser.add_argument('--dry-run', action='store_true', help='Prévisualise les rappels sans envoyer ni modifier la base.')

    def handle(self, *args, **options):
        if options['dry_run']:
            count = send_passport_reminders(dry_run=True)
            self.stdout.write(self.style.WARNING(f'[dry-run] {count} rappel(s) correspondant(s). Aucun rappel n’a été envoyé.'))
        else:
            count = send_passport_reminders()
            self.stdout.write(self.style.SUCCESS(f'{count} rappel(s) traité(s).'))
