import datetime
import re

from rest_framework import serializers
from .models import Event, EventRegistration, NewsArticle, Opportunity, Document, Member, Partner, Alumni, FAQ, Mandate


class MandateSerializer(serializers.ModelSerializer):
    is_current = serializers.SerializerMethodField()

    def get_is_current(self, obj):
        return obj.is_in_current_period

    class Meta:
        model = Mandate
        fields = '__all__'


class MemberSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    academic_year = serializers.SerializerMethodField()
    is_current = serializers.SerializerMethodField()

    class Meta:
        model = Member
        fields = [
            'id', 'mandate', 'name', 'role', 'position', 'image', 'image_url', 'bio',
            'full_story', 'email', 'phone', 'social', 'focus_position',
            'academic_year', 'is_current', 'is_active', 'is_alumni', 'order',
        ]

    def get_image_url(self, obj):
        if obj.image:
            return obj.image.url
        return None

    def get_academic_year(self, obj):
        return obj.mandate.academic_year if obj.mandate_id else obj.academic_year

    def get_is_current(self, obj):
        if obj.mandate_id:
            return obj.mandate.is_in_current_period
        years = [int(year) for year in re.findall(r'\b(?:19|20)\d{2}\b', obj.academic_year or '')]
        if len(years) >= 2:
            return years[0] <= datetime.date.today().year <= years[1]
        return obj.is_current


class PartnerSerializer(serializers.ModelSerializer):
    logo_url = serializers.SerializerMethodField()

    class Meta:
        model = Partner
        fields = ['id', 'name', 'partner_type', 'description', 'logo', 'logo_url', 'website', 'is_active', 'order']

    def get_logo_url(self, obj):
        if obj.logo:
            return obj.logo.url
        return None


class AlumniSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Alumni
        fields = ['id', 'name', 'role', 'bio', 'image', 'image_url', 'academic_year', 'is_active', 'order']

    def get_image_url(self, obj):
        if obj.image:
            return obj.image.url
        return None


class FAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = FAQ
        fields = ['id', 'question', 'answer', 'is_active', 'order']


class EventSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    registrations_count = serializers.SerializerMethodField()
    is_full = serializers.SerializerMethodField()

    class Meta:
        model = Event
        fields = [
            'id', 'title', 'description', 'category', 'date', 'time',
            'location', 'image', 'image_url', 'capacity', 'registrations_count', 'is_full',
            'is_active', 'created_at',
        ]
        read_only_fields = ('created_at',)

    def get_image_url(self, obj):
        if obj.image:
            return obj.image.url
        return None

    def get_registrations_count(self, obj):
        return obj.registrations.count()

    def get_is_full(self, obj):
        return obj.capacity is not None and obj.registrations.count() >= obj.capacity


class EventRegistrationSerializer(serializers.ModelSerializer):
    class Meta:
        model = EventRegistration
        fields = ['id', 'event', 'name', 'email', 'phone', 'user', 'created_at']
        read_only_fields = ('event', 'user', 'created_at')


class NewsArticleSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = NewsArticle
        fields = [
            'id', 'title', 'excerpt', 'content', 'image', 'image_url',
            'date', 'is_active', 'created_at',
        ]
        read_only_fields = ('date', 'created_at')

    def get_image_url(self, obj):
        if obj.image:
            return obj.image.url
        return None


class OpportunitySerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Opportunity
        fields = [
            'id', 'title', 'company', 'location', 'description',
            'opportunity_type', 'link', 'deadline', 'image', 'image_url',
            'is_active', 'created_at',
        ]
        read_only_fields = ('created_at',)

    def get_image_url(self, obj):
        if obj.image:
            return obj.image.url
        return None


class DocumentSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = Document
        fields = [
            'id', 'title', 'description', 'file', 'file_url', 'category',
            'other_category_name', 'uploaded_at',
        ]
        read_only_fields = ('uploaded_at',)

    def get_file_url(self, obj):
        if obj.file:
            return obj.file.url
        return None


