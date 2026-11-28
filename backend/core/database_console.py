"""Presidency database explorer backed by Django's actual model/table metadata."""

from io import StringIO
from functools import reduce
from operator import or_

from django.apps import apps
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.management import call_command
from django.db import IntegrityError, transaction
from django.db.models import Q
from rest_framework import permissions, serializers, status
from rest_framework.authentication import SessionAuthentication
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView
from django.utils import timezone
from datetime import timedelta
from django.utils.dateparse import parse_datetime

from core.views import is_community_manager


APPLICATION_APP_LABELS = {'census', 'communications', 'content', 'core', 'gallery', 'marketplace'}

WRITABLE_MODELS = {
    ('content', 'event'),
    ('content', 'newsarticle'),
    ('content', 'opportunity'),
    ('content', 'member'),
    ('content', 'partner'),
    ('content', 'alumni'),
    ('content', 'faq'),
    ('content', 'document'),
    ('gallery', 'galleryhighlight'),
    ('gallery', 'galleryimage'),
    ('marketplace', 'brand'),
    ('marketplace', 'article'),
}
READ_ONLY_MODELS = {('census', 'censusdata'), ('communications', 'message'), ('content', 'mandate')}
DEDICATED_MODELS = {
    ('core', 'userprofile'),
    ('core', 'notification'),
    ('core', 'membershippayment'),
}
STAFF_ONLY_WRITE_MODELS = {
    ('content', 'document'),
    ('marketplace', 'brand'),
    ('marketplace', 'article'),
}
SENSITIVE_FIELD_NAMES = {
    'password', 'password_hash', 'session_key', 'session_data', 'token',
    'access_token', 'refresh_token', 'secret', 'client_secret', 'api_key',
}


class PresidencyPermission(permissions.BasePermission):
    message = 'Cette fonctionnalité est réservée à la présidence et aux administrateurs autorisés.'

    def has_permission(self, request, view):
        return is_community_manager(request.user)


class DatabaseModelSerializer(serializers.ModelSerializer):
    """Use stable storage keys rather than internal Host-derived absolute file URLs."""

    def build_standard_field(self, field_name, model_field):
        field_class, field_kwargs = super().build_standard_field(field_name, model_field)
        if issubclass(field_class, serializers.FileField):
            field_kwargs['use_url'] = False
        return field_class, field_kwargs

    def validate(self, attrs):
        instance = self.instance or self.Meta.model()
        for name, value in attrs.items():
            setattr(instance, name, value)
        try:
            instance.clean()
        except DjangoValidationError as exc:
            detail = getattr(exc, 'message_dict', None) or getattr(exc, 'messages', [str(exc)])
            raise serializers.ValidationError(detail) from exc
        return attrs


def _model_slug(model):
    return f'{model._meta.app_label}_{model._meta.model_name}'


def _application_models():
    return tuple(
        model for model in apps.get_models()
        if model._meta.app_label in APPLICATION_APP_LABELS and model._meta.managed and not model._meta.proxy
    )


def _get_domain_model(slug):
    for model in _application_models():
        if _model_slug(model) == slug:
            return model, (model._meta.app_label, model._meta.model_name)
    raise NotFound('Modèle introuvable dans le catalogue applicatif.')


def _sensitive_field(field):
    name = field.name.lower()
    return name in SENSITIVE_FIELD_NAMES or any(
        term in name for term in ('password', 'session', 'secret', 'token')
    )


def _field_schema(field):
    related = getattr(field, 'related_model', None)
    choices = []
    if field.choices:
        try:
            choices = [{'value': str(value), 'label': str(label)} for value, label in field.choices]
        except (TypeError, ValueError):
            choices = []
    return {
        'name': field.name,
        'column': getattr(field, 'column', None),
        'label': str(field.verbose_name),
        'type': field.get_internal_type(),
        'null': bool(getattr(field, 'null', False)),
        'blank': bool(getattr(field, 'blank', False)),
        'primary_key': bool(field.primary_key),
        'editable': bool(getattr(field, 'editable', False)),
        'required': bool(getattr(field, 'editable', False) and not field.primary_key and not getattr(field, 'blank', False) and not getattr(field, 'null', False) and not getattr(field, 'auto_created', False)),
        'max_length': getattr(field, 'max_length', None),
        'choices': choices,
        'relation': related._meta.label_lower if related else None,
        'sensitive': _sensitive_field(field),
        'help_text': str(getattr(field, 'help_text', '') or ''),
    }


