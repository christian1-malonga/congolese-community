import datetime
import logging
import re
from decimal import Decimal

from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.contrib.auth.tokens import default_token_generator
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import send_mail
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.conf import settings
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView
try:
    from google.auth.transport import requests as google_requests
    from google.oauth2 import id_token
except ImportError:  # Optional until Google OAuth is enabled in the local environment.
    google_requests = None
    id_token = None

from django.contrib.sessions.models import Session
from census.models import CensusData
from census.passport import check_passport, passport_response
from census.serializers import CensusDataSerializer
from content.models import Alumni, Mandate, Member
from content.serializers import AlumniSerializer, MandateSerializer
from .models import MembershipPayment, Notification, UserProfile, person_name

logger = logging.getLogger(__name__)


def get_profile(user):
    profile, _ = UserProfile.objects.get_or_create(user=user)
    if user.is_superuser and profile.role != 'admin':
        profile.role = 'admin'
        profile.approval_status = 'approved'
        profile.save(update_fields=['role', 'approval_status', 'updated_at'])
    return profile

def is_community_manager(user):
    if not user or not user.is_authenticated:
        return False
    return user.is_superuser or get_profile(user).role in {'president', 'admin'}


def community_managers():
    """The active accounts of the bureau: the president and the administrators."""
    return User.objects.filter(is_active=True).filter(Q(is_superuser=True) | Q(profile__role__in=['president', 'admin'])).distinct()


def is_system_admin(user):
    return bool(user and user.is_authenticated and (user.is_superuser or get_profile(user).role == 'admin'))


