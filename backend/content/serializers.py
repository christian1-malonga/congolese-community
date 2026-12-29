import datetime
import re

from rest_framework import serializers
from .models import AboutPage, ContentMedia, Event, EventRegistration, NewsArticle, Opportunity, Document, Member, Partner, Alumni, FAQ, Mandate, Service, ServiceStep, ShuttleLine, Faculty, Department, faculty_key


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
        fields = ['id', 'name', 'role', 'bio', 'image', 'image_url', 'academic_year', 'graduation_date', 'is_active', 'order']

    def get_image_url(self, obj):
        if obj.image:
            return obj.image.url
        return None


class ServiceStepSerializer(serializers.ModelSerializer):
    points = serializers.ListField(source='point_list', read_only=True)

    class Meta:
        model = ServiceStep
        fields = ['id', 'kind', 'title', 'points', 'order']


class ServiceSerializer(serializers.ModelSerializer):
    steps = ServiceStepSerializer(many=True, read_only=True)
    documents = serializers.ListField(source='document_list', read_only=True)
    notes = serializers.ListField(source='note_list', read_only=True)

    class Meta:
        model = Service
        fields = ['id', 'title', 'summary', 'icon', 'steps', 'documents', 'notes', 'order', 'updated_at']


class ShuttleLineSerializer(serializers.ModelSerializer):
    stops = serializers.ListField(source='stop_list', read_only=True)

    class Meta:
        model = ShuttleLine
        fields = ['id', 'name', 'area', 'kind', 'stops', 'weekday', 'saturday', 'sunday', 'city_to_campus', 'order']


class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = ['id', 'name', 'description', 'teaching_language', 'duration', 'head', 'official_url']


class FacultySerializer(serializers.ModelSerializer):
    departments = serializers.SerializerMethodField()
    congolese_students = serializers.SerializerMethodField()

    class Meta:
        model = Faculty
        fields = ['id', 'name', 'area', 'icon', 'description', 'teaching_language', 'duration', 'dean', 'official_url', 'departments', 'congolese_students']

    def get_departments(self, obj):
        return DepartmentSerializer([item for item in obj.departments.all() if item.is_active], many=True, context=self.context).data

    def get_congolese_students(self, obj):
        return self.context.get('counts', {}).get(faculty_key(obj.name), 0)


class FAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = FAQ
        fields = ['id', 'question', 'answer', 'is_active', 'order']


class ContentMediaSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()
    poster_url = serializers.SerializerMethodField()
    type = serializers.SerializerMethodField()

    class Meta:
        model = ContentMedia
        fields = ['id', 'url', 'poster_url', 'type']

    def get_url(self, obj):
        return obj.file.url

    def get_poster_url(self, obj):
        return obj.poster.url if obj.poster else None

    def get_type(self, obj):
        return 'video' if obj.is_video else 'image'


class PageDetailsMixin:
    """Photos and album of one page. The lists do not need them."""

    def to_representation(self, obj):
        data = super().to_representation(obj)
        if getattr(self.context.get('view'), 'action', None) == 'retrieve':
            data['media'] = ContentMediaSerializer(obj.media.all(), many=True).data
            album = obj.album
            data['album'] = {'id': album.pk, 'title': album.title} if album and album.is_active else None
        return data


class EventSerializer(PageDetailsMixin, serializers.ModelSerializer):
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
        # « registered » comes with the list; an event just added does not have it yet.
        return obj.registered if hasattr(obj, 'registered') else obj.registrations.count()

    def get_is_full(self, obj):
        return obj.capacity is not None and self.get_registrations_count(obj) >= obj.capacity


class EventRegistrationSerializer(serializers.ModelSerializer):
    class Meta:
        model = EventRegistration
        fields = ['id', 'event', 'name', 'email', 'phone', 'user', 'created_at']
        read_only_fields = ('event', 'user', 'created_at')


class NewsArticleSerializer(PageDetailsMixin, serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = NewsArticle
        fields = [
            'id', 'title', 'excerpt', 'content', 'image', 'image_url',
            'date', 'is_active', 'created_at',
        ]
        read_only_fields = ('created_at',)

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
            'other_category_name', 'uploaded_at', 'file_size', 'file_type',
        ]
        read_only_fields = ('uploaded_at',)

    file_size = serializers.SerializerMethodField()
    file_type = serializers.SerializerMethodField()

    def get_file_size(self, obj):
        try:
            return obj.file.size if obj.file else None
        except OSError:
            return None

    def get_file_type(self, obj):
        return obj.file.name.rsplit('.', 1)[-1].lower() if obj.file and '.' in obj.file.name else ''

    def get_file_url(self, obj):
        if obj.file:
            return obj.file.url
        return None


class _JsonList(serializers.JSONField):
    """A list sent either as JSON or, from a form with a photo, as a JSON string."""

    def to_internal_value(self, data):
        if isinstance(data, str):
            import json
            try:
                data = json.loads(data)
            except ValueError:
                raise serializers.ValidationError('Liste illisible.')
        return super().to_internal_value(data)


def _clean_items(value, keys, label, limit=12, optional=()):
    if not isinstance(value, list):
        raise serializers.ValidationError(f'{label} : une liste est attendue.')
    if len(value) > limit:
        raise serializers.ValidationError(f'{label} : {limit} éléments au maximum.')
    cleaned = []
    for item in value:
        if not isinstance(item, dict):
            raise serializers.ValidationError(f'{label} : élément illisible.')
        row = {key: str(item.get(key) or '').strip()[:600] for key in keys}
        if any(not row[key] for key in keys if key not in optional):
            raise serializers.ValidationError(f'{label} : chaque élément doit avoir {", ".join(k for k in keys if k not in optional)}.')
        cleaned.append(row)
    return cleaned


class AboutPageSerializer(serializers.ModelSerializer):
    mission_points = _JsonList(required=False)
    activities = _JsonList(required=False)
    values = _JsonList(required=False)
    history = _JsonList(required=False)
    remove_hero_image = serializers.BooleanField(write_only=True, required=False)
    remove_advisor_photo = serializers.BooleanField(write_only=True, required=False)

    class Meta:
        model = AboutPage
        exclude = ('id',)
        read_only_fields = ('updated_at',)

    def validate_mission_points(self, value):
        if not isinstance(value, list) or len(value) > 12:
            raise serializers.ValidationError('12 engagements au maximum.')
        return [str(point).strip()[:600] for point in value if str(point).strip()]

    def validate_activities(self, value):
        rows = _clean_items(value, ('title', 'text', 'link'), 'Activités', optional=('link',))
        for row in rows:
            if row['link'] and not row['link'].startswith('/'):
                raise serializers.ValidationError('Activités : le lien doit être une page du site, par exemple /services.')
        return rows

    def validate_values(self, value):
        return _clean_items(value, ('title', 'text'), 'Valeurs', limit=8)

    def validate_history(self, value):
        return _clean_items(value, ('year', 'title', 'text'), 'Histoire', limit=20)

    def update(self, instance, validated_data):
        for flag, field in (('remove_hero_image', 'hero_image'), ('remove_advisor_photo', 'advisor_photo')):
            if validated_data.pop(flag, False) and field not in validated_data:
                getattr(instance, field).delete(save=False)
                setattr(instance, field, None)
        return super().update(instance, validated_data)

