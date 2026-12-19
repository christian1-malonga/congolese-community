"""Send today's reminders: events, academic calendar, birthdays, passports and unpaid dues.

The web server already does it once a day by itself (community/scheduler.py).  This command is for a cron,
or to send by hand.  Each reminder remembers it was sent, so nothing is ever sent twice."""

from django.core.management.base import BaseCommand

from community.daily import JOB_LABELS, preview_daily_jobs, run_daily_jobs


class Command(BaseCommand):
    help = 'Envoie les rappels du jour : événements, calendrier, anniversaires, passeports et cotisations impayées.'

    def add_arguments(self, parser):
        parser.add_argument('--dry-run', action='store_true', help='Compter sans rien envoyer.')

    def handle(self, *args, dry_run=False, **options):
        counts = preview_daily_jobs() if dry_run else run_daily_jobs(force=True)
        verb = 'à envoyer' if dry_run else 'envoyés'
        for name, label in JOB_LABELS.items():
            self.stdout.write(f'{label} ({verb}) : {counts.get(name)}')
