"""Daily jobs of the community, sent by the site itself (community/scheduler.py) once a day:
academic calendar, birthdays, passports and unpaid dues.  Event reminders are only proposed:
the bureau accepts or refuses them (core/cash.py, EventRemindersView).

Every message goes through community/messaging.py: the site, e-mail and WhatsApp."""

import datetime
import logging

from django.contrib.auth.models import User
from django.utils import timezone

from .messaging import deliver
from .models import AcademicDate, MemberReminder

logger = logging.getLogger(__name__)


def approved_members():
    return User.objects.filter(is_active=True, profile__approval_status='approved').select_related('profile__census_record')


def census_of(user):
    profile = getattr(user, 'profile', None)
    return getattr(profile, 'census_record', None) if profile else None


def birth_date(user):
    record = census_of(user)
    return record.date_of_birth if record else None


def birthday_this_year(born, year):
    """The day of the birthday in a given year (29 February becomes 28 February)."""
    try:
        return born.replace(year=year)
    except ValueError:
        return datetime.date(year, 2, 28)


def _managers():
    from core.models import UserProfile

    return [p.user for p in UserProfile.objects.filter(role__in=['president', 'admin'], user__is_active=True).select_related('user')]


def _tell_managers_once(title, body):
    """A notification to the bureau, at most once a day with the same title."""
    from core.models import Notification

    today = timezone.localdate()
    for manager in _managers():
        if not Notification.objects.filter(user=manager, title=title, created_at__date=today).exists():
            Notification.objects.create(user=manager, kind='community', title=title, body=body)


# ── calendar reminders ─────────────────────────────────────────────────────

def due_calendar_dates(today=None):
    today = today or timezone.localdate()
    dates = AcademicDate.objects.filter(is_active=True, remind_days_before__gt=0, reminder_sent_at__isnull=True, start_date__gte=today)
    return [item for item in dates if item.start_date - datetime.timedelta(days=item.remind_days_before) <= today]


def _calendar_message(item, today):
    days = (item.start_date - today).days
    when = 'aujourd’hui' if days == 0 else 'demain' if days == 1 else f'dans {days} jours'
    lines = [f'« {item.title} » : {when}, le {item.start_date:%d/%m/%Y}.']
    if item.end_date and item.end_date != item.start_date:
        lines[0] = f'« {item.title} » : {when}, du {item.start_date:%d/%m/%Y} au {item.end_date:%d/%m/%Y}.'
    if item.note:
        lines.append(item.note)
    if item.link_url:
        lines.append(f'Plus d’informations : {item.link_url}')
    return '\n'.join(lines)


def send_calendar_reminders(today=None, dry_run=False):
    """Remind every approved member once per date (site, e-mail, WhatsApp).  Returns how many dates were sent."""
    today = today or timezone.localdate()
    dates = due_calendar_dates(today)
    if dry_run or not dates:
        return len(dates)
    members = list(approved_members())
    for item in dates:
        subject = f'Calendrier universitaire : {item.title}'
        body = f'{_calendar_message(item, today)}\n\nLe Bureau de la NEUCA'
        for user in members:
            deliver(kind='calendar', subject=subject, body=body, user=user)
        item.reminder_sent_at = timezone.now()
        item.save(update_fields=['reminder_sent_at'])
    return len(dates)


# ── birthdays: seen by the bureau only, wished by the site itself ──────────

def birthdays_on(day):
    return [user for user in approved_members() if (born := birth_date(user)) and birthday_this_year(born, day.year) == day]


def birthdays_today(today=None):
    return birthdays_on(today or timezone.localdate())


