"""JSON mirror of the Django admin site.

Every operation delegates to the registered ``ModelAdmin`` classes (``admin.site``):
the same models, list columns, filters, search, ordering, date hierarchy, list_editable
fields, actions, forms, fieldsets, readonly fields, inlines, permissions and LogEntry
history as ``/admin/``.  Only the presentation differs (React instead of templates).
"""

import datetime
import decimal
import json

from django import forms
from django.contrib import admin, messages
from django.contrib.admin.helpers import ACTION_CHECKBOX_NAME
from django.contrib.admin.models import LogEntry
from django.contrib.admin.options import IncorrectLookupParameters
from django.contrib.admin.templatetags.admin_list import date_hierarchy, result_headers
from django.contrib.admin.utils import display_for_field, display_for_value, lookup_field
from django.contrib.auth import update_session_auth_hash
from django.contrib.contenttypes.models import ContentType
from django.core.exceptions import FieldDoesNotExist, PermissionDenied
from django.db import models, transaction
from django.db.models.fields.files import FieldFile
from django.forms.formsets import all_valid
from django.http import QueryDict
from django.utils import timezone
from django.utils.html import strip_tags
from django.utils.text import capfirst
from rest_framework import permissions, status
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from core.views import is_community_manager

EMPTY = '-'


# ── access ──────────────────────────────────────────────────────────────────

class AdminMirrorPermission(permissions.BasePermission):
    message = "Vous n'avez pas accès à l'administration."

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.is_active and (user.is_staff or is_community_manager(user)))


def _dj(request):
    """The underlying Django HttpRequest, with the DRF-authenticated user."""
    dj = request._request
    dj.user = request.user
    return dj


def _model_admin(app_label, model_name):
    for model, model_admin in admin.site._registry.items():
        if model._meta.app_label == app_label and model._meta.model_name == model_name:
            return model, model_admin
    raise NotFound("Ce modèle n'est pas enregistré dans l'administration.")


def _get_object(request, model_admin, pk):
    obj = model_admin.get_object(request, str(pk))
    if obj is None:
        raise NotFound('Objet introuvable. A-t-il été supprimé ?')
    return obj


# ── serialisation helpers ───────────────────────────────────────────────────

def _file_payload(request, value):
    if not value:
        return None
    try:
        url = value.url
    except ValueError:
        url = None
    return {'name': value.name, 'url': request.build_absolute_uri(url) if url else None}


def _plain(value):
    if value is None:
        return None
    if isinstance(value, datetime.datetime):
        if timezone.is_aware(value):
            value = timezone.localtime(value)
        return value.strftime('%Y-%m-%dT%H:%M')
    if isinstance(value, (datetime.date, datetime.time)):
        return value.isoformat()
    if isinstance(value, decimal.Decimal):
        return str(value)
    if isinstance(value, models.Model):
        return str(value.pk)
    if isinstance(value, (list, tuple, set)) or hasattr(value, '__iter__') and not isinstance(value, (str, bytes, dict)):
        return [_plain(item) for item in value]
    if isinstance(value, (bool, int, float, str)):
        return value
    if hasattr(value, 'value'):  # ModelChoiceIteratorValue
        return str(value.value)
    return str(value)


def _cell(request, model_admin, obj, field_name):
    """Value of one list_display column, as Django's changelist computes it."""
    try:
        field, attr, value = lookup_field(field_name, obj, model_admin)
    except (AttributeError, FieldDoesNotExist):
        return {'type': 'text', 'value': EMPTY}
    empty = model_admin.get_empty_value_display()
    if field is None:
        if getattr(attr, 'boolean', False):
            return {'type': 'bool', 'value': None if value is None else bool(value)}
        return {'type': 'text', 'value': strip_tags(str(display_for_value(value, empty)))}
    if isinstance(field, models.BooleanField):
        return {'type': 'bool', 'value': None if value is None else bool(value)}
    if isinstance(field, models.FileField):
        return {'type': 'file', 'value': _file_payload(request, value)}
    if isinstance(field.remote_field, models.ManyToOneRel):
        related = getattr(obj, field.name)
        return {'type': 'text', 'value': str(related) if related is not None else empty}
    return {'type': 'text', 'value': strip_tags(str(display_for_field(value, field, empty)))}


