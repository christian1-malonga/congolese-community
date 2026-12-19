"""Passport renewal reminders: six months before the passport expires, then again every 30 days.

Sent by the site itself every day (community/daily.py), on the site, by e-mail and WhatsApp."""

from datetime import timedelta

from django.utils import timezone


def due_passport_records(now=None):
    from census.models import CensusData

    now = now or timezone.now()
    threshold = now.date() + timedelta(days=183)
    records = CensusData.objects.filter(passport_expiration_date__isnull=False, passport_expiration_date__lte=threshold).select_related('user')
    return [r for r in records if not (r.passport_reminder_sent_at and r.passport_reminder_sent_at > now - timedelta(days=30))]


def passport_message(record, today):
    days = (record.passport_expiration_date - today).days
    if days < 0:
        when = f'a expiré le {record.passport_expiration_date:%d/%m/%Y}'
        advice = 'Sans passeport valide, votre titre de séjour et vos voyages sont en danger : faites le renouvellement sans attendre.'
    else:
        months = days // 30
        delay = f'dans environ {months} mois' if months >= 1 else f'dans {days} jour{"s" if days > 1 else ""}'
        when = f'expire le {record.passport_expiration_date:%d/%m/%Y}, {delay}'
        advice = ('Le renouvellement auprès de l’ambassade prend souvent plusieurs mois : nous vous invitons à commencer '
                  'les démarches dès maintenant, pour ne pas vous retrouver sans document valide.')
    return (
        f'Bonjour {record.first_name},\n\n'
        f'Votre passeport {when}.\n\n{advice}\n\n'
        'Si vous avez déjà un nouveau passeport, mettez à jour la date dans votre recensement sur le site.\n\n'
        'Le Bureau de la NEUCA'
    )


def send_passport_reminders(dry_run=False):
    """Returns how many members were (or would be) reminded."""
    from community.messaging import deliver
    from core.models import Notification, UserProfile

    now = timezone.now()
    records = due_passport_records(now)
    if dry_run:
        return len(records)
    managers = [p.user for p in UserProfile.objects.filter(role__in=['president', 'admin']).select_related('user')]
    for record in records:
        days = (record.passport_expiration_date - now.date()).days
        message = deliver(
            kind='passport', subject='Votre passeport expire bientôt : pensez à le renouveler', body=passport_message(record, now.date()),
            user=record.user, name=f'{record.first_name} {record.last_name}', email=record.email or '',
            phone=record.whatsapp_number or record.phone_number or '', notification_kind='passport',
        )
        record.passport_reminder_sent_at = now
        if message.whatsapp_status == 'sent':
            record.passport_whatsapp_reminder_sent_at = now
        record.save(update_fields=['passport_reminder_sent_at', 'passport_whatsapp_reminder_sent_at'])
        for manager in managers:
            Notification.objects.create(
                user=manager, kind='passport', title='Passeport à renouveler',
                body=f'{record.first_name} {record.last_name} : le passeport expire le {record.passport_expiration_date:%d/%m/%Y} '
                     f'({max(days, 0)} jours restants). Le rappel lui a été envoyé.',
            )
    return len(records)
