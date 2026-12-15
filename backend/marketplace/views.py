from rest_framework import viewsets
from rest_framework.permissions import AllowAny

from content.views import CommunityManagerPermission
from .models import Brand, Article
from .serializers import BrandSerializer, ArticleSerializer


class BrandViewSet(viewsets.ModelViewSet):
    queryset = Brand.objects.prefetch_related('articles').order_by('name')
    serializer_class = BrandSerializer

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [AllowAny()]
        return [CommunityManagerPermission()]


class ArticleViewSet(viewsets.ModelViewSet):
    queryset = Article.objects.order_by('id')
    serializer_class = ArticleSerializer

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [AllowAny()]
        return [CommunityManagerPermission()]
