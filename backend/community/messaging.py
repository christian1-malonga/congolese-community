"""Send a message to a member on every channel: the site (notification), e-mail and WhatsApp.

WhatsApp works once one of these is set in backend/.env:
- the official WhatsApp Business API of Meta: WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID
  (+ WHATSAPP_TEMPLATE, a template approved by Meta whose body is a single {{1}}, and WHATSAPP_TEMPLATE_LANG, e.g. fr);
- or a relay service of your choice: WHATSAPP_WEBHOOK_URL (+ WHATSAPP_WEBHOOK_TOKEN), which receives {"to", "message"}.
Until then, each message keeps the member's number, so the bureau can send it by hand from its own WhatsApp."""

import json
import logging
import os
from urllib.parse import quote
from urllib.request import Request, urlopen

from django.conf import settings
from django.core.mail import send_mail

logger = logging.getLogger(__name__)

CHANNELS = ('site', 'email', 'whatsapp')


def email_configured():
    return 'console' not in settings.EMAIL_BACKEND and 'dummy' not in settings.EMAIL_BACKEND


def whatsapp_mode():
    if os.environ.get('WHATSAPP_TOKEN') and os.environ.get('WHATSAPP_PHONE_NUMBER_ID'):
        return 'cloud'
    if os.environ.get('WHATSAPP_WEBHOOK_URL'):
        return 'webhook'
    return None


def phone_number(raw):
    """Digits in international form: 0533 862 84 97 → 905338628497 (Northern Cyprus and Turkey numbers)."""
    digits = ''.join(filter(str.isdigit, raw or ''))
    if digits.startswith('00'):
        digits = digits[2:]
    if len(digits) == 11 and digits.startswith('05'):
        digits = '90' + digits[1:]
    return digits if len(digits) >= 8 else ''


def whatsapp_link(number, text):
    return f'https://wa.me/{number}?text={quote(text)}' if number else ''


def _post(url, payload, token):
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = f'Bearer {token}'
    with urlopen(Request(url, data=json.dumps(payload).encode('utf-8'), headers=headers, method='POST'), timeout=15) as response:
        return 200 <= response.status < 300


def send_whatsapp(number, text):
    """'sent', 'failed', 'missing' (no number) or 'not_set' (WhatsApp not configured)."""
    if not number:
        return 'missing'
    mode = whatsapp_mode()
    if not mode:
        return 'not_set'
    try:
        if mode == 'webhook':
            ok = _post(os.environ['WHATSAPP_WEBHOOK_URL'], {'to': number, 'message': text}, os.environ.get('WHATSAPP_WEBHOOK_TOKEN'))
        else:
            url = f"https://graph.facebook.com/{os.environ.get('WHATSAPP_API_VERSION', 'v23.0')}/{os.environ['WHATSAPP_PHONE_NUMBER_ID']}/messages"
            template = os.environ.get('WHATSAPP_TEMPLATE')
            if template:
                # Meta refuses line breaks inside a template value.
                flat = ' '.join(text.split())[:1000]
                payload = {
                    'messaging_product': 'whatsapp', 'to': number, 'type': 'template',
                    'template': {
                        'name': template, 'language': {'code': os.environ.get('WHATSAPP_TEMPLATE_LANG') or 'fr'},
                        'components': [{'type': 'body', 'parameters': [{'type': 'text', 'text': flat}]}],
                    },
                }
            else:
                payload = {'messaging_product': 'whatsapp', 'to': number, 'type': 'text', 'text': {'body': text[:4000]}}
            ok = _post(url, payload, os.environ['WHATSAPP_TOKEN'])
        return 'sent' if ok else 'failed'
    except Exception:  # noqa: BLE001 - WhatsApp must never stop the other channels
        logger.exception('WhatsApp message failed')
        return 'failed'


def contact_of(user):
    """Name, e-mail and WhatsApp number of an account, from its census record when there is one."""
    from core.models import person_name

    profile = getattr(user, 'profile', None)
    record = getattr(profile, 'census_record', None) if profile else None
    email = (record.email if record and record.email else '') or user.email
    number = phone_number((record.whatsapp_number or record.phone_number) if record else '')
    return person_name(user), email, number


def deliver(*, kind, subject, body, user=None, name='', email='', phone='', channels=CHANNELS, sent_by=None, notification_kind='community'):
    """Send on each chosen channel and keep a trace.  Never raises: a failed channel is recorded."""
    from core.models import Notification

    from .models import SentMessage

    if user is not None:
        user_name, user_email, user_phone = contact_of(user)
        name, email, phone = name or user_name, email or user_email, phone or user_phone
    phone = phone_number(phone)
    message = SentMessage(recipient=user, recipient_name=name[:200] or email, kind=kind, subject=subject[:200], body=body, sent_by=sent_by)

    if 'site' in channels:
        if user is not None:
            Notification.objects.create(user=user, kind=notification_kind, title=subject[:255], body=body)
            message.site_status = 'sent'
        else:
            message.site_status = 'missing'
    if 'email' in channels:
        if not email:
            message.email_status = 'missing'
        elif not email_configured():
            message.email_status = 'not_set'
        else:
            try:
                send_mail(subject, body, settings.DEFAULT_FROM_EMAIL, [email])
                message.email_status = 'sent'
            except Exception:  # noqa: BLE001
                logger.exception('E-mail to a member failed')
                message.email_status = 'failed'
    if 'whatsapp' in channels:
        message.whatsapp_status = send_whatsapp(phone, f'*{subject}*\n\n{body}')
        if message.whatsapp_status != 'sent':
            message.whatsapp_number = phone
    message.save()
    return message
