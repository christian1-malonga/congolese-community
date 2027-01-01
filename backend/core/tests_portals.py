import datetime
from decimal import Decimal
from io import BytesIO
from tempfile import TemporaryDirectory

from django.contrib.auth.models import User
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.utils import timezone
from PIL import Image
from rest_framework.test import APIClient

from census.models import CensusData
from content.models import Alumni, Mandate, Member
from core.models import CashEntry, MembershipPayment, Notification, UserProfile
from marketplace.models import Brand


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

    def _approve(self, **data):
        UserProfile.objects.filter(user=self.member).update(approval_status='pending', dues_start_date=None)
        return self.client.post(f'/api/admin/approve-account/{self.member.id}/', {'action': 'approve', **data}, format='json')

    def test_approval_starts_dues_this_month(self):
        self._approve()
        self.assertEqual(UserProfile.objects.get(user=self.member).dues_start_date, month())

    def test_president_chooses_the_first_month_when_approving(self):
        self.assertEqual(self._approve(dues_start=f'{month(-2):%Y-%m}').status_code, 200)
        own = self._own()
        self.assertEqual((own['dues_start'], own['debt_amount']), (month(-2), 400))
        self.assertIn(f'{month(-2):%m/%Y}', Notification.objects.get(user=self.member, title='Compte approuvé').body)

    def test_a_wrong_first_month_leaves_the_account_waiting(self):
        for wrong in ('bad', '1990-01', 12):
            self.assertEqual(self._approve(dues_start=wrong).status_code, 400)
            self.assertEqual(UserProfile.objects.get(user=self.member).approval_status, 'pending')

    def test_a_refusal_needs_no_month(self):
        response = self._approve(action='reject', dues_start='bad')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(UserProfile.objects.get(user=self.member).approval_status, 'rejected')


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
        'status': 'worker', 'profession': 'Infirmière', 'year_of_arrival': '2022-01-01', 'home_country_residence': 'Kinshasa',
        'street_name': 'A', 'building_name': 'B', 'door_number': '1', 'city_of_residence': 'Girne', 'latitude': 35.1, 'longitude': 33.3,
        'email': 'member@example.com', 'phone_number': '1', 'whatsapp_number': '1', 'passport_number': 'OB1234567', 'passport_expiration_date': '2031-01-01', 'is_ill': False,
        'father_name': 'F', 'father_phone': '1', 'mother_name': 'M', 'mother_phone': '1',
    }

    def test_form_sent_while_signed_in_shows_in_the_member_space(self):
        self.client.force_authenticate(self.member)
        with TemporaryDirectory() as folder, override_settings(PRIVATE_MEDIA_ROOT=folder):
            form = {**self.form, 'passport_file': SimpleUploadedFile('p.pdf', b'%PDF-1.4')}
            self.assertEqual(self.client.post('/api/censusdata/', form, format='multipart').status_code, 201)
        record = self.client.get('/api/auth/me/').data['user']['census_record']
        self.assertEqual(record['passport_expiration_date'], '2031-01-01')

    def test_notifications_can_be_marked_as_read(self):
        Notification.objects.create(user=self.member, title='a', body='b')
        self.client.force_authenticate(self.member)
        self.client.post('/api/notifications/')
        self.assertTrue(self.client.get('/api/notifications/').data[0]['is_read'])


