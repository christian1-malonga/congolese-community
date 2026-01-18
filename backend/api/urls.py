from rest_framework.routers import DefaultRouter
from rest_framework.authtoken.views import obtain_auth_token
from django.urls import path

from .views import (
    health_check,
    BusinessViewSet, GalleryImageViewSet, CensusDataViewSet, MessageViewSet, 
    CommentViewSet, ContentPageViewSet, BusinessImageViewSet, BusinessVideoViewSet
)

router = DefaultRouter()
router.register(r'businesses', BusinessViewSet)
router.register(r'business-images', BusinessImageViewSet)
router.register(r'business-videos', BusinessVideoViewSet)
router.register(r'gallery', GalleryImageViewSet)
router.register(r'censusdata', CensusDataViewSet)
router.register(r'messages', MessageViewSet)
router.register(r'comments', CommentViewSet)
router.register(r'content/pages', ContentPageViewSet)

urlpatterns = [
    path('health/', health_check, name='health_check'),
    path('token/', obtain_auth_token, name='obtain_token'),
] + router.urls