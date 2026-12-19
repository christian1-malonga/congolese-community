"""Reminder the day before an event, for everyone who registered.

Not automatic: the bureau sees it in « Messages » and accepts or refuses it."""

import datetime

from django.utils import timezone

from .models import EventRegistration


def due_registrations(today=None, event_id=None):
    tomorrow = (today or timezone.localdate()) + datetime.timedelta(days=1)
    registrations = EventRegistration.objects.filter(
        event__date=tomorrow, event__is_active=True, event__reminder_refused=False, reminder_sent_at__isnull=True,
    ).select_related('event', 'user')
    if event_id is not None:
        registrations = registrations.filter(event_id=event_id)
    return list(registrations)


def reminder_message(registration):
    event = registration.event
    parts = [f'Bonjour {registration.name},', '', f'Petit rappel : « {event.title} » a lieu demain, le {event.date:%d/%m/%Y}']
    if event.time:
        parts[-1] += f' à {event.time}'
    parts[-1] += '.'
    if event.location:
        parts.append(f'Lieu : {event.location}.')
    parts += ['', 'À demain !', 'Le Bureau de la NEUCA']
    return '\n'.join(parts)


def send_event_reminders(today=None, dry_run=False, event_id=None, sent_by=None):
    """Send each reminder once.  Returns how many registrations were reminded."""
    from community.messaging import deliver

    registrations = due_registrations(today, event_id)
    if dry_run:
        return len(registrations)
    for registration in registrations:
        deliver(
            kind='event', subject=f'Rappel : {registration.event.title} demain', body=reminder_message(registration),
            user=registration.user, name=registration.name, email=registration.email, phone=registration.phone, sent_by=sent_by,
        )
        registration.reminder_sent_at = timezone.now()
        registration.save(update_fields=['reminder_sent_at'])
    return len(registrations)
