from django.contrib.auth.models import User
from django.core.cache import cache
from django.test import TestCase
from rest_framework.test import APIClient

from content.models import Event, EventRegistration, FAQ
from core.models import UserProfile


class EventRegistrationTests(TestCase):
    def setUp(self):
        cache.clear()
        self.event = Event.objects.create(title='Gala', description='Soirée', date='2030-01-10', capacity=2)
        self.url = f'/api/events/{self.event.pk}/registration/'

    def test_anonymous_registration_and_duplicate(self):
        c = APIClient()
        res = c.post(self.url, {'name': 'Awa', 'email': 'awa@example.com', 'phone': '+90'}, format='json')
        self.assertEqual(res.status_code, 201, res.content)
        self.assertEqual(res.json()['registrations_count'], 1)
        again = c.post(self.url, {'name': 'Awa', 'email': 'AWA@example.com'}, format='json')
        self.assertEqual(again.status_code, 200)
        self.assertEqual(EventRegistration.objects.count(), 1)
        missing = c.post(self.url, {'name': 'Sans mail'}, format='json')
        self.assertEqual(missing.status_code, 400)

    def test_capacity_is_enforced(self):
        c = APIClient()
        c.post(self.url, {'name': 'A', 'email': 'a@example.com'}, format='json')
        c.post(self.url, {'name': 'B', 'email': 'b@example.com'}, format='json')
        full = c.post(self.url, {'name': 'C', 'email': 'c@example.com'}, format='json')
        self.assertEqual(full.status_code, 400)
        self.assertTrue(c.get(f'/api/events/{self.event.pk}/').json()['is_full'])

    def test_member_register_and_unregister(self):
        user = User.objects.create_user('jean', 'jean@example.com', 'Jean-pass-123', first_name='Jean', last_name='K')
        c = APIClient()
        c.force_authenticate(user)
        res = c.post(self.url, {}, format='json')
        self.assertEqual(res.status_code, 201, res.content)
        self.assertTrue(res.json()['registered'])
        self.assertEqual(EventRegistration.objects.get().name, 'Jean K')
        self.assertTrue(c.get(self.url).json()['registered'])
        res = c.delete(self.url)
        self.assertEqual(res.status_code, 200)
        self.assertFalse(res.json()['registered'])
        self.assertEqual(EventRegistration.objects.count(), 0)

    def test_inactive_event_refuses_registration(self):
        self.event.is_active = False
        self.event.save()
        res = APIClient().post(self.url, {'name': 'A', 'email': 'a@example.com'}, format='json')
        self.assertEqual(res.status_code, 400)

    def test_registrations_list_is_for_presidency_only(self):
        EventRegistration.objects.create(event=self.event, name='A', email='a@example.com')
        url = f'/api/events/{self.event.pk}/registrations/'
        self.assertIn(APIClient().get(url).status_code, (401, 403))
        pres = User.objects.create_user('pres', 'p@example.com', 'Pres-pass-123')
        profile, _ = UserProfile.objects.get_or_create(user=pres)
        profile.role = 'president'
        profile.approval_status = 'approved'
        profile.save()
        c = APIClient()
        c.force_authenticate(pres)
        res = c.get(url)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.json()), 1)


class PaginationTests(TestCase):
    def setUp(self):
        for i in range(25):
            FAQ.objects.create(question=f'Q{i}', answer='A', order=i)

    def test_plain_list_without_page_param(self):
        res = APIClient().get('/api/faqs/')
        self.assertEqual(res.status_code, 200)
        self.assertIsInstance(res.json(), list)

    def test_paginated_when_page_requested(self):
        res = APIClient().get('/api/faqs/', {'page': 2, 'page_size': 10})
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body['count'], 25)
        self.assertEqual(len(body['results']), 10)


class ThrottlingTests(TestCase):
    def setUp(self):
        cache.clear()

    def tearDown(self):
        cache.clear()

    def test_contact_form_is_rate_limited(self):
        c = APIClient()
        codes = []
        for i in range(7):
            res = c.post('/api/messages/', {
                'sender_name': 'X', 'sender_email': 'x@example.com',
                'subject': 'S', 'message_body': f'Bonjour {i}',
            }, format='json')
            codes.append(res.status_code)
        self.assertNotEqual(codes[0], 429, codes)
        self.assertIn(429, codes)