def _readonly_value(request, model_admin, obj, name):
    if obj is None:
        return EMPTY
    return _cell(request, model_admin, obj, name)


def _widget_type(form_field):
    widget = form_field.widget
    # The admin wraps FK / M2M widgets in RelatedFieldWidgetWrapper (the "+" / pencil icons).
    while type(widget).__name__ == 'RelatedFieldWidgetWrapper' and hasattr(widget, 'widget'):
        widget = widget.widget
    name = type(widget).__name__
    if name == 'ReadOnlyPasswordHashWidget':
        return 'password_hash'
    if isinstance(widget, forms.HiddenInput):
        return 'hidden'
    if isinstance(form_field, forms.SplitDateTimeField) or isinstance(widget, forms.SplitDateTimeWidget):
        return 'datetime'
    if isinstance(widget, forms.CheckboxInput):
        return 'checkbox'
    if isinstance(widget, (forms.SelectMultiple, forms.CheckboxSelectMultiple)):
        return 'multiselect'
    if isinstance(widget, (forms.Select, forms.RadioSelect)):
        return 'select'
    if isinstance(widget, forms.ClearableFileInput) or isinstance(widget, forms.FileInput):
        return 'image' if isinstance(form_field, forms.ImageField) else 'file'
    if isinstance(form_field, forms.JSONField):
        return 'json'
    if isinstance(widget, forms.Textarea):
        return 'textarea'
    if isinstance(widget, forms.PasswordInput):
        return 'password'
    if isinstance(form_field, forms.DateTimeField):
        return 'datetime'
    if isinstance(form_field, forms.DateField):
        return 'date'
    if isinstance(form_field, forms.TimeField):
        return 'time'
    if isinstance(form_field, (forms.IntegerField, forms.DecimalField, forms.FloatField)):
        return 'number'
    if isinstance(form_field, forms.EmailField):
        return 'email'
    if isinstance(form_field, forms.URLField):
        return 'url'
    return 'text'


def _choices(form_field):
    if not hasattr(form_field, 'choices'):
        return []
    flat = []
    for value, label in form_field.choices:
        if isinstance(label, (list, tuple)):
            for sub_value, sub_label in label:
                flat.append({'value': '' if sub_value is None else str(_plain(sub_value)), 'label': str(sub_label)})
        else:
            flat.append({'value': '' if value is None else str(_plain(value)), 'label': str(label)})
    return flat


def _bound_value(request, bound_field, kind):
    value = bound_field.value()
    if kind in {'file', 'image'}:
        return _file_payload(request, value) if isinstance(value, FieldFile) else None
    if kind == 'json':
        return bound_field.field.prepare_value(value) if value is not None else ''
    if kind == 'checkbox':
        return bool(value)
    if kind == 'multiselect':
        return [str(_plain(item)) for item in (value or [])]
    if kind == 'datetime' and isinstance(value, (list, tuple)):
        value = ' '.join(str(part) for part in value if part)
    if kind == 'password_hash':
        return strip_tags(str(bound_field)) if value else ''
    plain = _plain(value)
    return '' if plain is None else plain


def _field_schema(request, form, name):
    bound = form[name]
    field = bound.field
    kind = _widget_type(field)
    return {
        'name': name,
        'label': str(bound.label),
        'kind': kind,
        'required': bool(field.required),
        'help_text': strip_tags(str(field.help_text or '')),
        'choices': _choices(field) if kind in {'select', 'multiselect'} else [],
        'max_length': getattr(field, 'max_length', None),
        'disabled': bool(field.disabled),
        'value': _bound_value(request, bound, kind),
    }


def _flatten_fieldsets(fieldsets):
    for _name, options in fieldsets:
        for entry in options.get('fields', ()):
            if isinstance(entry, (list, tuple)):
                yield from entry
            else:
                yield entry