def _operation_policy(model, user):
    identity = (model._meta.app_label, model._meta.model_name)
    if identity in WRITABLE_MODELS:
        if identity in STAFF_ONLY_WRITE_MODELS and not user.is_staff:
            return ['list', 'retrieve']
        return ['list', 'retrieve', 'create', 'update', 'delete']
    if identity == ('communications', 'message'):
        return ['list', 'retrieve', 'mark-read']
    if identity in READ_ONLY_MODELS:
        return ['list', 'retrieve']
    if identity in DEDICATED_MODELS:
        return ['use-existing-presidency-workflow']
    return []


def _can_write(identity, user):
    return identity in WRITABLE_MODELS and (
        identity not in STAFF_ONLY_WRITE_MODELS or user.is_staff
    )


def _table_catalogue(user):
    models_by_table = {
        model._meta.db_table: model
        for model in apps.get_models(include_auto_created=True)
        if model._meta.managed and model._meta.db_table
    }
    from django.db import connection

    tables = []
    for table_name in connection.introspection.table_names():
        model = models_by_table.get(table_name)
        if model is None:
            fields = []
            category = 'database-internal'
            app_label = None
            model_label = None
            display_name = table_name
            slug = None
            operations = []
        else:
            fields = [_field_schema(field) for field in (*model._meta.local_fields, *model._meta.local_many_to_many)]
            category = 'application' if model._meta.app_label in APPLICATION_APP_LABELS else 'framework-internal'
            app_label = model._meta.app_label
            model_label = model._meta.label
            display_name = str(model._meta.verbose_name)
            slug = _model_slug(model) if app_label in APPLICATION_APP_LABELS and not model._meta.auto_created and not model._meta.proxy else None
            operations = _operation_policy(model, user) if slug else []
        tables.append({
            'table': table_name,
            'model': model_label,
            'model_slug': slug,
            'app': app_label,
            'label': display_name,
            'category': category,
            'operations': operations,
            'fields': fields,
        })
    return tables


class DatabaseSchemaView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [PresidencyPermission]

    def get(self, request):
        from django.db import connection

        return Response({
            'engine': connection.vendor,
            'tables': _table_catalogue(request.user),
            'application_models': len(_application_models()),
            'security_note': 'Framework account/session tables are schema-only; secret values and system-table rows are never exposed by this explorer.',
        })


