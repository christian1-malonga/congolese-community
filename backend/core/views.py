import datetime
import json
import os
import re
from decimal import Decimal
from urllib.request import Request, urlopen

from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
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
from rest_framework.response import Response
from rest_framework.views import APIView
try:
    from google.auth.transport import requests as google_requests
    from google.oauth2 import id_token
except ImportError:  # Optional until Google OAuth is enabled in the local environment.
    google_requests = None
    id_token = None

from census.models import CensusData
from census.serializers import CensusDataSerializer
from content.models import Alumni, Mandate, Member
from content.serializers import AlumniSerializer, MandateSerializer
from .models import MembershipPayment, Notification, UserProfile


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


def is_system_admin(user):
    return bool(user and user.is_authenticated and (user.is_superuser or get_profile(user).role == 'admin'))


def get_user_profile_data(user):
    profile = get_profile(user)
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


def _membership_summary(user):
    today = datetime.date.today().replace(day=1)
    months = []
    cursor = today
    for _ in range(12):
        months.append(cursor)
        cursor = (cursor - datetime.timedelta(days=1)).replace(day=1)
    paid = {payment.payment_month: payment for payment in MembershipPayment.objects.filter(user=user, payment_month__in=months)}
    consecutive_unpaid = 0
    for month in months:
        if month in paid:
            break
        consecutive_unpaid += 1
    monthly_fee = 200
    paid_amount = sum((payment.amount for payment in paid.values()), Decimal('0'))
    due_months = len(months) - len(paid)
    debt_amount = due_months * monthly_fee
    profile = get_profile(user)
    should_remind = consecutive_unpaid >= 3
    if should_remind and (not profile.debt_reminder_sent_at or (timezone.now() - profile.debt_reminder_sent_at).days >= 7):
        message = f"Bonjour {user.first_name or user.username}, votre cotisation NEUCA présente {consecutive_unpaid} mois impayés ({debt_amount} TL). Merci de régulariser votre situation."
        Notification.objects.create(user=user, kind='community', title='Alerte cotisation impayée', body=message)
        try:
            if user.email:
                send_mail('Rappel de cotisation NEUCA', message, settings.DEFAULT_FROM_EMAIL, [user.email], fail_silently=True)
            webhook_url = os.environ.get('WHATSAPP_WEBHOOK_URL')
            record = profile.census_record
            if webhook_url and record and (record.whatsapp_number or record.phone_number):
                number = ''.join(filter(str.isdigit, record.whatsapp_number or record.phone_number or ''))
                payload = json.dumps({'to': number, 'message': message}).encode('utf-8')
                headers = {'Content-Type': 'application/json'}
                token = os.environ.get('WHATSAPP_WEBHOOK_TOKEN')
                if token:
                    headers['Authorization'] = f'Bearer {token}'
                urlopen(Request(webhook_url, data=payload, headers=headers, method='POST'), timeout=15)
        except Exception:
            pass
        profile.debt_reminder_sent_at = timezone.now()
        profile.save(update_fields=['debt_reminder_sent_at', 'updated_at'])
    return {
        'monthly_fee': monthly_fee,
        'currency': 'TL',
        'paid_months': len(paid),
        'due_months': due_months,
        'paid_amount': paid_amount,
        'debt_amount': debt_amount,
        'consecutive_unpaid_months': consecutive_unpaid,
        'alert': should_remind,
        'payments': [
            {'id': payment.id, 'amount': payment.amount, 'payment_month': payment.payment_month, 'payment_date': payment.payment_date, 'note': payment.note}
            for payment in MembershipPayment.objects.filter(user=user, payment_month__in=months)
        ],
    }


