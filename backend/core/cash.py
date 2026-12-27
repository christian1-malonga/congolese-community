"""The cash box (money held before the site, outflows, other income), the financial report for members,
and two presidency tools (test e-mail, event reminders)."""

import datetime
import mimetypes
import uuid
from decimal import Decimal

from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction
from django.db.models import Sum
from django.http import FileResponse
from django.utils import timezone
from PIL import Image, UnidentifiedImageError
from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from content.views import ApprovedMemberPermission

from .currency import CURRENCIES, FOREIGN, clean_currency, parse_amount, rate, rates_data, symbol, update_rates
from .models import CashEntry, ExchangeRate, MembershipPayment
from .views import is_community_manager

MONTH_NAMES = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
RECEIPT_MAX_BYTES = 5 * 1024 * 1024
RECEIPT_TYPES = {'.jpg': 'JPEG', '.jpeg': 'JPEG', '.png': 'PNG', '.webp': 'WEBP', '.pdf': None}


def _check_receipt(upload):
    """Return (extension, error). Only real images and PDFs under 5 MB are accepted."""
    if upload.size > RECEIPT_MAX_BYTES:
        return None, 'Le reçu est trop lourd (5 Mo au maximum).'
    extension = ('.' + upload.name.rsplit('.', 1)[-1].lower()) if '.' in upload.name else ''
    if extension not in RECEIPT_TYPES:
        return None, 'Envoyez le reçu en photo (JPG, PNG, WEBP) ou en PDF.'
    upload.seek(0)
    if extension == '.pdf':
        valid = upload.read(5) == b'%PDF-'
    else:
        try:
            with Image.open(upload) as image:
                valid = image.format == RECEIPT_TYPES[extension] or (RECEIPT_TYPES[extension] == 'JPEG' and image.format == 'MPO')
                image.verify()
        except (UnidentifiedImageError, OSError, SyntaxError, ValueError):
            valid = False
    upload.seek(0)
    if not valid:
        return None, 'Ce fichier n’est pas une image ou un PDF valide.'
    return extension, None


def _forbidden():
    return Response({'error': 'Permissions insuffisantes.'}, status=status.HTTP_403_FORBIDDEN)


OPENING = 'opening'  # The money the association already held when the site started.


def _entry_data(entry):
    return {
        'id': entry.id, 'direction': entry.direction, 'direction_label': entry.get_direction_display(),
        'category': entry.category, 'category_label': entry.get_category_display(), 'label': entry.label,
        'amount': entry.amount, 'currency': entry.currency, 'symbol': symbol(entry.currency),
        'amount_try': (entry.amount * entry.exchange_rate).quantize(Decimal('0.01')), 'date': entry.date, 'note': entry.note, 'has_receipt': bool(entry.receipt),
        'receipt_url': f'/api/membership/cash/{entry.id}/receipt/' if entry.receipt else None,
        'recorded_by': entry.recorded_by_name,
    }


def _year(request):
    try:
        return int(request.query_params.get('year') or timezone.localdate().year)
    except ValueError:
        return timezone.localdate().year


