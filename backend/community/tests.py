import datetime
import io
import shutil
import tempfile
from decimal import Decimal

from django.contrib.auth.models import User
from django.core import mail
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.utils import timezone
from PIL import Image
from rest_framework.test import APIClient

from census.models import CensusData
from content.models import Event, EventRegistration
from content.reminders import send_event_reminders
from core.models import CashEntry, MembershipPayment, Notification, UserProfile, person_name

from .daily import send_birthday_wishes, send_calendar_reminders, upcoming_birthdays
from .models import AcademicDate, Classified, Poll, PollOption, PollParticipation, SentMessage, StudyResource, Suggestion, Testimonial


def picture(name='photo.png'):
    buffer = io.BytesIO()
    Image.new('RGB', (8, 8), 'orange').save(buffer, 'PNG')
    return SimpleUploadedFile(name, buffer.getvalue(), content_type='image/png')


class CommunityCase(TestCase):
    def setUp(self):
        cache.clear()
        self.media = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.media, ignore_errors=True)
        settings_override = override_settings(MEDIA_ROOT=self.media, PRIVATE_MEDIA_ROOT=self.media)
        settings_override.enable()
        self.addCleanup(settings_override.disable)
        self.president = self._account('president', census=False)
        self.member = self._account('member')
        self.other = self._account('other')
        self.anonymous = APIClient()

    def _account(self, name, census=True, approved=True):
        user = User.objects.create_user(f'{name}@example.com', f'{name}@example.com', 'Test-pass-123')
        record = None
        if census:
            record = CensusData.objects.create(
                user=user, first_name=name.title(), last_name='Kabila', gender='Male', place_of_birth='Lubumbashi',
                date_of_birth=(timezone.localdate() + datetime.timedelta(days=180)).replace(year=2000), status='student', home_country_residence='Lubumbashi',
                city_of_residence='Nicosie', email=f'{name}@example.com', phone_number='+90 555 000 0000',
                faculty='Ingénierie',
            )
        role = 'president' if name == 'president' else 'member'
        UserProfile.objects.update_or_create(user=user, defaults={'role': role, 'approval_status': 'approved' if approved else 'pending', 'census_record': record})
        return user

    def client_for(self, user):
        client = APIClient()
        client.force_authenticate(user)
        return client


class PublicPagesTests(CommunityCase):
    def test_emergency_numbers_are_public(self):
        phones = [item['phone'] for item in self.anonymous.get('/api/community/emergency/').data]
        self.assertIn('112', phones)

    def test_testimonial_waits_for_the_bureau(self):
        response = self.client_for(self.member).post('/api/community/testimonials/', {'quote': 'La NEUCA m’a accueilli dès mon arrivée à Chypre.', 'role': 'Étudiant'}, format='multipart')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(self.anonymous.get('/api/community/testimonials/').data, [])
        self.assertTrue(Notification.objects.filter(user=self.president, title='Témoignage à valider').exists())
        Testimonial.objects.update(status='approved')
        self.assertEqual(self.anonymous.get('/api/community/testimonials/').data[0]['name'], 'Member Kabila')

    def test_visitors_cannot_send_a_testimonial(self):
        response = self.anonymous.post('/api/community/testimonials/', {'quote': 'x' * 40})
        self.assertIn(response.status_code, (401, 403))


class ClassifiedTests(CommunityCase):
    def _post(self, user, **extra):
        data = {'title': 'Frigo à vendre', 'description': 'Petit frigo en bon état.', 'contact': '+90 555', 'category': 'sale', 'price': '1500'}
        data.update(extra)
        return self.client_for(user).post('/api/community/classifieds/', data, format='multipart')

    def _review(self, ad_id, action, reason=''):
        return self.client_for(self.president).post(f'/api/community/classifieds/{ad_id}/review/', {'action': action, 'reason': reason}, format='json')

    def test_ad_waits_for_the_bureau_before_members_see_it(self):
        response = self._post(self.member, image=picture())
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['status'], 'pending')
        ad_id = response.data['id']
        self.assertEqual(self.client_for(self.other).get('/api/community/classifieds/').data, [])
        self.assertEqual(len(self.client_for(self.member).get('/api/community/classifieds/').data), 1)  # the author sees it
        self.assertTrue(Notification.objects.filter(user=self.president, title='Petite annonce à valider').exists())
        pending = self.client_for(self.president).get('/api/community/classifieds/', {'review': 1, 'status': 'pending'}).data
        self.assertEqual([item['id'] for item in pending], [ad_id])
        self.assertEqual(self._review(ad_id, 'approve').status_code, 200)
        self.assertEqual(len(self.client_for(self.other).get('/api/community/classifieds/').data), 1)
        self.assertTrue(Notification.objects.filter(user=self.member, title='Votre annonce est publiée').exists())
        self.assertEqual(self._review(ad_id, 'reject', 'trop tard').status_code, 409)

    def test_refusal_needs_a_reason_and_stays_hidden(self):
        ad_id = self._post(self.member).data['id']
        self.assertEqual(self._review(ad_id, 'reject').status_code, 400)
        response = self._review(ad_id, 'reject', 'Contenu non conforme aux règles')
        self.assertEqual(response.data['status'], 'rejected')
        self.assertEqual(self.client_for(self.other).get('/api/community/classifieds/').data, [])
        mine = self.client_for(self.member).get('/api/community/classifieds/').data[0]
        self.assertEqual(mine['reason'], 'Contenu non conforme aux règles')
        self.assertEqual(len(mail.outbox), 1)

    def test_members_cannot_review(self):
        ad_id = self._post(self.member).data['id']
        response = self.client_for(self.other).post(f'/api/community/classifieds/{ad_id}/review/', {'action': 'approve'}, format='json')
        self.assertEqual(response.status_code, 403)
        self.assertEqual(self.client_for(self.other).get('/api/community/classifieds/', {'review': 1}).data, [])

    def test_owner_closes_an_approved_ad(self):
        ad_id = self._post(self.member).data['id']
        self._review(ad_id, 'approve')
        self.assertEqual(self.client_for(self.other).patch(f'/api/community/classifieds/{ad_id}/', {'is_closed': True}, format='json').status_code, 404)
        self.client_for(self.member).patch(f'/api/community/classifieds/{ad_id}/', {'is_closed': True}, format='json')
        self.assertEqual(self.client_for(self.other).get('/api/community/classifieds/').data, [])

    def test_bad_picture_and_missing_fields_are_refused(self):
        fake = SimpleUploadedFile('photo.png', b'not an image', content_type='image/png')
        self.assertEqual(self._post(self.member, image=fake).status_code, 400)
        self.assertEqual(self._post(self.member, title='').status_code, 400)
        self.assertFalse(Classified.objects.exists())

    def test_bureau_can_remove_any_ad(self):
        ad_id = self._post(self.member).data['id']
        self.assertEqual(self.client_for(self.president).delete(f'/api/community/classifieds/{ad_id}/').status_code, 204)


