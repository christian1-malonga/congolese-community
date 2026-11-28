from rest_framework import permissions, status, viewsets
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.response import Response

from core.models import UserProfile
from .models import Alumni, Document, Event, FAQ, Member, NewsArticle, Opportunity, Partner
from .serializers import (
    AlumniSerializer,
    DocumentSerializer,
    EventSerializer,
    FAQSerializer,
    MemberSerializer,
    NewsArticleSerializer,
    OpportunitySerializer,
    PartnerSerializer,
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
        return profile.approval_status == 'approved' and profile.census_record_id is not None


class EventViewSet(viewsets.ModelViewSet):
    queryset = Event.objects.all()
    serializer_class = EventSerializer
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['title', 'description', 'location', 'category']
    ordering_fields = '__all__'
    ordering = ['date', '-created_at']

    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ['list', 'retrieve'] else [CommunityManagerPermission()]


class NewsArticleViewSet(viewsets.ModelViewSet):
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
    queryset = Member.objects.filter(is_active=True)
    serializer_class = MemberSerializer
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['name', 'role', 'bio']
    ordering_fields = '__all__'
    ordering = ['order', 'name']

    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ['list', 'retrieve'] else [CommunityManagerPermission()]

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
    ordering = ['order', 'name']

    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ['list', 'retrieve'] else [CommunityManagerPermission()]


class AlumniViewSet(viewsets.ModelViewSet):
    queryset = Alumni.objects.filter(is_active=True)
    serializer_class = AlumniSerializer
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ['name', 'role', 'bio', 'academic_year']
    ordering_fields = '__all__'
    ordering = ['order', 'name']

    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ['list', 'retrieve'] else [CommunityManagerPermission()]


class FAQViewSet(viewsets.ModelViewSet):
    queryset = FAQ.objects.filter(is_active=True)
    serializer_class = FAQSerializer

    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ['list', 'retrieve'] else [CommunityManagerPermission()]
