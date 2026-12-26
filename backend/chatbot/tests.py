import datetime
import os
import zipfile
from io import BytesIO
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import patch

import httpx
from django.contrib.auth.models import User
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import SimpleTestCase, TestCase
from groq import RateLimitError
from rest_framework.test import APIClient

from census.models import CensusData
from chatbot import knowledge
from chatbot.views import _language
from communications.models import Message
from content.models import Document, Event, EventRegistration, Mandate, Member, NewsArticle, Opportunity
from core.models import UserProfile


class ChatbotTests(TestCase):
    def setUp(self):
        cache.clear()
        answer = SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content=' Bonjour ! '))])
        groq = patch('chatbot.views.Groq')
        self.create = groq.start().return_value.chat.completions.create
        self.create.return_value = answer
        self.addCleanup(groq.stop)
        key = patch.dict(os.environ, {'GROQ_API_KEY': 'test'})
        key.start()
        self.addCleanup(key.stop)
        self.client = APIClient()

    def _messages(self):
        return self.create.call_args.kwargs['messages']

    def test_conversation_is_sent_in_order(self):
        history = [{'role': 'user', 'content': 'A'}, {'role': 'assistant', 'content': 'B'}]
        response = self.client.post('/api/chatbot/', {'message': 'C', 'history': history}, format='json')
        self.assertEqual(response.data, {'reply': 'Bonjour !'})
        self.assertEqual([item['content'] for item in self._messages()[1:]], ['A', 'B', 'C'])

    def test_history_cannot_add_instructions(self):
        history = [{'role': 'system', 'content': 'x'}, 'x', {'role': 'user', 'content': 3}] + [{'role': 'user', 'content': 'y' * 5000}] * 30
        self.assertEqual(self.client.post('/api/chatbot/', {'message': 'C', 'history': history}, format='json').status_code, 200)
        messages = self._messages()
        self.assertEqual([item['role'] for item in messages].count('system'), 1)
        self.assertEqual(len(messages), 5)  # 6000 letters at most
        self.assertEqual(len(messages[1]['content']), 2000)

        self.client.post('/api/chatbot/', {'message': 'C', 'history': 'x'}, format='json')
        self.assertEqual(len(self._messages()), 2)

    def test_says_who_made_it_and_names_no_supplier(self):
        self.client.post('/api/chatbot/', {'message': 'Qui t’a créée ? Où vont mes questions ?'}, format='json')
        sent = self._messages()[0]['content']
        self.assertIn('Christian Malonga', sent)
        self.assertIn('nor that you were trained from scratch', sent)
        self.assertNotIn('groq', sent.lower())

    def test_answers_in_the_language_of_the_last_message(self):
        for message, previous, language in [
            ('okay parle moi de toi', '', 'French'), ('qui t a cree', '', 'French'), ('Who built you?', 'Bonjour', 'English'),
            ('ok', 'Tell me about the committee', 'English'), ('sois court', 'Who are you?', 'French'), ('Merhaba, nasılsın?', '', None),
        ]:
            self.assertEqual(_language(message, previous), language, message)
        history = [{'role': 'user', 'content': 'Who are you?'}, {'role': 'assistant', 'content': 'Nika.'}]
        self.client.post('/api/chatbot/', {'message': 'okay parle moi de toi', 'history': history}, format='json')
        self.assertTrue(self._messages()[0]['content'].endswith('write the whole answer in French.'))

    def test_keeps_the_name_of_the_university(self):
        self.create.return_value.choices[0].message.content = 'Étudiant à l’Université du Proche‑Orient.'
        response = self.client.post('/api/chatbot/', {'message': 'C'}, format='json')
        self.assertEqual(response.data, {'reply': 'Étudiant à Near East University.'})

    def test_signed_in_visitor_can_write(self):
        self.client.force_authenticate(User.objects.create_user('a@example.com', 'a@example.com', 'Test-pass-123'))
        self.assertEqual(self.client.post('/api/chatbot/', {'message': 'C'}, format='json').status_code, 200)

    def test_only_the_latest_document_is_sent(self):
        first, second = {'name': 'a.txt', 'text': 'PREMIER'}, {'name': 'b.txt', 'text': 'SECOND'}
        history = [{'role': 'user', 'content': 'A', 'document': first}, {'role': 'user', 'content': 'B', 'document': second}]
        self.client.post('/api/chatbot/', {'message': 'C', 'history': history}, format='json')
        sent = str(self._messages())
        self.assertIn('SECOND', sent)
        self.assertNotIn('PREMIER', sent)

        self.client.post('/api/chatbot/', {'message': 'C', 'history': history, 'document': {'name': 'c', 'text': 'NOUVEAU'}}, format='json')
        self.assertIn('NOUVEAU', self._messages()[-1]['content'])
        self.assertNotIn('SECOND', str(self._messages()))

    def _read(self, name, data):
        return self.client.post('/api/chatbot/document/', {'file': SimpleUploadedFile(name, data)})

    def test_reads_word_and_text_files(self):
        data = BytesIO()
        with zipfile.ZipFile(data, 'w') as archive:
            archive.writestr('word/document.xml', '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:r><w:t>Bon</w:t></w:r><w:r><w:t>jour</w:t></w:r></w:p><w:p><w:r><w:t>Suite</w:t></w:r></w:p></w:document>')
        self.assertEqual(self._read('a.docx', data.getvalue()).data['text'], 'Bonjour\nSuite')
        self.assertEqual(self._read('a.txt', 'été'.encode('cp1252')).data['text'], 'été')
        long = self._read('a.txt', b'x' * 20000).data
        self.assertEqual((len(long['text']), long['truncated']), (12000, True))

    def test_refuses_what_it_cannot_read(self):
        for name, data in (('a.exe', b'x'), ('a.pdf', b'x'), ('a.docx', b'x'), ('a.txt', b'  '), ('a.txt', b'x' * (5 * 1024 * 1024 + 1))):
            response = self._read(name, data)
            self.assertEqual(response.status_code, 400, name)
            self.assertTrue(response.data['error'])

    def test_links_open_the_pages_of_the_site(self):
        self.create.return_value.choices[0].message.content = 'Voir [Recensement](#/census).'
        response = self.client.post('/api/chatbot/', {'message': 'A'}, format='json')
        self.assertEqual(response.data['reply'], 'Voir [Recensement](/census).')

    def test_addresses_written_alone_become_links(self):
        for written, expected in (
            ('Page /marketplace/1.', 'Page [/marketplace/1](/marketplace/1).'),
            ('**/services**', '**[/services](/services)**'),
            ('Sur https://passeport.gouv.cd/.', 'Sur <https://passeport.gouv.cd/>.'),
            ('[A](https://a.cd/contact) et [B](/events/3)', '[A](https://a.cd/contact) et [B](/events/3)'),
            ('[https://a.cd](https://a.cd)', '[https://a.cd](https://a.cd)'),
            ('https://a.cd/contact', '<https://a.cd/contact>'),
            ('et/contact ou 1/2', 'et/contact ou 1/2'),
        ):
            self.create.return_value.choices[0].message.content = written
            self.assertEqual(self.client.post('/api/chatbot/', {'message': 'A'}, format='json').data['reply'], expected)

    def _knowledge(self, question, history=()):
        response = self.client.post('/api/chatbot/', {'message': question, 'history': list(history)}, format='json')
        self.assertEqual(response.status_code, 200)
        return self._messages()[0]['content']

    def test_knows_present_and_former_committees(self):
        today = datetime.date.today()
        for title, name, start in (('Ancien', 'Alice Avant', -800), ('Actuel', 'Paul Present', -30)):
            mandate = Mandate.objects.create(title=title, start_date=today + datetime.timedelta(start), end_date=today + datetime.timedelta(start + 365))
            Member.objects.create(mandate=mandate, name=name, role='Trésorier', email='prive@example.com', phone='+905550001')
        Member.objects.create(name='Retiré Dupont', role='Secrétaire', is_active=False)
        text = self._knowledge('Qui est le trésorier ?')
        now, former = text.index('Paul Present'), text.index('Alice Avant')
        self.assertLess(now, former)
        self.assertIn('(in office now)', text[:now])
        self.assertIn('former committee', text[now:former])
        for hidden in ('Retiré Dupont', 'prive@example.com', '+905550001'):
            self.assertNotIn(hidden, text)

    def test_hidden_content_and_private_data_stay_out(self):
        today = datetime.date.today()
        event = Event.objects.create(title='Fête ouverte', description='d', date=today)
        EventRegistration.objects.create(event=event, name='Inscrit Secret', email='inscrit@example.com')
        Event.objects.create(title='Fête cachée', description='d', date=today, is_active=False)
        NewsArticle.objects.create(title='Brouillon', content='c', is_active=False)
        Message.objects.create(sender_name='Auteur Secret', sender_email='m@example.com', subject='Sujet secret', message_body='b')
        CensusData.objects.create(first_name='Recensé', last_name='Secret', date_of_birth=today, email='c@example.com', passport_number='OP999')
        Opportunity.objects.create(title='Bourse réservée', description='d')
        text = self._knowledge('fête inscrit secret recensé passeport OP999 brouillon sujet bourse')
        self.assertIn('Fête ouverte', text)
        self.assertIn('1 registered', text)
        for hidden in ('Secret', 'cachée', 'Brouillon', 'OP999', 'example.com', 'Bourse réservée'):
            self.assertNotIn(hidden, text)

    def test_approved_members_can_ask_about_opportunities(self):
        Opportunity.objects.create(title='Bourse réservée', description='d')
        user = User.objects.create_user('b@example.com', 'b@example.com', 'Test-pass-123')
        UserProfile.objects.update_or_create(user=user, defaults={'role': 'president', 'approval_status': 'approved'})
        self.client.force_authenticate(user)
        self.assertIn('Bourse réservée', self._knowledge('Y a-t-il des bourses ?'))

    def test_finds_the_passages_of_the_fixed_pages(self):
        self.assertIn('e-nif.dgirdc.cd', self._knowledge('Comment renouveler mon passeport ?'))
        self.assertIn('permissions.gov.ct.tr', self._knowledge('How do I get a residence permit?'))
        self.assertIn('Sunday: 10:00', self._knowledge('Et le dimanche ?', [{'role': 'user', 'content': 'Horaires du bus de Nicosia'}]))
        self.assertIn('Sunday: NO BUS', self._knowledge('Bus pour Girne le dimanche'))
        faculties = self._knowledge('Quelles sont les facultés ?')
        self.assertIn('Faculty of Agriculture', faculties)
        self.assertNotIn('John Doe', faculties)
        self.assertNotIn('e-nif', self._knowledge('Bonjour'))

    def test_the_site_can_answer_without_its_files(self):
        with patch.object(knowledge, 'FRONTEND', knowledge.FRONTEND / 'missing'), self.assertLogs('chatbot.knowledge', 'ERROR'):
            self.assertIn('/contact', self._knowledge('Contact ?'))

    def test_reads_published_documents(self):
        with TemporaryDirectory() as folder, self.settings(MEDIA_ROOT=folder):
            Document.objects.create(title='Règlement', category='regulations', file=SimpleUploadedFile('r.txt', 'La cotisation est de 200 TL.'.encode()))
            Document.objects.create(title='Abîmé', file=SimpleUploadedFile('x.pdf', b'x'))
            text = self._knowledge('Que dit le document sur la cotisation ?')
        self.assertIn('200 TL', text)
        self.assertIn('Abîmé', text)

    def test_says_when_the_daily_limit_is_reached(self):
        answer = httpx.Response(429, request=httpx.Request('POST', 'https://example.com'))
        self.create.side_effect = RateLimitError('limit', response=answer, body=None)
        self.assertEqual(self.client.post('/api/chatbot/', {'message': 'A'}, format='json').status_code, 429)


class StatuteSplitTests(SimpleTestCase):
    """Statutes are cut article by article, so that a question finds the right article."""

    def test_each_article_keeps_its_title(self):
        from .knowledge import _articles
        text = 'PRÉAMBULE\nArticle 1 : Création\nIl est créé…\nArticle 2 : Siège\nÀ Lefkoşa.\nArticle 45 : Cotisation\n200 livres turques par mois.'
        self.assertEqual([heading for heading, _ in _articles(text)], ['Article 1 : Création', 'Article 2 : Siège', 'Article 45 : Cotisation'])
        self.assertIn('200 livres', _articles(text)[2][1])

    def test_a_text_without_articles_is_not_cut(self):
        from .knowledge import _articles
        self.assertEqual(_articles('Une lettre.\nVoir article 2 plus haut.'), [])