def _form_payload(request, model_admin, form, fieldsets, readonly, obj):
    sections = []
    for name, options in fieldsets:
        rows = []
        for entry in options.get('fields', ()):
            names = entry if isinstance(entry, (list, tuple)) else (entry,)
            row = []
            for field_name in names:
                if field_name in readonly or field_name not in form.fields:
                    label = field_name
                    try:
                        label = capfirst(model_admin.model._meta.get_field(field_name).verbose_name)
                    except FieldDoesNotExist:
                        attr = getattr(model_admin, field_name, None) or getattr(model_admin.model, field_name, None)
                        label = getattr(attr, 'short_description', None) or capfirst(field_name.replace('_', ' '))
                    row.append({'name': field_name, 'label': str(label), 'kind': 'readonly', 'display': _readonly_value(request, model_admin, obj, field_name)})
                else:
                    row.append(_field_schema(request, form, field_name))
            rows.append(row)
        sections.append({
            'name': str(name) if name else None,
            'description': strip_tags(str(options.get('description') or '')),
            'classes': list(options.get('classes', ())),
            'rows': rows,
        })
    return sections


def _inline_payload(request, model_admin, obj, change):
    inlines = []
    args = [request, obj] if change else [request]
    prefixes = {}
    for FormSet, inline in model_admin.get_formsets_with_inlines(*args):
        prefix = FormSet.get_default_prefix()
        prefixes[prefix] = prefixes.get(prefix, 0) + 1
        if prefixes[prefix] != 1 or not prefix:
            prefix = f'{prefix}-{prefixes[prefix]}'
        formset = FormSet(instance=obj if change else inline.parent_model(), prefix=prefix, queryset=inline.get_queryset(request))
        fk_name = formset.fk.name
        readonly = list(inline.get_readonly_fields(request, obj))
        field_names = [name for name in formset.form.base_fields if name not in {fk_name, 'DELETE', 'ORDER'} and name != formset.model._meta.pk.name]
        for name in readonly:
            if name not in field_names:
                field_names.append(name)
        empty_form = formset.empty_form
        columns = []
        for name in field_names:
            if name in empty_form.fields:
                schema = _field_schema(request, empty_form, name)
                schema.pop('value', None)
                columns.append(schema)
            else:
                try:
                    label = capfirst(formset.model._meta.get_field(name).verbose_name)
                except FieldDoesNotExist:
                    label = capfirst(name.replace('_', ' '))
                columns.append({'name': name, 'label': str(label), 'kind': 'readonly'})
        rows = []
        for form in formset.initial_forms:
            values = {}
            for column in columns:
                if column['kind'] == 'readonly':
                    values[column['name']] = _cell(request, inline, form.instance, column['name'])
                else:
                    values[column['name']] = _bound_value(request, form[column['name']], column['kind'])
            rows.append({'pk': str(form.instance.pk), 'label': str(form.instance), 'values': values})
        defaults = {column['name']: _bound_value(request, empty_form[column['name']], column['kind']) for column in columns if column['kind'] != 'readonly'}
        inlines.append({
            'prefix': prefix,
            'verbose_name': str(capfirst(inline.verbose_name or inline.model._meta.verbose_name)),
            'verbose_name_plural': str(capfirst(inline.verbose_name_plural or inline.model._meta.verbose_name_plural)),
            'tabular': isinstance(inline, admin.TabularInline),
            'columns': columns,
            'rows': rows,
            'defaults': defaults,
            'extra': formset.extra,
            'max_num': formset.max_num,
            'min_num': formset.min_num,
            'can_delete': bool(formset.can_delete and inline.has_delete_permission(request, obj if change else None)),
            'can_add': bool(inline.has_add_permission(request, obj if change else None)),
            'can_change': bool(inline.has_change_permission(request, obj if change else None)),
        })
    return inlines


# ── POST data reconstruction (React payload → Django form data) ────────────

def _put_value(data, name, kind, value):
    if kind in {'readonly', 'password_hash', 'file', 'image'}:
        return
    if kind == 'checkbox':
        if value in (True, 'true', 'on', '1', 1):
            data[name] = 'on'
        return
    if kind == 'multiselect':
        data.setlist(name, [str(item) for item in (value or [])])
        return
    if kind == 'datetime':
        text = str(value or '').replace('T', ' ').strip()
        date_part, _, time_part = text.partition(' ')
        data[f'{name}_0'] = date_part
        data[f'{name}_1'] = time_part
        data[name] = text
        return
    data[name] = '' if value is None else str(value)


