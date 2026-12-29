import datetime

from django.contrib.auth.models import User
from django.core.cache import cache
from django.db import IntegrityError, connection, transaction
from django.test import TestCase
from django.test.utils import CaptureQueriesContext
from django.utils import timezone
from rest_framework.test import APIClient

from content.models import ContentMedia, Event, EventRegistration, FAQ, Mandate, Member, NewsArticle
from core.models import UserProfile
from gallery.models import GalleryHighlight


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


class ContentPageTests(TestCase):
    def test_article_keeps_its_date_and_sends_its_media(self):
        # bulk_create: the cover is only a name here, there is no file to resize.
        GalleryHighlight.objects.bulk_create([GalleryHighlight(title='Album', cover_image='gallery/covers/a.jpg')])
        album = GalleryHighlight.objects.get(title='Album')
        article = NewsArticle.objects.create(title='A', content='Texte', date=datetime.date(2024, 1, 1), album=album)
        ContentMedia.objects.create(article=article, file='content/media/b.jpg', order=2)
        ContentMedia.objects.create(article=article, file='content/media/a.mp4', poster='content/posters/a.jpg', order=1)
        body = APIClient().get(f'/api/news/{article.pk}/').json()
        self.assertEqual(body['date'], '2024-01-01')
        self.assertEqual([item['type'] for item in body['media']], ['video', 'image'])
        self.assertEqual(body['album'], {'id': album.pk, 'title': 'Album'})
        self.assertNotIn('media', APIClient().get('/api/news/').json()[0])

        GalleryHighlight.objects.filter(pk=album.pk).update(is_active=False)
        self.assertIsNone(APIClient().get(f'/api/news/{article.pk}/').json()['album'])

    def test_article_without_date_gets_today(self):
        self.assertEqual(NewsArticle.objects.create(title='A', content='T').date, timezone.localdate())

    def test_media_needs_exactly_one_page(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            ContentMedia.objects.create(file='content/media/a.jpg')


class ListSpeedTests(TestCase):
    def queries(self, address):
        cache.clear()
        with CaptureQueriesContext(connection) as asked:
            answer = self.client.get(address)
        self.assertEqual(answer.status_code, 200)
        return len(asked), answer.json()

    def test_more_events_do_not_ask_the_database_more_often(self):
        def add(count):
            for number in range(count):
                event = Event.objects.create(title=f'Fête {number}', description='x', date='2030-01-10', capacity=1)
                EventRegistration.objects.create(event=event, name='Ana', email=f'ana{number}@example.com')
        add(2)
        before, _ = self.queries('/api/events/')
        add(6)
        after, answer = self.queries('/api/events/')
        self.assertEqual(after, before)
        events = answer if isinstance(answer, list) else answer['results']
        self.assertEqual({(event['registrations_count'], event['is_full']) for event in events}, {(1, True)})

    def test_more_committee_members_do_not_ask_the_database_more_often(self):
        mandate = Mandate.objects.create(academic_year='2026-2027', start_date=datetime.date(2026, 9, 1), end_date=datetime.date(2027, 8, 31))
        Member.objects.bulk_create(Member(name=f'Membre {number}', role='Membre', mandate=mandate) for number in range(2))
        before, _ = self.queries('/api/members/')
        Member.objects.bulk_create(Member(name=f'Autre {number}', role='Membre', mandate=mandate) for number in range(6))
        self.assertEqual(self.queries('/api/members/')[0], before)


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


class ServicePageTests(TestCase):
    """The guides and shuttles of the Services page come from the database."""

    def test_the_default_guides_and_lines_are_listed(self):
        guides = self.client.get('/api/services/').json()
        self.assertEqual([guide['icon'] for guide in guides], ['passport', 'residence', 'card'])
        self.assertIn('https://e-nif.dgirdc.cd/', ' '.join(guides[0]['steps'][0]['points']))
        self.assertTrue(guides[0]['documents'])
        lines = self.client.get('/api/shuttle-lines/').json()
        self.assertEqual(len(lines), 8)
        self.assertEqual(lines[0]['stops'][0], 'NEU Campus Main Station (8th Dormitory)')

    def test_a_hidden_guide_is_not_listed_and_lines_are_split(self):
        from .models import Service, ServiceStep
        Service.objects.update(is_active=False)
        guide = Service.objects.create(title='Ouvrir un compte', summary='La banque.', icon='money', notes='- Venez tôt\n\n• Prenez votre passeport')
        ServiceStep.objects.create(service=guide, title='Aller à la banque', points='Prendre le bus\n\n  Attention : fermée le dimanche  ')
        [listed] = self.client.get('/api/services/').json()
        self.assertEqual(listed['notes'], ['Venez tôt', 'Prenez votre passeport'])
        self.assertEqual(listed['steps'][0]['points'], ['Prendre le bus', 'Attention : fermée le dimanche'])

    def test_visitors_cannot_change_a_guide(self):
        self.assertEqual(self.client.post('/api/services/', {'title': 'x'}).status_code, 405)


class FacultyPageTests(TestCase):
    """The faculties come from the database, without example deans, and count the census by faculty."""

    def test_the_faculties_are_listed_without_example_contacts(self):
        faculties = self.client.get('/api/faculties/').json()
        self.assertEqual(len(faculties), 20)
        self.assertEqual(sum(len(faculty['departments']) for faculty in faculties), 108)
        text = str(faculties)
        for invented in ('John Doe', 'Jane Smith', '@neu.edu'):
            self.assertNotIn(invented, text)

    def test_hidden_faculties_and_departments_are_not_listed(self):
        from .models import Department, Faculty
        Faculty.objects.filter(name='Faculty of Law').update(is_active=False)
        Department.objects.filter(name='Department of Mechanical Engineering').update(is_active=False)
        faculties = self.client.get('/api/faculties/').json()
        self.assertNotIn('Faculty of Law', [faculty['name'] for faculty in faculties])
        engineering = next(faculty for faculty in faculties if faculty['name'] == 'Faculty of Engineering')
        self.assertNotIn('Department of Mechanical Engineering', [item['name'] for item in engineering['departments']])

    def test_students_are_counted_by_faculty_with_numbers_only(self):
        from census.models import CensusData
        for name, faculty in (('A', 'Faculty of Engineering'), ('B', 'Engineering'), ('C', 'faculty of  engineering '), ('D', 'Faculty of Law')):
            CensusData.objects.create(
                first_name=name, last_name='Test', gender='male', place_of_birth='Kinshasa', date_of_birth='2000-01-01',
                status='student', email=f'{name}@example.com', faculty=faculty, department='Department of Civil Engineering',
            )
        faculties = {faculty['name']: faculty for faculty in self.client.get('/api/faculties/').json()}
        self.assertEqual(faculties['Faculty of Engineering']['congolese_students'], 3)
        self.assertEqual(faculties['Faculty of Law']['congolese_students'], 1)
        self.assertEqual(faculties['Faculty of Medicine']['congolese_students'], 0)
        self.assertNotIn('A@example.com', str(faculties))


class AboutPageTests(TestCase):
    """The About page is read by everyone and edited only by the president or an administrator."""

    def setUp(self):
        cache.clear()
        self.client = APIClient()

    def _signed_in(self, role):
        user = User.objects.create_user(username=f'{role}@example.com', email=f'{role}@example.com', password='x' * 16)
        profile, _ = UserProfile.objects.get_or_create(user=user)
        profile.role = role
        profile.save()
        self.client.force_authenticate(user)
        return user

    def test_everyone_reads_the_page_with_its_advisor(self):
        data = self.client.get('/api/about/').json()
        self.assertEqual(data['title'], 'Une famille congolaise au cœur de NEU')
        self.assertEqual(data['advisor_name'], 'Nick Kabongo')
        self.assertEqual(len(data['history']), 4)

    def test_visitors_and_members_cannot_edit(self):
        self.assertIn(self.client.patch('/api/about/', {'title': 'X'}, format='json').status_code, (401, 403))
        self._signed_in('member')
        self.assertEqual(self.client.patch('/api/about/', {'title': 'X'}, format='json').status_code, 403)

    def test_the_president_edits_texts_and_lists(self):
        self._signed_in('president')
        response = self.client.patch('/api/about/', {
            'title': 'Nouveau titre',
            'values': [{'title': ' Paix ', 'text': 'Vivre ensemble.'}],
            'history': [{'year': '2019', 'title': 'Début', 'text': 'La naissance.'}],
        }, format='json')
        self.assertEqual(response.status_code, 200)
        data = self.client.get('/api/about/').json()
        self.assertEqual(data['title'], 'Nouveau titre')
        self.assertEqual(data['values'], [{'title': 'Paix', 'text': 'Vivre ensemble.'}])

    def test_lists_sent_from_a_form_are_read(self):
        self._signed_in('admin')
        response = self.client.patch('/api/about/', {'mission_points': '["Un", "Deux"]'}, format='multipart')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.get('/api/about/').json()['mission_points'], ['Un', 'Deux'])

    def test_incomplete_items_and_outside_links_are_refused(self):
        self._signed_in('president')
        self.assertEqual(self.client.patch('/api/about/', {'values': [{'title': 'Paix'}]}, format='json').status_code, 400)
        self.assertEqual(self.client.patch('/api/about/', {'activities': [{'title': 'A', 'text': 'B', 'link': 'https://evil.example'}]}, format='json').status_code, 400)

    def test_there_is_only_one_page(self):
        self._signed_in('president')
        self.client.patch('/api/about/', {'title': 'Un'}, format='json')
        self.client.patch('/api/about/', {'title': 'Deux'}, format='json')
        from content.models import AboutPage
        self.assertEqual(AboutPage.objects.count(), 1)
        self.assertEqual(self.client.post('/api/about/', {'title': 'Trois'}, format='json').status_code, 405)
