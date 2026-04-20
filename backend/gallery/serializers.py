from rest_framework import serializers
from .models import GalleryHighlight, GalleryImage
from easy_thumbnails.files import get_thumbnailer

class GalleryImageSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = GalleryImage
        fields = ['id', 'highlight', 'image', 'caption', 'likes_count', 'saves_count', 'uploaded_at', 'image_url']

    def get_image_url(self, obj):
        if obj.image:
            return obj.image.url
        return None

class GalleryHighlightSerializer(serializers.ModelSerializer):
    images = GalleryImageSerializer(many=True, read_only=True)
    cover_image_url = serializers.SerializerMethodField()

    class Meta:
        model = GalleryHighlight
        fields = ['id', 'title', 'description', 'cover_image', 'cropping', 'cover_image_url', 'images', 'created_at']

    def get_cover_image_url(self, obj):
        if obj.cover_image:
            if obj.cropping:
                thumbnail_options = {'size': (400, 400), 'crop': True, 'box': obj.cropping}
                try:
                    return get_thumbnailer(obj.cover_image).get_thumbnail(thumbnail_options).url
                except:
                    return obj.cover_image.url
            return obj.cover_image.url
        return None
