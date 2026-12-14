import datetime
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory

from django.contrib.auth.models import User
from django.core.cache import cache
from django.core.management import CommandError, call_command
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from census.models import CensusData
from content.models import Alumni, Mandate, Member
from core.models import MembershipPayment, Notification, UserProfile


class PresidentSpaceTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()

    def _sign_in(self, role):
        user = User.objects.create_user(f'{role}@example.com', f'{role}@example.com', 'Test-pass-123')
        UserProfile.objects.update_or_create(user=user, defaults={'role': role, 'approval_status': 'approved'})
        self.client.force_authenticate(user)

    def test_president_without_census_record_can_read_opportunities(self):
        self._sign_in('president')
        self.assertEqual(self.client.get('/api/opportunities/').status_code, 200)

    def test_member_without_census_record_still_cannot_read_opportunities(self):
        self._sign_in('member')
        self.assertEqual(self.client.get('/api/opportunities/').status_code, 403)

    def test_president_can_list_database_records(self):
        self._sign_in('president')
        response = self.client.get('/api/admin/database/census_censusdata/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['count'], 0)

    def test_member_cannot_list_database_records(self):
        self._sign_in('member')
        self.assertEqual(self.client.get('/api/admin/database/census_censusdata/').status_code, 403)


class TestAccountsCommandTests(TestCase):
    def _run(self, folder, *args, debug=True):
        with override_settings(DEBUG=debug, BASE_DIR=Path(folder)):
            call_command('create_test_accounts', *args, stdout=StringIO())

    def test_creates_working_accounts_then_removes_them(self):
        with TemporaryDirectory() as folder:
            credentials = Path(folder) / '.env.test-accounts'
            self._run(folder)
            values = dict(line.split('=', 1) for line in credentials.read_text(encoding='utf-8').splitlines() if '=' in line)
            self.assertTrue(self.client.login(username=values['PRESIDENT_EMAIL'], password=values['PRESIDENT_PASSWORD']))
            self.assertTrue(self.client.login(username=values['MEMBER_EMAIL'], password=values['MEMBER_PASSWORD']))

            self._run(folder, '--remove')
            self.assertFalse(credentials.exists())
        self.assertFalse(User.objects.exists())
        self.assertFalse(CensusData.objects.exists())

    def test_refuses_to_run_outside_debug(self):
        with TemporaryDirectory() as folder, self.assertRaises(CommandError):
            self._run(folder, debug=False)
        self.assertFalse(User.objects.exists())


def month(offset=0):
    today = timezone.localdate()
    index = today.year * 12 + today.month - 1 + offset
    return datetime.date(index // 12, index % 12 + 1, 1)


class ManagedCase(TestCase):
    def setUp(self):
        cache.clear()
        self.president = self._account('president')
        self.member = self._account('member')
        self.client = APIClient()
        self.client.force_authenticate(self.president)

    def _account(self, role):
        user = User.objects.create_user(f'{role}@example.com', f'{role}@example.com', 'Test-pass-123')
        UserProfile.objects.update_or_create(user=user, defaults={'role': role, 'approval_status': 'approved'})
        return user


class DuesTests(ManagedCase):
    url = '/api/membership/payments/'

    def _start(self, offset):
        return self.client.patch(self.url, {'user_id': self.member.id, 'dues_start': month(offset).isoformat()}, format='json')

    def _pay(self, offset, amount=200):
        return self.client.post(self.url, {'user_id': self.member.id, 'payment_month': month(offset).isoformat(), 'amount': amount}, format='json')

    def _own(self):
        client = APIClient()
        client.force_authenticate(self.member)
        return client.get(self.url).data

    def test_new_member_has_no_arrears(self):
        dues = self._own()
        self.assertTrue(dues['up_to_date'])
        self.assertEqual(dues['debt_amount'], 0)
        self.assertFalse(dues['alert'])

    def test_alert_starts_after_three_full_unpaid_months(self):
        self._start(-2)
        self.assertEqual(self._own()['debt_amount'], 400)
        self.assertFalse(self._own()['alert'])
        self._start(-3)
        self.assertTrue(self._own()['alert'])
        self.assertTrue(Notification.objects.filter(user=self.member, title='Alerte cotisation impayée').exists())

    def test_payment_updates_the_member_account_immediately(self):
        self._start(-1)
        self.assertEqual(self._pay(-1, 150).data['debt_amount'], 50)
        self.assertEqual(self._own()['debt_amount'], 50)
        self.assertTrue(self._pay(-1, 200).data['up_to_date'])
        self.assertTrue(self._own()['up_to_date'])
        self.assertEqual(MembershipPayment.objects.filter(user=self.member).count(), 1)

    def test_president_can_clear_arrears_and_undo_a_payment(self):
        self._start(-8)
        self.assertEqual(self._own()['debt_amount'], 1600)
        self.assertTrue(self._start(0).data['up_to_date'])
        self._start(-1)
        self._pay(-1)
        response = self.client.delete(self.url, {'user_id': self.member.id, 'payment_month': month(-1).isoformat()}, format='json')
        self.assertEqual(response.data['debt_amount'], 200)

    def test_invalid_input_is_refused(self):
        for data in ({'payment_month': 'bad', 'amount': 200}, {'payment_month': month().isoformat(), 'amount': 0}, {'payment_month': month().isoformat(), 'amount': 'x'}):
            self.assertEqual(self.client.post(self.url, {'user_id': self.member.id, **data}, format='json').status_code, 400)
        self.assertEqual(self.client.patch(self.url, {'user_id': self.member.id, 'dues_start': ''}, format='json').status_code, 400)

    def test_member_cannot_change_dues_or_see_others(self):
        self.client.force_authenticate(self.member)
        self.assertEqual(self._start(0).status_code, 403)
        self.assertEqual(self._pay(0).status_code, 403)
        self.assertEqual(self.client.delete(self.url, {'user_id': self.member.id}, format='json').status_code, 403)
        self.assertNotIsInstance(self.client.get(self.url, {'overview': 1}).data, list)

    def test_overview_lists_approved_accounts(self):
        self.assertEqual({row['email'] for row in self.client.get(self.url, {'overview': 1}).data}, {'president@example.com', 'member@example.com'})

    def test_approval_starts_dues_this_month(self):
        UserProfile.objects.filter(user=self.member).update(approval_status='pending')
        self.client.post(f'/api/admin/approve-account/{self.member.id}/', {'action': 'approve'}, format='json')
        self.assertEqual(UserProfile.objects.get(user=self.member).dues_start_date, month())


class MandateTests(ManagedCase):
    def _open(self, title='Nouveau'):
        today = timezone.localdate()
        return self.client.post('/api/admin/mandates/', {'title': title, 'academic_year': '2030 - 2031', 'start_date': today.isoformat(), 'end_date': (today + datetime.timedelta(days=300)).isoformat()}, format='json')

    def test_opening_a_mandate_keeps_past_dates_and_president_access(self):
        today = timezone.localdate()
        past = Mandate.objects.create(title='Passé', start_date=today - datetime.timedelta(days=400), end_date=today - datetime.timedelta(days=40))
        running = Mandate.objects.create(title='En cours', start_date=today - datetime.timedelta(days=30), end_date=today + datetime.timedelta(days=30))
        self.assertEqual(self._open().status_code, 201)
        past.refresh_from_db()
        running.refresh_from_db()
        self.assertEqual(past.end_date, today - datetime.timedelta(days=40))
        self.assertEqual(running.end_date, today - datetime.timedelta(days=1))
        self.assertEqual(UserProfile.objects.get(user=self.president).role, 'president')

    def test_members_stay_in_their_own_mandate(self):
        first, second = self._open('A').data['id'], self._open('B').data['id']
        created = self.client.post('/api/members/', {'name': 'Ana', 'role': 'Trésorière', 'position': 'treasury', 'mandate': first}, format='multipart')
        self.assertEqual(created.data['mandate'], first)
        moved = self.client.patch(f"/api/members/{created.data['id']}/", {'mandate': second}, format='multipart')
        self.assertEqual(moved.status_code, 200, moved.data)
        self.assertEqual(moved.data['mandate'], second)

    def test_mandate_can_be_edited_and_only_deleted_when_empty(self):
        mandate_id = self._open().data['id']
        url = f'/api/admin/mandates/{mandate_id}/'
        self.assertEqual(self.client.patch(url, {'title': 'Corrigé'}, format='json').data['title'], 'Corrigé')
        self.assertEqual(self.client.patch(url, {'end_date': '2001-01-01'}, format='json').status_code, 400)
        member = Member.objects.create(name='Ana', role='Présidente', mandate_id=mandate_id)
        self.assertEqual(self.client.delete(url).status_code, 400)
        self.client.post(f'/api/admin/members/{member.id}/transfer-alumni/')
        self.assertEqual(Alumni.objects.get().academic_year, '2030 - 2031')
        self.assertEqual(self.client.delete(url).status_code, 204)
        self.client.force_authenticate(self.member)
        self.assertEqual(self.client.patch(url, {'title': 'x'}, format='json').status_code, 403)


class MemberCensusTests(ManagedCase):
    form = {
        'first_name': 'Ana', 'last_name': 'Test', 'post_name': 'B', 'gender': 'Female', 'place_of_birth': 'Kinshasa', 'date_of_birth': '2000-01-01',
        'status': 'worker', 'profession': 'Infirmière', 'field_of_study': 'Santé', 'year_of_arrival': '2022-01-01', 'home_country_residence': 'Kinshasa',
        'street_name': 'A', 'building_name': 'B', 'apartment_number': '1', 'door_number': '1', 'city_of_residence': 'Girne', 'latitude': 35.1, 'longitude': 33.3,
        'email': 'member@example.com', 'phone_number': '1', 'whatsapp_number': '1', 'passport_number': 'P1', 'passport_expiration_date': '2031-01-01', 'is_ill': False,
        'father_name': 'F', 'father_phone': '1', 'mother_name': 'M', 'mother_phone': '1',
    }

    def test_form_sent_while_signed_in_shows_in_the_member_space(self):
        self.client.force_authenticate(self.member)
        self.assertEqual(self.client.post('/api/censusdata/', self.form, format='json').status_code, 201)
        record = self.client.get('/api/auth/me/').data['user']['census_record']
        self.assertEqual(record['passport_expiration_date'], '2031-01-01')

    def test_notifications_can_be_marked_as_read(self):
        Notification.objects.create(user=self.member, title='a', body='b')
        self.client.force_authenticate(self.member)
        self.client.post('/api/notifications/')
        self.assertTrue(self.client.get('/api/notifications/').data[0]['is_read'])