class PollTests(CommunityCase):
    def setUp(self):
        super().setUp()
        now = timezone.now()
        self.poll = Poll.objects.create(kind='election', title='Président 2027', opens_at=now - datetime.timedelta(hours=1), closes_at=now + datetime.timedelta(days=1))
        self.yes = PollOption.objects.create(poll=self.poll, label='Candidat A')
        PollOption.objects.create(poll=self.poll, label='Candidat B')

    def test_one_member_one_secret_vote(self):
        client = self.client_for(self.member)
        response = client.post(f'/api/community/polls/{self.poll.id}/vote/', {'option': self.yes.id}, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data['has_voted'])
        self.assertIsNone(response.data['options'][0]['votes'])  # results hidden until the end
        self.assertEqual(client.post(f'/api/community/polls/{self.poll.id}/vote/', {'option': self.yes.id}, format='json').status_code, 409)
        self.yes.refresh_from_db()
        self.assertEqual(self.yes.votes, 1)
        self.assertEqual(PollParticipation.objects.count(), 1)

    def test_results_appear_after_closing_and_late_votes_fail(self):
        self.client_for(self.member).post(f'/api/community/polls/{self.poll.id}/vote/', {'option': self.yes.id}, format='json')
        Poll.objects.filter(pk=self.poll.pk).update(closes_at=timezone.now() - datetime.timedelta(minutes=1))
        poll = self.client_for(self.other).get('/api/community/polls/').data[0]
        self.assertEqual(poll['state'], 'closed')
        self.assertEqual(poll['options'][0]['votes'], 1)
        self.assertEqual(self.client_for(self.other).post(f'/api/community/polls/{self.poll.id}/vote/', {'option': self.yes.id}, format='json').status_code, 400)


    def _vote(self, user, option=None, poll=None):
        poll = poll or self.poll
        return self.client_for(user).post(f'/api/community/polls/{poll.id}/vote/', {'option': option or self.yes.id}, format='json')

    def test_upcoming_poll_refuses_votes(self):
        Poll.objects.filter(pk=self.poll.pk).update(opens_at=timezone.now() + datetime.timedelta(hours=2))
        self.assertEqual(self.client_for(self.member).get('/api/community/polls/').data[0]['state'], 'upcoming')
        self.assertEqual(self._vote(self.member).status_code, 400)
        self.assertFalse(PollParticipation.objects.exists())

    def test_option_of_another_poll_is_refused(self):
        other_poll = Poll.objects.create(title='Sortie', closes_at=timezone.now() + datetime.timedelta(days=1))
        stranger = PollOption.objects.create(poll=other_poll, label='Plage')
        self.assertEqual(self._vote(self.member, option=stranger.id).status_code, 400)
        self.assertEqual(self._vote(self.member, option='abc').status_code, 400)
        self.assertFalse(PollParticipation.objects.exists())

    def test_hidden_poll_and_pending_accounts(self):
        pending = self._account('pending', approved=False)
        self.assertEqual(self._vote(pending).status_code, 403)
        self.assertIn(self.anonymous.post(f'/api/community/polls/{self.poll.id}/vote/', {'option': self.yes.id}).status_code, (401, 403))
        Poll.objects.filter(pk=self.poll.pk).update(is_published=False)
        self.assertEqual(self.client_for(self.member).get('/api/community/polls/').data, [])
        self.assertEqual(self._vote(self.member).status_code, 404)

    def test_counts_and_who_sees_the_results(self):
        self._vote(self.member)
        self._vote(self.other)
        member_view = self.client_for(self.member).get('/api/community/polls/').data[0]
        self.assertEqual(member_view['participants'], 2)
        self.assertTrue(member_view['has_voted'])
        self.assertIsNone(member_view['total_votes'])
        bureau_view = self.client_for(self.president).get('/api/community/polls/').data[0]
        self.assertFalse(bureau_view['has_voted'])
        self.assertEqual(bureau_view['total_votes'], 2)  # the bureau follows the count
        Poll.objects.filter(pk=self.poll.pk).update(show_results_live=True)
        self.assertEqual(self.client_for(self.member).get('/api/community/polls/').data[0]['options'][0]['votes'], 2)

    def test_ballot_does_not_record_the_choice(self):
        self._vote(self.member)
        fields = {field.name for field in PollParticipation._meta.get_fields()}
        self.assertNotIn('option', fields)