def get_user_profile_data(user):
    profile = get_profile(user)
    if not profile.census_record_id:
        # Forms sent while signed in used to stay unattached to the account.
        record = CensusData.objects.filter(user=user).first()
        if record:
            profile.census_record = record
            profile.save(update_fields=['census_record', 'updated_at'])
    census_data = CensusDataSerializer(profile.census_record).data if profile.census_record else None
    return {
        'id': user.id,
        'username': user.username,
        'email': user.email,
        'role': profile.role,
        'approval_status': profile.approval_status,
        'is_superuser': user.is_superuser,
        'census_record': census_data,
    }


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        email_value = request.data.get('email', '')
        password_value = request.data.get('password', '')
        email = email_value.strip().lower() if isinstance(email_value, str) else ''
        password = password_value if isinstance(password_value, str) else ''
        census_id = request.data.get('census_id')

        if not email or not password:
            return Response({'error': 'Email et mot de passe sont requis.'}, status=status.HTTP_400_BAD_REQUEST)
        if len(password) < 12 or len(password) > 256:
            return Response({'error': 'Le mot de passe doit contenir entre 12 et 256 caractères.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            validate_password(password)
        except DjangoValidationError as exc:
            return Response({'error': exc.messages[0] if exc.messages else 'Choisissez un mot de passe plus fort.'}, status=status.HTTP_400_BAD_REQUEST)
        if User.objects.filter(Q(username__iexact=email) | Q(email__iexact=email)).exists():
            return Response({'error': 'Un compte avec cet email existe déjà.'}, status=status.HTTP_400_BAD_REQUEST)

        census_queryset = CensusData.objects.filter(email__iexact=email)
        census_record = census_queryset.filter(id=census_id).first() if census_id else census_queryset.first()
        if not census_record:
            return Response({'error': "Vous devez d'abord effectuer votre recensement avec le même email avant de créer un compte."}, status=status.HTTP_400_BAD_REQUEST)
        if census_record.user_id:
            return Response({'error': 'Ce recensement est déjà rattaché à un compte.'}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.create_user(username=email, email=email, password=password)
        profile = get_profile(user)
        is_designated_president = bool(census_record.president_designated_at)
        profile.role = 'president' if is_designated_president else 'user'
        profile.approval_status = 'approved' if is_designated_president else 'pending'
        profile.census_record = census_record
        profile.save(update_fields=['role', 'approval_status', 'census_record', 'updated_at'])
        census_record.user = user
        census_record.save(update_fields=['user'])

        Notification.objects.create(
            user=user,
            kind='account',
            title='Accès présidentiel activé' if is_designated_president else 'Compte en attente d’approbation',
            body=(
                "Votre compte présidentiel est prêt. Vous pouvez accéder à l’espace de gestion."
                if is_designated_president else
                "Votre compte a été créé. Le président doit approuver votre accès au portail."
            ),
        )
        if not is_designated_president:
            for manager in UserProfile.objects.filter(role__in=['president', 'admin']).select_related('user'):
                Notification.objects.create(
                    user=manager.user,
                    kind='account',
                    title='Nouveau compte à approuver',
                    body=f'{email} a terminé son recensement et attend une approbation pour accéder au portail.',
                )
        return Response({
            'message': (
                'Compte président créé avec succès. Vous pouvez accéder à votre espace de gestion.'
                if is_designated_president else
                'Compte créé avec succès. Il est en attente d’approbation par le président.'
            ),
            'user': get_user_profile_data(user),
        }, status=status.HTTP_201_CREATED)


class PasswordResetRequestView(APIView):
    """Send a link to choose a new password.  The answer never says whether the email exists."""
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'password_reset'

    def post(self, request):
        value = request.data.get('email', '')
        email = value.strip().lower() if isinstance(value, str) else ''
        if not email:
            return Response({'error': 'Indiquez votre adresse email.'}, status=status.HTTP_400_BAD_REQUEST)
        for user in User.objects.filter(email__iexact=email, is_active=True):
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            link = f'{settings.FRONTEND_URL}/reinitialiser-mot-de-passe/{uid}/{token}'
            try:
                send_mail(
                    'NEUCA : choisir un nouveau mot de passe',
                    (
                        'Bonjour,\n\n'
                        'Une demande de nouveau mot de passe a été faite pour votre compte NEUCA.\n'
                        f'Pour choisir votre nouveau mot de passe, ouvrez ce lien (valable 3 jours) :\n{link}\n\n'
                        'Si vous n’avez rien demandé, ignorez simplement cet email : votre mot de passe ne change pas.\n\n'
                        'La Communauté Congolaise NEUCA'
                    ),
                    settings.DEFAULT_FROM_EMAIL,
                    [user.email],
                )
            except Exception:  # noqa: BLE001 - the answer stays the same, the error is logged
                logger.exception('Password reset email could not be sent')
        return Response({'message': 'Si un compte existe avec cette adresse, un email avec un lien vient d’être envoyé.'})


class PasswordResetConfirmView(APIView):
    """Set the new password chosen from the link of the email."""
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'password_reset'

    def post(self, request):
        uid, token, password = (request.data.get(key, '') for key in ('uid', 'token', 'password'))
        if not all(isinstance(v, str) and v for v in (uid, token, password)):
            return Response({'error': 'Lien ou mot de passe manquant.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            user = User.objects.get(pk=force_str(urlsafe_base64_decode(uid)), is_active=True)
        except (User.DoesNotExist, ValueError, TypeError, OverflowError):
            user = None
        if user is None or not default_token_generator.check_token(user, token):
            return Response({'error': 'Ce lien n’est plus valable. Demandez-en un nouveau.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            validate_password(password, user)
        except DjangoValidationError as error:
            return Response({'error': ' '.join(error.messages)}, status=status.HTTP_400_BAD_REQUEST)
        user.set_password(password)
        user.save(update_fields=['password'])
        _end_sessions([user])
        return Response({'message': 'Votre mot de passe a été changé. Vous pouvez vous connecter.'})


class CsrfTokenView(APIView):
    permission_classes = [permissions.AllowAny]

    @method_decorator(ensure_csrf_cookie)
    def get(self, request):
        return Response({'detail': 'CSRF cookie ready.'})


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        email_value = request.data.get('email', '')
        password_value = request.data.get('password', '')
        email = email_value.strip().lower() if isinstance(email_value, str) else ''
        password = password_value if isinstance(password_value, str) else ''
        if not email or not password:
            return Response({'error': 'Identifiants requis.'}, status=status.HTTP_400_BAD_REQUEST)

        user = authenticate(request, username=email, password=password)
        if not user:
            existing_user = User.objects.filter(email__iexact=email).first()
            if existing_user:
                user = authenticate(request, username=existing_user.username, password=password)
        if not user:
            return Response({'error': 'Email ou mot de passe incorrect.'}, status=status.HTTP_401_UNAUTHORIZED)

        profile = get_profile(user)
        if not user.is_superuser and profile.approval_status != 'approved':
            message = (
                'Votre compte est en attente d’approbation par le président.'
                if profile.approval_status == 'pending'
                else 'Votre demande de compte n’a pas été approuvée.'
            )
            return Response({'error': message, 'approval_status': profile.approval_status}, status=status.HTTP_403_FORBIDDEN)

        login(request, user)
        return Response({'message': 'Connexion réussie.', 'user': get_user_profile_data(user)})


class GoogleAuthView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        credential = request.data.get('credential', '')
        if not credential:
            return Response({'error': 'Jeton Google manquant.'}, status=status.HTTP_400_BAD_REQUEST)
        if not settings.GOOGLE_CLIENT_ID:
            return Response({'error': 'La connexion Google n’est pas configurée par l’administrateur.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        if id_token is None or google_requests is None:
            return Response({'error': 'La dépendance Google OAuth manque dans l’environnement backend. Installez google-auth.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        try:
            google_user = id_token.verify_oauth2_token(
                credential,
                google_requests.Request(),
                settings.GOOGLE_CLIENT_ID,
            )
        except Exception:
            return Response({'error': 'La vérification du compte Google a échoué.'}, status=status.HTTP_401_UNAUTHORIZED)

        email = (google_user.get('email') or '').strip().lower()
        if not email or not google_user.get('email_verified', False):
            return Response({'error': 'Votre adresse Google doit être vérifiée.'}, status=status.HTTP_401_UNAUTHORIZED)

        user = User.objects.filter(Q(email__iexact=email) | Q(username__iexact=email)).first()
        created = user is None
        if created:
            census_record = CensusData.objects.filter(email__iexact=email).first()
            if not census_record:
                return Response({'error': "Effectuez d’abord le recensement avec cette même adresse Google."}, status=status.HTTP_400_BAD_REQUEST)
            if census_record.user_id:
                return Response({'error': 'Ce recensement est déjà rattaché à un compte.'}, status=status.HTTP_400_BAD_REQUEST)
            user = User.objects.create_user(username=email, email=email)
            user.set_unusable_password()
            user.save(update_fields=['password'])
            profile = get_profile(user)
            is_designated_president = bool(census_record.president_designated_at)
            profile.role = 'president' if is_designated_president else 'user'
            profile.approval_status = 'approved' if is_designated_president else 'pending'
            profile.census_record = census_record
            profile.save(update_fields=['role', 'approval_status', 'census_record', 'updated_at'])
            census_record.user = user
            census_record.save(update_fields=['user'])
            Notification.objects.create(
                user=user,
                kind='account',
                title='Accès présidentiel activé' if is_designated_president else 'Compte en attente d’approbation',
                body='Votre compte Google est rattaché à votre recensement.' if is_designated_president else 'Votre compte Google est créé. Le président doit approuver votre accès au portail.',
            )
            if not is_designated_president:
                for manager in UserProfile.objects.filter(role__in=['president', 'admin']).select_related('user'):
                    Notification.objects.create(
                        user=manager.user,
                        kind='account',
                        title='Nouveau compte Google à approuver',
                        body=f'{email} a créé son compte Google et attend une approbation.',
                    )

        profile = get_profile(user)
        if not user.is_superuser and profile.approval_status != 'approved':
            return Response({'error': 'Compte créé. Il est en attente d’approbation par le président.', 'approval_status': profile.approval_status}, status=status.HTTP_403_FORBIDDEN)

        login(request, user)
        return Response({'message': 'Connexion Google réussie.', 'created': created, 'user': get_user_profile_data(user)})


class LogoutView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        logout(request)
        return Response({'message': 'Déconnexion réussie.'})


class MeView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        if not request.user.is_authenticated:
            return Response({'authenticated': False, 'user': None})
        return Response({'authenticated': True, 'user': get_user_profile_data(request.user)})


class NotificationListView(APIView):
    def get(self, request):
        if not request.user.is_authenticated:
            return Response({'error': 'Non autorisé.'}, status=status.HTTP_401_UNAUTHORIZED)
        items = Notification.objects.filter(user=request.user)[:50]
        return Response([
            {'id': item.id, 'kind': item.kind, 'title': item.title, 'body': item.body, 'is_read': item.is_read, 'created_at': item.created_at}
            for item in items
        ])

    def post(self, request):
        """Mark every notification of the signed-in user as read."""
        if not request.user.is_authenticated:
            return Response({'error': 'Non autorisé.'}, status=status.HTTP_401_UNAUTHORIZED)
        Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({'message': 'Notifications lues.'})

    def delete(self, request):
        """Delete all the notifications of the signed-in user."""
        if not request.user.is_authenticated:
            return Response({'error': 'Non autorisé.'}, status=status.HTTP_401_UNAUTHORIZED)
        Notification.objects.filter(user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class NotificationDetailView(APIView):
    """PATCH: mark one notification as read.  DELETE: remove it.  Only the owner can."""

    def _mine(self, request, pk):
        if not request.user.is_authenticated:
            return None
        return Notification.objects.filter(user=request.user, pk=pk).first()

    def patch(self, request, pk):
        item = self._mine(request, pk)
        if not item:
            return Response({'error': 'Notification introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        item.is_read = True
        item.save(update_fields=['is_read'])
        return Response({'id': item.id, 'is_read': True})

    def delete(self, request, pk):
        item = self._mine(request, pk)
        if not item:
            return Response({'error': 'Notification introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        item.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


MONTHLY_FEE = 200
ALERT_AFTER_MONTHS = 3


def _month_start(value):
    return value.replace(day=1)


def _parse_month(value):
    """Accepts YYYY-MM or YYYY-MM-DD; returns the first day of that month or None."""
    try:
        month = _month_start(datetime.date.fromisoformat(f'{value}-01' if len(value) == 7 else value))
    except (TypeError, ValueError):
        return None
    today = timezone.localdate()
    return month if today.year - 10 <= month.year <= today.year + 2 else None


def _shift_month(month, offset):
    index = month.year * 12 + month.month - 1 + offset
    return datetime.date(index // 12, index % 12 + 1, 1)


def _dues(user, profile=None):
    """Dues of one account, counted from the month the member started contributing.

    The current month is payable but never counts as arrears, so a new member starts up to date.
    """
    profile = profile or get_profile(user)
    current = _month_start(timezone.localdate())
    start = _month_start(profile.dues_start_date or timezone.localtime(profile.created_at).date())
    payments = list(MembershipPayment.objects.filter(user=user))
    paid = {_month_start(payment.payment_month): payment.amount for payment in payments}

    months = []
    debt = Decimal('0')
    late_months = 0
    month = min(start, _shift_month(current, -11))
    while month <= current:
        missing = max(Decimal('0'), MONTHLY_FEE - paid.get(month, Decimal('0')))
        if missing == 0:
            state = 'paid'
        elif month < start:
            state = 'not_due'
        elif month == current:
            state = 'current'
        else:
            state = 'partial' if month in paid else 'late'
            debt += missing
            late_months += 1
        months.append({'month': month, 'status': state, 'missing': missing if state != 'not_due' else 0})
        month = _shift_month(month, 1)

    consecutive_unpaid = 0
    if current not in paid:
        month = _shift_month(current, -1)
        while month >= start and month not in paid:
            consecutive_unpaid += 1
            month = _shift_month(month, -1)

    return {
        'monthly_fee': MONTHLY_FEE,
        'currency': 'TL',
        'dues_start': start,
        'months': months,
        'paid_months': sum(1 for item in months if item['status'] == 'paid'),
        'due_months': late_months,
        'paid_amount': sum((payment.amount for payment in payments), Decimal('0')),
        'debt_amount': debt,
        'up_to_date': debt == 0,
        'consecutive_unpaid_months': consecutive_unpaid,
        'alert': consecutive_unpaid >= ALERT_AFTER_MONTHS,
        'payments': [
            {'id': payment.id, 'amount': payment.amount, 'currency': payment.currency, 'paid_amount': payment.paid_amount,
             'payment_month': payment.payment_month, 'payment_date': payment.payment_date, 'note': payment.note}
            for payment in payments
        ],
    }


def _send_debt_reminder(user, profile, dues):
    from community.messaging import deliver

    body = (
        f"Bonjour {person_name(user).split(' ')[0]},\n\n"
        f"Votre cotisation NEUCA présente {dues['consecutive_unpaid_months']} mois impayés de suite "
        f"({dues['debt_amount']:.0f} TL). Merci de régulariser votre situation auprès du bureau. "
        "Le détail des mois est dans votre espace membre, rubrique « Mes cotisations ».\n\n"
        "Si vous avez déjà payé, ne tenez pas compte de ce message : le bureau l’enregistrera bientôt.\n\n"
        "Le Bureau de la NEUCA"
    )
    deliver(kind='dues', subject='Alerte cotisation impayée', body=body, user=user)
    profile.debt_reminder_sent_at = timezone.now()
    profile.save(update_fields=['debt_reminder_sent_at', 'updated_at'])


def _debt_reminder_due(profile, dues):
    return dues['alert'] and (not profile.debt_reminder_sent_at or (timezone.now() - profile.debt_reminder_sent_at).days >= 7)


def send_dues_reminders(dry_run=False):
    """Every approved member with three unpaid months in a row: one reminder a week, even if they never sign in."""
    members = User.objects.filter(is_active=True, profile__approval_status='approved').select_related('profile__census_record')
    count = 0
    for user in members:
        profile = user.profile
        dues = _dues(user, profile)
        if _debt_reminder_due(profile, dues):
            count += 1
            if not dry_run:
                _send_debt_reminder(user, profile, dues)
    return count


def _membership_summary(user):
    profile = get_profile(user)
    dues = _dues(user, profile)
    if _debt_reminder_due(profile, dues):
        _send_debt_reminder(user, profile, dues)
    return dues


def _dues_sentence(dues):
    return 'Vous êtes à jour.' if dues['up_to_date'] else f"Il reste {dues['debt_amount']:.0f} TL à régler."


class MembershipPaymentsView(APIView):
    def _manager_target(self, request):
        if not is_community_manager(request.user):
            return None, Response({'error': 'Seul le président ou un administrateur peut modifier les cotisations.'}, status=status.HTTP_403_FORBIDDEN)
        try:
            target = User.objects.filter(id=request.data.get('user_id')).first()
        except (TypeError, ValueError):
            target = None
        if not target:
            return None, Response({'error': 'Membre introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        return target, None

    def get(self, request):
        if not request.user.is_authenticated:
            return Response({'error': 'Non autorisé.'}, status=status.HTTP_401_UNAUTHORIZED)
        if is_community_manager(request.user):
            if request.query_params.get('overview'):
                return Response(self._overview())
            requested_user_id = request.query_params.get('user_id', '')
            if requested_user_id.isdigit():
                target = User.objects.filter(id=requested_user_id).first()
                if not target:
                    return Response({'error': 'Membre introuvable.'}, status=status.HTTP_404_NOT_FOUND)
                return Response(_membership_summary(target))
        return Response(_membership_summary(request.user))

    def _overview(self):
        profiles = UserProfile.objects.filter(approval_status='approved').select_related('user', 'census_record')
        accounts = []
        for profile in profiles:
            record = profile.census_record
            dues = _dues(profile.user, profile)
            accounts.append({
                'user_id': profile.user_id,
                'name': f'{record.first_name} {record.last_name}' if record else (profile.user.get_full_name() or profile.user.username),
                'email': profile.user.email,
                'debt_amount': dues['debt_amount'],
                'up_to_date': dues['up_to_date'],
                'alert': dues['alert'],
            })
        return sorted(accounts, key=lambda account: account['name'].lower())

    def post(self, request):
        """Record the total paid for one month."""
        target_user, error = self._manager_target(request)
        if error:
            return error
        month = _parse_month(request.data.get('payment_month') or '')
        from .currency import clean_currency, parse_amount, rate, symbol

        paid = parse_amount(request.data.get('amount', MONTHLY_FEE))
        currency = clean_currency(request.data.get('currency'))
        day_rate = rate(currency)
        if not month or paid is None:
            return Response({'error': 'Le mois ou le montant est invalide.'}, status=status.HTTP_400_BAD_REQUEST)
        if day_rate is None:
            return Response({'error': 'Le taux de change n’est pas encore connu. Réessayez dans un instant.'}, status=status.HTTP_400_BAD_REQUEST)
        # The months are counted in TL: a payment in $, € or £ is turned into TL at the day's rate.
        amount = (paid * day_rate).quantize(Decimal('0.01'))
        foreign = currency != 'TRY'
        payment, _ = MembershipPayment.objects.update_or_create(
            user=target_user,
            payment_month=month,
            defaults={
                'amount': amount, 'currency': currency, 'paid_amount': paid if foreign else None, 'exchange_rate': day_rate if foreign else None,
                'note': request.data.get('note', ''), 'recorded_by': request.user,
            },
        )
        dues = _dues(target_user)
        shown = f'{paid:.2f} {symbol(currency)} (soit {amount:.0f} TL)' if foreign else f'{amount:.0f} TL'
        Notification.objects.create(
            user=target_user, kind='community', title='Cotisation enregistrée',
            body=f'Votre cotisation de {shown} pour {month:%m/%Y} a été enregistrée par le bureau. {_dues_sentence(dues)}',
        )
        return Response(dues, status=status.HTTP_201_CREATED)

    def patch(self, request):
        """Choose the first month a member owes, for instance for someone who just joined."""
        target_user, error = self._manager_target(request)
        if error:
            return error
        start = _parse_month(request.data.get('dues_start') or '')
        if not start:
            return Response({'error': 'Choisissez un mois de départ valide.'}, status=status.HTTP_400_BAD_REQUEST)
        profile = get_profile(target_user)
        profile.dues_start_date = start
        profile.debt_reminder_sent_at = None
        profile.save(update_fields=['dues_start_date', 'debt_reminder_sent_at', 'updated_at'])
        dues = _dues(target_user, profile)
        Notification.objects.create(
            user=target_user, kind='community', title='Compte de cotisation mis à jour',
            body=f'Vos cotisations sont comptées à partir de {start:%m/%Y}. {_dues_sentence(dues)}',
        )
        return Response(dues)

    def delete(self, request):
        """Remove a payment recorded by mistake."""
        target_user, error = self._manager_target(request)
        if error:
            return error
        month = _parse_month(request.data.get('payment_month') or '')
        deleted, _ = MembershipPayment.objects.filter(user=target_user, payment_month=month).delete() if month else (0, None)
        if not deleted:
            return Response({'error': 'Versement introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        dues = _dues(target_user)
        Notification.objects.create(
            user=target_user, kind='community', title='Versement corrigé',
            body=f'Le versement de {month:%m/%Y} a été retiré par le bureau. {_dues_sentence(dues)}',
        )
        return Response(dues)


class PendingAccountsView(APIView):
    def get(self, request):
        if not is_community_manager(request.user):
            return Response({'error': 'Permissions insuffisantes.'}, status=status.HTTP_403_FORBIDDEN)
        pending_profiles = UserProfile.objects.filter(approval_status='pending').select_related('user', 'census_record')
        results = []
        for profile in pending_profiles:
            results.append({
                'id': profile.user.id,
                'profile_id': profile.id,
                'email': profile.user.email,
                'role': profile.role,
                'created_at': profile.created_at,
                'monthly_fee': MONTHLY_FEE,
                'census_record': CensusDataSerializer(profile.census_record).data if profile.census_record else None,
            })
        return Response(results)


class ApproveAccountView(APIView):
    """Accept or refuse an account.  With the approval, the bureau chooses the first month this person owes:
    the current month for a newcomer, an earlier one for a former student."""

    def post(self, request, user_id):
        if not is_community_manager(request.user):
            return Response({'error': 'Permissions insuffisantes.'}, status=status.HTTP_403_FORBIDDEN)
        target_user = User.objects.filter(id=user_id).first()
        if not target_user:
            return Response({'error': 'Utilisateur non trouvé.'}, status=status.HTTP_404_NOT_FOUND)
        target_profile = get_profile(target_user)
        action = request.data.get('action', 'approve')
        body = 'Votre demande de compte a été refusée par le bureau.'
        if action == 'approve':
            chosen = request.data.get('dues_start')
            start = _parse_month(chosen) if chosen else target_profile.dues_start_date or _month_start(timezone.localdate())
            if not start:
                return Response({'error': 'Choisissez un mois de départ valide.'}, status=status.HTTP_400_BAD_REQUEST)
            target_profile.dues_start_date = start
            body = f'Votre accès au portail utilisateur est maintenant actif. Vos cotisations sont comptées à partir de {start:%m/%Y}.'
        target_profile.approval_status = 'approved' if action == 'approve' else 'rejected'
        target_profile.save(update_fields=['approval_status', 'dues_start_date', 'updated_at'])
        Notification.objects.create(
            user=target_user,
            kind='account',
            title='Compte approuvé' if action == 'approve' else 'Compte refusé',
            body=body,
        )
        return Response({'message': f"Compte de {target_user.email} {'approuvé' if action == 'approve' else 'refusé'}."})


def _end_sessions(users):
    """Signs the given people out everywhere, so a former president keeps no open page of the presidency."""
    ids = {str(user.pk) for user in users}
    if not ids:
        return
    for session in Session.objects.filter(expire_date__gt=timezone.now()):
        if session.get_decoded().get('_auth_user_id') in ids:
            session.delete()


class AssignPresidentView(APIView):
    def post(self, request):
        if not is_system_admin(request.user):
            return Response({'error': "Seul l'administrateur système peut nommer un président."}, status=status.HTTP_403_FORBIDDEN)
        census_id = request.data.get('census_id')
        user_id = request.data.get('user_id')
        census_record = CensusData.objects.filter(id=census_id).select_related('user').first() if census_id else None
        target_user = User.objects.filter(id=user_id).first() if user_id else (census_record.user if census_record else None)
        if not target_user and not census_record:
            return Response({'error': 'Personne recensée ou utilisateur introuvable.'}, status=status.HTTP_404_NOT_FOUND)

        with transaction.atomic():
            # There is one president: the outgoing one goes back to being an ordinary member.
            outgoing = UserProfile.objects.filter(role='president').select_related('user')
            if target_user:
                outgoing = outgoing.exclude(user=target_user)
            outgoing_users = [profile.user for profile in outgoing]
            outgoing.update(role='user')
            # An older designation must not make someone president again when they create an account.
            CensusData.objects.exclude(pk=census_record.pk if census_record else None).exclude(president_designated_at=None).update(president_designated_at=None)
            if census_record:
                census_record.president_designated_at = timezone.now()
                census_record.save(update_fields=['president_designated_at'])
            if target_user:
                profile = get_profile(target_user)
                profile.role = 'president'
                profile.approval_status = 'approved'
                profile.save(update_fields=['role', 'approval_status', 'updated_at'])
                Notification.objects.create(user=target_user, kind='account', title='Vous êtes président de la communauté', body='Votre compte a maintenant accès à l’espace de la présidence.')
            for user in outgoing_users:
                Notification.objects.create(user=user, kind='account', title='Fin de votre mandat de président', body='Votre accès à l’espace de la présidence a pris fin. Votre compte reste un compte de membre.')
            _end_sessions(outgoing_users)
        if target_user:
            return Response({'message': f'{target_user.email} est désormais le Président de la Communauté.'})
        return Response({'message': 'Désignation enregistrée. La personne pourra créer ses identifiants avec l’email du recensement.'})


class RemovePresidentView(APIView):
    """Ends a mandate without naming a successor yet: the president goes back to being a member."""

    def post(self, request):
        if not is_system_admin(request.user):
            return Response({'error': "Seul l'administrateur système peut retirer le rôle de président."}, status=status.HTTP_403_FORBIDDEN)
        presidents = list(UserProfile.objects.filter(role='president').select_related('user'))
        designated = CensusData.objects.exclude(president_designated_at=None)
        if not presidents and not designated.exists():
            return Response({'error': "Personne n'a le rôle de président."}, status=status.HTTP_404_NOT_FOUND)
        with transaction.atomic():
            UserProfile.objects.filter(pk__in=[profile.pk for profile in presidents]).update(role='user')
            designated.update(president_designated_at=None)
            for profile in presidents:
                Notification.objects.create(user=profile.user, kind='account', title='Fin de votre mandat de président', body='Votre accès à l’espace de la présidence a pris fin. Votre compte reste un compte de membre.')
            _end_sessions([profile.user for profile in presidents])
        return Response({'message': 'Le rôle de président a été retiré. La communauté n’a pas de président tant que vous n’en nommez pas un nouveau.'})


class TreasuryView(APIView):
    """The community's cash box: every contribution recorded, whoever was president at the time."""

    def get(self, request):
        from .cash import cash_totals

        if not is_community_manager(request.user):
            return Response({'error': 'Permissions insuffisantes.'}, status=status.HTTP_403_FORBIDDEN)
        today = timezone.localdate()
        current = _month_start(today)
        payments = MembershipPayment.objects.select_related('user', 'recorded_by')
        total = sum((payment.amount for payment in payments), Decimal('0'))
        months = []
        for offset in range(-11, 1):
            month = _shift_month(current, offset)
            months.append({'month': month, 'amount': sum((payment.amount for payment in payments if _month_start(payment.payment_date) == month), Decimal('0'))})
        accounts = [_dues(profile.user, profile) for profile in UserProfile.objects.filter(approval_status='approved').select_related('user')]

        def name(user):
            record = getattr(getattr(user, 'profile', None), 'census_record', None)
            return f'{record.first_name} {record.last_name}' if record else (user.get_full_name() or user.username) if user else ''

        latest = sorted(payments, key=lambda payment: (payment.payment_date, payment.pk), reverse=True)[:8]
        return Response({
            'currency': 'TL',
            **cash_totals(),
            'total_collected': total,
            'collected_this_month': months[-1]['amount'],
            'collected_this_year': sum((payment.amount for payment in payments if payment.payment_date.year == today.year), Decimal('0')),
            'outstanding': sum((account['debt_amount'] for account in accounts), Decimal('0')),
            'members': len(accounts),
            'members_up_to_date': sum(1 for account in accounts if account['up_to_date']),
            'months': months,
            'latest': [
                {'id': payment.id, 'member': (name(payment.user) if payment.user else payment.member_name) or 'Ancien membre', 'amount': payment.amount, 'payment_month': payment.payment_month, 'payment_date': payment.payment_date, 'recorded_by': name(payment.recorded_by) if payment.recorded_by else payment.recorded_by_name}
                for payment in latest
            ],
        })


class MandateManagementView(APIView):
    def get(self, request):
        return Response(MandateSerializer(Mandate.objects.all(), many=True).data)

    def post(self, request):
        if not is_community_manager(request.user):
            return Response({'error': 'Permissions insuffisantes.'}, status=status.HTTP_403_FORBIDDEN)
        start_date_value = request.data.get('start_date')
        end_date_value = request.data.get('end_date')
        academic_year = request.data.get('academic_year', '2026 - 2027')
        try:
            start_date = datetime.date.fromisoformat(start_date_value) if start_date_value else None
            end_date = datetime.date.fromisoformat(end_date_value) if end_date_value else None
        except (TypeError, ValueError):
            return Response({'error': 'Les dates du mandat doivent respecter le format AAAA-MM-JJ.'}, status=status.HTTP_400_BAD_REQUEST)
        if not start_date and not end_date:
            years = [int(year) for year in re.findall(r'\b(?:19|20)\d{2}\b', academic_year)]
            if len(years) >= 2:
                start_date = datetime.date(years[0], 1, 1)
                end_date = datetime.date(years[1], 12, 31)
            else:
                start_date = datetime.date.today()
        if end_date and end_date < start_date:
            return Response({'error': 'La date de fin doit être postérieure ou égale à la date de début.'}, status=status.HTTP_400_BAD_REQUEST)
        today = datetime.date.today()
        mandate_is_current = start_date <= today and (end_date is None or today <= end_date)
        with transaction.atomic():
            if mandate_is_current:
                last_day = start_date - datetime.timedelta(days=1)
                for mandate in Mandate.objects.all():
                    if mandate.is_in_current_period:
                        mandate.end_date = max(last_day, mandate.start_date) if mandate.start_date else last_day
                        mandate.save(update_fields=['end_date', 'is_current'])
                Mandate.objects.filter(is_current=True).update(is_current=False)
                Member.objects.filter(is_current=True).update(is_current=False)
                # The president who opens the mandate keeps access until an administrator appoints the next one.
                UserProfile.objects.filter(role='president').exclude(user=request.user).update(role='user')
            new_mandate = Mandate.objects.create(
                title=request.data.get('title', 'Nouveau Mandat'),
                academic_year=academic_year,
                president_name=request.data.get('president_name', ''),
                description=request.data.get('description', ''),
                is_current=mandate_is_current,
                start_date=start_date,
                end_date=end_date,
            )
        return Response(MandateSerializer(new_mandate).data, status=status.HTTP_201_CREATED)


class MandateDetailView(APIView):
    def _mandate(self, request, mandate_id):
        if not is_community_manager(request.user):
            return None, Response({'error': 'Permissions insuffisantes.'}, status=status.HTTP_403_FORBIDDEN)
        mandate = Mandate.objects.filter(id=mandate_id).first()
        if not mandate:
            return None, Response({'error': 'Mandat introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        return mandate, None

    def patch(self, request, mandate_id):
        mandate, error = self._mandate(request, mandate_id)
        if error:
            return error
        allowed = {'title', 'academic_year', 'start_date', 'end_date', 'description'}
        data = {key: (value or None) if key.endswith('_date') else value for key, value in request.data.items() if key in allowed}
        serializer = MandateSerializer(mandate, data=data, partial=True)
        serializer.is_valid(raise_exception=True)
        start = serializer.validated_data.get('start_date', mandate.start_date)
        end = serializer.validated_data.get('end_date', mandate.end_date)
        if start and end and end < start:
            return Response({'error': 'La date de fin doit être postérieure ou égale à la date de début.'}, status=status.HTTP_400_BAD_REQUEST)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, mandate_id):
        mandate, error = self._mandate(request, mandate_id)
        if error:
            return error
        if mandate.members.filter(is_active=True).exists():
            return Response({'error': 'Ce mandat contient encore des membres. Retirez-les ou changez leur mandat d’abord.'}, status=status.HTTP_400_BAD_REQUEST)
        mandate.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class TransferMemberToAlumniView(APIView):
    def post(self, request, member_id):
        if not is_community_manager(request.user):
            return Response({'error': 'Permissions insuffisantes.'}, status=status.HTTP_403_FORBIDDEN)
        member = Member.objects.filter(id=member_id).first()
        if not member:
            return Response({'error': 'Membre introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        academic_year = member.mandate.academic_year if member.mandate else member.academic_year
        alumni, _ = Alumni.objects.get_or_create(
            name=member.name,
            academic_year=academic_year,
            defaults={
                'role': member.role,
                'bio': member.bio or f'Ancien membre du comité NEUCA ({academic_year})',
                'image': member.image,
            },
        )
        member.is_alumni = True
        member.is_current = False
        member.is_active = False
        member.save(update_fields=['is_alumni', 'is_current', 'is_active'])
        return Response({'message': f'{member.name} a été transféré(e) dans les anciens étudiants/membres.', 'alumni': AlumniSerializer(alumni).data})


class PassportAlertsView(APIView):
    def get(self, request):
        if not is_community_manager(request.user):
            return Response({'error': 'Permissions insuffisantes.'}, status=status.HTTP_403_FORBIDDEN)
        today = datetime.date.today()
        six_months = today + datetime.timedelta(days=183)
        records = CensusData.objects.filter(passport_expiration_date__isnull=False, passport_expiration_date__lte=six_months).order_by('passport_expiration_date')
        alerts = []
        for record in records:
            days_left = (record.passport_expiration_date - today).days
            alerts.append({
                'id': record.id,
                'first_name': record.first_name,
                'last_name': record.last_name,
                'email': record.email,
                'phone_number': record.phone_number,
                'whatsapp_number': record.whatsapp_number,
                'passport_number': record.passport_number,
                'passport_expiration_date': record.passport_expiration_date,
                'days_remaining': days_left,
                'is_expired': days_left <= 0,
                'whatsapp_link': f"https://wa.me/{''.join(filter(str.isdigit, record.whatsapp_number or record.phone_number or ''))}",
            })
        return Response(alerts)


def save_census_for(serializer, user):
    """Save a census form and attach it to the signed-in account when it has none yet."""
    if not user.is_authenticated:
        return serializer.save(user=None)
    record = serializer.save(user=user)
    profile = get_profile(user)
    if not profile.census_record_id:
        profile.census_record = record
        profile.save(update_fields=['census_record', 'updated_at'])
    return record


class CensusAdminViewSet(viewsets.ModelViewSet):
    queryset = CensusData.objects.all()
    serializer_class = CensusDataSerializer

    def get_permissions(self):
        if self.action == 'create':
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        queryset = super().get_queryset()
        if is_community_manager(self.request.user):
            return queryset
        return queryset.filter(user=self.request.user)

    def perform_create(self, serializer):
        save_census_for(serializer, self.request.user)

    def destroy(self, request, *args, **kwargs):
        if not is_community_manager(request.user):
            return Response({'error': 'La suppression est réservée aux administrateurs autorisés.'}, status=status.HTTP_403_FORBIDDEN)
        return super().destroy(request, *args, **kwargs)

    @action(detail=True, methods=['get', 'post'], parser_classes=[MultiPartParser])
    def passport(self, request, pk=None):
        """The copy of the passport, for its owner and the president only (get_queryset hides the others)."""
        record = self.get_object()
        if request.method == 'GET':
            return passport_response(record) or Response({'error': 'Passeport introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        upload = request.FILES.get('passport_file')
        if not upload:
            return Response({'error': 'Choisissez le fichier de votre passeport.'}, status=status.HTTP_400_BAD_REQUEST)
        extension, problem = check_passport(upload)
        if problem:
            return Response({'error': problem}, status=status.HTTP_400_BAD_REQUEST)
        previous = record.passport_file.name
        upload.name = f'passeport{extension}'
        record.passport_file = upload
        record.save(update_fields=['passport_file'])
        if previous:
            record.passport_file.storage.delete(previous)
        return Response(self.get_serializer(record).data)


class AuthProviderConfigView(APIView):
    authentication_classes = []
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response({
            'google_enabled': bool(settings.GOOGLE_CLIENT_ID),
            'google_client_id': settings.GOOGLE_CLIENT_ID or '',
        })