def send_birthday_wishes(today=None, dry_run=False):
    """On the day: a warm letter, different for each person, on the site, by e-mail and WhatsApp.
    The day before: the bureau is told.  Returns how many members were wished."""
    from core.models import person_name

    from .birthday_messages import birthday_message

    today = today or timezone.localdate()
    if not dry_run:
        tomorrow = birthdays_on(today + datetime.timedelta(days=1))
        if tomorrow:
            names = ', '.join(person_name(user) for user in tomorrow)
            _tell_managers_once('Anniversaire demain 🎂', f'Demain, c’est l’anniversaire de : {names}. Le site leur enverra ses vœux au nom du bureau.')
    wished = 0
    for user in birthdays_today(today):
        profile, _ = MemberReminder.objects.get_or_create(user=user)
        if profile.birthday_wished_year == today.year:
            continue
        wished += 1
        if dry_run:
            continue
        record = census_of(user)
        first_name = (record.first_name if record and record.first_name else person_name(user)).split(' ')[0]
        subject, body = birthday_message(first_name, bool(record and record.gender == 'Female'), f'{user.id}-{today.year}')
        deliver(kind='birthday', subject=subject, body=body, user=user)
        profile.birthday_wished_year = today.year
        profile.save(update_fields=['birthday_wished_year'])
    if wished and not dry_run:
        names = ', '.join(person_name(user) for user in birthdays_today(today))
        _tell_managers_once('Anniversaire aujourd’hui 🎉', f'Aujourd’hui, c’est l’anniversaire de : {names}. Les vœux du bureau leur ont été envoyés.')
    return wished


def upcoming_birthdays(days=30, today=None):
    """Birthdays in the next days, for the bureau: name, day and month, never the year."""
    from core.models import person_name

    today = today or timezone.localdate()
    wished = dict(MemberReminder.objects.values_list('user_id', 'birthday_wished_year'))
    people = []
    for user in approved_members():
        born = birth_date(user)
        if not born:
            continue
        day = birthday_this_year(born, today.year)
        if day < today:
            day = birthday_this_year(born, today.year + 1)
        if (day - today).days <= days:
            people.append({
                'user_id': user.id, 'name': person_name(user), 'date': day, 'in_days': (day - today).days,
                'wished': day == today and wished.get(user.id) == today.year,
            })
    people.sort(key=lambda item: (item['in_days'], item['name'].lower()))
    return people


# ── every daily job, once a day ────────────────────────────────────────────

JOB_LABELS = {
    'birthdays': 'Vœux d’anniversaire',
    'passports': 'Rappels de passeport (6 mois avant)',
    'calendar': 'Calendrier universitaire',
    'dues': 'Cotisations impayées',
}


def _jobs():
    from core.passports import send_passport_reminders
    from core.views import send_dues_reminders

    return {
        'birthdays': send_birthday_wishes,
        'passports': send_passport_reminders,
        'calendar': send_calendar_reminders,
        'dues': send_dues_reminders,
    }


def propose_event_reminders():
    """Event reminders are not automatic: tell the bureau one is waiting for its answer."""
    from content.reminders import due_registrations

    events = sorted({registration.event.title for registration in due_registrations()})
    if events:
        _tell_managers_once('Rappel d’événement à valider', f'Demain : {", ".join(events)}. Acceptez ou refusez le rappel aux inscrits dans « Messages ».')
    return len(events)


def preview_daily_jobs():
    """How many messages each job would send now."""
    counts = {}
    for name, job in _jobs().items():
        try:
            counts[name] = job(dry_run=True)
        except Exception:  # noqa: BLE001 - a broken job must not hide the others
            logger.exception('Daily job preview failed: %s', name)
            counts[name] = None
    return counts


def run_daily_jobs(force=False):
    """Send everything due today.  Without `force`, only the first call of the day does it.

    Each job remembers what it already sent, so running twice never sends a message twice."""
    from django.db import IntegrityError, transaction

    from .models import DailyJobRun

    today = timezone.localdate()
    try:
        with transaction.atomic():
            run = DailyJobRun.objects.create(day=today)
    except IntegrityError:
        if not force:
            return None
        run = DailyJobRun.objects.get(day=today)
    try:
        from core.currency import update_rates
        update_rates()  # the day's TL / $ / € / £ rates, before any amount is shown
    except Exception:  # noqa: BLE001 - no internet: yesterday's rates stay
        logger.exception('Exchange rates update failed')
    results = {}
    for name, job in _jobs().items():
        try:
            results[name] = job()
        except Exception:  # noqa: BLE001 - one failure must not stop the other reminders
            logger.exception('Daily job failed: %s', name)
            results[name] = None
    try:
        propose_event_reminders()
    except Exception:  # noqa: BLE001
        logger.exception('Event reminder proposal failed')
    # The day's line keeps the total of the day; the caller gets what this run sent.
    run.results = {name: (results.get(name) or 0) + (run.results.get(name) or 0) for name in JOB_LABELS} if run.results else results
    run.finished_at = timezone.now()
    run.save(update_fields=['results', 'finished_at'])
    return results