class TestimonialReviewTests(CommunityCase):
    def _send(self, user=None):
        return self.client_for(user or self.member).post('/api/community/testimonials/', {'quote': 'La NEUCA m’a accueilli dès mon arrivée à Chypre, merci.'}, format='multipart').data['id']

    def _review(self, pk, action, reason='', user=None):
        return self.client_for(user or self.president).post(f'/api/community/testimonials/{pk}/review/', {'action': action, 'reason': reason}, format='json')

    def test_publish_then_take_off(self):
        pk = self._send()
        self.assertEqual(self.client_for(self.member).get('/api/community/testimonials/', {'mine': 1}).data[0]['status'], 'pending')
        self.assertEqual([t['id'] for t in self.client_for(self.president).get('/api/community/testimonials/', {'review': 1}).data], [pk])
        self.assertEqual(self._review(pk, 'approve').status_code, 200)
        self.assertEqual(len(self.anonymous.get('/api/community/testimonials/').data), 1)
        self.assertTrue(Notification.objects.filter(user=self.member, title='Votre témoignage est publié').exists())
        self.assertEqual(self._review(pk, 'approve').status_code, 409)
        self.assertEqual(self._review(pk, 'reject').status_code, 400)  # a reason is needed
        self.assertEqual(self._review(pk, 'reject', 'Retiré à la demande du membre').status_code, 200)
        self.assertEqual(self.anonymous.get('/api/community/testimonials/').data, [])
        self.assertEqual(self.client_for(self.member).get('/api/community/testimonials/', {'mine': 1}).data[0]['reason'], 'Retiré à la demande du membre')

    def test_members_cannot_review_and_public_list_hides_review_data(self):
        pk = self._send()
        self.assertEqual(self._review(pk, 'approve', user=self.other).status_code, 403)
        self.assertEqual(self.anonymous.get('/api/community/testimonials/', {'review': 1}).data, [])
        Testimonial.objects.update(status='approved')
        self.assertNotIn('status', self.anonymous.get('/api/community/testimonials/').data[0])

    def test_the_president_testimonial_waits_too(self):
        pk = self._send(self.president)
        self.assertEqual(Testimonial.objects.get().status, 'pending')
        self.assertEqual(self.anonymous.get('/api/community/testimonials/').data, [])
        self.assertTrue(Notification.objects.filter(user=self.president, title='Témoignage à valider').exists())
        self.assertEqual(self._review(pk, 'approve').status_code, 200)
        self.assertEqual(len(self.anonymous.get('/api/community/testimonials/').data), 1)

    def test_a_long_story_is_kept_whole(self):
        story = 'La NEUCA m’a accueilli. ' * 100
        response = self.client_for(self.member).post('/api/community/testimonials/', {'quote': story}, format='multipart')
        self.assertEqual(response.data['quote'], story.strip())

    def test_author_can_delete(self):
        pk = self._send()
        self.assertEqual(self.client_for(self.other).delete(f'/api/community/testimonials/{pk}/').status_code, 404)
        self.assertEqual(self.client_for(self.member).delete(f'/api/community/testimonials/{pk}/').status_code, 204)


def pdf(name='cours.pdf'):
    return SimpleUploadedFile(name, b'%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF', content_type='application/pdf')


