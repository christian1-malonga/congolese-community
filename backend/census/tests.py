import os
import zipfile
from datetime import date, timedelta
from io import BytesIO
from tempfile import TemporaryDirectory
from unittest import mock

from django.contrib.auth.models import User
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse
from PIL import Image
from rest_framework import status
from rest_framework.test import APITestCase

from census.models import CensusData
from census.passport import PASSPORT_MAX_BYTES
from census.views import CensusDataCreateView
from core.models import UserProfile


def picture(kind='PNG'):
    buffer = BytesIO()
    Image.new('RGB', (20, 20), 'white').save(buffer, kind)
    return buffer.getvalue()


def word(*names):
    buffer = BytesIO()
    with zipfile.ZipFile(buffer, 'w') as archive:
        for name in names:
            archive.writestr(name, 'x')
    return buffer.getvalue()


def old_word(*streams):
    return b'\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1' + b'\0' * 504 + b''.join(name.encode('utf-16-le') for name in streams)


class CensusTestCase(APITestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = folder.name
        override = override_settings(PRIVATE_MEDIA_ROOT=self.folder)
        override.enable()
        self.addCleanup(override.disable)
        # These tests check form validation, not rate limiting.
        cache.clear()
        patcher = mock.patch.object(CensusDataCreateView, 'throttle_scope', None)
        patcher.start()
        self.addCleanup(patcher.stop)

    def valid_payload(self, **overrides):
        payload = {
            'first_name': 'Amina',
            'last_name': 'Kabila',
            'post_name': 'Nsimba',
            'gender': 'Female',
            'place_of_birth': 'Kinshasa',
            'date_of_birth': '2000-05-20',
            'status': 'student',
            'student_number': 'NEU2025001',
            'faculty': 'Faculté d’ingénierie',
            'department': 'Informatique',
            'level_of_study': 'Licence 3',
            'home_country_residence': 'Kinshasa, Gombe',
            'street_name': 'Avenue de la Paix',
            'building_name': 'Résidence NEUCA',
            'door_number': '12',
            'city_of_residence': 'Lefkoşa',
            'latitude': 35.1856,
            'longitude': 33.3823,
            'email': 'amina@example.com',
            'phone_number': '+905331234567',
            'whatsapp_number': '+243812345678',
            'year_of_arrival': '2021-09-01',
            'passport_number': 'OB1234567',
            'passport_expiration_date': '2030-05-20',
            'is_ill': False,
            'father_name': 'Jean Kabila',
            'father_phone': '+243811111111',
            'mother_name': 'Marie Kabila',
            'mother_phone': '+243822222222',
            'passport_file': SimpleUploadedFile('passeport.png', picture()),
        }
        payload.update(overrides)
        return {field: value for field, value in payload.items() if value is not None}

    def files(self):
        return [name for _, _, names in os.walk(self.folder) for name in names]


class CensusDataApiTests(CensusTestCase):

    def test_student_submission_is_created(self):
        response = self.client.post(reverse('census-create'), self.valid_payload(), format='multipart')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['email'], 'amina@example.com')
        self.assertEqual(response.data['status'], 'student')

    def test_worker_submission_requires_profession_and_arrival_date(self):
        payload = self.valid_payload(
            status='worker',
            profession='Consultante',
            year_of_arrival='2022-09-01',
            faculty=None,
            department=None,
            level_of_study=None,
            student_number=None,
        )
        response = self.client.post(reverse('census-create'), payload, format='multipart')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['status'], 'worker')
        self.assertIsNone(response.data['faculty'])
        self.assertIsNone(response.data['student_number'])

    def test_student_submission_rejects_missing_academic_fields(self):
        payload = self.valid_payload(department='', level_of_study='')
        response = self.client.post(reverse('census-create'), payload, format='multipart')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('status', response.data)

    def test_post_name_is_required(self):
        response = self.client.post(reverse('census-create'), self.valid_payload(post_name=''), format='multipart')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('post_name', response.data)

    def test_passport_number_must_look_like_one(self):
        for number, expected in (('P1', 400), ('bonjour', 400), ('ob 123-4567', 201)):
            with self.subTest(number=number):
                response = self.client.post(reverse('census-create'), self.valid_payload(passport_number=number), format='multipart')
                self.assertEqual(response.status_code, expected)
        self.assertEqual(CensusData.objects.get().passport_number, 'OB1234567')

    def test_future_birth_date_is_rejected(self):
        future_date = (date.today() + timedelta(days=1)).isoformat()
        response = self.client.post(
            reverse('census-create'),
            self.valid_payload(date_of_birth=future_date),
            format='multipart',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('date_of_birth', response.data)

    def test_unknown_city_is_rejected(self):
        response = self.client.post(
            reverse('census-create'),
            self.valid_payload(city_of_residence='Paris'),
            format='multipart',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('city_of_residence', response.data)

    def test_location_is_optional(self):
        payload = self.valid_payload(latitude=None, longitude=None)
        response = self.client.post(reverse('census-create'), payload, format='multipart')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)

    def test_apartment_number_is_no_longer_asked(self):
        payload = self.valid_payload()
        payload.pop('apartment_number', None)
        response = self.client.post(reverse('census-create'), payload, format='multipart')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)

    def test_every_common_required_field_is_rejected_when_missing(self):
        required_fields = (
            'first_name', 'last_name', 'post_name', 'gender', 'place_of_birth',
            'date_of_birth', 'home_country_residence', 'street_name', 'building_name',
            'door_number', 'city_of_residence',
            'email', 'phone_number', 'whatsapp_number',
            'year_of_arrival', 'passport_number', 'passport_expiration_date',
            'father_name', 'father_phone', 'mother_name', 'mother_phone',
        )
        for field in required_fields:
            with self.subTest(field=field):
                payload = self.valid_payload(**{field: ''})
                response = self.client.post(reverse('census-create'), payload, format='multipart')
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn(field, response.data)

    def test_health_details_are_required_when_health_condition_is_declared(self):
        response = self.client.post(
            reverse('census-create'),
            self.valid_payload(is_ill=True, illness_type='', other_illness=''),
            format='multipart',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('illness_type', response.data)

    def test_other_health_condition_requires_details(self):
        response = self.client.post(
            reverse('census-create'),
            self.valid_payload(is_ill=True, illness_type='other', other_illness=''),
            format='multipart',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('other_illness', response.data)

    def test_copy_of_the_passport_is_required(self):
        response = self.client.post(reverse('census-create'), self.valid_payload(passport_file=None), format='multipart')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(list(response.data), ['passport_file'])

    def test_the_answer_says_a_passport_was_sent_but_never_where_it_is(self):
        response = self.client.post(reverse('census-create'), self.valid_payload(), format='multipart')
        self.assertTrue(response.data['has_passport_file'])
        self.assertNotIn('passport_file', response.data)
        self.assertNotIn('field_of_study', response.data)

    def test_accepted_files(self):
        accepted = {
            'photo.jpg': (picture('JPEG'), '.jpg'), 'PHOTO.JPEG': (picture('JPEG'), '.jpg'), 'photo.png': (picture(), '.png'),
            'scan.pdf': (b'%PDF-1.4 test', '.pdf'), 'page.doc': (old_word('WordDocument'), '.doc'),
            'page.docx': (word('[Content_Types].xml', 'word/document.xml'), '.docx'),
            # A picture renamed by a phone keeps its true type.
            'faux-nom.jpg': (picture(), '.png'),
        }
        for name, (content, extension) in accepted.items():
            with self.subTest(name=name):
                response = self.client.post(reverse('census-create'), self.valid_payload(passport_file=SimpleUploadedFile(name, content)), format='multipart')
                self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
                self.assertTrue(CensusData.objects.get(pk=response.data['id']).passport_file.name.endswith(extension))

    def test_refused_files(self):
        refused = {
            'virus.exe': b'MZ' + b'0' * 50, 'page.html': b'<script>alert(1)</script>', 'faux.png': b'pas une image', 'faux.pdf': b'texte',
            'dessin.gif': picture('GIF'), 'tableau.xlsx': word('xl/workbook.xml'), 'tableau.xls': old_word('Workbook'),
            'macros.docm': word('word/document.xml', 'word/vbaProject.bin'), 'macros.doc': old_word('WordDocument', '_VBA_PROJECT'),
            'casse.docx': b'PK\x03\x04 casse', 'vide.png': b'', 'lourd.pdf': b'%PDF-' + b'0' * PASSPORT_MAX_BYTES,
        }
        for name, content in refused.items():
            with self.subTest(name=name):
                response = self.client.post(reverse('census-create'), self.valid_payload(passport_file=SimpleUploadedFile(name, content)), format='multipart')
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn('passport_file', response.data)
        self.assertEqual(self.files(), [])


class PassportFileTests(CensusTestCase):
    def setUp(self):
        super().setUp()
        self.owner = self._account('owner@example.com', 'user')
        self.other = self._account('other@example.com', 'user')
        self.president = self._account('president@example.com', 'president')
        self.client.force_authenticate(self.owner)
        self.record = CensusData.objects.get(pk=self.client.post(reverse('census-create'), self.valid_payload(), format='multipart').data['id'])
        self.url = f'/api/census-admin/{self.record.pk}/passport/'

    def _account(self, email, role):
        user = User.objects.create_user(email, email, 'Mot-de-passe-test-1')
        UserProfile.objects.update_or_create(user=user, defaults={'role': role, 'approval_status': 'approved'})
        return user

    def _open(self, user):
        self.client.force_authenticate(user)
        response = self.client.get(self.url)
        return response, b''.join(response.streaming_content) if response.streaming else b''

    def test_only_the_owner_and_the_president_can_open_it(self):
        for user in (self.owner, self.president):
            response, content = self._open(user)
            self.assertEqual((response.status_code, content), (200, picture()))
            self.assertEqual(response['Cache-Control'], 'private, no-store')
            self.assertEqual(response['X-Content-Type-Options'], 'nosniff')
        self.assertEqual(self._open(self.other)[0].status_code, 404)
        self.assertIn(self._open(None)[0].status_code, (401, 403))

    def test_nobody_else_can_replace_it(self):
        for user, codes in ((self.other, (404,)), (None, (401, 403))):
            self.client.force_authenticate(user)
            response = self.client.post(self.url, {'passport_file': SimpleUploadedFile('p.pdf', b'%PDF-1.4')}, format='multipart')
            self.assertIn(response.status_code, codes)
        self.assertEqual(self._open(self.owner)[1], picture())

    def test_the_public_media_address_does_not_give_it(self):
        self.record.refresh_from_db()
        self.assertEqual(self.client.get(f'/media/{self.record.passport_file.name}').status_code, 404)

    def test_a_new_copy_replaces_the_old_one(self):
        response = self.client.post(self.url, {'passport_file': SimpleUploadedFile('mon passeport.pdf', b'%PDF-1.4 neuf')}, format='multipart')
        self.assertEqual(response.status_code, 200, response.data)
        response, content = self._open(self.owner)
        self.assertEqual((response['Content-Type'], content), ('application/pdf', b'%PDF-1.4 neuf'))
        self.assertEqual(len(self.files()), 1)

    def test_a_wrong_file_keeps_the_old_copy(self):
        response = self.client.post(self.url, {'passport_file': SimpleUploadedFile('faux.pdf', b'texte')}, format='multipart')
        self.assertEqual(response.status_code, 400)
        self.assertIn('JPEG', response.data['error'])
        self.assertEqual(self._open(self.owner)[1], picture())

    def test_a_word_file_is_downloaded(self):
        content = word('[Content_Types].xml', 'word/document.xml')
        self.client.post(self.url, {'passport_file': SimpleUploadedFile('p.docx', content)}, format='multipart')
        response, received = self._open(self.president)
        self.assertTrue(response['Content-Disposition'].startswith('attachment'))
        self.assertEqual(received, content)

    def test_a_form_without_passport_can_still_be_corrected(self):
        self.record.refresh_from_db()
        self.record.passport_file.delete()
        response = self.client.patch(f'/api/census-admin/{self.record.pk}/', {'profession': '', 'department': 'Génie civil'}, format='json')
        self.assertEqual(response.status_code, 200, response.data)
        self.assertFalse(response.data['has_passport_file'])
        self.assertEqual(self._open(self.owner)[0].status_code, 404)

    def test_deleting_the_form_deletes_the_file(self):
        self.client.force_authenticate(self.president)
        self.assertEqual(self.client.delete(f'/api/census-admin/{self.record.pk}/').status_code, 204)
        self.assertEqual(self.files(), [])
