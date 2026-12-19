"""Dues paid by bank transfer: the member sends the receipt, the bureau confirms or refuses it."""

import datetime
import mimetypes
import re
import uuid
from decimal import Decimal

from django.conf import settings
from django.contrib.auth.models import User
from django.core.mail import send_mail
from django.db import transaction
from django.db.models import Q
from django.http import FileResponse
from django.utils import timezone
from PIL import Image, UnidentifiedImageError
from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from .currency import clean_currency, from_try, rate, symbol
from .models import BankDetails, MembershipPayment, Notification, PaymentClaim, person_name
from .views import MONTHLY_FEE, _dues, _dues_sentence, _month_start, _shift_month, get_profile, is_community_manager

RECEIPT_MAX_BYTES = 5 * 1024 * 1024
RECEIPT_TYPES = {'.jpg': 'JPEG', '.jpeg': 'JPEG', '.png': 'PNG', '.webp': 'WEBP', '.pdf': None}
MONTHS_AHEAD = 3


def _clean_iban(value):
    return re.sub(r'\s+', '', str(value or '')).upper()


def _iban_is_valid(iban):
    if not re.fullmatch(r'[A-Z]{2}\d{2}[A-Z0-9]{10,30}', iban):
        return False
    digits = ''.join(str(int(char, 36)) for char in iban[4:] + iban[:4])
    return int(digits) % 97 == 1


def _bank_data(bank):
    iban = bank.iban
    return {
        'account_holder': bank.account_holder,
        'bank_name': bank.bank_name,
        'iban': iban,
        'iban_display': ' '.join(iban[i:i + 4] for i in range(0, len(iban), 4)),
        'instructions': bank.instructions,
        'configured': bool(iban),
    }


def _notify(user, title, body):
    Notification.objects.create(user=user, kind='community', title=title, body=body)
    if user.email:
        send_mail(title, body, settings.DEFAULT_FROM_EMAIL, [user.email], fail_silently=True)


def _managers():
    return User.objects.filter(is_active=True).filter(Q(is_superuser=True) | Q(profile__role__in=['president', 'admin'])).distinct()


def _month_label(value):
    return datetime.date.fromisoformat(value).strftime('%m/%Y')


def _payable_months(user):
    """Months a member can declare: arrears, the current month and a few months ahead, minus those already sent."""
    dues = _dues(user)
    pending = {item['month'] for claim in PaymentClaim.objects.filter(user=user, status='pending') for item in claim.months}
    months = [
        {'month': item['month'].isoformat(), 'amount': item['missing'], 'status': item['status']}
        for item in dues['months'] if item['status'] in ('late', 'partial', 'current')
    ]
    current = _month_start(timezone.localdate())
    paid = {_month_start(payment.payment_month): payment.amount for payment in MembershipPayment.objects.filter(user=user, payment_month__gt=current)}
    for offset in range(1, MONTHS_AHEAD + 1):
        month = _shift_month(current, offset)
        missing = max(Decimal('0'), MONTHLY_FEE - paid.get(month, Decimal('0')))
        if missing:
            months.append({'month': month.isoformat(), 'amount': missing, 'status': 'ahead'})
    return [item for item in months if item['month'] not in pending and item['amount'] > 0]


def _claim_amount(claim):
    if claim.currency != 'TRY' and claim.paid_amount:
        return f'{claim.paid_amount:.2f} {symbol(claim.currency)} (soit {claim.amount:.0f} TL)'
    return f'{claim.amount:.0f} TL'


def _claim_data(claim):
    return {
        'id': claim.id,
        'user_id': claim.user_id,
        'member_name': claim.member_name or 'Ancien membre',
        'email': claim.user.email if claim.user else '',
        'months': claim.months,
        'amount': claim.amount,
        'currency': claim.currency,
        'symbol': symbol(claim.currency),
        'paid_amount': claim.paid_amount,
        'note': claim.note,
        'status': claim.status,
        'reason': claim.reason,
        'created_at': claim.created_at,
        'reviewed_at': claim.reviewed_at,
        'reviewed_by': claim.reviewed_by_name,
        'receipt_url': f'/api/membership/claims/{claim.id}/receipt/',
        'receipt_is_pdf': claim.receipt.name.lower().endswith('.pdf'),
    }


def _check_receipt(upload):
    """Return (extension, error). Only real images and PDFs under 5 MB are accepted."""
    if not upload:
        return None, 'Ajoutez la photo ou le PDF du reçu de virement.'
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


