"""A small alarm clock inside the web server: once a day, it sends the reminders and e-mails that are due.

It starts with `manage.py runserver` (the main process only), or with any server when DAILY_JOBS_THREAD=1.
Turn it off with DAILY_JOBS_AUTORUN=False (for example when a cron runs `manage.py send_daily_reminders`)."""

import logging
import os
import sys
import threading
import time

from django.conf import settings
from django.db import close_old_connections
from django.utils import timezone

logger = logging.getLogger(__name__)
_started = False


def _should_start():
    if not getattr(settings, 'DAILY_JOBS_AUTORUN', True):
        return False
    if os.environ.get('DAILY_JOBS_THREAD') == '1':
        return True
    # runserver starts twice (a watcher, then the real server): only the real one, marked RUN_MAIN.
    return 'runserver' in sys.argv and os.environ.get('RUN_MAIN') == 'true'


def _loop():
    from .announcements import announce_polls
    from .daily import run_daily_jobs

    time.sleep(30)  # let the server start first
    while True:
        try:
            close_old_connections()
            announce_polls()  # a vote planned for later is announced when it opens
            if timezone.localtime().hour >= settings.DAILY_JOBS_HOUR:
                results = run_daily_jobs()
                if results is not None:
                    logger.info('Daily reminders sent: %s', results)
        except Exception:  # noqa: BLE001 - the alarm clock must keep running
            logger.exception('Daily reminders failed')
        finally:
            close_old_connections()
        time.sleep(15 * 60)


def start():
    global _started
    if _started or not _should_start():
        return
    _started = True
    threading.Thread(target=_loop, name='neuca-daily-jobs', daemon=True).start()