class SiteContentTests(TestCase):
    """Events, news and businesses managed from the president's space."""

    def setUp(self):
        cache.clear()
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        settings = override_settings(MEDIA_ROOT=folder.name)
        settings.enable()
        self.addCleanup(settings.disable)
        self.client = APIClient()
        self.public = APIClient()
        self.president = self._user('president')
        self.client.force_authenticate(self.president)

    def _user(self, role):
        user = User.objects.create_user(f'{role}@example.com', f'{role}@example.com', 'Test-pass-123')
        UserProfile.objects.update_or_create(user=user, defaults={'role': role, 'approval_status': 'approved'})
        return user

    def _picture(self):
        data = BytesIO()
        Image.new('RGB', (60, 40), 'navy').save(data, 'PNG')
        return SimpleUploadedFile('photo.png', data.getvalue(), 'image/png')

    def test_new_event_is_public_until_hidden(self):
        created = self.client.post('/api/events/', {
            'title': 'Match', 'description': 'Finale', 'category': 'sports', 'date': '2027-03-01', 'capacity': '', 'image': self._picture(),
        })
        self.assertEqual(created.status_code, 201, created.data)
        self.assertIsNone(created.data['capacity'])
        self.assertEqual(len(self.public.get('/api/events/').data), 1)

        url = f"/api/events/{created.data['id']}/"
        self.assertEqual(self.client.patch(url, {'is_active': 'false'}).status_code, 200)
        self.assertEqual(len(self.public.get('/api/events/').data), 0)
        self.assertEqual(self.public.get(url).status_code, 404)
        self.assertEqual(len(self.client.get('/api/events/').data), 1)

    def test_hidden_news_is_only_visible_to_managers(self):
        created = self.client.post('/api/news/', {'title': 'Titre', 'content': 'Texte', 'is_active': 'false'})
        self.assertEqual(created.status_code, 201, created.data)
        self.assertEqual(len(self.public.get('/api/news/').data), 0)
        self.assertEqual(len(self.client.get('/api/news/').data), 1)

    def test_president_manages_businesses_and_articles(self):
        brand = self.client.post('/api/marketplace/brands/', {
            'name': 'Mama Cuisine', 'short_tagline': 'Plats', 'full_description': 'Cuisine', 'owner_name': 'Ada',
            'owner_position': 'Fondatrice', 'whatsapp_number': '+905000000000', 'image': self._picture(),
        })
        self.assertEqual(brand.status_code, 201, brand.data)
        article = self.client.post('/api/marketplace/articles/', {'brand': brand.data['id'], 'name': 'Pondu', 'price': '150 TL', 'image': self._picture()})
        self.assertEqual(article.status_code, 201, article.data)
        self.assertEqual(self.public.get(f"/api/marketplace/brands/{brand.data['id']}/").data['articles'][0]['name'], 'Pondu')
        self.assertEqual(self.client.delete(f"/api/marketplace/articles/{article.data['id']}/").status_code, 204)

    def test_new_business_picture_forgets_the_old_crop(self):
        brand = Brand.objects.create(name='A', image='brands/a.png', cropping='0,0,10,10')
        self.assertEqual(self.client.patch(f'/api/marketplace/brands/{brand.pk}/', {'image': self._picture()}).status_code, 200)
        brand.refresh_from_db()
        self.assertNotEqual(brand.cropping, '0,0,10,10')

    def test_members_cannot_publish(self):
        self.client.force_authenticate(self._user('member'))
        for url in ('/api/events/', '/api/news/', '/api/marketplace/brands/', '/api/marketplace/articles/'):
            self.assertEqual(self.client.post(url, {}).status_code, 403, url)


class PresidentHandoverTests(TestCase):
    """A new president gets the presidency; the outgoing one loses it at once, on every device."""

    def setUp(self):
        cache.clear()
        self.admin = User.objects.create_superuser('admin@example.com', 'admin@example.com', 'Admin-pass-123')
        self.old = User.objects.create_user('ancien@example.com', 'ancien@example.com', 'Ancien-pass-123')
        UserProfile.objects.update_or_create(user=self.old, defaults={'role': 'president', 'approval_status': 'approved'})
        self.old_record = CensusData.objects.create(first_name='Ancien', last_name='Président', date_of_birth=timezone.localdate(), email='ancien@example.com', user=self.old, president_designated_at=timezone.now())

    def _hand_over_to(self, record):
        client = APIClient()
        client.force_authenticate(self.admin)
        return client.post('/api/admin/assign-president/', {'census_id': record.pk}, format='json')

    def test_outgoing_president_loses_access_and_is_signed_out(self):
        old_device = APIClient()
        self.assertTrue(old_device.login(username='ancien@example.com', password='Ancien-pass-123'))
        self.assertEqual(old_device.get('/api/admin/pending-accounts/').status_code, 200)

        new = User.objects.create_user('nouveau@example.com', 'nouveau@example.com', 'Nouveau-pass-123')
        UserProfile.objects.update_or_create(user=new, defaults={'role': 'user', 'approval_status': 'approved'})
        record = CensusData.objects.create(first_name='Nouveau', last_name='Président', date_of_birth=timezone.localdate(), email='nouveau@example.com', user=new)
        self.assertEqual(self._hand_over_to(record).status_code, 200)

        self.assertEqual(UserProfile.objects.get(user=new).role, 'president')
        self.assertEqual(UserProfile.objects.get(user=self.old).role, 'user')
        self.assertEqual(old_device.get('/api/auth/me/').json().get('authenticated'), False)
        self.old_record.refresh_from_db()
        self.assertIsNone(self.old_record.president_designated_at)
        self.assertTrue(Notification.objects.filter(user=self.old, title__startswith='Fin de votre mandat').exists())

    def test_designated_person_without_account_becomes_president_on_sign_up(self):
        record = CensusData.objects.create(first_name='Élu', last_name='Nouveau', date_of_birth=timezone.localdate(), email='elu@example.com')
        self.assertEqual(self._hand_over_to(record).status_code, 200)
        self.assertEqual(UserProfile.objects.get(user=self.old).role, 'user')
        response = APIClient().post('/api/auth/register/', {'email': 'elu@example.com', 'password': 'Un-mot-de-passe-solide-42'}, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['user']['role'], 'president')

    def test_only_the_system_administrator_can_name_the_president(self):
        client = APIClient()
        client.force_authenticate(self.old)
        record = CensusData.objects.create(first_name='X', last_name='Y', date_of_birth=timezone.localdate(), email='x@example.com')
        self.assertEqual(client.post('/api/admin/assign-president/', {'census_id': record.pk}, format='json').status_code, 403)