class BankDetailsView(APIView):
    def get(self, request):
        if not request.user.is_authenticated:
            return Response({'error': 'Non autorisé.'}, status=status.HTTP_401_UNAUTHORIZED)
        return Response(_bank_data(BankDetails.current()))

    def put(self, request):
        if not is_community_manager(request.user):
            return Response({'error': 'Seul le président ou un administrateur peut modifier le compte bancaire.'}, status=status.HTTP_403_FORBIDDEN)
        iban = _clean_iban(request.data.get('iban'))
        if iban and not _iban_is_valid(iban):
            return Response({'error': 'Cet IBAN n’est pas valide. Vérifiez les chiffres.'}, status=status.HTTP_400_BAD_REQUEST)
        bank = BankDetails.current()
        bank.iban = iban
        bank.account_holder = str(request.data.get('account_holder', '')).strip()[:150]
        bank.bank_name = str(request.data.get('bank_name', '')).strip()[:150]
        bank.instructions = str(request.data.get('instructions', '')).strip()[:2000]
        bank.save()
        return Response(_bank_data(bank))


class PaymentClaimsView(APIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    throttle_scope = 'payment_claim'

    def get_throttles(self):
        return super().get_throttles() if self.request.method == 'POST' else []

    def get(self, request):
        if not request.user.is_authenticated:
            return Response({'error': 'Non autorisé.'}, status=status.HTTP_401_UNAUTHORIZED)
        if request.query_params.get('all') and is_community_manager(request.user):
            claims = PaymentClaim.objects.select_related('user')
            wanted = request.query_params.get('status')
            if wanted in {'pending', 'confirmed', 'rejected'}:
                claims = claims.filter(status=wanted)
            return Response([_claim_data(claim) for claim in claims[:200]])
        claims = PaymentClaim.objects.filter(user=request.user)
        return Response({
            'claims': [_claim_data(claim) for claim in claims[:50]],
            'payable_months': _payable_months(request.user),
            'bank': _bank_data(BankDetails.current()),
        })

    def post(self, request):
        user = request.user
        if not user.is_authenticated:
            return Response({'error': 'Non autorisé.'}, status=status.HTTP_401_UNAUTHORIZED)
        if get_profile(user).approval_status != 'approved':
            return Response({'error': 'Votre compte doit être validé avant de payer une cotisation.'}, status=status.HTTP_403_FORBIDDEN)
        if not BankDetails.current().iban:
            return Response({'error': 'Le compte bancaire de l’association n’est pas encore renseigné.'}, status=status.HTTP_400_BAD_REQUEST)

        raw = request.data.getlist('months') if hasattr(request.data, 'getlist') else request.data.get('months', [])
        if isinstance(raw, str):
            raw = [raw]
        wanted = {part.strip() for value in raw for part in str(value).split(',') if part.strip()}
        payable = {item['month']: item['amount'] for item in _payable_months(user)}
        if not wanted or len(wanted) > 24 or not wanted <= payable.keys():
            return Response({'error': 'Choisissez des mois à payer parmi ceux proposés.'}, status=status.HTTP_400_BAD_REQUEST)

        extension, error = _check_receipt(request.FILES.get('receipt'))
        if error:
            return Response({'error': error}, status=status.HTTP_400_BAD_REQUEST)
        receipt = request.FILES['receipt']
        receipt.name = f'{uuid.uuid4().hex}{extension}'

        currency = clean_currency(request.data.get('currency'))
        day_rate = rate(currency)
        if day_rate is None:
            return Response({'error': 'Le taux de change n’est pas encore connu. Réessayez dans un instant.'}, status=status.HTTP_400_BAD_REQUEST)
        total = sum((payable[month] for month in wanted), Decimal('0'))
        foreign = currency != 'TRY'
        months = [{'month': month, 'amount': str(payable[month])} for month in sorted(wanted)]
        claim = PaymentClaim.objects.create(
            user=user,
            months=months,
            amount=total,
            currency=currency,
            paid_amount=from_try(total, currency) if foreign else None,
            exchange_rate=day_rate if foreign else None,
            receipt=receipt,
            note=str(request.data.get('note', '')).strip()[:255],
        )
        labels = ', '.join(_month_label(item['month']) for item in months)
        for manager in _managers():
            Notification.objects.create(
                user=manager, kind='community', title='Paiement à confirmer',
                body=f'{claim.member_name} a envoyé un reçu de virement de {_claim_amount(claim)} ({labels}).',
            )
        return Response(_claim_data(claim), status=status.HTTP_201_CREATED)


class PaymentClaimReviewView(APIView):
    def post(self, request, claim_id):
        if not is_community_manager(request.user):
            return Response({'error': 'Seul le président ou un administrateur peut confirmer un paiement.'}, status=status.HTTP_403_FORBIDDEN)
        action = request.data.get('action')
        reason = str(request.data.get('reason', '')).strip()[:255]
        if action not in ('confirm', 'reject'):
            return Response({'error': 'Action inconnue.'}, status=status.HTTP_400_BAD_REQUEST)
        if action == 'reject' and not reason:
            return Response({'error': 'Indiquez au membre pourquoi le paiement est refusé.'}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            claim = PaymentClaim.objects.select_for_update().filter(id=claim_id).first()
            if not claim:
                return Response({'error': 'Demande introuvable.'}, status=status.HTTP_404_NOT_FOUND)
            if claim.status != 'pending':
                return Response({'error': 'Cette demande a déjà été traitée.'}, status=status.HTTP_409_CONFLICT)
            if action == 'confirm' and claim.user:
                for item in claim.months:
                    month = datetime.date.fromisoformat(item['month'])
                    part = Decimal(item['amount'])
                    paid = (part / claim.exchange_rate).quantize(Decimal('0.01')) if claim.currency != 'TRY' and claim.exchange_rate else None
                    payment, created = MembershipPayment.objects.select_for_update().get_or_create(
                        user=claim.user, payment_month=month,
                        defaults={
                            'amount': part, 'currency': claim.currency, 'paid_amount': paid, 'exchange_rate': claim.exchange_rate,
                            'note': f'Virement (reçu n°{claim.id})', 'recorded_by': request.user,
                        },
                    )
                    if not created:
                        payment.amount += part
                        if payment.currency == claim.currency and paid is not None and payment.paid_amount is not None:
                            payment.paid_amount += paid
                        elif payment.currency != claim.currency:
                            # Two currencies for one month: it is kept in TL only.
                            payment.currency, payment.paid_amount, payment.exchange_rate = 'TRY', None, None
                        payment.note = (f'{payment.note} + virement (reçu n°{claim.id})').strip(' +')[:255]
                        payment.save(update_fields=['amount', 'currency', 'paid_amount', 'exchange_rate', 'note'])
            claim.status = 'confirmed' if action == 'confirm' else 'rejected'
            claim.reason = reason if action == 'reject' else ''
            claim.reviewed_at = timezone.now()
            claim.reviewed_by = request.user
            claim.reviewed_by_name = person_name(request.user)
            claim.save()

        if claim.user:
            labels = ', '.join(_month_label(item['month']) for item in claim.months)
            if action == 'confirm':
                _notify(claim.user, 'Paiement confirmé', f'Votre virement de {_claim_amount(claim)} ({labels}) a été confirmé par le bureau. {_dues_sentence(_dues(claim.user))}')
            else:
                _notify(claim.user, 'Paiement refusé', f'Votre reçu de {_claim_amount(claim)} ({labels}) n’a pas été accepté : {reason}. Vous pouvez envoyer une nouvelle demande.')
        return Response(_claim_data(claim))


class PaymentClaimReceiptView(APIView):
    def get(self, request, claim_id):
        if not request.user.is_authenticated:
            return Response({'error': 'Non autorisé.'}, status=status.HTTP_401_UNAUTHORIZED)
        claim = PaymentClaim.objects.filter(id=claim_id).first()
        if not claim or not (claim.user_id == request.user.id or is_community_manager(request.user)):
            return Response({'error': 'Reçu introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        try:
            file = claim.receipt.open('rb')
        except (FileNotFoundError, ValueError):
            return Response({'error': 'Reçu introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        content_type = mimetypes.guess_type(claim.receipt.name)[0] or 'application/octet-stream'
        response = FileResponse(file, content_type=content_type)
        response['Content-Disposition'] = f'inline; filename="recu-{claim.id}{claim.receipt.name[claim.receipt.name.rfind("."):]}"'
        response['X-Content-Type-Options'] = 'nosniff'
        if not claim.receipt.name.lower().endswith('.pdf'):
            response['Content-Security-Policy'] = "default-src 'none'; img-src 'self'"
        response['Cache-Control'] = 'private, no-store'
        return response