class StudyResourceTests(CommunityCase):
    def _share(self, user=None, **extra):
        data = {'title': 'Anatomie, chapitre 1', 'course': 'Anatomie 1', 'course_code': 'ana101', 'kind': 'course', 'file': pdf()}
        data.update(extra)
        return self.client_for(user or self.member).post('/api/community/study/', data, format='multipart')

    def test_shared_course_waits_then_members_download_it(self):
        response = self._share()
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['status'], 'pending')
        self.assertEqual(response.data['course_code'], 'ANA101')
        pk = response.data['id']
        self.assertEqual(self.client_for(self.other).get('/api/community/study/').data, [])
        self.assertEqual(self.client_for(self.other).get(f'/api/community/study/{pk}/file/').status_code, 404)
        own = self.client_for(self.member).get(f'/api/community/study/{pk}/file/')
        self.assertEqual(own.status_code, 200)
        self.assertEqual(b''.join(own.streaming_content)[:4], b'%PDF')
        self.assertTrue(Notification.objects.filter(user=self.president, title='Cours à valider').exists())
        self.assertEqual(self.client_for(self.president).post(f'/api/community/study/{pk}/review/', {'action': 'approve'}, format='json').status_code, 200)
        listed = self.client_for(self.other).get('/api/community/study/').data
        self.assertEqual(len(listed), 1)
        download = self.client_for(self.other).get(listed[0]['download_url'])
        self.assertEqual(download.status_code, 200)
        self.assertIn('inline', download['Content-Disposition'])
        self.assertEqual(b''.join(download.streaming_content)[:4], b'%PDF')
        self.assertEqual(StudyResource.objects.get().downloads, 1)

    def test_files_are_checked(self):
        fake = SimpleUploadedFile('virus.pdf', b'MZ\x90\x00 not a pdf', content_type='application/pdf')
        self.assertEqual(self._share(file=fake).status_code, 400)
        script = SimpleUploadedFile('page.html', b'<script>', content_type='text/html')
        self.assertEqual(self._share(file=script).status_code, 400)
        self.assertEqual(self._share(file='').status_code, 400)
        self.assertEqual(self._share(kind='nope').status_code, 400)
        self.assertFalse(StudyResource.objects.exists())

    def test_visitors_and_pending_accounts_have_no_access(self):
        pk = self._share(self.president).data['id']  # the bureau's file is online at once
        pending = self._account('pending', approved=False)
        self.assertIn(self.anonymous.get(f'/api/community/study/{pk}/file/').status_code, (401, 403))
        self.assertEqual(self.client_for(pending).get('/api/community/study/').status_code, 403)

    def test_refused_file_and_deletion(self):
        pk = self._share().data['id']
        self.assertEqual(self.client_for(self.president).post(f'/api/community/study/{pk}/review/', {'action': 'reject', 'reason': 'Fichier illisible'}, format='json').status_code, 200)
        self.assertEqual(self.client_for(self.member).get('/api/community/study/').data[0]['reason'], 'Fichier illisible')
        self.assertEqual(self.client_for(self.other).delete(f'/api/community/study/{pk}/').status_code, 404)
        self.assertEqual(self.client_for(self.member).delete(f'/api/community/study/{pk}/').status_code, 204)


class CalendarTests(CommunityCase):
    def test_public_calendar_and_reminder_sent_once(self):
        today = timezone.localdate()
        AcademicDate.objects.create(title='Examens finaux', kind='exam', start_date=today + datetime.timedelta(days=3), end_date=today + datetime.timedelta(days=10), remind_days_before=3)
        AcademicDate.objects.create(title='Inscriptions', kind='registration', start_date=today + datetime.timedelta(days=20), remind_days_before=3)
        AcademicDate.objects.create(title='Vieille date', start_date=today - datetime.timedelta(days=200))
        titles = [d['title'] for d in self.anonymous.get('/api/community/calendar/').data]
        self.assertEqual(titles, ['Examens finaux', 'Inscriptions'])
        self.assertEqual(send_calendar_reminders(), 1)
        self.assertEqual(Notification.objects.filter(title='Calendrier universitaire : Examens finaux').count(), 3)  # every approved member
        self.assertEqual(send_calendar_reminders(), 0)

    def test_end_before_start_is_refused(self):
        from django.core.exceptions import ValidationError
        item = AcademicDate(title='Erreur', start_date=datetime.date(2027, 1, 10), end_date=datetime.date(2027, 1, 5))
        with self.assertRaises(ValidationError):
            item.full_clean()


class SuggestionTests(CommunityCase):
    def test_anonymous_message_and_public_answer(self):
        response = self.client_for(self.member).post('/api/community/suggestions/', {'category': 'idea', 'message': 'Organiser une journée sportive.'}, format='json')
        self.assertEqual(response.status_code, 201)
        item = Suggestion.objects.get()
        self.assertNotIn('user', {field.name for field in Suggestion._meta.get_fields()})
        self.assertTrue(Notification.objects.filter(user=self.president, title='Nouveau message dans la boîte à idées').exists())
        self.assertEqual(self.client_for(self.other).get('/api/community/suggestions/').data, [])
        item.answer, item.is_public = 'Bonne idée, prévue en mars.', True
        item.save()
        self.assertEqual(self.client_for(self.other).get('/api/community/suggestions/').data[0]['answer'], 'Bonne idée, prévue en mars.')

    def test_short_message_and_visitors(self):
        self.assertEqual(self.client_for(self.member).post('/api/community/suggestions/', {'message': 'court'}, format='json').status_code, 400)
        self.assertIn(self.anonymous.post('/api/community/suggestions/', {'message': 'x' * 30}).status_code, (401, 403))


