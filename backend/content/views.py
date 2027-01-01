from django.db import IntegrityError, transaction
from django.db.models import Count, Prefetch
from rest_framework import generics, permissions, serializers as drf_serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from core.models import UserProfile
from collections import Counter

from census.models import CensusData
from .models import AboutPage, Alumni, Department, faculty_key, Document, Event, EventRegistration, FAQ, Faculty, Member, NewsArticle, Opportunity, Partner, Service, ShuttleLine
from .serializers import (
    AboutPageSerializer,
    AlumniSerializer,
    DocumentSerializer,
    EventRegistrationSerializer,
    EventSerializer,
    FAQSerializer,
    MemberSerializer,
    NewsArticleSerializer,
    OpportunitySerializer,
    PartnerSerializer,
    ServiceSerializer,
    ShuttleLineSerializer,
    FacultySerializer,
)


class CommunityManagerPermission(permissions.BasePermission):
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        if request.user.is_superuser:
            return True
        try:
            return UserProfile.objects.get(user=request.user).role in {'president', 'admin'}
        except UserProfile.DoesNotExist:
            return False


class ApprovedMemberPermission(permissions.BasePermission):
    message = 'Cette section est réservée aux membres recensés dont le compte a été approuvé.'

    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        if request.user.is_superuser:
            return True
        try:
            profile = UserProfile.objects.get(user=request.user)
        except UserProfile.DoesNotExist:
            return False
        # Managers publish this content, so they can read it without a census record of their own.
        return profile.approval_status == 'approved' and (
            profile.census_record_id is not None or profile.role in {'president', 'admin'}
        )


class HiddenFromPublicMixin:
    """Content with an « is_active » switch: hidden items are only sent to the managers."""

    def get_queryset(self):
        queryset = super().get_queryset()
        if self.action in ['list', 'retrieve'] and not CommunityManagerPermission().has_permission(self.request, self):
            return queryset.filter(is_active=True)
        return queryset

    def perform_create(self, serializer):
        # Multipart forms turn a missing checkbox into False, which would hide the new item.
        serializer.save(**({} if 'is_active' in self.request.data else {'is_active': True}))


class EventViewSet(HiddenFromPublicMixin, viewsets.ModelViewSet):
    # Counted by the database in one go, not event by event.
    queryset = Event.objects.annotate(registered=Count('registrations'))
    serializer_class = EventSerializer
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['title', 'description', 'location', 'category']
    ordering_fields = '__all__'
    ordering = ['date', '-created_at']

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'registration']:
            return [permissions.AllowAny()]
        return [CommunityManagerPermission()]

    def get_throttles(self):
        if self.action == 'registration' and self.request.method == 'POST':
            self.throttle_scope, self.throttle_person = 'event_registration', 'email'
        return super().get_throttles()

    def _registration_state(self, request, event):
        count = event.registrations.count()
        registration = None
        if request.user.is_authenticated:
            registration = event.registrations.filter(user=request.user).first() or (
                event.registrations.filter(email__iexact=request.user.email).first() if request.user.email else None
            )
        return {
            'event': event.pk,
            'registrations_count': count,
            'capacity': event.capacity,
            'is_full': event.capacity is not None and count >= event.capacity,
            'registered': registration is not None,
            'registration': EventRegistrationSerializer(registration).data if registration else None,
        }

    @action(detail=True, methods=['get', 'post', 'delete'], url_path='registration')
    def registration(self, request, pk=None):
        """« Je participe » : GET = état, POST = s'inscrire, DELETE = se désinscrire (membre connecté)."""
        event = self.get_object()
        if request.method == 'GET':
            return Response(self._registration_state(request, event))

        if request.method == 'DELETE':
            if not request.user.is_authenticated:
                return Response({'detail': 'Connectez-vous pour annuler votre inscription.'}, status=status.HTTP_401_UNAUTHORIZED)
            query = event.registrations.filter(user=request.user)
            if request.user.email:
                query = query | event.registrations.filter(email__iexact=request.user.email)
            query.delete()
            return Response(self._registration_state(request, event))

        if not event.is_active:
            return Response({'detail': "Les inscriptions à cet événement sont fermées."}, status=status.HTTP_400_BAD_REQUEST)
        user = request.user if request.user.is_authenticated else None
        data = {
            'name': (request.data.get('name') or (user.get_full_name() if user else '') or (user.get_username() if user else '')).strip(),
            'email': (request.data.get('email') or (user.email if user else '')).strip(),
            'phone': (request.data.get('phone') or '').strip(),
        }
        serializer = EventRegistrationSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email']
        with transaction.atomic():
            locked = Event.objects.select_for_update().get(pk=event.pk)
            existing = locked.registrations.filter(email__iexact=email).first()
            if existing:
                if user and existing.user_id is None:
                    existing.user = user
                    existing.save(update_fields=['user'])
                return Response({**self._registration_state(request, locked), 'detail': 'Vous êtes déjà inscrit(e) à cet événement.'})
            if locked.capacity is not None and locked.registrations.count() >= locked.capacity:
                return Response({'detail': 'Désolé, cet événement est complet.'}, status=status.HTTP_400_BAD_REQUEST)
            try:
                serializer.save(event=locked, user=user)
            except IntegrityError:
                raise drf_serializers.ValidationError({'email': 'Cette adresse e-mail est déjà inscrite.'})
        state = self._registration_state(request, locked)
        if not user:
            state['registered'] = True
        return Response({**state, 'detail': 'Votre inscription est enregistrée. Merci !'}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['get'], url_path='registrations')
    def registrations(self, request, pk=None):
        """Liste des inscrits (présidence uniquement)."""
        event = self.get_object()
        return Response(EventRegistrationSerializer(event.registrations.all(), many=True).data)