class CashEntriesView(APIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        if not is_community_manager(request.user):
            return _forbidden()
        entries = CashEntry.objects.exclude(category=OPENING).filter(date__year=_year(request))
        return Response([_entry_data(entry) for entry in entries])

    def post(self, request):
        if not is_community_manager(request.user):
            return _forbidden()
        data = request.data
        direction = str(data.get('direction') or 'out')
        category = str(data.get('category') or 'other')
        label = str(data.get('label') or '').strip()[:200]
        note = str(data.get('note') or '').strip()[:255]
        if direction not in dict(CashEntry.DIRECTION_CHOICES) or category not in dict(CashEntry.CATEGORY_CHOICES) or category == OPENING:
            return Response({'error': 'Choisissez le type et la catégorie.'}, status=status.HTTP_400_BAD_REQUEST)
        if len(label) < 3:
            return Response({'error': 'Écrivez à quoi correspond ce mouvement.'}, status=status.HTTP_400_BAD_REQUEST)
        amount = parse_amount(data.get('amount'))
        if amount is None:
            return Response({'error': 'Le montant doit être un nombre positif.'}, status=status.HTTP_400_BAD_REQUEST)
        currency = clean_currency(data.get('currency'))
        day_rate = rate(currency)
        if day_rate is None:
            return Response({'error': 'Le taux de change n’est pas encore connu. Réessayez dans un instant.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            date = datetime.date.fromisoformat(str(data.get('date') or ''))
        except ValueError:
            return Response({'error': 'Choisissez la date.'}, status=status.HTTP_400_BAD_REQUEST)
        if date > timezone.localdate():
            return Response({'error': 'La date ne peut pas être dans le futur.'}, status=status.HTTP_400_BAD_REQUEST)
        receipt = request.FILES.get('receipt')
        if receipt:
            extension, problem = _check_receipt(receipt)
            if problem:
                return Response({'error': problem}, status=status.HTTP_400_BAD_REQUEST)
            receipt.name = f'{uuid.uuid4().hex}{extension}'
        entry = CashEntry.objects.create(
            direction=direction, category=category, label=label, amount=amount, currency=currency, exchange_rate=day_rate, date=date, note=note,
            receipt=receipt or '', recorded_by=request.user,
        )
        return Response(_entry_data(entry), status=status.HTTP_201_CREATED)


class CashEntryDetailView(APIView):
    def delete(self, request, entry_id):
        if not is_community_manager(request.user):
            return _forbidden()
        entry = CashEntry.objects.filter(pk=entry_id).first()
        if not entry:
            return Response({'error': 'Mouvement introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        if entry.receipt:
            entry.receipt.delete(save=False)
        entry.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class CashReceiptView(APIView):
    def get(self, request, entry_id):
        if not request.user.is_authenticated:
            return Response({'error': 'Non autorisé.'}, status=status.HTTP_401_UNAUTHORIZED)
        entry = CashEntry.objects.filter(pk=entry_id).first()
        if not entry or not entry.receipt or not is_community_manager(request.user):
            return Response({'error': 'Justificatif introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        try:
            file = entry.receipt.open('rb')
        except (FileNotFoundError, ValueError):
            return Response({'error': 'Justificatif introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        name = entry.receipt.name
        response = FileResponse(file, content_type=mimetypes.guess_type(name)[0] or 'application/octet-stream')
        response['Content-Disposition'] = f'inline; filename="justificatif-{entry.id}{name[name.rfind("."):]}"'
        response['X-Content-Type-Options'] = 'nosniff'
        if not name.lower().endswith('.pdf'):
            response['Content-Security-Policy'] = "default-src 'none'; img-src 'self'"
        response['Cache-Control'] = 'private, no-store'
        return response


def _try(entry):
    return entry.amount * entry.exchange_rate


def cash_totals():
    """What the cash box really holds, in TL, and the part that was there before the site."""
    zero = Decimal('0')
    entries = list(CashEntry.objects.only('direction', 'category', 'amount', 'exchange_rate'))
    dues = MembershipPayment.objects.aggregate(total=Sum('amount'))['total'] or zero
    moved = sum((_try(entry) if entry.direction == 'in' else -_try(entry) for entry in entries), zero)
    opening = sum((_try(entry) for entry in entries if entry.category == OPENING), zero)
    return {'balance': (dues + moved).quantize(Decimal('0.01')), 'opening': opening.quantize(Decimal('0.01'))}


class OpeningFundView(APIView):
    """Dues collected before the site, when no names were written down: one amount for each currency, without any name.
    It counts in the balance of the cash box, never in the income of a month nor in a member's account."""

    def _data(self):
        rows = {row.currency: row for row in CashEntry.objects.filter(category=OPENING)}
        first = next(iter(rows.values()), None)
        return {
            'amounts': [
                {'currency': code, 'symbol': symbol(code), 'amount': rows[code].amount, 'amount_try': _try(rows[code]).quantize(Decimal('0.01'))}
                for code in CURRENCIES if code in rows
            ],
            'date': first.date if first else None,
            'note': first.note if first else '',
            'recorded_by': first.recorded_by_name if first else '',
        }

    def get(self, request):
        return Response(self._data()) if is_community_manager(request.user) else _forbidden()

    def put(self, request):
        if not is_community_manager(request.user):
            return _forbidden()
        raw = request.data.get('amounts')
        if not isinstance(raw, dict):
            return Response({'error': 'Écrivez au moins un montant.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            date = datetime.date.fromisoformat(str(request.data.get('date') or timezone.localdate()))
        except ValueError:
            return Response({'error': 'Choisissez la date.'}, status=status.HTTP_400_BAD_REQUEST)
        if date > timezone.localdate():
            return Response({'error': 'La date ne peut pas être dans le futur.'}, status=status.HTTP_400_BAD_REQUEST)
        with transaction.atomic():
            before = {row.currency: row for row in CashEntry.objects.select_for_update().filter(category=OPENING)}
            rows = []
            for code in CURRENCIES:
                value = str(raw.get(code) or '').strip()
                if value in ('', '0'):
                    continue
                amount = parse_amount(value)
                if amount is None:
                    return Response({'error': f'Le montant en {symbol(code)} doit être un nombre positif.'}, status=status.HTTP_400_BAD_REQUEST)
                # An amount left as it was keeps the rate of the day it was counted.
                same = code in before and before[code].amount == amount
                day_rate = before[code].exchange_rate if same else rate(code)
                if day_rate is None:
                    return Response({'error': 'Le taux de change n’est pas encore connu. Réessayez dans un instant.'}, status=status.HTTP_400_BAD_REQUEST)
                rows.append(CashEntry(
                    direction='in', category=OPENING, label='Cotisations reçues avant le site', amount=amount, currency=code, exchange_rate=day_rate,
                    date=date, note=str(request.data.get('note') or '').strip()[:255], recorded_by=request.user,
                ))
            CashEntry.objects.filter(category=OPENING).delete()
            for row in rows:
                row.save()
        return Response(self._data())


def balances_by_currency():
    """The money really held in each currency: dues paid in it, other income, minus spending."""
    zero = Decimal('0')
    held = {code: zero for code in CURRENCIES}
    for payment in MembershipPayment.objects.only('amount', 'currency', 'paid_amount'):
        held[payment.currency] += payment.paid_amount if payment.currency != 'TRY' and payment.paid_amount else payment.amount
    for entry in CashEntry.objects.only('direction', 'amount', 'currency'):
        held[entry.currency] += entry.amount if entry.direction == 'in' else -entry.amount
    return [{'currency': code, 'symbol': symbol(code), 'amount': held[code]} for code in CURRENCIES if held[code] or code == 'TRY']


class FinancialReportView(APIView):
    """What came in and went out, month by month.  No member names: only totals and the bureau's spending.
    Totals are in TL (each amount at the rate of its day); the balance is also given currency by currency."""
    permission_classes = [ApprovedMemberPermission]

    def get(self, request):
        year = _year(request)
        zero = Decimal('0')
        dues = MembershipPayment.objects.filter(payment_date__year=year)
        movements = CashEntry.objects.exclude(category=OPENING)
        entries = list(movements.filter(date__year=year))
        months = []
        for number in range(1, 13):
            months.append({
                'month': f'{year}-{number:02d}-01',
                'label': MONTH_NAMES[number - 1],
                'dues': sum((p.amount for p in dues if p.payment_date.month == number), zero),
                'other_income': sum((_try(e) for e in entries if e.direction == 'in' and e.date.month == number), zero),
                'expenses': sum((_try(e) for e in entries if e.direction == 'out' and e.date.month == number), zero),
            })
        by_category = {}
        for entry in entries:
            if entry.direction == 'out':
                by_category[entry.get_category_display()] = by_category.get(entry.get_category_display(), zero) + _try(entry)
        years = sorted({d.year for d in MembershipPayment.objects.dates('payment_date', 'year')} | {d.year for d in movements.dates('date', 'year')} | {timezone.localdate().year}, reverse=True)
        return Response({
            'currency': 'TL',
            'year': year,
            'years': years,
            'dues': sum((m['dues'] for m in months), zero),
            'other_income': sum((m['other_income'] for m in months), zero),
            'expenses': sum((m['expenses'] for m in months), zero),
            **cash_totals(),
            'balances': balances_by_currency(),
            'months': months,
            'expenses_by_category': [{'category': key, 'amount': value.quantize(Decimal('0.01'))} for key, value in sorted(by_category.items(), key=lambda item: -item[1])],
            'entries': [
                {key: value for key, value in _entry_data(entry).items() if key not in {'receipt_url', 'recorded_by', 'note'}}
                for entry in entries
            ],
        })


class ExchangeRatesView(APIView):
    """GET: the day's rates (for every signed-in member).  PUT (bureau): fix a rate by hand, or give it back to the automatic update."""

    def get(self, request):
        if not request.user.is_authenticated:
            return Response({'error': 'Non autorisé.'}, status=status.HTTP_401_UNAUTHORIZED)
        if ExchangeRate.objects.count() < len(FOREIGN):
            try:
                update_rates()
            except Exception:  # noqa: BLE001 - no internet: the bureau can type the rates
                pass
        return Response(rates_data())

    def put(self, request):
        if not is_community_manager(request.user):
            return _forbidden()
        currency = clean_currency(request.data.get('currency'), default='')
        if currency not in FOREIGN:
            return Response({'error': 'Choisissez le dollar, l’euro ou la livre.'}, status=status.HTTP_400_BAD_REQUEST)
        if request.data.get('auto'):
            ExchangeRate.objects.filter(currency=currency).update(is_manual=False)
            try:
                update_rates()
            except Exception:  # noqa: BLE001
                return Response({'error': 'Le taux automatique n’a pas pu être chargé (pas d’internet ?).'}, status=status.HTTP_502_BAD_GATEWAY)
            return Response(rates_data())
        value = parse_amount(request.data.get('rate'))
        if value is None:
            return Response({'error': 'Écrivez combien de TL vaut 1 unité, par exemple 51,40.'}, status=status.HTTP_400_BAD_REQUEST)
        ExchangeRate.objects.update_or_create(currency=currency, defaults={'rate': value, 'is_manual': True, 'rate_date': timezone.localdate()})
        return Response(rates_data())


class EmailTestView(APIView):
    """Lets the bureau check that the site can send e-mails, without showing any secret."""

    def get(self, request):
        if not is_community_manager(request.user):
            return _forbidden()
        return Response({'configured': bool(settings.EMAIL_HOST_USER and settings.EMAIL_HOST_PASSWORD), 'sender': settings.DEFAULT_FROM_EMAIL, 'recipient': request.user.email})

    def post(self, request):
        if not is_community_manager(request.user):
            return _forbidden()
        if not (settings.EMAIL_HOST_USER and settings.EMAIL_HOST_PASSWORD):
            return Response({'error': 'L’e-mail du site n’est pas encore réglé (fichier backend/.env).'}, status=status.HTTP_400_BAD_REQUEST)
        if not request.user.email:
            return Response({'error': 'Votre compte n’a pas d’adresse e-mail.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            send_mail('Test de l’e-mail du site NEUCA', 'Bonne nouvelle : le site de la NEUCA peut envoyer des e-mails.', settings.DEFAULT_FROM_EMAIL, [request.user.email])
        except Exception as error:  # noqa: BLE001 - the reason is shown to the bureau
            return Response({'error': f'L’envoi a échoué : {error.__class__.__name__}. Vérifiez l’adresse et le mot de passe d’application.'}, status=status.HTTP_502_BAD_GATEWAY)
        return Response({'sent_to': request.user.email})


class EventRemindersView(APIView):
    """Tomorrow's event reminders wait for the bureau: send them, or refuse them."""

    def get(self, request):
        if not is_community_manager(request.user):
            return _forbidden()
        from content.reminders import due_registrations
        events = {}
        for registration in due_registrations():
            event = registration.event
            item = events.setdefault(event.id, {'id': event.id, 'title': event.title, 'date': event.date, 'time': event.time or '', 'count': 0})
            item['count'] += 1
        items = sorted(events.values(), key=lambda item: item['title'].lower())
        return Response({'count': sum(item['count'] for item in items), 'events': items})

    def post(self, request):
        if not is_community_manager(request.user):
            return _forbidden()
        from content.models import Event
        from content.reminders import due_registrations, send_event_reminders
        try:
            event = Event.objects.get(pk=int(request.data.get('event')))
        except (TypeError, ValueError, Event.DoesNotExist):
            return Response({'error': 'Événement introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        if not due_registrations(event_id=event.id):
            return Response({'error': 'Ce rappel a déjà été traité.'}, status=status.HTTP_409_CONFLICT)
        if request.data.get('action') == 'refuse':
            event.reminder_refused = True
            event.save(update_fields=['reminder_refused'])
            return Response({'sent': 0, 'refused': True})
        return Response({'sent': send_event_reminders(event_id=event.id, sent_by=request.user)})
