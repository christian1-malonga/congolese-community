from django.conf import settings
from django.contrib.auth.models import User
from django.core.cache import cache
from django.test import Client, TestCase, override_settings
from django.urls import resolve, reverse
from rest_framework.test import APIClient

from core.limits import admin_login

CAMPUS = '10.0.0.9'
HOME = '10.0.0.10'
PASSWORD = 'Motdepasse-Essai-2027'


@override_settings(STORAGES={**settings.STORAGES, 'staticfiles': {'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage'}})
class LimitTests(TestCase):
    """On the campus Wi-Fi, everybody has the same Internet address."""

    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)

    def post(self, path, data, address=CAMPUS, browser=None):
        client = APIClient(REMOTE_ADDR=address)
        if browser:
            client.cookies[settings.CSRF_COOKIE_NAME] = browser
        return client.post(path, data, format='json').status_code

    def admin(self, username, password='faux', address=CAMPUS):
        return Client(REMOTE_ADDR=address).post('/admin/login/', {'username': username, 'password': password})

    def test_a_whole_campus_can_sign_in(self):
        for i in range(60):
            User.objects.create_user(f'e{i}@example.com', f'e{i}@example.com', PASSWORD)
        codes = {self.post('/api/auth/login/', {'email': f'e{i}@example.com', 'password': PASSWORD}) for i in range(60)}
        self.assertEqual(codes, {403})  # Right password, account waiting for the president.

    def test_one_account_is_protected_from_guesses(self):
        codes = [self.post('/api/auth/login/', {'email': email, 'password': 'faux'}) for email in ['Boss@example.com', ' boss@example.com '] * 11]
        self.assertEqual(codes, [401] * 20 + [429] * 2)
        # The others, and the same person somewhere else, can still sign in.
        self.assertEqual(self.post('/api/auth/login/', {'email': 'awa@example.com', 'password': 'faux'}), 401)
        self.assertEqual(self.post('/api/auth/login/', {'email': 'boss@example.com', 'password': 'faux'}, HOME), 401)

    def test_changing_the_email_each_time_does_not_escape_the_limit(self):
        codes = [self.post('/api/auth/login/', {'email': f'x{i}@example.com', 'password': 'faux'}) for i in range(301)]
        self.assertEqual((codes[299], codes[300]), (401, 429))

    def test_many_people_can_fill_in_the_census_and_write_to_the_bureau(self):
        for path, field, others in (('/api/censusdata/', 'email', 60), ('/api/messages/', 'sender_email', 40)):
            self.assertEqual({self.post(path, {field: f'e{i}@example.com'}) for i in range(others)}, {400}, path)

    def test_nika_counts_by_browser(self):
        codes = [self.post('/api/chatbot/', {'message': ''}, browser='a' * 32) for _ in range(41)]
        self.assertEqual((codes[39], codes[40]), (400, 429))
        self.assertEqual(self.post('/api/chatbot/', {'message': ''}, browser='b' * 32), 400)

    def test_the_admin_page_refuses_endless_attempts(self):
        User.objects.create_superuser('boss@example.com', 'boss@example.com', PASSWORD)
        self.assertEqual({self.admin('boss@example.com').status_code for _ in range(10)}, {200})
        # Both sign-in pages share the same count.
        self.assertEqual({self.post('/api/auth/login/', {'email': 'boss@example.com', 'password': 'faux'}) for _ in range(10)}, {401})
        refused = self.admin('boss@example.com', PASSWORD)
        self.assertEqual(refused.status_code, 429)
        self.assertIn('Trop d’essais', refused.content.decode())
        self.assertLessEqual(int(refused['Retry-After']), 3600)
        # The page itself still opens, and the administrator can sign in from another place.
        self.assertEqual(Client(REMOTE_ADDR=CAMPUS).get('/admin/login/').status_code, 200)
        self.assertRedirects(self.admin('boss@example.com', PASSWORD, HOME), '/accounts/profile/', fetch_redirect_response=False)

    def test_the_admin_sign_in_address_is_the_limited_one(self):
        self.assertIs(resolve(reverse('admin:login')).func, admin_login)