class MembershipPaymentsView(APIView):
    def get(self, request):
        if not request.user.is_authenticated:
            return Response({'error': 'Non autorisé.'}, status=status.HTTP_401_UNAUTHORIZED)
        target_user = request.user
        requested_user_id = request.query_params.get('user_id')
        if requested_user_id and is_community_manager(request.user):
            target_user = User.objects.filter(id=requested_user_id).first() or request.user
        return Response(_membership_summary(target_user))

    def post(self, request):
        if not is_community_manager(request.user):
            return Response({'error': 'Seul le président ou un administrateur peut enregistrer une cotisation.'}, status=status.HTTP_403_FORBIDDEN)
        user_id = request.data.get('user_id')
        payment_month = request.data.get('payment_month')
        target_user = User.objects.filter(id=user_id).first()
        if not target_user or not payment_month:
            return Response({'error': 'Utilisateur et mois de cotisation requis.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            month = datetime.date.fromisoformat(payment_month).replace(day=1)
            amount = request.data.get('amount', 200)
            amount = float(amount)
        except (TypeError, ValueError):
            return Response({'error': 'Le mois ou le montant est invalide.'}, status=status.HTTP_400_BAD_REQUEST)
        payment, _ = MembershipPayment.objects.update_or_create(
            user=target_user,
            payment_month=month,
            defaults={'amount': amount, 'note': request.data.get('note', ''), 'recorded_by': request.user},
        )
        Notification.objects.create(user=target_user, kind='community', title='Cotisation enregistrée', body=f'Votre cotisation de {payment.amount} TL pour {month:%m/%Y} a été enregistrée par le bureau.')
        return Response(_membership_summary(target_user), status=status.HTTP_201_CREATED)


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
                'census_record': CensusDataSerializer(profile.census_record).data if profile.census_record else None,
            })
        return Response(results)


class ApproveAccountView(APIView):
    def post(self, request, user_id):
        if not is_community_manager(request.user):
            return Response({'error': 'Permissions insuffisantes.'}, status=status.HTTP_403_FORBIDDEN)
        target_user = User.objects.filter(id=user_id).first()
        if not target_user:
            return Response({'error': 'Utilisateur non trouvé.'}, status=status.HTTP_404_NOT_FOUND)
        target_profile = get_profile(target_user)
        action = request.data.get('action', 'approve')
        target_profile.approval_status = 'approved' if action == 'approve' else 'rejected'
        target_profile.save(update_fields=['approval_status', 'updated_at'])
        Notification.objects.create(
            user=target_user,
            kind='account',
            title='Compte approuvé' if action == 'approve' else 'Compte refusé',
            body='Votre accès au portail utilisateur est maintenant actif.' if action == 'approve' else 'Votre demande de compte a été refusée par le bureau.',
        )
        return Response({'message': f"Compte de {target_user.email} {'approuvé' if action == 'approve' else 'refusé'}."})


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
            current_presidents = UserProfile.objects.filter(role='president')
            if target_user:
                current_presidents = current_presidents.exclude(user=target_user)
            current_presidents.update(role='user')
            if census_record:
                census_record.president_designated_at = timezone.now()
                census_record.save(update_fields=['president_designated_at'])
            if target_user:
                profile = get_profile(target_user)
                profile.role = 'president'
                profile.approval_status = 'approved'
                profile.save(update_fields=['role', 'approval_status', 'updated_at'])
        if target_user:
            return Response({'message': f'{target_user.email} est désormais le Président de la Communauté.'})
        return Response({'message': 'Désignation enregistrée. La personne pourra créer ses identifiants avec l’email du recensement.'})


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
                Mandate.objects.filter(is_current=True).update(is_current=False, end_date=start_date - datetime.timedelta(days=1))
                Member.objects.filter(is_current=True).update(is_current=False)
                UserProfile.objects.filter(role='president').update(role='user')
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


class TransferMemberToAlumniView(APIView):
    def post(self, request, member_id):
        if not is_community_manager(request.user):
            return Response({'error': 'Permissions insuffisantes.'}, status=status.HTTP_403_FORBIDDEN)
        member = Member.objects.filter(id=member_id).first()
        if not member:
            return Response({'error': 'Membre introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        alumni, _ = Alumni.objects.get_or_create(
            name=member.name,
            academic_year=member.academic_year,
            defaults={
                'role': member.role,
                'bio': member.bio or f'Ancien membre du comité NEUCA ({member.academic_year})',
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
        user = self.request.user if self.request.user.is_authenticated else None
        serializer.save(user=user)

    def destroy(self, request, *args, **kwargs):
        if not is_community_manager(request.user):
            return Response({'error': 'La suppression est réservée aux administrateurs autorisés.'}, status=status.HTTP_403_FORBIDDEN)
        return super().destroy(request, *args, **kwargs)


class AuthProviderConfigView(APIView):
    authentication_classes = []
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response({
            'google_enabled': bool(settings.GOOGLE_CLIENT_ID),
            'google_client_id': settings.GOOGLE_CLIENT_ID or '',
        })