class BirthdayTests(CommunityCase):
    def test_only_the_bureau_sees_birthdays_without_the_year(self):
        today = timezone.localdate()
        CensusData.objects.filter(user=self.other).update(date_of_birth=today.replace(year=1999))
        self.assertEqual(self.client_for(self.member).get('/api/community/birthdays/').status_code, 403)
        people = self.client_for(self.president).get('/api/community/birthdays/').data['people']
        person = [p for p in people if p['in_days'] == 0][0]
        self.assertEqual(person['name'], 'Other Kabila')
        self.assertNotIn('year', person)
        self.assertFalse(person['wished'])

    def test_warm_letter_on_every_channel_once_and_bureau_told_the_day_before(self):
        today = timezone.localdate()
        CensusData.objects.filter(user=self.member).update(date_of_birth=(today + datetime.timedelta(days=1)).replace(year=2001))
        self.assertEqual(send_birthday_wishes(), 0)
        self.assertTrue(Notification.objects.filter(user=self.president, title='Anniversaire demain 🎂', body__contains='Member Kabila').exists())
        send_birthday_wishes()
        self.assertEqual(Notification.objects.filter(user=self.president, title='Anniversaire demain 🎂').count(), 1)

        CensusData.objects.filter(user=self.member).update(date_of_birth=today.replace(year=2001))
        self.assertEqual(send_birthday_wishes(), 1)
        self.assertEqual(send_birthday_wishes(), 0)
        letter = Notification.objects.get(user=self.member, title__startswith='Joyeux anniversaire')
        self.assertIn('NEUCA', letter.body)
        self.assertIn('vous', letter.body)
        self.assertTrue(any(message.subject.startswith('Joyeux anniversaire') for message in mail.outbox))
        sent = SentMessage.objects.get(kind='birthday')
        self.assertEqual((sent.site_status, sent.email_status), ('sent', 'sent'))
        self.assertEqual(sent.whatsapp_status, 'not_set')  # WhatsApp is not set up in the tests

    def test_letters_differ_from_one_person_to_another(self):
        from .birthday_messages import birthday_message
        letters = {birthday_message('Grâce', True, f'{n}-2026')[1] for n in range(40)}
        self.assertGreater(len(letters), 30)
        self.assertIn('seule', birthday_message('Grâce', True, 'x')[1] + ''.join(letters))
        self.assertNotIn('{', ''.join(letters))

    def test_leap_day_birthday(self):
        CensusData.objects.filter(user=self.member).update(date_of_birth=datetime.date(2000, 2, 29))
        people = upcoming_birthdays(days=3, today=datetime.date(2027, 2, 27))
        self.assertEqual(people[0]['date'], datetime.date(2027, 2, 28))

    def test_daily_tools_are_for_the_bureau(self):
        self.assertEqual(self.client_for(self.member).get('/api/community/daily/').status_code, 403)
        data = self.client_for(self.president).get('/api/community/daily/').data
        self.assertEqual(data['pending'], {'calendar': 0, 'birthdays': 0, 'passports': 0, 'dues': 0})
        self.assertIsNone(data['last_run'])


class MessageTests(CommunityCase):
    def test_bureau_writes_to_chosen_members(self):
        manager = self.client_for(self.president)
        data = manager.get('/api/community/messages/').data
        self.assertTrue(data['channels']['email'])
        self.assertFalse(data['channels']['whatsapp'])
        self.assertIn('Member Kabila', [member['name'] for member in data['members']])
        response = manager.post('/api/community/messages/', {
            'recipients': [self.member.id], 'subject': 'Réunion', 'body': 'Réunion générale samedi à 15 h.', 'channels': ['site', 'email'],
        }, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['sent'], {'site': 1, 'email': 1, 'whatsapp': 0})
        self.assertTrue(Notification.objects.filter(user=self.member, title='Réunion').exists())
        self.assertFalse(Notification.objects.filter(user=self.other, title='Réunion').exists())
        history = manager.get('/api/community/messages/').data['messages']
        self.assertEqual(history[0]['whatsapp'], 'off')
        self.assertEqual(history[0]['sent_by'], person_name(self.president))

    def test_whatsapp_link_kept_when_whatsapp_is_not_set(self):
        CensusData.objects.filter(user=self.member).update(whatsapp_number='0533 862 84 97')
        manager = self.client_for(self.president)
        manager.post('/api/community/messages/', {'recipients': 'all', 'subject': 'Info', 'body': 'Un message pour tous.', 'channels': ['whatsapp']}, format='json')
        item = [m for m in manager.get('/api/community/messages/').data['messages'] if m['recipient'] == 'Member Kabila'][0]
        self.assertEqual(item['whatsapp'], 'not_set')
        self.assertTrue(item['whatsapp_link'].startswith('https://wa.me/905338628497?text='))

    def test_checks(self):
        manager = self.client_for(self.president)
        self.assertEqual(self.client_for(self.member).post('/api/community/messages/', {}, format='json').status_code, 403)
        self.assertEqual(manager.post('/api/community/messages/', {'recipients': 'all', 'subject': 'Hi', 'body': 'x', 'channels': ['site']}, format='json').status_code, 400)
        self.assertEqual(manager.post('/api/community/messages/', {'recipients': 'all', 'subject': 'Info', 'body': 'Un vrai message.', 'channels': []}, format='json').status_code, 400)
        self.assertEqual(manager.post('/api/community/messages/', {'recipients': [], 'subject': 'Info', 'body': 'Un vrai message.', 'channels': ['site']}, format='json').status_code, 400)