def _build_form_data(form_class, payload):
    data = QueryDict(mutable=True)
    values = payload.get('fields') or {}
    probe = form_class()
    for name, field in probe.fields.items():
        kind = _widget_type(field)
        if name in values:
            _put_value(data, name, kind, values[name])
    for name in payload.get('clear') or []:
        data[f'{name}-clear'] = 'on'
    return data


def _formsets_from_payload(request, model_admin, obj, change, payload, files):
    inline_payload = payload.get('inlines') or {}
    formsets, inline_instances = [], []
    args = [request, obj] if change else [request]
    prefixes = {}
    for FormSet, inline in model_admin.get_formsets_with_inlines(*args):
        prefix = FormSet.get_default_prefix()
        prefixes[prefix] = prefixes.get(prefix, 0) + 1
        if prefixes[prefix] != 1 or not prefix:
            prefix = f'{prefix}-{prefixes[prefix]}'
        rows = inline_payload.get(prefix, [])
        existing = [row for row in rows if row.get('pk')]
        new = [row for row in rows if not row.get('pk')]
        rows = existing + new
        data = QueryDict(mutable=True)
        data[f'{prefix}-TOTAL_FORMS'] = str(len(rows))
        data[f'{prefix}-INITIAL_FORMS'] = str(len(existing))
        data[f'{prefix}-MIN_NUM_FORMS'] = '0'
        data[f'{prefix}-MAX_NUM_FORMS'] = '1000'
        probe = FormSet(instance=obj, prefix=prefix, queryset=inline.get_queryset(request)).empty_form
        pk_name = FormSet.model._meta.pk.name
        for index, row in enumerate(rows):
            row_prefix = f'{prefix}-{index}'
            data[f'{row_prefix}-{pk_name}'] = str(row.get('pk') or '')
            if row.get('delete'):
                data[f'{row_prefix}-DELETE'] = 'on'
            values = row.get('values') or {}
            for name, field in probe.fields.items():
                if name in values:
                    _put_value(data, f'{row_prefix}-{name}', _widget_type(field), values[name])
            for name in row.get('clear') or []:
                data[f'{row_prefix}-{name}-clear'] = 'on'
        formset = FormSet(data=data, files=files, instance=obj, prefix=prefix, queryset=inline.get_queryset(request))
        if not inline.has_change_permission(request, obj if change else None):
            for index, form in enumerate(formset.initial_forms):
                if inline.has_delete_permission(request, obj) and f'{prefix}-{index}-DELETE' in data:
                    continue
                form._errors = {}
                form.cleaned_data = form.initial
        formsets.append(formset)
        inline_instances.append(inline)
    return formsets, inline_instances


def _form_errors(form, formsets):
    errors = {name: [str(message) for message in messages_] for name, messages_ in form.errors.items()}
    inline_errors = {}
    for formset in formsets:
        rows = []
        for form_ in formset.forms:
            rows.append({name: [str(m) for m in msgs] for name, msgs in form_.errors.items()})
        non_form = [str(m) for m in formset.non_form_errors()]
        if any(rows) or non_form:
            inline_errors[formset.prefix] = {'rows': rows, 'non_form_errors': non_form}
    return {'fields': errors, 'inlines': inline_errors}


def _payload(request):
    raw = request.data.get('payload')
    if raw is None:
        return dict(request.data)
    try:
        return json.loads(raw)
    except (TypeError, ValueError) as exc:
        raise ValidationError({'payload': 'JSON invalide.'}) from exc


def _consume_messages(dj):
    return [{'level': message.level_tag, 'message': str(message)} for message in messages.get_messages(dj)]


def _log_entry(entry):
    return {
        'id': entry.pk,
        'action_time': entry.action_time.isoformat(),
        'user': str(entry.user) if entry.user_id else None,
        'action_flag': entry.action_flag,
        'action': {1: 'addition', 2: 'change', 3: 'deletion'}.get(entry.action_flag, 'change'),
        'object_repr': entry.object_repr,
        'object_id': entry.object_id,
        'content_type': str(capfirst(entry.content_type.name)) if entry.content_type_id else None,
        'app_label': entry.content_type.app_label if entry.content_type_id else None,
        'model_name': entry.content_type.model if entry.content_type_id else None,
        'change_message': entry.get_change_message(),
        'is_deletion': entry.is_deletion(),
    }


