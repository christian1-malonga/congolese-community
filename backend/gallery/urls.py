from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import GalleryHighlightViewSet

router = DefaultRouter()
router.register(r'highlights', GalleryHighlightViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
