from rest_framework import serializers
from .models import Brand, Article
from easy_thumbnails.files import get_thumbnailer

class ArticleSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Article
        fields = ['id', 'name', 'price', 'short_description', 'image', 'cropping', 'image_url']

    def get_image_url(self, obj):
        if obj.image:
            if obj.cropping:
                thumbnail_options = {'size': (400, 400), 'crop': True, 'box': obj.cropping}
                try:
                    return get_thumbnailer(obj.image).get_thumbnail(thumbnail_options).url
                except:
                    return obj.image.url
            return obj.image.url
        return None

class BrandSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    articles = ArticleSerializer(many=True, read_only=True)

    class Meta:
        model = Brand
        fields = [
            'id', 'name', 'short_tagline', 'full_description', 
            'owner_position', 'owner_name', 'whatsapp_number', 'instagram_link', 
            'tiktok_link', 'image', 'cropping', 'image_url', 'articles'
        ]

    def get_image_url(self, obj):
        if obj.image:
            if obj.cropping:
                thumbnail_options = {'size': (400, 400), 'crop': True, 'box': obj.cropping}
                try:
                    return get_thumbnailer(obj.image).get_thumbnail(thumbnail_options).url
                except:
                    return obj.image.url
            return obj.image.url
        return None
