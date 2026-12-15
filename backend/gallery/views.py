from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import GalleryHighlight, GalleryImage
from .serializers import GalleryHighlightSerializer, GalleryImageSerializer

class GalleryHighlightViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = GalleryHighlight.objects.filter(is_active=True).prefetch_related('images')
    serializer_class = GalleryHighlightSerializer
    permission_classes = [permissions.AllowAny]

class GalleryImageViewSet(viewsets.GenericViewSet):
    queryset = GalleryImage.objects.all()
    serializer_class = GalleryImageSerializer
    permission_classes = [permissions.AllowAny]

    @action(detail=True, methods=['post'])
    def like(self, request, pk=None):
        image = self.get_object()
        image.likes_count += 1
        image.save()
        return Response({'status': 'liked', 'likes_count': image.likes_count})

    @action(detail=True, methods=['post'])
    def save_image(self, request, pk=None):
        image = self.get_object()
        image.saves_count += 1
        image.save()
        return Response({'status': 'saved', 'saves_count': image.saves_count})