def _deletion_summary(model_admin, objs, request):
    deleted, model_count, perms_needed, protected = model_admin.get_deleted_objects(objs, request)

    def clean(items):
        result = []
        for item in items:
            if isinstance(item, list):
                result.append(clean(item))
            else:
                result.append(strip_tags(str(item)))
        return result

    return {
        'deleted_objects': clean(deleted),
        'model_count': [{'name': str(name), 'count': count} for name, count in dict(model_count).items()],
        'perms_lacking': sorted(str(perm) for perm in perms_needed),
        'protected': clean(protected),
    }


# ── views ───────────────────────────────────────────────────────────────────

class MirrorView(APIView):
    permission_classes = [AdminMirrorPermission]
    parser_classes = [JSONParser, MultiPartParser, FormParser]


class AdminIndexView(MirrorView):
    """Equivalent of /admin/ : app list + "Mes actions récentes"."""

    def get(self, request):
        dj = _dj(request)
        app_list = []
        for app in admin.site.get_app_list(dj):
            app_list.append({
                'name': str(app['name']),
                'app_label': app['app_label'],
                'models': [{
                    'name': str(model['name']),
                    'object_name': model['object_name'],
                    'model_name': model['object_name'].lower(),
                    'perms': model['perms'],
                } for model in app['models']],
            })
        recent = LogEntry.objects.filter(user=request.user).select_related('content_type', 'user')[:10]
        return Response({
            'site_header': str(admin.site.site_header),
            'site_title': str(admin.site.site_title),
            'index_title': str(admin.site.index_title),
            'user': {'username': request.user.get_username(), 'is_superuser': request.user.is_superuser},
            'app_list': app_list,
            'recent_actions': [_log_entry(entry) for entry in recent],
        })