class TreasuryAndRemovalTests(TestCase):
    def setUp(self):
        cache.clear()
        self.admin = User.objects.create_superuser('admin@example.com', 'admin@example.com', 'Admin-pass-123')
        self.president = User.objects.create_user('pres@example.com', 'pres@example.com', 'Pres-pass-123')
        UserProfile.objects.update_or_create(user=self.president, defaults={'role': 'president', 'approval_status': 'approved'})
        self.member = User.objects.create_user('m@example.com', 'm@example.com', 'Membre-pass-123')
        UserProfile.objects.update_or_create(user=self.member, defaults={'role': 'user', 'approval_status': 'approved'})

    def test_the_cash_box_keeps_what_a_former_president_recorded(self):
        today = timezone.localdate()
        MembershipPayment.objects.create(user=self.member, amount=200, payment_month=today.replace(day=1), payment_date=today, recorded_by=self.admin)
        MembershipPayment.objects.create(user=self.president, amount=200, payment_month=today.replace(day=1), payment_date=today, recorded_by=self.admin)
        client = APIClient()
        client.force_authenticate(self.president)
        data = client.get('/api/membership/treasury/').data
        collected = [{'currency': 'TRY', 'symbol': 'TL', 'amount': 400}]
        self.assertEqual((data['total_collected'], data['collected_this_month']), (collected, collected))
        self.assertEqual(len(data['latest']), 2)
        self.assertEqual(len(data['months']), 12)
        # The president is also a member: their own dues are there.
        self.assertEqual(client.get('/api/membership/payments/').data['paid_totals'], [{'currency': 'TRY', 'symbol': 'TL', 'amount': 200}])

    def test_payments_stay_in_the_cash_box_when_the_account_is_deleted(self):
        today = timezone.localdate()
        MembershipPayment.objects.create(user=self.member, amount=200, payment_month=today.replace(day=1), payment_date=today, recorded_by=self.president)
        self.member.delete()
        self.president.delete()
        client = APIClient()
        client.force_authenticate(self.admin)
        data = client.get('/api/membership/treasury/').data
        self.assertEqual(data['total_collected'], [{'currency': 'TRY', 'symbol': 'TL', 'amount': 200}])
        self.assertEqual(data['latest'][0]['member'], 'm@example.com')
        self.assertEqual(data['latest'][0]['recorded_by'], 'pres@example.com')

    def test_members_cannot_see_the_cash_box(self):
        client = APIClient()
        client.force_authenticate(self.member)
        self.assertEqual(client.get('/api/membership/treasury/').status_code, 403)

    def test_administrator_removes_the_president(self):
        client = APIClient()
        client.force_authenticate(self.president)
        self.assertEqual(client.post('/api/admin/remove-president/').status_code, 403)
        client.force_authenticate(self.admin)
        self.assertEqual(client.post('/api/admin/remove-president/').status_code, 200)
        self.assertEqual(UserProfile.objects.get(user=self.president).role, 'user')
        self.assertEqual(client.post('/api/admin/remove-president/').status_code, 404)


