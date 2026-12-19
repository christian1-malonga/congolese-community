from datetime import date, timedelta
from unittest import mock

from django.core.cache import cache
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from census.views import CensusDataCreateView


class CensusDataApiTests(APITestCase):
    def setUp(self):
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
            'field_of_study': 'Informatique',
            'year_of_arrival': '2021-09-01',
            'passport_number': 'OB1234567',
            'passport_expiration_date': '2030-05-20',
            'is_ill': False,
            'father_name': 'Jean Kabila',
            'father_phone': '+243811111111',
            'mother_name': 'Marie Kabila',
            'mother_phone': '+243822222222',
        }
        payload.update(overrides)
        return payload

    def test_student_submission_is_created(self):
        response = self.client.post(reverse('census-create'), self.valid_payload(), format='json')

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
        response = self.client.post(reverse('census-create'), payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['status'], 'worker')
        self.assertIsNone(response.data['faculty'])
        self.assertIsNone(response.data['student_number'])

    def test_student_submission_rejects_missing_academic_fields(self):
        payload = self.valid_payload(department='', level_of_study='')
        response = self.client.post(reverse('census-create'), payload, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('status', response.data)

    def test_post_name_is_required(self):
        response = self.client.post(reverse('census-create'), self.valid_payload(post_name=''), format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('post_name', response.data)

    def test_future_birth_date_is_rejected(self):
        future_date = (date.today() + timedelta(days=1)).isoformat()
        response = self.client.post(
            reverse('census-create'),
            self.valid_payload(date_of_birth=future_date),
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('date_of_birth', response.data)

    def test_unknown_city_is_rejected(self):
        response = self.client.post(
            reverse('census-create'),
            self.valid_payload(city_of_residence='Paris'),
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('city_of_residence', response.data)

    def test_location_is_optional(self):
        payload = self.valid_payload(latitude=None, longitude=None)
        response = self.client.post(reverse('census-create'), payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)

    def test_apartment_number_is_no_longer_asked(self):
        payload = self.valid_payload()
        payload.pop('apartment_number', None)
        response = self.client.post(reverse('census-create'), payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)

    def test_every_common_required_field_is_rejected_when_missing(self):
        required_fields = (
            'first_name', 'last_name', 'post_name', 'gender', 'place_of_birth',
            'date_of_birth', 'home_country_residence', 'street_name', 'building_name',
            'door_number', 'city_of_residence',
            'email', 'phone_number', 'whatsapp_number', 'field_of_study',
            'year_of_arrival', 'passport_number', 'passport_expiration_date',
            'father_name', 'father_phone', 'mother_name', 'mother_phone',
        )
        for field in required_fields:
            with self.subTest(field=field):
                payload = self.valid_payload(**{field: ''})
                response = self.client.post(reverse('census-create'), payload, format='json')
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn(field, response.data)

    def test_health_details_are_required_when_health_condition_is_declared(self):
        response = self.client.post(
            reverse('census-create'),
            self.valid_payload(is_ill=True, illness_type='', other_illness=''),
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('illness_type', response.data)

    def test_other_health_condition_requires_details(self):
        response = self.client.post(
            reverse('census-create'),
            self.valid_payload(is_ill=True, illness_type='other', other_illness=''),
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('other_illness', response.data)