class AdminChangeListView(MirrorView):
    """Equivalent of /admin/<app>/<model>/ (GET: list, POST: list_editable save)."""

    def _changelist(self, dj, model_admin):
        try:
            return model_admin.get_changelist_instance(dj)
        except IncorrectLookupParameters as exc:
            raise ValidationError({'detail': 'Paramètres de filtre invalides.'}) from exc

    def get(self, request, app_label, model_name):
        dj = _dj(request)
        model, model_admin = _model_admin(app_label, model_name)
        if not model_admin.has_view_or_change_permission(dj):
            raise PermissionDenied
        cl = self._changelist(dj, model_admin)
        columns = [name for name in cl.list_display if name != 'action_checkbox']
        headers = [header for name, header in zip(cl.list_display, result_headers(cl)) if name != 'action_checkbox']
        editable_fields = []
        editable_values = {}
        if cl.list_editable and model_admin.has_change_permission(dj):
            FormSet = model_admin.get_changelist_formset(dj)
            formset = FormSet(queryset=cl.result_list)
            empty_form = formset.empty_form
            for name in cl.list_editable:
                schema = _field_schema(dj, empty_form, name)
                schema.pop('value', None)
                editable_fields.append(schema)
            for form in formset.forms:
                editable_values[str(form.instance.pk)] = {
                    field['name']: _bound_value(dj, form[field['name']], field['kind']) for field in editable_fields
                }
        rows = []
        for obj in cl.result_list:
            rows.append({
                'pk': str(obj.pk),
                'repr': str(obj),
                'cells': {name: _cell(dj, model_admin, obj, name) for name in columns},
                'editable': editable_values.get(str(obj.pk), {}),
            })
        filters = []
        for spec in cl.filter_specs:
            filters.append({
                'title': str(spec.title),
                'choices': [{
                    'display': strip_tags(str(choice['display'])),
                    'selected': bool(choice['selected']),
                    'query_string': choice['query_string'],
                } for choice in spec.choices(cl)],
            })
        hierarchy = date_hierarchy(cl) if cl.date_hierarchy else None
        actions = []
        if model_admin.get_actions(dj):
            actions = [{'name': name, 'label': str(label)} for name, label in model_admin.get_action_choices(dj, default_choices=[])]
        return Response({
            'app_label': app_label,
            'model_name': model_name,
            'verbose_name': str(capfirst(model._meta.verbose_name)),
            'verbose_name_plural': str(capfirst(model._meta.verbose_name_plural)),
            'columns': [{
                'name': name,
                'label': strip_tags(str(header['text'])),
                'sortable': bool(header.get('sortable')),
                'sorted': bool(header.get('sorted')),
                'ascending': bool(header.get('ascending')),
                'sort_priority': header.get('sort_priority', 0),
                'url_primary': header.get('url_primary'),
                'url_remove': header.get('url_remove'),
                'url_toggle': header.get('url_toggle'),
                'is_link': name in (cl.list_display_links or ()),
            } for name, header in zip(columns, headers)],
            'rows': rows,
            'result_count': cl.result_count,
            'full_result_count': cl.full_result_count,
            'page': cl.page_num,
            'num_pages': cl.paginator.num_pages,
            'per_page': cl.list_per_page,
            'show_all_allowed': cl.can_show_all,
            'search_enabled': bool(cl.search_fields),
            'search_help_text': str(cl.search_help_text or ''),
            'query': cl.query,
            'filters': filters,
            'clear_filters_query': cl.clear_all_filters_qs if cl.has_active_filters else None,
            'date_hierarchy': None if not hierarchy or not hierarchy.get('show') else {
                'field': cl.date_hierarchy,
                'back': hierarchy.get('back'),
                'choices': [{'link': choice['link'], 'title': str(choice['title'])} for choice in hierarchy.get('choices', [])],
            },
            'list_editable': editable_fields,
            'actions': actions,
            'actions_selection_counter': model_admin.actions_selection_counter,
            'perms': {
                'add': model_admin.has_add_permission(dj),
                'change': model_admin.has_change_permission(dj),
                'delete': model_admin.has_delete_permission(dj),
                'view': model_admin.has_view_permission(dj),
            },
        })

    def post(self, request, app_label, model_name):
        """Save list_editable changes: {"rows": {"<pk>": {"field": value}}}."""
        dj = _dj(request)
        model, model_admin = _model_admin(app_label, model_name)
        if not model_admin.has_change_permission(dj):
            raise PermissionDenied
        changes = (request.data.get('rows') or {})
        FormClass = model_admin.get_changelist_form(dj)
        probe = FormClass()
        errors, saved = {}, 0
        with transaction.atomic():
            for pk, values in changes.items():
                obj = _get_object(dj, model_admin, pk)
                data = QueryDict(mutable=True)
                initial = FormClass(instance=obj)
                for name, field in probe.fields.items():
                    kind = _widget_type(field)
                    value = values.get(name, _bound_value(dj, initial[name], kind))
                    _put_value(data, name, kind, value)
                form = FormClass(data, instance=obj)
                if not form.is_valid():
                    errors[pk] = {name: [str(m) for m in msgs] for name, msgs in form.errors.items()}
                    continue
                if form.has_changed():
                    obj = model_admin.save_form(dj, form, change=True)
                    model_admin.save_model(dj, obj, form, change=True)
                    model_admin.save_related(dj, form, formsets=[], change=True)
                    model_admin.log_change(dj, obj, model_admin.construct_change_message(dj, form, None))
                    saved += 1
            if errors:
                transaction.set_rollback(True)
                return Response({'errors': errors}, status=status.HTTP_400_BAD_REQUEST)
        return Response({'saved': saved, 'messages': [{'level': 'success', 'message': f'{saved} {model._meta.verbose_name if saved == 1 else model._meta.verbose_name_plural} ont été modifié(e)s avec succès.'}]})


