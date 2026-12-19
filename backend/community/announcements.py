"""Tell every member when a vote opens, and when the results of a vote are out.

Checked right after the bureau saves a vote, and again every 15 minutes by the site's alarm clock
(community/scheduler.py), so a vote planned for later is announced at its opening hour."""

import logging

from django.db import transaction
from django.utils import timezone

logger = logging.getLogger(__name__)


def _when(value):
    return timezone.localtime(value).strftime('%d/%m/%Y à %H:%M')


def _send_to_members(subject, body):
    from .daily import approved_members
    from .messaging import deliver

    members = list(approved_members())
    for user in members:
        deliver(kind='vote', subject=subject, body=body, user=user)
    return len(members)


def announce_polls():
    """Returns how many announcements were sent (one per vote, to all members)."""
    from .models import Poll

    now = timezone.now()
    sent = 0
    opening = Poll.objects.filter(is_published=True, announced_at__isnull=True, opens_at__lte=now, closes_at__gt=now)
    for poll in opening:
        with transaction.atomic():
            # Only one announcement, even if two checks run at the same time.
            if not Poll.objects.filter(pk=poll.pk, announced_at__isnull=True).update(announced_at=now):
                continue
        election = poll.kind == 'election'
        subject = f'{"Élection ouverte" if election else "Nouveau sondage"} : {poll.title}'
        lines = [
            'Bonjour,',
            '',
            (f'L’élection « {poll.title} » est ouverte. Votre voix compte : prenez une minute pour voter.' if election
             else f'Le bureau vous demande votre avis : « {poll.title} ».'),
        ]
        if poll.description:
            lines += ['', poll.description]
        lines += [
            '',
            f'Vous pouvez voter jusqu’au {_when(poll.closes_at)}, depuis votre espace membre, rubrique « Votes » (/portal#votes).',
            'Le vote est secret : personne, pas même le bureau, ne sait ce que vous avez choisi.',
            '',
            'Le Bureau de la NEUCA',
        ]
        _send_to_members(subject, '\n'.join(lines))
        sent += 1

    # Results: an election shows them at the end; a poll with live results needs no announcement.
    closed = Poll.objects.filter(is_published=True, announced_at__isnull=False, results_announced_at__isnull=True, closes_at__lte=now, show_results_live=False)
    for poll in closed:
        with transaction.atomic():
            if not Poll.objects.filter(pk=poll.pk, results_announced_at__isnull=True).update(results_announced_at=now):
                continue
        subject = f'Résultats : {poll.title}'
        body = (
            f'Bonjour,\n\nLe vote « {poll.title} » est terminé. Les résultats sont maintenant visibles dans votre espace membre, '
            'rubrique « Votes » (/portal#votes).\n\nMerci à tous ceux qui ont voté.\n\nLe Bureau de la NEUCA'
        )
        _send_to_members(subject, body)
        sent += 1
    return sent


def announce_soon():
    """After the bureau saves a vote: announce it once the save is finished (options included)."""
    def run():
        try:
            announce_polls()
        except Exception:  # noqa: BLE001 - the vote is saved; the alarm clock will try again
            logger.exception('Vote announcement failed')
    transaction.on_commit(run)
