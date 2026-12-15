from rest_framework import serializers
from .models import GalleryHighlight, GalleryImage

class GalleryImageSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    media_type = serializers.SerializerMethodField()
    poster_url = serializers.SerializerMethodField()

    class Meta:
        model = GalleryImage
        fields = ['id', 'highlight', 'image', 'caption', 'likes_count', 'saves_count', 'uploaded_at', 'image_url', 'media_type', 'poster_url']

    def get_image_url(self, obj):
        if obj.image:
            return obj.image.url
        return None

    def get_poster_url(self, obj):
        return obj.poster.url if obj.poster else None

    def get_media_type(self, obj):
        if obj.image and obj.image.name.lower().endswith(('.mp4', '.webm', '.ogg', '.mov')):
            return 'video'
        return 'image'

class GalleryHighlightSerializer(serializers.ModelSerializer):
    images = GalleryImageSerializer(many=True, read_only=True)
    cover_image_url = serializers.SerializerMethodField()

    class Meta:
        model = GalleryHighlight
        fields = ['id', 'title', 'description', 'cover_image', 'cropping', 'cover_image_url', 'images', 'event_date', 'created_at']

    def get_cover_image_url(self, obj):
        if obj.cover_image:
            return obj.cover_image.url
        return None
