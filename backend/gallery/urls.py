from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import GalleryHighlightViewSet, GalleryImageViewSet

router = DefaultRouter()
router.register(r'highlights', GalleryHighlightViewSet)
router.register(r'images', GalleryImageViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
