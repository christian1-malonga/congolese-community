from rest_framework import serializers
from .models import Brand, Article
from easy_thumbnails.files import get_thumbnailer


class NewPictureMixin:
    """A crop drawn on the previous picture means nothing for a new one."""

    def update(self, instance, validated_data):
        if validated_data.get('image') and not validated_data.get('cropping'):
            validated_data['cropping'] = ''
        return super().update(instance, validated_data)


class ArticleSerializer(NewPictureMixin, serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Article
        fields = ['id', 'brand', 'name', 'price', 'currency', 'short_description', 'image', 'cropping', 'image_url']

    def validate_price(self, value):
        # « 250 TL » or « 250 $ » typed in the price: the currency has its own field.
        import re
        return re.sub(r'\s*(TL|TRY|₺|\$|USD|€|EUR|£|GBP)\s*$', '', str(value).strip(), flags=re.IGNORECASE).strip()

    def get_image_url(self, obj):
        if obj.image:
            if obj.cropping:
                thumbnail_options = {'size': (800, 800), 'crop': True, 'box': obj.cropping}
                try:
                    return get_thumbnailer(obj.image).get_thumbnail(thumbnail_options).url
                except Exception:
                    return obj.image.url
            return obj.image.url
        return None

class BrandSerializer(NewPictureMixin, serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    articles = ArticleSerializer(many=True, read_only=True)

    class Meta:
        model = Brand
        fields = [
            'id', 'name', 'category', 'short_tagline', 'full_description', 
            'owner_position', 'owner_name', 'whatsapp_number', 'instagram_link', 
            'tiktok_link', 'image', 'cropping', 'image_url', 'articles'
        ]

    def get_image_url(self, obj):
        if obj.image:
            if obj.cropping:
                thumbnail_options = {'size': (800, 800), 'crop': True, 'box': obj.cropping}
                try:
                    return get_thumbnailer(obj.image).get_thumbnail(thumbnail_options).url
                except Exception:
                    return obj.image.url
            return obj.image.url
        return None
