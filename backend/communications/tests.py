from unittest import mock

from django.core import mail
from django.core.cache import cache
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from .models import Message

PAYLOAD = {
    'sender_name': 'Awa Test',
    'sender_email': 'awa@example.com',
    'phone_number': '+90 533 000 00 00',
    'subject': 'Question',
    'message_body': 'Bonjour <b>comité</b>',
}


@override_settings(
    ALLOWED_HOSTS=['testserver'],
    EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend',
    CONTACT_RECIPIENT_EMAIL='committee@example.com',
)
class ContactMessageTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()

    def test_message_is_saved_and_one_email_reaches_the_committee(self):
        response = self.client.post('/api/messages/', PAYLOAD, format='json')

        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.data['email_sent'])
        self.assertEqual(Message.objects.count(), 1)
        self.assertEqual(len(mail.outbox), 1)
        email = mail.outbox[0]
        self.assertEqual(email.to, ['committee@example.com'])
        self.assertEqual(email.reply_to, ['awa@example.com'])
        self.assertIn('&lt;b&gt;comité&lt;/b&gt;', email.alternatives[0][0])

    def test_message_is_kept_when_the_email_cannot_leave(self):
        with mock.patch('django.core.mail.EmailMultiAlternatives.send', side_effect=OSError('no mail server')):
            response = self.client.post('/api/messages/', PAYLOAD, format='json')

        self.assertEqual(response.status_code, 201)
        self.assertFalse(response.data['email_sent'])
        self.assertEqual(Message.objects.count(), 1)

    @override_settings(CONTACT_RECIPIENT_EMAIL='')
    def test_the_visitor_is_not_told_that_an_email_left_when_nobody_receives_it(self):
        response = self.client.post('/api/messages/', PAYLOAD, format='json')

        self.assertFalse(response.data['email_sent'])
        self.assertEqual(Message.objects.count(), 1)

    def test_missing_fields_are_refused(self):
        response = self.client.post('/api/messages/', {'sender_name': 'Awa'}, format='json')

        self.assertEqual(response.status_code, 400)
        self.assertEqual(set(response.data), {'sender_email', 'subject', 'message_body'})
        self.assertEqual(Message.objects.count(), 0)

    def test_visitors_cannot_mark_a_message_as_read(self):
        self.client.post('/api/messages/', {**PAYLOAD, 'is_read': True}, format='json')

        self.assertFalse(Message.objects.get().is_read)
