from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    EventViewSet,
    NewsArticleViewSet,
    OpportunityViewSet,
    DocumentViewSet,
    MemberViewSet,
    PartnerViewSet,
    AlumniViewSet,
    FAQViewSet,
    ServiceViewSet,
    ShuttleLineViewSet,
    FacultyViewSet,
    AboutPageView,
)

router = DefaultRouter()
router.register(r'events', EventViewSet)
router.register(r'news', NewsArticleViewSet)
router.register(r'opportunities', OpportunityViewSet)
router.register(r'documents', DocumentViewSet)
router.register(r'members', MemberViewSet)
router.register(r'partners', PartnerViewSet)
router.register(r'alumni', AlumniViewSet)
router.register(r'faqs', FAQViewSet)
router.register(r'services', ServiceViewSet)
router.register(r'faculties', FacultyViewSet)
router.register(r'shuttle-lines', ShuttleLineViewSet)

urlpatterns = [
    path('about/', AboutPageView.as_view(), name='about-page'),
    path('', include(router.urls)),
]
