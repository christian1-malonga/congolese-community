from django.core.management.base import BaseCommand

from content.reminders import send_event_reminders


class Command(BaseCommand):
    help = "Envoie le rappel de la veille aux inscrits des événements de demain (à lancer une fois par jour)."

    def add_arguments(self, parser):
        parser.add_argument('--dry-run', action='store_true', help='Compter les rappels sans les envoyer.')

    def handle(self, *args, **options):
        count = send_event_reminders(dry_run=options['dry_run'])
        verb = 'à envoyer' if options['dry_run'] else 'envoyé(s)'
        self.stdout.write(f'{count} rappel(s) {verb}.')
