from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import BrandViewSet, ArticleViewSet

router = DefaultRouter()
router.register(r'brands', BrandViewSet)
router.register(r'articles', ArticleViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
