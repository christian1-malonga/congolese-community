from rest_framework import serializers
from .models import Business, GalleryImage, CensusData, Message, Comment, Like, Category, BusinessImage, BusinessVideo
from .models import ContentPage # Explicitly import ContentPage
from django.contrib.auth.models import User

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = '__all__'

class BusinessImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = BusinessImage
        fields = ('id', 'image')

class BusinessVideoSerializer(serializers.ModelSerializer):
    class Meta:
        model = BusinessVideo
        fields = ('id', 'video_url')

class BusinessSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    images = BusinessImageSerializer(many=True, read_only=True)
    videos = BusinessVideoSerializer(many=True, read_only=True)

    class Meta:
        model = Business
        fields = ('id', 'name', 'short_description', 'full_description', 'category', 'contact_person', 'phone', 'email', 'website', 'whatsapp_number', 'instagram_link', 'image', 'images', 'videos', 'created_at')

class LikeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Like
        fields = '__all__'
        read_only_fields = ('user', 'image') # User and image should be set by the view

class MessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Message
        fields = '__all__'

class ContentPageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContentPage
        fields = '__all__'

class GalleryImageSerializer(serializers.ModelSerializer):
    likes_count = serializers.SerializerMethodField()
    has_user_liked = serializers.SerializerMethodField()
    category = CategorySerializer(read_only=True) # Nested serializer for category

    class Meta:
        model = GalleryImage
        fields = ('id', 'title', 'description', 'image', 'likes_count', 'has_user_liked', 'uploaded_at', 'category')

    def get_likes_count(self, obj):
        return obj.likes.count()

    def get_has_user_liked(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.likes.filter(user=request.user).exists()
        return False

class CensusDataSerializer(serializers.ModelSerializer):

    class Meta:
        model = CensusData
        fields = (
            'id',
            'first_name',
            'last_name',
            'surname',
            'date_of_birth',
            'place_of_birth',
            'province_of_residence',
            'department',
            'semester',
            'degree',
            'status',
            'student_number',
            'other_status',
            'passport_number',
            'passport_expiration_date',
            'diseases',
            'other_disease',
            'father_name',
            'mother_name',
            'father_phone_number',
            'mother_phone_number',
            'phone_number',
            'whatsapp_number',
            'submitted_at'
        )

class CommentSerializer(serializers.ModelSerializer):
    username = serializers.ReadOnlyField(source='user.username') # Add username for display

    class Meta:
        model = Comment
        fields = ('id', 'image', 'user', 'username', 'text', 'created_at')
        read_only_fields = ('user', 'created_at')