class DatabaseRecordsView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [PresidencyPermission]
    parser_classes = [JSONParser, FormParser, MultiPartParser]

    def _context(self, slug):
        model, identity = _get_domain_model(slug)
        if identity not in WRITABLE_MODELS | READ_ONLY_MODELS:
            raise NotFound('Ce modèle se gère dans son espace présidentiel dédié.')
        return model, identity

    def _serializer(self, model, instance=None, data=None, partial=False, context=None, many=False):
        meta = type('Meta', (), {'model': model, 'fields': '__all__'})
        serializer_class = type(
            f'{model.__name__}DatabaseSerializer',
            (DatabaseModelSerializer,),
            {'Meta': meta},
        )
        return serializer_class(instance=instance, data=data, partial=partial, many=many, context=context or {})

    def get(self, request, model_name, pk=None):
        model, identity = self._context(model_name)
        queryset = model._default_manager.all().order_by(model._meta.pk.name)
        if pk is not None:
            instance = queryset.filter(pk=pk).first()
            if instance is None:
                raise NotFound('Enregistrement introuvable.')
            return Response(self._serializer(model, instance=instance, context={'request': request}).data)

        term = request.query_params.get('q', '').strip()[:150]
        if term:
            search_fields = [
                field.name for field in model._meta.local_fields
                if getattr(field, 'get_internal_type', lambda: '')() in {'CharField', 'TextField', 'EmailField', 'URLField'}
                and not _sensitive_field(field)
            ]
            if search_fields:
                queryset = queryset.filter(reduce(or_, (Q(**{f'{name}__icontains': term}) for name in search_fields)))

        try:
            page = max(1, int(request.query_params.get('page', '1')))
            page_size = min(100, max(1, int(request.query_params.get('page_size', '25'))))
        except (TypeError, ValueError):
            raise ValidationError({'page': 'La page et la taille doivent être des nombres positifs.'})
        total = queryset.count()
        records = queryset[(page - 1) * page_size:page * page_size]
        serializer = self._serializer(model, instance=records, context={'request': request}, partial=False, many=True)
        return Response({
            'results': serializer.data,
            'count': total,
            'page': page,
            'page_size': page_size,
            'model': model_name,
        })

    def post(self, request, model_name):
        model, identity = self._context(model_name)
        if identity not in WRITABLE_MODELS:
            return Response({'detail': 'Ce modèle est en lecture seule dans le catalogue.'}, status=status.HTTP_405_METHOD_NOT_ALLOWED)
        if not _can_write(identity, request.user):
            return Response({'detail': 'Une permission administrateur système est requise pour cette table.'}, status=status.HTTP_403_FORBIDDEN)
        serializer = self._serializer(model, data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        try:
            with transaction.atomic():
                instance = serializer.save()
        except (DjangoValidationError, IntegrityError) as exc:
            detail = getattr(exc, 'message_dict', None) or getattr(exc, 'messages', None) or 'La contrainte de base de données a refusé cet enregistrement.'
            raise ValidationError(detail) from exc
        return Response(self._serializer(model, instance=instance, context={'request': request}).data, status=status.HTTP_201_CREATED)

    def patch(self, request, model_name, pk):
        model, identity = self._context(model_name)
        if identity not in WRITABLE_MODELS and identity != ('communications', 'message'):
            return Response({'detail': 'Ce modèle est en lecture seule dans le catalogue.'}, status=status.HTTP_405_METHOD_NOT_ALLOWED)
        if identity in WRITABLE_MODELS and not _can_write(identity, request.user):
            return Response({'detail': 'Une permission administrateur système est requise pour cette table.'}, status=status.HTTP_403_FORBIDDEN)
        if identity == ('communications', 'message') and set(request.data.keys()) - {'is_read'}:
            return Response({'detail': 'Seul le statut de lecture du message peut être modifié.'}, status=status.HTTP_400_BAD_REQUEST)
        instance = model._default_manager.filter(pk=pk).first()
        if instance is None:
            raise NotFound('Enregistrement introuvable.')
        serializer = self._serializer(model, instance=instance, data=request.data, partial=True, context={'request': request})
        serializer.is_valid(raise_exception=True)
        try:
            with transaction.atomic():
                updated = serializer.save()
        except (DjangoValidationError, IntegrityError) as exc:
            detail = getattr(exc, 'message_dict', None) or getattr(exc, 'messages', None) or 'La contrainte de base de données a refusé cet enregistrement.'
            raise ValidationError(detail) from exc
        return Response(self._serializer(model, instance=updated, context={'request': request}).data)

    def delete(self, request, model_name, pk):
        model, identity = self._context(model_name)
        if identity not in WRITABLE_MODELS:
            return Response({'detail': 'Ce modèle ne peut pas être supprimé depuis le catalogue.'}, status=status.HTTP_405_METHOD_NOT_ALLOWED)
        if not _can_write(identity, request.user):
            return Response({'detail': 'Une permission administrateur système est requise pour cette table.'}, status=status.HTTP_403_FORBIDDEN)
        instance = model._default_manager.filter(pk=pk).first()
        if instance is None:
            raise NotFound('Enregistrement introuvable.')
        if hasattr(instance, 'is_active'):
            instance.is_active = False
            update_fields = ['is_active']
            if hasattr(instance, 'is_current'):
                instance.is_current = False
                update_fields.append('is_current')
            instance.save(update_fields=update_fields)
        else:
            instance.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class PassportReminderCommandView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [PresidencyPermission]

    def get(self, request):
        return Response({
            'commands': [{
                'name': 'send_passport_reminders',
                'label': 'Rappels de renouvellement des passeports',
                'description': 'Repère les passeports arrivant à expiration et prépare les rappels configurés par le serveur.',
                'operations': ['preview', 'send'],
                'requires_confirmation_for_send': True,
            }],
        })

    def post(self, request):
        action = request.data.get('action')
        if action not in {'preview', 'send'}:
            raise ValidationError({'action': 'Choisissez preview ou send.'})
        if action == 'send' and request.data.get('confirmed') is not True:
            raise ValidationError({'confirmed': 'Confirmez explicitement l’envoi avant d’exécuter cette commande.'})
        if action == 'send':
            previewed_at = parse_datetime(request.session.get('passport_reminder_previewed_at', ''))
            if previewed_at is None or timezone.now() - previewed_at > timedelta(minutes=5):
                raise ValidationError({'action': 'Lancez d’abord une prévisualisation récente; elle expire après cinq minutes.'})

        output = StringIO()
        call_command('send_passport_reminders', dry_run=(action == 'preview'), stdout=output)
        if action == 'preview':
            request.session['passport_reminder_previewed_at'] = timezone.now().isoformat()
        else:
            request.session.pop('passport_reminder_previewed_at', None)
        return Response({
            'command': 'send_passport_reminders',
            'action': action,
            'output': output.getvalue().strip(),
        })


class DatabaseHealthView(APIView):
    authentication_classes = []
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        from django.db import connection

        with connection.cursor() as cursor:
            cursor.execute('SELECT 1')
            cursor.fetchone()
        return Response({'status': 'ok'})