class NewsArticleViewSet(HiddenFromPublicMixin, viewsets.ModelViewSet):
    queryset = NewsArticle.objects.all()
    serializer_class = NewsArticleSerializer
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['title', 'excerpt', 'content']
    ordering_fields = '__all__'
    ordering = ['-date', '-created_at']

    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ['list', 'retrieve'] else [CommunityManagerPermission()]


class OpportunityViewSet(viewsets.ModelViewSet):
    queryset = Opportunity.objects.filter(is_active=True)
    serializer_class = OpportunitySerializer
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['title', 'company', 'location', 'description', 'opportunity_type']
    ordering_fields = '__all__'
    ordering = ['-created_at']

    def get_permissions(self):
        return [ApprovedMemberPermission()] if self.action in ['list', 'retrieve'] else [CommunityManagerPermission()]


class DocumentViewSet(viewsets.ModelViewSet):
    queryset = Document.objects.all()
    serializer_class = DocumentSerializer
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['title', 'description', 'category']
    ordering_fields = '__all__'
    ordering = ['-uploaded_at']

    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ['list', 'retrieve'] else [permissions.IsAdminUser()]


class MemberViewSet(viewsets.ModelViewSet):
    queryset = Member.objects.filter(is_active=True).select_related('mandate')
    serializer_class = MemberSerializer
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['name', 'role', 'bio']
    ordering_fields = '__all__'
    ordering = ['order', 'name', 'id']

    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ['list', 'retrieve'] else [CommunityManagerPermission()]

    def _save(self, serializer):
        mandate = serializer.validated_data.get('mandate', getattr(serializer.instance, 'mandate', None))
        values = {'academic_year': mandate.academic_year} if mandate else {}
        if serializer.instance is None and 'is_active' not in self.request.data:
            # Multipart forms turn a missing checkbox into False, which would hide the new member.
            values['is_active'] = True
        serializer.save(**values)

    perform_create = _save
    perform_update = _save

    def destroy(self, request, *args, **kwargs):
        member = self.get_object()
        member.is_active = False
        member.is_current = False
        member.save(update_fields=['is_active', 'is_current'])
        return Response(status=status.HTTP_204_NO_CONTENT)


class PartnerViewSet(viewsets.ModelViewSet):
    queryset = Partner.objects.filter(is_active=True)
    serializer_class = PartnerSerializer
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['name', 'description']
    ordering_fields = '__all__'
    ordering = ['order', 'name', 'id']

    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ['list', 'retrieve'] else [CommunityManagerPermission()]


class AlumniViewSet(viewsets.ModelViewSet):
    queryset = Alumni.objects.filter(is_active=True)
    serializer_class = AlumniSerializer
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['name', 'role', 'bio', 'academic_year']
    ordering_fields = '__all__'
    ordering = ['order', 'name', 'id']

    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ['list', 'retrieve'] else [CommunityManagerPermission()]


def congolese_student_counts():
    """How many census records name each faculty. A number only, never a name."""
    return Counter(faculty_key(name) for name in CensusData.objects.exclude(faculty__isnull=True).exclude(faculty='').values_list('faculty', flat=True))


class FacultyViewSet(viewsets.ReadOnlyModelViewSet):
    """Faculties and departments of Near East University. They are edited in the admin."""
    queryset = Faculty.objects.filter(is_active=True).prefetch_related(Prefetch('departments', queryset=Department.objects.select_related('faculty')))
    serializer_class = FacultySerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    def get_serializer_context(self):
        return {**super().get_serializer_context(), 'counts': congolese_student_counts()}


class ServiceViewSet(viewsets.ReadOnlyModelViewSet):
    """The guides of the Services page. They are edited in the admin."""
    queryset = Service.objects.filter(is_active=True).prefetch_related('steps')
    serializer_class = ServiceSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None


class ShuttleLineViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ShuttleLine.objects.filter(is_active=True)
    serializer_class = ShuttleLineSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None


class FAQViewSet(viewsets.ModelViewSet):
    queryset = FAQ.objects.filter(is_active=True)
    serializer_class = FAQSerializer

    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ['list', 'retrieve'] else [CommunityManagerPermission()]


class AboutPageView(generics.RetrieveUpdateAPIView):
    """GET /api/about/ for everyone; PATCH for the president and the administrators."""

    serializer_class = AboutPageSerializer
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    http_method_names = ['get', 'patch', 'head', 'options']

    def get_permissions(self):
        return [permissions.AllowAny()] if self.request.method in permissions.SAFE_METHODS else [CommunityManagerPermission()]

    def get_object(self):
        return AboutPage.load()

