import json
import os
from datetime import timedelta
from urllib.request import Request, urlopen

from django.core.mail import send_mail
from django.core.management.base import BaseCommand
from django.utils import timezone

from census.models import CensusData
from core.models import Notification, UserProfile


class Command(BaseCommand):
    help = 'Envoie les rappels de renouvellement de passeport à six mois.'

    def add_arguments(self, parser):
        parser.add_argument('--dry-run', action='store_true', help='Prévisualise les rappels sans envoyer ni modifier la base.')

    def handle(self, *args, **options):
        dry_run = options['dry_run']
        now = timezone.now()
        today = now.date()
        threshold = today + timedelta(days=183)
        records = CensusData.objects.filter(
            passport_expiration_date__isnull=False,
            passport_expiration_date__lte=threshold,
        ).select_related('user')
        managers = list(UserProfile.objects.filter(role__in=['president', 'admin']).select_related('user'))
        sent_count = 0
        preview_count = 0

        for record in records:
            if record.passport_reminder_sent_at and record.passport_reminder_sent_at > now - timedelta(days=30):
                continue

            days_remaining = (record.passport_expiration_date - today).days
            message = (
                f"Bonjour {record.first_name}, votre passeport expire le "
                f"{record.passport_expiration_date}. Il reste environ {max(days_remaining, 0)} jours. "
                "Nous vous invitons à commencer les démarches de renouvellement."
            )
            whatsapp_number = ''.join(filter(str.isdigit, record.whatsapp_number or record.phone_number or ''))
            whatsapp_link = f'https://wa.me/{whatsapp_number}' if whatsapp_number else ''

            if dry_run:
                preview_count += 1
                continue

            if record.email:
                send_mail(
                    subject='Rappel de renouvellement de votre passeport - NEUCA',
                    message=message,
                    from_email=os.environ.get('DEFAULT_FROM_EMAIL'),
                    recipient_list=[record.email],
                    fail_silently=False,
                )

            if record.user_id:
                Notification.objects.create(
                    user=record.user,
                    kind='passport',
                    title='Rappel de renouvellement du passeport',
                    body=f'{message} {"Un rappel WhatsApp est disponible : " + whatsapp_link if whatsapp_link else "Veuillez vérifier votre numéro WhatsApp dans votre recensement."}',
                )

            webhook_url = os.environ.get('WHATSAPP_WEBHOOK_URL')
            webhook_token = os.environ.get('WHATSAPP_WEBHOOK_TOKEN')
            whatsapp_sent = False
            if webhook_url and whatsapp_number:
                payload = json.dumps({'to': whatsapp_number, 'message': message}).encode('utf-8')
                headers = {'Content-Type': 'application/json'}
                if webhook_token:
                    headers['Authorization'] = f'Bearer {webhook_token}'
                request = Request(webhook_url, data=payload, headers=headers, method='POST')
                with urlopen(request, timeout=15):
                    whatsapp_sent = True

            record.passport_reminder_sent_at = now
            if whatsapp_sent:
                record.passport_whatsapp_reminder_sent_at = now
            record.save(update_fields=['passport_reminder_sent_at', 'passport_whatsapp_reminder_sent_at'])

            for manager in managers:
                Notification.objects.create(
                    user=manager.user,
                    kind='passport',
                    title='Passeport à renouveler',
                    body=f'{record.first_name} {record.last_name} expire le {record.passport_expiration_date} ({max(days_remaining, 0)} jours restants).',
                )
            sent_count += 1

        if dry_run:
            self.stdout.write(self.style.WARNING(f'[dry-run] {preview_count} rappel(s) correspondant(s). Aucun rappel n’a été envoyé.'))
        else:
            self.stdout.write(self.style.SUCCESS(f'{sent_count} rappel(s) traité(s).'))