class DailyJobTests(CommunityCase):
    def test_runs_once_a_day_and_never_sends_twice(self):
        from .daily import run_daily_jobs
        from .models import DailyJobRun
        today = timezone.localdate()
        CensusData.objects.filter(user=self.member).update(date_of_birth=today.replace(year=2001))
        AcademicDate.objects.create(title='Examens', start_date=today + datetime.timedelta(days=1), remind_days_before=3)
        first = run_daily_jobs()
        self.assertEqual(first['birthdays'], 1)
        self.assertEqual(first['calendar'], 1)
        self.assertIsNone(run_daily_jobs())  # the second call of the day does nothing
        again = run_daily_jobs(force=True)  # by hand: nothing is sent twice
        self.assertEqual(again['birthdays'], 0)
        self.assertEqual(again['calendar'], 0)
        self.assertEqual(DailyJobRun.objects.get().results['birthdays'], 1)

    def test_unpaid_dues_reminder_reaches_members_who_never_sign_in(self):
        from core.views import send_dues_reminders
        start = timezone.localdate().replace(day=1)
        for _ in range(4):
            start = (start - datetime.timedelta(days=1)).replace(day=1)
        UserProfile.objects.filter(user=self.member).update(dues_start_date=start)
        self.assertEqual(send_dues_reminders(dry_run=True), 1)
        self.assertEqual(send_dues_reminders(), 1)
        self.assertEqual(send_dues_reminders(), 0)  # once a week at most
        self.assertTrue(Notification.objects.filter(user=self.member, title='Alerte cotisation impayée').exists())
        self.assertTrue(any('cotisation' in message.subject.lower() for message in mail.outbox))

    def test_passport_reminder(self):
        from core.passports import send_passport_reminders
        CensusData.objects.filter(user=self.member).update(passport_expiration_date=timezone.localdate() + datetime.timedelta(days=90))
        self.assertEqual(send_passport_reminders(dry_run=True), 1)
        self.assertEqual(send_passport_reminders(), 1)
        self.assertEqual(send_passport_reminders(), 0)  # again only after 30 days
        self.assertTrue(Notification.objects.filter(user=self.member, title__startswith='Votre passeport expire').exists())

    def test_bureau_sends_now(self):
        response = self.client_for(self.president).post('/api/community/daily/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(set(response.data['sent']), {'calendar', 'birthdays', 'passports', 'dues'})
        self.assertIsNotNone(self.client_for(self.president).get('/api/community/daily/').data['last_run'])
        self.assertEqual(self.client_for(self.member).post('/api/community/daily/').status_code, 403)


def held(totals):
    """[{'currency': 'USD', 'amount': 20…}] → {'USD': 20}"""
    return {item['currency']: item['amount'] for item in totals}


class CashTests(CommunityCase):
    def test_bureau_records_an_expense_and_members_see_the_report(self):
        manager = self.client_for(self.president)
        today = timezone.localdate()
        MembershipPayment.objects.create(user=self.member, amount=Decimal('200'), payment_month=today.replace(day=1))
        response = manager.post('/api/membership/cash/', {'direction': 'out', 'category': 'event', 'label': 'Salle de la fête', 'amount': '150', 'date': today.isoformat(), 'receipt': picture('recu.png')}, format='multipart')
        self.assertEqual(response.status_code, 201, response.data)
        self.assertTrue(response.data['has_receipt'])
        report = self.client_for(self.member).get('/api/membership/report/').data
        self.assertEqual(held(report['balance']), {'TRY': 50})
        self.assertEqual(held(report['expenses']), {'TRY': 150})
        self.assertNotIn('receipt_url', report['entries'][0])
        receipt = self.client_for(self.member).get(f'/api/membership/cash/{response.data["id"]}/receipt/')
        self.assertEqual(receipt.status_code, 404)
        receipt = manager.get(f'/api/membership/cash/{response.data["id"]}/receipt/')
        self.assertEqual(receipt.status_code, 200)
        self.assertTrue(b''.join(receipt.streaming_content))

    def test_members_cannot_write_to_the_cash_box(self):
        response = self.client_for(self.member).post('/api/membership/cash/', {'direction': 'out', 'category': 'event', 'label': 'x' * 5, 'amount': '1', 'date': '2026-01-01'})
        self.assertEqual(response.status_code, 403)
        self.assertFalse(CashEntry.objects.exists())

    def test_future_date_and_negative_amount_are_refused(self):
        manager = self.client_for(self.president)
        future = (timezone.localdate() + datetime.timedelta(days=3)).isoformat()
        self.assertEqual(manager.post('/api/membership/cash/', {'direction': 'out', 'category': 'event', 'label': 'Achat', 'amount': '10', 'date': future}).status_code, 400)
        self.assertEqual(manager.post('/api/membership/cash/', {'direction': 'out', 'category': 'event', 'label': 'Achat', 'amount': '-4', 'date': '2026-01-01'}).status_code, 400)


class EventReminderTests(CommunityCase):
    def setUp(self):
        super().setUp()
        tomorrow = timezone.localdate() + datetime.timedelta(days=1)
        self.event = Event.objects.create(title='Soirée culturelle', description='Danse', date=tomorrow, time='19h', location='Campus')
        EventRegistration.objects.create(event=self.event, user=self.member, name='Member Kabila', email='member@example.com')

    def test_not_automatic_the_bureau_accepts(self):
        from .daily import run_daily_jobs
        run_daily_jobs()
        self.assertEqual(len(mail.outbox), 0)
        self.assertTrue(Notification.objects.filter(user=self.president, title='Rappel d’événement à valider').exists())
        manager = self.client_for(self.president)
        waiting = manager.get('/api/admin/event-reminders/').data
        self.assertEqual(waiting['events'][0]['count'], 1)
        self.assertEqual(manager.post('/api/admin/event-reminders/', {'event': self.event.id, 'action': 'send'}, format='json').data['sent'], 1)
        self.assertEqual(manager.post('/api/admin/event-reminders/', {'event': self.event.id, 'action': 'send'}, format='json').status_code, 409)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn('Soirée culturelle', mail.outbox[0].subject)
        self.assertTrue(Notification.objects.filter(user=self.member, title__startswith='Rappel').exists())

    def test_the_bureau_refuses(self):
        manager = self.client_for(self.president)
        self.assertTrue(manager.post('/api/admin/event-reminders/', {'event': self.event.id, 'action': 'refuse'}, format='json').data['refused'])
        self.assertEqual(manager.get('/api/admin/event-reminders/').data['count'], 0)
        self.assertEqual(send_event_reminders(), 0)
        self.assertEqual(len(mail.outbox), 0)
        self.assertEqual(self.client_for(self.member).post('/api/admin/event-reminders/', {'event': self.event.id}, format='json').status_code, 403)


class EmailTestTests(CommunityCase):
    @override_settings(EMAIL_HOST_USER='', EMAIL_HOST_PASSWORD='')
    def test_email_check_says_when_it_is_not_set(self):
        manager = self.client_for(self.president)
        self.assertFalse(manager.get('/api/admin/email-test/').data['configured'])
        self.assertEqual(manager.post('/api/admin/email-test/').status_code, 400)
        self.assertEqual(self.client_for(self.member).get('/api/admin/email-test/').status_code, 403)

    @override_settings(EMAIL_HOST_USER='bureau@example.com', EMAIL_HOST_PASSWORD='x')
    def test_email_check_sends_to_the_manager(self):
        response = self.client_for(self.president).post('/api/admin/email-test/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(mail.outbox[0].to, ['president@example.com'])


class RespectTests(CommunityCase):
    def test_insults_are_caught_and_ordinary_words_are_not(self):
        from .moderation import find_insult
        for text in ['Tu es un CONNARD', 'c.o.n.n.a.r.d', 'espèce de c0nnnard', 'quelle m*rde', 'le président est un zoba', 'bande de crétins', 'fuck this']:
            self.assertTrue(find_insult(text), text)
        for text in ['Je ne suis pas content du retard du bus', 'Les ordures ne sont pas ramassées', 'la culture congolaise', 'contre la décision', 'une technique unique', 'la Mongolie']:
            self.assertEqual(find_insult(text), '', text)

    def test_a_complaint_with_an_insult_is_refused_and_the_same_complaint_without_it_is_kept(self):
        client = self.client_for(self.member)
        refused = client.post('/api/community/suggestions/', {'category': 'complaint', 'message': 'Le bureau est une bande de connards, rien ne marche.'}, format='json')
        self.assertEqual(refused.status_code, 400)
        self.assertIn('respect', refused.data['error'])
        self.assertFalse(Suggestion.objects.exists())
        kept = client.post('/api/community/suggestions/', {'category': 'complaint', 'message': 'Rien ne marche avec le bus, je suis vraiment déçu.'}, format='json')
        self.assertEqual(kept.status_code, 201)

    def test_testimonials_classifieds_and_contact(self):
        client = self.client_for(self.member)
        quote = 'Les études ici sont dures et franchement ce prof est un abruti total, voilà.'
        self.assertEqual(client.post('/api/community/testimonials/', {'quote': quote}).status_code, 400)
        response = client.post('/api/community/classifieds/', {'title': 'Vends vélo', 'description': 'Pas cher, pour les zoba', 'contact': '0533', 'category': 'sale'})
        self.assertEqual(response.status_code, 400)
        self.assertIn('injurieux', response.data['error'])
        contact = APIClient().post('/api/messages/', {
            'sender_name': 'Visiteur', 'sender_email': 'v@example.com', 'subject': 'Plainte', 'message_body': 'Vous êtes des imbéciles.',
        }, format='json')
        self.assertEqual(contact.status_code, 400)


class CurrencyTests(CommunityCase):
    def test_each_movement_stays_in_its_own_currency(self):
        manager = self.client_for(self.president)
        today = timezone.localdate().isoformat()
        response = manager.post('/api/membership/cash/', {'direction': 'in', 'category': 'donation', 'label': 'Don d’un ancien', 'amount': '20', 'currency': 'USD', 'date': today})
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['symbol'], '$')
        manager.post('/api/membership/cash/', {'direction': 'out', 'category': 'event', 'label': 'Salle', 'amount': '300', 'currency': 'TRY', 'date': today})
        manager.post('/api/membership/cash/', {'direction': 'out', 'category': 'event', 'label': 'Sono', 'amount': '5', 'currency': 'USD', 'date': today})
        report = self.client_for(self.member).get('/api/membership/report/').data
        self.assertEqual(held(report['balance']), {'TRY': -300, 'USD': 15})
        self.assertEqual(held(report['income']), {'USD': 20})
        self.assertEqual(held(report['expenses']), {'TRY': 300, 'USD': 5})
        month = report['months'][timezone.localdate().month - 1]
        self.assertEqual((held(month['income']), held(month['expenses'])), ({'USD': 20}, {'TRY': 300, 'USD': 5}))
        self.assertEqual([(row['category'], row['currency'], row['amount']) for row in report['expenses_by_category']], [('Événement', 'TRY', 300), ('Événement', 'USD', 5)])

    def test_dues_paid_in_euros_stay_in_euros_and_the_month_is_paid(self):
        month = timezone.localdate().replace(day=1).isoformat()
        response = self.client_for(self.president).post('/api/membership/payments/', {'user_id': self.member.id, 'payment_month': month, 'amount': '4', 'currency': 'EUR'}, format='json')
        self.assertEqual(response.status_code, 201)
        payment = MembershipPayment.objects.get(user=self.member)
        self.assertEqual((payment.amount, payment.currency), (Decimal('4.00'), 'EUR'))
        body = Notification.objects.filter(user=self.member, title='Cotisation enregistrée').get().body
        self.assertIn('Votre cotisation de 4 € pour', body)
        self.assertNotIn('TL', body)
        self.assertEqual(response.data['months'][-1]['status'], 'paid')
        self.assertEqual(held(response.data['paid_totals']), {'EUR': 4})
        treasury = self.client_for(self.president).get('/api/membership/treasury/').data
        for key in ('balance', 'total_collected', 'collected_this_month', 'collected_this_year'):
            self.assertEqual(held(treasury[key]), {'EUR': 4}, key)
        self.assertEqual((treasury['latest'][0]['amount'], treasury['latest'][0]['currency']), (4, 'EUR'))

    def test_half_a_month_in_tl_is_still_incomplete(self):
        month = timezone.localdate().replace(day=1).isoformat()
        response = self.client_for(self.president).post('/api/membership/payments/', {'user_id': self.member.id, 'payment_month': month, 'amount': '120,50'}, format='json')
        self.assertEqual((response.data['months'][-1]['status'], response.data['months'][-1]['missing']), ('current', Decimal('79.50')))
        self.assertIn('Votre cotisation de 120,50 TL pour', Notification.objects.filter(user=self.member, title='Cotisation enregistrée').get().body)

    def test_classified_price_keeps_its_currency(self):
        response = self.client_for(self.member).post('/api/community/classifieds/', {'title': 'Vélo', 'description': 'Vélo en bon état, peu servi.', 'contact': '0533', 'category': 'sale', 'price': '40', 'currency': 'USD'})
        self.assertEqual(response.status_code, 201)
        self.assertEqual((response.data['currency'], response.data['symbol']), ('USD', '$'))

    def test_article_price_keeps_the_number_only(self):
        from marketplace.serializers import ArticleSerializer
        self.assertEqual(ArticleSerializer().validate_price('1 200 TL'), '1 200')
        self.assertEqual(ArticleSerializer().validate_price('15 €'), '15')


class AnnouncementTests(CommunityCase):
    def test_members_are_told_when_an_election_opens_and_when_results_are_out(self):
        from .announcements import announce_polls
        now = timezone.now()
        with self.captureOnCommitCallbacks(execute=True):
            poll = Poll.objects.create(kind='election', title='Président 2027', opens_at=now - datetime.timedelta(minutes=1), closes_at=now + datetime.timedelta(days=2))
        for user in (self.member, self.other):
            note = Notification.objects.get(user=user, title='Élection ouverte : Président 2027')
            self.assertIn('/portal#votes', note.body)
        self.assertTrue(any(message.subject == 'Élection ouverte : Président 2027' for message in mail.outbox))
        self.assertEqual(announce_polls(), 0)  # never twice
        Poll.objects.filter(pk=poll.pk).update(closes_at=now - datetime.timedelta(seconds=1))
        self.assertEqual(announce_polls(), 1)
        self.assertTrue(Notification.objects.filter(user=self.member, title='Résultats : Président 2027').exists())

    def test_a_vote_planned_for_later_is_announced_when_it_opens(self):
        from .announcements import announce_polls
        now = timezone.now()
        with self.captureOnCommitCallbacks(execute=True):
            poll = Poll.objects.create(title='Sortie de fin d’année', opens_at=now + datetime.timedelta(hours=3), closes_at=now + datetime.timedelta(days=3))
        self.assertFalse(Notification.objects.filter(title__contains='Sortie').exists())
        Poll.objects.filter(pk=poll.pk).update(opens_at=now - datetime.timedelta(minutes=1))
        self.assertEqual(announce_polls(), 1)
        self.assertTrue(Notification.objects.filter(user=self.member, title='Nouveau sondage : Sortie de fin d’année').exists())

    def test_hidden_vote_is_not_announced(self):
        now = timezone.now()
        with self.captureOnCommitCallbacks(execute=True):
            Poll.objects.create(title='Brouillon', is_published=False, opens_at=now, closes_at=now + datetime.timedelta(days=1))
        self.assertFalse(Notification.objects.filter(title__contains='Brouillon').exists())


class NotificationTests(CommunityCase):
    def test_open_delete_one_and_delete_all(self):
        first = Notification.objects.create(user=self.member, title='Un', body='Long message ' * 50)
        Notification.objects.create(user=self.member, title='Deux', body='Court')
        theirs = Notification.objects.create(user=self.other, title='Pas à vous', body='…')
        client = self.client_for(self.member)
        self.assertEqual(client.patch(f'/api/notifications/{first.id}/').status_code, 200)
        first.refresh_from_db()
        self.assertTrue(first.is_read)
        self.assertEqual(client.delete(f'/api/notifications/{theirs.id}/').status_code, 404)  # someone else's
        self.assertEqual(client.delete(f'/api/notifications/{first.id}/').status_code, 204)
        self.assertEqual(len(client.get('/api/notifications/').data), 1)
        self.assertEqual(client.delete('/api/notifications/').status_code, 204)
        self.assertEqual(client.get('/api/notifications/').data, [])
        self.assertTrue(Notification.objects.filter(pk=theirs.pk).exists())