class AdminActionView(MirrorView):
    """Run a changelist action (e.g. delete_selected) on selected rows."""

    def post(self, request, app_label, model_name):
        dj = _dj(request)
        model, model_admin = _model_admin(app_label, model_name)
        action_name = request.data.get('action')
        actions = model_admin.get_actions(dj)
        if action_name not in actions:
            raise ValidationError({'action': 'Action inconnue.'})
        func = actions[action_name][0]
        cl = AdminChangeListView()._changelist(dj, model_admin)
        queryset = cl.get_queryset(dj)
        if not request.data.get('select_across'):
            selected = [str(pk) for pk in (request.data.get('selected') or [])]
            if not selected:
                raise ValidationError({'selected': 'Des éléments doivent être sélectionnés afin d’appliquer les actions sur ceux-ci. Aucun élément n’a été modifié.'})
            queryset = queryset.filter(pk__in=selected)
        if action_name == 'delete_selected':
            if not model_admin.has_delete_permission(dj):
                raise PermissionDenied
            summary = _deletion_summary(model_admin, queryset, dj)
            if not request.data.get('confirm'):
                return Response({'confirmation_required': True, 'count': queryset.count(), **summary})
            if summary['protected'] or summary['perms_lacking']:
                raise PermissionDenied
            count = queryset.count()
            if count:
                model_admin.log_deletions(dj, queryset)
                model_admin.delete_queryset(dj, queryset)
                name = model._meta.verbose_name if count == 1 else model._meta.verbose_name_plural
                return Response({'messages': [{'level': 'success', 'message': f'{count} {name} supprimé(e)s avec succès.'}]})
            return Response({'messages': []})
        dj.POST = QueryDict(mutable=True)
        dj.POST.setlist(ACTION_CHECKBOX_NAME, [str(pk) for pk in queryset.values_list('pk', flat=True)])
        dj.POST['action'] = action_name
        func(model_admin, dj, queryset)
        return Response({'messages': _consume_messages(dj)})


class AdminChangeFormView(MirrorView):
    """Equivalent of add/ and <pk>/change/ (GET: form schema, POST: save)."""

    def _context(self, request, app_label, model_name, pk):
        dj = _dj(request)
        model, model_admin = _model_admin(app_label, model_name)
        obj = _get_object(dj, model_admin, pk) if pk is not None else None
        change = obj is not None
        if change:
            if not model_admin.has_view_or_change_permission(dj, obj):
                raise PermissionDenied
        elif not model_admin.has_add_permission(dj):
            raise PermissionDenied
        return dj, model, model_admin, obj, change

    def get(self, request, app_label, model_name, pk=None):
        dj, model, model_admin, obj, change = self._context(request, app_label, model_name, pk)
        can_change = model_admin.has_change_permission(dj, obj) if change else True
        fieldsets = model_admin.get_fieldsets(dj, obj)
        FormClass = model_admin.get_form(dj, obj, change=change, fields=None)
        readonly = list(model_admin.get_readonly_fields(dj, obj))
        if change and not can_change:
            readonly = list(_flatten_fieldsets(fieldsets))
        form = FormClass(instance=obj)
        return Response({
            'app_label': app_label,
            'model_name': model_name,
            'verbose_name': str(capfirst(model._meta.verbose_name)),
            'verbose_name_plural': str(capfirst(model._meta.verbose_name_plural)),
            'pk': str(obj.pk) if obj else None,
            'repr': str(obj) if obj else None,
            'is_user_model': model._meta.label_lower == 'auth.user',
            'has_file_field': form.is_multipart(),
            'fieldsets': _form_payload(dj, model_admin, form, fieldsets, readonly, obj),
            'inlines': _inline_payload(dj, model_admin, obj, change),
            'perms': {
                'change': bool(can_change),
                'delete': bool(change and model_admin.has_delete_permission(dj, obj)),
                'add': bool(model_admin.has_add_permission(dj)),
            },
            'save_as': model_admin.save_as,
        })

    def post(self, request, app_label, model_name, pk=None):
        dj, model, model_admin, obj, change = self._context(request, app_label, model_name, pk)
        if change and not model_admin.has_change_permission(dj, obj):
            raise PermissionDenied
        payload = _payload(request)
        files = request.FILES
        FormClass = model_admin.get_form(dj, obj, change=change, fields=None)
        data = _build_form_data(FormClass, payload)
        form = FormClass(data, files, instance=obj)
        formsets, inline_instances = _formsets_from_payload(dj, model_admin, form.instance if not change else obj, change, payload, files)
        form_valid = form.is_valid()
        if form_valid:
            new_object = model_admin.save_form(dj, form, change=change)
        else:
            new_object = form.instance
        if form_valid and all_valid(formsets):
            with transaction.atomic():
                model_admin.save_model(dj, new_object, form, change)
                model_admin.save_related(dj, form, formsets, change)
                message = model_admin.construct_change_message(dj, form, formsets, not change)
                if change:
                    model_admin.log_change(dj, new_object, message)
                else:
                    model_admin.log_addition(dj, new_object, message)
            verb = 'modifié(e)' if change else 'ajouté(e)'
            return Response({
                'pk': str(new_object.pk),
                'repr': str(new_object),
                'messages': [{'level': 'success', 'message': f'L’objet {model._meta.verbose_name} « {new_object} » a été {verb} avec succès.'}],
            }, status=status.HTTP_200_OK if change else status.HTTP_201_CREATED)
        return Response({'errors': _form_errors(form, formsets)}, status=status.HTTP_400_BAD_REQUEST)


