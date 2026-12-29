from rest_framework import viewsets, permissions

from .models import GalleryHighlight
from .serializers import GalleryHighlightSerializer


class GalleryHighlightViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = GalleryHighlight.objects.filter(is_active=True).prefetch_related('images')
    serializer_class = GalleryHighlightSerializer
    permission_classes = [permissions.AllowAny]
