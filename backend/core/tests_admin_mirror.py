import io
import json
import shutil
import tempfile

from django.contrib import admin
from django.contrib.admin.models import LogEntry
from django.contrib.auth.models import User
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from content.models import FAQ, Event, Mandate, Member
from core.models import UserProfile

MEDIA = tempfile.mkdtemp(prefix='test-media-')


def tiny_png():
    from PIL import Image

    buffer = io.BytesIO()
    Image.new('RGB', (4, 4), (30, 60, 120)).save(buffer, format='PNG')
    return buffer.getvalue()


# Models that keep exactly one row; their admin refuses to add another.
SINGLE_ROW_MODELS = {('content', 'aboutpage')}
# Rows written only by members from their portal (the anonymous suggestion box): no add form.
NO_ADD_MODELS = {('community', 'suggestion'), ('community', 'sentmessage'), ('community', 'dailyjobrun')}


@override_settings(MEDIA_ROOT=MEDIA)
class AdminMirrorTests(TestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA, ignore_errors=True)

    def setUp(self):
        cache.clear()
        self.superuser = User.objects.create_superuser('root', 'root@example.com', 'Root-pass-123')
        self.client = APIClient()
        self.client.force_authenticate(self.superuser)

    # ── access ──
    def test_anonymous_and_plain_members_are_refused(self):
        anon = APIClient()
        self.assertIn(anon.get('/api/admin-site/').status_code, (401, 403))
        member = User.objects.create_user('member', 'm@example.com', 'Member-pass-123')
        c = APIClient()
        c.force_authenticate(member)
        self.assertEqual(c.get('/api/admin-site/').status_code, 403)

    def test_president_gets_community_apps_but_not_auth(self):
        president = User.objects.create_user('pres', 'p@example.com', 'Pres-pass-123')
        profile, _ = UserProfile.objects.get_or_create(user=president)
        profile.role = 'president'
        profile.approval_status = 'approved'
        profile.save()
        c = APIClient()
        c.force_authenticate(president)
        res = c.get('/api/admin-site/')
        self.assertEqual(res.status_code, 200, res.content)
        labels = {app['app_label'] for app in res.json()['app_list']}
        self.assertIn('content', labels)
        self.assertNotIn('auth', labels)
        self.assertEqual(c.get('/api/admin-site/auth/user/').status_code, 403)
        self.assertEqual(c.get('/api/admin-site/content/faq/').status_code, 200)
        # The sections of the community life: votes, ideas, calendar, guide and emergency numbers.
        for model in ('poll', 'suggestion', 'academicdate', 'guidestep', 'emergencycontact'):
            with self.subTest(model=model):
                self.assertEqual(c.get(f'/api/admin-site/community/{model}/').status_code, 200)

    # ── every registered model ──
    def test_every_registered_model_changelist_and_add_form(self):
        index = self.client.get('/api/admin-site/')
        self.assertEqual(index.status_code, 200)
        listed = {(a['app_label'], m['model_name']) for a in index.json()['app_list'] for m in a['models']}
        registered = {(m._meta.app_label, m._meta.model_name) for m in admin.site._registry}
        self.assertEqual(listed, registered)
        for app_label, model_name in sorted(registered):
            with self.subTest(model=f'{app_label}.{model_name}'):
                cl = self.client.get(f'/api/admin-site/{app_label}/{model_name}/')
                self.assertEqual(cl.status_code, 200, cl.content[:500])
                self.assertIn('columns', cl.json())
                add = self.client.get(f'/api/admin-site/{app_label}/{model_name}/add/')
                if (app_label, model_name) in SINGLE_ROW_MODELS | NO_ADD_MODELS:
                    # A page with a single row, already created, or rows only members write: no add form.
                    self.assertEqual(add.status_code, 403, add.content[:500])
                    continue
                self.assertEqual(add.status_code, 200, add.content[:500])
                self.assertTrue(add.json()['fieldsets'])

    # ── changelist features ──
    def test_changelist_search_filter_sort_pagination(self):
        for i in range(30):
            FAQ.objects.create(question=f'Question {i:02d}', answer='Réponse', is_active=i % 2 == 0, order=i)
        res = self.client.get('/api/admin-site/content/faq/').json()
        self.assertEqual(res['full_result_count'], 30)
        self.assertEqual(len(res['rows']), min(30, res['per_page']))
        self.assertTrue(res['filters'])
        self.assertEqual([f['name'] for f in res['list_editable']], ['is_active', 'order'])
        self.assertIn('delete_selected', [a['name'] for a in res['actions']])
        search = self.client.get('/api/admin-site/content/faq/', {'q': 'Question 07'}).json()
        self.assertEqual(search['result_count'], 1)
        filtered = self.client.get('/api/admin-site/content/faq/', {'is_active__exact': '1'}).json()
        self.assertEqual(filtered['result_count'], 15)
        self.assertTrue(filtered['clear_filters_query'])
        sorted_ = self.client.get('/api/admin-site/content/faq/', {'o': '-1'}).json()
        self.assertEqual(sorted_['rows'][0]['cells']['question']['value'], 'Question 29')
        bad = self.client.get('/api/admin-site/content/faq/', {'nope__exact': 'x'})
        self.assertEqual(bad.status_code, 400)

    def test_date_hierarchy(self):
        Event.objects.create(title='A', description='d', date='2025-03-01')
        Event.objects.create(title='B', description='d', date='2026-05-01')
        res = self.client.get('/api/admin-site/content/event/').json()
        self.assertIsNotNone(res['date_hierarchy'])
        self.assertEqual(len(res['date_hierarchy']['choices']), 2)

    def test_list_editable_save(self):
        faq = FAQ.objects.create(question='Q', answer='A', is_active=True, order=1)
        res = self.client.post('/api/admin-site/content/faq/', {'rows': {str(faq.pk): {'is_active': False, 'order': 9}}}, format='json')
        self.assertEqual(res.status_code, 200, res.content)
        faq.refresh_from_db()
        self.assertFalse(faq.is_active)
        self.assertEqual(faq.order, 9)
        self.assertTrue(LogEntry.objects.filter(object_id=str(faq.pk), action_flag=2).exists())
        bad = self.client.post('/api/admin-site/content/faq/', {'rows': {str(faq.pk): {'order': -5}}}, format='json')
        self.assertEqual(bad.status_code, 400)

    def test_delete_selected_action_requires_confirmation(self):
        a = FAQ.objects.create(question='A', answer='a')
        b = FAQ.objects.create(question='B', answer='b')
        preview = self.client.post('/api/admin-site/content/faq/action/', {'action': 'delete_selected', 'selected': [a.pk, b.pk]}, format='json')
        self.assertEqual(preview.status_code, 200)
        self.assertTrue(preview.json()['confirmation_required'])
        self.assertEqual(FAQ.objects.count(), 2)
        done = self.client.post('/api/admin-site/content/faq/action/', {'action': 'delete_selected', 'selected': [a.pk], 'confirm': True}, format='json')
        self.assertEqual(done.status_code, 200)
        self.assertEqual(list(FAQ.objects.values_list('pk', flat=True)), [b.pk])
        empty = self.client.post('/api/admin-site/content/faq/action/', {'action': 'delete_selected', 'selected': []}, format='json')
        self.assertEqual(empty.status_code, 400)

    # ── add / change / delete / history ──
    def test_add_change_history_delete_roundtrip(self):
        res = self.client.post('/api/admin-site/content/faq/add/', {'payload': json.dumps({'fields': {'question': 'Nouvelle', 'answer': 'Rép', 'is_active': True, 'order': 3}})}, format='multipart')
        self.assertEqual(res.status_code, 201, res.content)
        pk = res.json()['pk']
        form = self.client.get(f'/api/admin-site/content/faq/{pk}/change/').json()
        values = {f['name']: f['value'] for s in form['fieldsets'] for row in s['rows'] for f in row}
        self.assertEqual(values['question'], 'Nouvelle')
        values['question'] = 'Modifiée'
        values['is_active'] = False
        res = self.client.post(f'/api/admin-site/content/faq/{pk}/change/', {'payload': json.dumps({'fields': values})}, format='multipart')
        self.assertEqual(res.status_code, 200, res.content)
        faq = FAQ.objects.get(pk=pk)
        self.assertEqual(faq.question, 'Modifiée')
        self.assertFalse(faq.is_active)
        invalid = self.client.post(f'/api/admin-site/content/faq/{pk}/change/', {'payload': json.dumps({'fields': {**values, 'question': ''}})}, format='multipart')
        self.assertEqual(invalid.status_code, 400)
        self.assertIn('question', invalid.json()['errors']['fields'])
        history = self.client.get(f'/api/admin-site/content/faq/{pk}/history/').json()
        self.assertEqual([e['action'] for e in history['entries']], ['addition', 'change'])
        summary = self.client.get(f'/api/admin-site/content/faq/{pk}/delete/').json()
        self.assertTrue(summary['deleted_objects'])
        self.assertEqual(self.client.post(f'/api/admin-site/content/faq/{pk}/delete/').status_code, 200)
        self.assertFalse(FAQ.objects.filter(pk=pk).exists())
        self.assertEqual(self.client.get(f'/api/admin-site/content/faq/{pk}/change/').status_code, 404)

    def test_mandate_with_committee_inline(self):
        payload = {
            'fields': {'title': 'Mandat test', 'academic_year': '2026 - 2027', 'president_name': 'X', 'start_date': '2026-09-01', 'end_date': '', 'is_current': True, 'description': ''},
            'inlines': {'members': [
                {'values': {'name': 'Alice', 'role': 'Présidente', 'position': 'presidency', 'academic_year': '2026 - 2027', 'is_current': True, 'is_active': True, 'order': 1}},
                {'values': {'name': 'Bob', 'role': 'Secrétaire', 'position': 'presidency', 'academic_year': '2026 - 2027', 'is_current': True, 'is_active': True, 'order': 2}},
            ]},
        }
        form = self.client.get('/api/admin-site/content/mandate/add/').json()
        self.assertEqual(form['inlines'][0]['prefix'], 'members')
        res = self.client.post('/api/admin-site/content/mandate/add/', {'payload': json.dumps(payload)}, format='multipart')
        self.assertEqual(res.status_code, 201, res.content)
        mandate = Mandate.objects.get(pk=res.json()['pk'])
        self.assertEqual(mandate.members.count(), 2)
        change = self.client.get(f'/api/admin-site/content/mandate/{mandate.pk}/change/').json()
        rows = change['inlines'][0]['rows']
        self.assertEqual(len(rows), 2)
        bob = next(r for r in rows if r['values']['name'] == 'Bob')
        alice = next(r for r in rows if r['values']['name'] == 'Alice')
        fields = {f['name']: f['value'] for s in change['fieldsets'] for row in s['rows'] for f in row}
        upd = {'fields': fields, 'inlines': {'members': [
            {'pk': alice['pk'], 'values': {**alice['values'], 'role': 'Présidente sortante'}},
            {'pk': bob['pk'], 'values': bob['values'], 'delete': True},
        ]}}
        res = self.client.post(f'/api/admin-site/content/mandate/{mandate.pk}/change/', {'payload': json.dumps(upd)}, format='multipart')
        self.assertEqual(res.status_code, 200, res.content)
        self.assertEqual(list(mandate.members.values_list('role', flat=True)), ['Présidente sortante'])
        self.assertFalse(Member.objects.filter(name='Bob').exists())

    def test_file_upload_on_gallery_album_with_inline_images(self):
        form = self.client.get('/api/admin-site/gallery/galleryhighlight/add/').json()
        self.assertEqual(form['inlines'][0]['prefix'], 'images')
        defaults = form['inlines'][0]['defaults']
        payload = {'fields': {'title': 'Album test', 'description': 'desc', 'order': 0}, 'inlines': {'images': [{'values': {**defaults, 'caption': 'photo 1'}}]}}
        files = {
            'payload': json.dumps(payload),
            'cover_image': SimpleUploadedFile('cover.png', tiny_png(), content_type='image/png'),
            'images-0-image': SimpleUploadedFile('p1.png', tiny_png(), content_type='image/png'),
        }
        res = self.client.post('/api/admin-site/gallery/galleryhighlight/add/', files, format='multipart')
        self.assertEqual(res.status_code, 201, res.content)
        from gallery.models import GalleryHighlight
        album = GalleryHighlight.objects.get(pk=res.json()['pk'])
        self.assertTrue(album.cover_image.name.startswith('gallery/covers/'))
        self.assertEqual(album.images.count(), 1)
        change = self.client.get(f'/api/admin-site/gallery/galleryhighlight/{album.pk}/change/').json()
        cover = next(f for s in change['fieldsets'] for row in s['rows'] for f in row if f['name'] == 'cover_image')
        self.assertIn('url', cover['value'])

    def test_member_custom_form_social_fields(self):
        form = self.client.get('/api/admin-site/content/member/add/').json()
        kinds = {f['name']: f['kind'] for s in form['fieldsets'] for row in s['rows'] for f in row}
        self.assertEqual(kinds['mandate'], 'select')
        self.assertEqual(kinds['image'], 'image')
        self.assertEqual(kinds['whatsapp'], 'url')
        payload = {'fields': {'name': 'Carla', 'role': 'Trésorière', 'position': 'presidency', 'academic_year': '2025 - 2026',
                              'is_current': True, 'is_active': True, 'order': 0, 'focus_position': '50% 10%',
                              'whatsapp': 'https://wa.me/123', 'facebook': '', 'instagram': '', 'linkedin': ''}}
        res = self.client.post('/api/admin-site/content/member/add/', {'payload': json.dumps(payload)}, format='multipart')
        self.assertEqual(res.status_code, 201, res.content)
        self.assertEqual(Member.objects.get(pk=res.json()['pk']).social['whatsapp'], 'https://wa.me/123')

    # ── users ──
    def test_user_add_change_and_password(self):
        form = self.client.get('/api/admin-site/auth/user/add/').json()
        names = [f['name'] for s in form['fieldsets'] for row in s['rows'] for f in row]
        self.assertIn('password1', names)
        res = self.client.post('/api/admin-site/auth/user/add/', {'payload': json.dumps({'fields': {'username': 'nouveau', 'usable_password': 'true', 'password1': 'Tres-secret-987', 'password2': 'Tres-secret-987'}})}, format='multipart')
        self.assertEqual(res.status_code, 201, res.content)
        user = User.objects.get(username='nouveau')
        self.assertTrue(user.check_password('Tres-secret-987'))
        change = self.client.get(f'/api/admin-site/auth/user/{user.pk}/change/').json()
        self.assertTrue(change['is_user_model'])
        fields = {f['name']: f for s in change['fieldsets'] for row in s['rows'] for f in row}
        self.assertEqual(fields['groups']['kind'], 'multiselect')
        self.assertEqual(fields['user_permissions']['kind'], 'multiselect')
        values = {n: f['value'] for n, f in fields.items() if f['kind'] not in ('readonly', 'password_hash')}
        values['first_name'] = 'Jean'
        values['is_staff'] = True
        res = self.client.post(f'/api/admin-site/auth/user/{user.pk}/change/', {'payload': json.dumps({'fields': values})}, format='multipart')
        self.assertEqual(res.status_code, 200, res.content)
        user.refresh_from_db()
        self.assertEqual(user.first_name, 'Jean')
        self.assertTrue(user.is_staff)
        self.assertTrue(user.check_password('Tres-secret-987'))
        bad = self.client.post(f'/api/admin-site/auth/user/{user.pk}/password/', {'password1': 'Abc-12345-xyz', 'password2': 'different'}, format='json')
        self.assertEqual(bad.status_code, 400)
        ok = self.client.post(f'/api/admin-site/auth/user/{user.pk}/password/', {'password1': 'Nouveau-mdp-555', 'password2': 'Nouveau-mdp-555'}, format='json')
        self.assertEqual(ok.status_code, 200, ok.content)
        user.refresh_from_db()
        self.assertTrue(user.check_password('Nouveau-mdp-555'))