class AdminDeleteView(MirrorView):
    """Equivalent of <pk>/delete/ (GET: summary of what will be deleted, POST: delete)."""

    def _context(self, request, app_label, model_name, pk):
        dj = _dj(request)
        model, model_admin = _model_admin(app_label, model_name)
        obj = _get_object(dj, model_admin, pk)
        if not model_admin.has_delete_permission(dj, obj):
            raise PermissionDenied
        return dj, model, model_admin, obj

    def get(self, request, app_label, model_name, pk):
        dj, model, model_admin, obj = self._context(request, app_label, model_name, pk)
        return Response({'repr': str(obj), 'verbose_name': str(model._meta.verbose_name), **_deletion_summary(model_admin, [obj], dj)})

    def post(self, request, app_label, model_name, pk):
        dj, model, model_admin, obj = self._context(request, app_label, model_name, pk)
        summary = _deletion_summary(model_admin, [obj], dj)
        if summary['protected'] or summary['perms_lacking']:
            raise PermissionDenied
        obj_display = str(obj)
        model_admin.log_deletions(dj, [obj])
        model_admin.delete_model(dj, obj)
        return Response({'messages': [{'level': 'success', 'message': f'L’objet {model._meta.verbose_name} « {obj_display} » a été supprimé avec succès.'}]})


class AdminHistoryView(MirrorView):
    """Equivalent of <pk>/history/."""

    def get(self, request, app_label, model_name, pk):
        dj = _dj(request)
        model, model_admin = _model_admin(app_label, model_name)
        obj = _get_object(dj, model_admin, pk)
        if not model_admin.has_view_or_change_permission(dj, obj):
            raise PermissionDenied
        entries = LogEntry.objects.filter(
            object_id=str(obj.pk), content_type=ContentType.objects.get_for_model(model, for_concrete_model=False),
        ).select_related('user', 'content_type').order_by('action_time')
        return Response({'repr': str(obj), 'entries': [_log_entry(entry) for entry in entries]})


class AdminUserPasswordView(MirrorView):
    """Equivalent of auth/user/<pk>/password/ (UserAdmin.user_change_password)."""

    def post(self, request, pk):
        from django.contrib.auth import get_user_model

        dj = _dj(request)
        User = get_user_model()
        model, model_admin = _model_admin(User._meta.app_label, User._meta.model_name)
        user = _get_object(dj, model_admin, pk)
        if not model_admin.has_change_permission(dj, user):
            raise PermissionDenied
        data = QueryDict(mutable=True)
        for key in ('password1', 'password2', 'usable_password'):
            if request.data.get(key) is not None:
                data[key] = str(request.data.get(key))
        form = model_admin.change_password_form(user, data)
        if not form.is_valid():
            return Response({'errors': {name: [str(m) for m in msgs] for name, msgs in form.errors.items()}}, status=status.HTTP_400_BAD_REQUEST)
        form.save()
        model_admin.log_change(dj, user, model_admin.construct_change_message(dj, form, None))
        if user.pk == request.user.pk:
            update_session_auth_hash(dj, form.user)
        return Response({'messages': [{'level': 'success', 'message': 'Le mot de passe a été modifié avec succès.'}]})