class PasswordResetTests(TestCase):
    def setUp(self):
        from django.core.cache import cache
        cache.clear()
        self.user = User.objects.create_user('reset@example.com', 'reset@example.com', 'Ancien-mot-de-passe-42')

    def test_link_sent_and_new_password_set(self):
        from django.core import mail
        response = self.client.post('/api/auth/password-reset/', {'email': 'RESET@example.com'}, content_type='application/json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(mail.outbox), 1)
        link = next(line for line in mail.outbox[0].body.splitlines() if '/reinitialiser-mot-de-passe/' in line)
        uid, token = link.rstrip('/').split('/')[-2:]
        bad = self.client.post('/api/auth/password-reset/confirm/', {'uid': uid, 'token': 'faux', 'password': 'Nouveau-mot-de-passe-42'}, content_type='application/json')
        self.assertEqual(bad.status_code, 400)
        weak = self.client.post('/api/auth/password-reset/confirm/', {'uid': uid, 'token': token, 'password': '123'}, content_type='application/json')
        self.assertEqual(weak.status_code, 400)
        ok = self.client.post('/api/auth/password-reset/confirm/', {'uid': uid, 'token': token, 'password': 'Nouveau-mot-de-passe-42'}, content_type='application/json')
        self.assertEqual(ok.status_code, 200)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password('Nouveau-mot-de-passe-42'))
        again = self.client.post('/api/auth/password-reset/confirm/', {'uid': uid, 'token': token, 'password': 'Encore-un-autre-42'}, content_type='application/json')
        self.assertEqual(again.status_code, 400)

    def test_unknown_email_gets_same_answer(self):
        from django.core import mail
        response = self.client.post('/api/auth/password-reset/', {'email': 'inconnu@example.com'}, content_type='application/json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(mail.outbox), 0)


class OpeningFundTests(ManagedCase):
    """The money collected before the site, when nobody wrote down who had paid."""
    url = '/api/membership/cash/opening/'

    def setUp(self):
        super().setUp()
        record = CensusData.objects.create(first_name='Test', last_name='Membre', date_of_birth=datetime.date(2000, 1, 1), email=self.member.email)
        UserProfile.objects.filter(user=self.member).update(census_record=record)
        self.member = User.objects.get(pk=self.member.pk)

    def _save(self, **amounts):
        return self.client.put(self.url, {'amounts': amounts, 'date': month(-1).isoformat()}, format='json')

    def _held(self, totals):
        return {row['currency']: row['amount'] for row in totals}

    def _report(self, **params):
        client = APIClient()
        client.force_authenticate(self.member)
        return client.get('/api/membership/report/', params).data

    def test_it_counts_in_the_cash_box_only(self):
        response = self._save(TRY='13 000', USD='300,50', EUR='')
        self.assertEqual(response.status_code, 200)
        self.assertEqual([(row['currency'], row['amount']) for row in response.data['amounts']], [('TRY', 13000), ('USD', Decimal('300.50'))])
        MembershipPayment.objects.create(user=self.member, amount=200, payment_month=month())
        CashEntry.objects.create(direction='out', label='Salle', amount=100, date=timezone.localdate())

        treasury = self.client.get('/api/membership/treasury/').data
        before, now = {'TRY': 13000, 'USD': Decimal('300.50')}, {'TRY': 13100, 'USD': Decimal('300.50')}
        self.assertEqual([self._held(treasury[key]) for key in ('opening', 'balance', 'total_collected')], [before, now, {'TRY': 200}])
        report = self._report()
        self.assertEqual([self._held(report[key]) for key in ('opening', 'balance', 'dues', 'income')], [before, now, {'TRY': 200}, {'TRY': 200}])
        # No movement of the year, no name, and nobody's own account changes.
        self.assertEqual([row['label'] for row in report['entries']], ['Salle'])
        self.assertEqual([row['label'] for row in self.client.get('/api/membership/cash/').data], ['Salle'])
        self.assertNotIn('Cotisations reçues avant', str(report))

    def test_it_can_be_corrected_or_removed(self):
        self._save(USD='20')
        self.assertEqual(self._held(self._save(USD='20', TRY='100').data['amounts']), {'TRY': 100, 'USD': 20})
        self.assertEqual(self._save(USD='30').data['amounts'], [{'currency': 'USD', 'symbol': '$', 'amount': 30}])
        self.assertEqual(self._save().data['amounts'], [])
        self.assertFalse(CashEntry.objects.exists())

    def test_a_mistake_changes_nothing(self):
        self._save(TRY='5000')
        for data in ({'amounts': {'TRY': '-4'}}, {'amounts': {'TRY': 'beaucoup'}}, {'amounts': {'GBP': '-5'}}, {'amounts': '5'}, {'amounts': {'TRY': '1'}, 'date': month(2).isoformat()}):
            self.assertEqual(self.client.put(self.url, data, format='json').status_code, 400, data)
        self.assertEqual(CashEntry.objects.get().amount, 5000)

    def test_only_the_bureau_sets_it(self):
        self.client.force_authenticate(self.member)
        self.assertEqual(self._save(TRY='1').status_code, 403)
        self.assertEqual(self.client.get(self.url).status_code, 403)
        self.client.force_authenticate(self.president)
        wrong = {'direction': 'in', 'category': 'opening', 'label': 'Départ', 'amount': '5', 'date': month().isoformat()}
        self.assertEqual(self.client.post('/api/membership/cash/', wrong, format='json').status_code, 400)


class NoOnlinePaymentTests(ManagedCase):
    def test_the_transfer_pages_are_gone(self):
        for path in ('/api/membership/bank/', '/api/membership/claims/', '/api/community/support/'):
            self.assertEqual(self.client.get(path).status_code, 404, path)
