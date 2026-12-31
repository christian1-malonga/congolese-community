import datetime
import json
import os
import re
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
from PIL import Image
from groq import APITimeoutError, NotFoundError, RateLimitError
from rest_framework.test import APIClient

from census.models import CensusData
from chatbot import knowledge
from chatbot import llm
from chatbot.documents import UnreadableDocument, read_document
from chatbot.prompts import PERSONALITY
from chatbot.views import _language, _slips_into_english
from communications.models import Message
from community.models import AcademicDate, EmergencyContact, Testimonial
from content.models import FAQ, Alumni, Document, Event, EventRegistration, Mandate, Member, NewsArticle, Opportunity, Partner
from core.models import UserProfile
from gallery.models import GalleryHighlight
from marketplace.models import Article, Brand


class ChatOpeningTests(TestCase):
    def test_opening_the_chat_prepares_the_answer_without_asking_a_question(self):
        cache.clear()
        with patch('chatbot.llm._client') as client, patch.dict(os.environ, {'GROQ_API_KEY': 'test'}):
            self.assertEqual(self.client.get('/api/chatbot/').status_code, 204)
            client.return_value.models.list.assert_called_once()
            client.return_value.chat.completions.create.assert_not_called()
            client.return_value.models.list.side_effect = OSError('no internet')
            self.assertEqual(self.client.get('/api/chatbot/').status_code, 204)


class ChatbotTests(TestCase):
    def setUp(self):
        cache.clear()
        self.answer = SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content=' Bonjour ! '))])
        self.understood = None  # What the small model finds in the question, when a test needs it.
        self.asked = []
        client = patch('chatbot.llm._client')
        client.start().return_value.chat.completions.create = self._create
        self.addCleanup(client.stop)
        sleep = patch('chatbot.llm.time.sleep')
        self.sleep = sleep.start()
        self.addCleanup(sleep.stop)
        key = patch.dict(os.environ, {'GROQ_API_KEY': 'test'})
        key.start()
        self.addCleanup(key.stop)
        self.client = APIClient()

    def _create(self, **request):
        if 'response_format' in request:  # The question is being understood.
            return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content=json.dumps(self.understood)))])
        self.asked.append(request)
        if isinstance(self.answer, dict):
            answer = self.answer.get(request['model'], self.answer.get('*'))
            if isinstance(answer, Exception):
                raise answer
            return answer
        return self.answer

    def _messages(self):
        return self.asked[-1]['messages']

    def _says(self, text):
        self.answer = SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content=text))])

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
        self.assertLessEqual(sum(len(item['content']) for item in messages[1:-1]), 5000)
        self.assertEqual(max(len(item['content']) for item in messages[1:]), 2000)

        self.client.post('/api/chatbot/', {'message': 'C', 'history': 'x'}, format='json')
        self.assertEqual(len(self._messages()), 2)

    def test_knows_who_he_is_at_every_message(self):
        """« Tu es sûr ? » names nobody: without these facts, Nika thought that he had invented his own story."""
        for message in ('Qui t’a créé ?', 'tu es sur ?', 'tu delires', 'Où est le bus ?'):
            self.client.post('/api/chatbot/', {'message': message}, format='json')
            sent = self._messages()[0]['content']
            for fact in ('Christian Malonga studies AI Engineering', 'You learned from a very large quantity of texts', 'Your name comes from One Piece',
                         'prove nothing', 'in the masculine', 'neither « from scratch » nor « not from scratch »',
                         'processed by a computer service outside the site', 'Never say that the messages stay here'):
                self.assertIn(fact, sent, message)
            self.assertNotIn('groq', sent.lower())

    def test_uses_an_emoji_only_with_someone_who_does(self):
        for message, expected in (('ça va ?', 'Oui, et toi ?'), ('ça va ? 😄', 'Oui, et toi ? 😄')):
            with patch('chatbot.views.llm.complete', side_effect=['{}', 'Oui, et toi ? 😄']):
                response = self.client.post('/api/chatbot/', {'message': message}, format='json')
            self.assertEqual(response.data['reply'], expected)

    def test_finds_the_proof_again_when_someone_doubts(self):
        history = [{'role': 'user', 'content': 'si je paie pas ma cotisation on fait quoi ?'},
                   {'role': 'assistant', 'content': 'Après trois mois impayés, le site envoie un rappel chaque semaine.'}]
        with patch('chatbot.views.site_knowledge', return_value='') as knowledge:
            for doubt in ('tu es sur ?', 'tu delires', 'c’est faux', 'are you sure?'):
                self.client.post('/api/chatbot/', {'message': doubt, 'history': history}, format='json')
                self.assertIn('rappel chaque semaine', knowledge.call_args.args[0], doubt)
                self.assertIn('cotisation', knowledge.call_args.kwargs['search'], doubt)
            for new in ('Où est le bus ?', 'parle moi sur les statuts', 'j’ai vraiment pas d’argent'):
                self.client.post('/api/chatbot/', {'message': new, 'history': history}, format='json')
                self.assertEqual(knowledge.call_args.args[0], new)

    def test_a_french_answer_does_not_slip_into_english(self):
        slip = 'Non. Inventing a name for a real person is exactly the kind of thing I should not do.'
        self.assertTrue(_slips_into_english(slip, 'fais le'))
        self.assertFalse(_slips_into_english(slip, 'traduis en anglais'))
        self.assertFalse(_slips_into_english('Christian étudie l’AI Engineering à Near East University, comme Paul.', 'il étudie quoi ?'))
        with patch('chatbot.views.llm.complete', side_effect=['{}', slip, 'Non, je n’invente pas cela.']) as complete:
            response = self.client.post('/api/chatbot/', {'message': 'fais le'}, format='json')
        self.assertEqual((response.data['reply'], complete.call_count), ('Non, je n’invente pas cela.', 3))

    def test_answers_in_the_language_of_the_last_message(self):
        for message, previous, language in [
            ('okay parle moi de toi', '', 'French'), ('qui t a cree', '', 'French'), ('Who built you?', 'Bonjour', 'English'),
            ('ok', 'Tell me about the committee', 'English'), ('sois court', 'Who are you?', 'French'), ('Merhaba, nasılsın?', '', None),
            ('Nalingi koyeba ndenge ya kozwa passeport', 'Bonjour', None),
        ]:
            self.assertEqual(_language(message, previous), language, message)
        history = [{'role': 'user', 'content': 'Who are you?'}, {'role': 'assistant', 'content': 'Nika.'}]
        self.client.post('/api/chatbot/', {'message': 'okay parle moi de toi', 'history': history}, format='json')
        self.assertIn('the last message, which is French.', self._messages()[0]['content'])

    def test_says_tu_or_vous_like_the_person(self):
        for message, history, address in (
            ('salut, tu vas bien ?', [], 'tu'), ('Pouvez-vous m’aider ?', [], 'tu'), ('Bonjour, qui êtes-vous ?', [], 'vous'),
            ('et le dimanche ?', [{'role': 'user', 'content': 'Avez-vous les horaires ?'}, {'role': 'assistant', 'content': 'Oui.'}], 'vous'),
        ):
            address = 'vous' if '-vous' in message else address
            self.client.post('/api/chatbot/', {'message': message, 'history': history}, format='json')
            self.assertIn(f'Say « {address} » from beginning to end', self._messages()[0]['content'], message)

    def test_keeps_the_name_of_the_university(self):
        self._says('Étudiant à l’Université du Proche‑Orient.')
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

    def test_reads_photos_but_not_identity_papers(self):
        photo = BytesIO()
        Image.new('RGB', (2400, 1200), 'white').save(photo, 'PNG')
        self._says('Examen le 12 janvier')
        self.assertEqual(self._read('tableau.png', photo.getvalue()).data['text'], 'Examen le 12 janvier')
        self.assertEqual(self.asked[-1]['model'], llm.PHOTO_MODELS[0])
        self._says('PRIVATE')
        response = self._read('passeport.png', photo.getvalue())
        self.assertEqual(response.status_code, 400)
        self.assertIn('pièce d’identité', response.data['error'])
        self.assertEqual(self._read('abimee.png', b'x').status_code, 400)

    def test_photos_of_the_site_are_not_sent_anywhere(self):
        with self.assertRaises(UnreadableDocument):
            read_document(SimpleUploadedFile('affiche.png', b'x'))
        self.assertEqual(self.asked, [])

    def test_links_open_the_pages_of_the_site(self):
        self._says('Voir [Recensement](#/census).')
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
            ('https://e\u2011nif.cd 【/committee】.', '<https://e-nif.cd>.'),
        ):
            self._says(written)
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
        self.assertIn('Faculty of Agriculture', self._knowledge('Les facultés de NEU ?'))
        self.assertNotIn('John Doe', faculties)
        self.assertNotIn('e-nif', self._knowledge('Bonjour'))

    def test_a_market_is_the_marketplace(self):
        owner = {'owner_position': 'Vendeuse', 'whatsapp_number': '+905330000000', 'full_description': 'Sur commande.'}
        for name, tagline in (('Chez Alice', 'Plats faits maison'), ('Wax Paul', 'Tenues en pagne')):
            brand = Brand.objects.create(name=name, short_tagline=tagline, owner_name=name, **owner)
            Article.objects.create(brand=brand, name='Article', price='250', currency='TRY')
        for question in ('Quels sont les markets congolais ?', 'Il y a un marché congolais ici ?', 'where is the congolese market', 'Qui vend des trucs ?'):
            text = self._knowledge(question)
            self.assertIn('Chez Alice', text, question)
            self.assertIn('Wax Paul', text, question)
            self.assertIn('250 TL', text, question)  # Without its currency, a price became « 250 € ».
        for question in ('Comment ça marche la carte Adakart ?', 'Je veux étudier le marketing'):
            self.assertNotIn('Chez Alice', self._knowledge(question), question)

    def test_reads_the_pages_about_the_country_and_about_privacy(self):
        animals = self._knowledge('Quels animaux vivent seulement en RDC ?')
        self.assertIn('L’okapi (Unique à la RDC)', animals)
        self.assertIn('Le gorille de montagne:', animals)
        self.assertIn('Kifwebe', self._knowledge('Parle-moi des masques du Congo'))
        self.assertIn('Tshiluba', self._knowledge('Quelles langues parle-t-on en RDC ?'))
        self.assertIn('vous seul et ces responsables', self._knowledge('Qui peut voir la copie de mon passeport ?'))

    def test_reads_every_page_of_the_site(self):
        """A page added to the site must be read by Nika, or be named here with the reason why it is not."""
        told_every_time = {'census', 'login', 'mot-de-passe-oublie', 'portal'}  # In his instructions, whatever the question.
        nothing_to_read = {'departments', 'reinitialiser-mot-de-passe', 'president', '*'}  # A redirection, a private link, the president's space.
        routes = re.findall(r'<Route path="([^"/]+)', (knowledge.FRONTEND / 'App.tsx').read_text(encoding='utf-8'))
        self.assertIn('rdc', routes)
        for page in told_every_time:
            self.assertIn(f'/{page}', PERSONALITY)

        today = datetime.date.today()
        Event.objects.create(title='Fête', description='d', date=today)
        NewsArticle.objects.create(title='Nouvelle', content='c')
        Alumni.objects.create(name='Alice', role='Ingénieure')
        Partner.objects.create(name='Partenaire', partner_type='Université')
        GalleryHighlight.objects.create(title='Album')
        Testimonial.objects.create(name='Paul', quote='q', status='approved')
        AcademicDate.objects.create(title='Examens', start_date=today)
        EmergencyContact.objects.create(name='Police', phone='155')
        FAQ.objects.create(question='q ?', answer='a')
        Brand.objects.create(name='Boutique', short_tagline='t', owner_name='o', owner_position='p', whatsapp_number='+905330000000', full_description='d')
        contact, pages = knowledge._pages()
        with TemporaryDirectory() as folder, self.settings(MEDIA_ROOT=folder):
            Document.objects.create(title='Statuts', file=SimpleUploadedFile('statuts.txt', b'texte'))
            sections = [*knowledge._published_sections(today, False), *pages]
        summary = knowledge._summary(today, contact, knowledge._committees(today)[0])
        read = {section.path.split('#')[0].split('/')[1] for section in sections} | set(re.findall(r'\(page /([\w-]+)\)', summary))
        self.assertEqual(set(routes) - read - told_every_time - nothing_to_read, set())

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

    def test_searches_with_the_words_that_were_understood(self):
        Document.objects.all().delete()
        with TemporaryDirectory() as folder, self.settings(MEDIA_ROOT=folder):
            statutes = 'Article 1 : Siège\nLefkoşa.\nArticle 2 : Sanctions\nUn avertissement écrit.\nArticle 3 : Élections\nChaque année.'
            Document.objects.create(title='Statuts', category='constitution', file=SimpleUploadedFile('s.txt', statutes.encode()))
            question = 'et si je fais rien ?'
            self.assertNotIn('avertissement', self._knowledge(question))
            self.understood = {'search': 'sanctions membres', 'think': False, 'language': 'French'}
            self.assertIn('avertissement', self._knowledge(question))
            self.understood['search'] = ''  # Nothing to look for: no passage leads the answer astray.
            self.assertNotIn('Article', self._knowledge(question).split('# Site data')[1])

    def test_an_exercise_goes_first_to_the_model_that_reasons(self):
        self.client.post('/api/chatbot/', {'message': 'salut'}, format='json')
        self.assertEqual(self.asked[-1]['model'], llm.MODELS[0])
        self.understood = {'search': '', 'think': True, 'language': 'French'}
        self.client.post('/api/chatbot/', {'message': 'Résous 2x + 3 = 7'}, format='json')
        self.assertEqual((self.asked[-1]['model'], self.asked[-1]['reasoning_effort']), (llm.THINKING_MODELS[0], 'medium'))

    def _limit(self, seconds):
        answer = httpx.Response(429, request=httpx.Request('POST', 'https://example.com'), headers={'retry-after': str(seconds)})
        return RateLimitError('limit', response=answer, body=None)

    def _ask(self):
        self.asked.clear()
        return self.client.post('/api/chatbot/', {'message': 'A'}, format='json')

    def test_another_model_answers_when_one_is_busy(self):
        first, second = llm.MODELS[:2]
        self.answer = {first: self._limit(40), '*': self.answer}
        with self.assertLogs('chatbot.llm', 'WARNING'):
            self.assertEqual(self._ask().data, {'reply': 'Bonjour !'})
        self.assertEqual([request['model'] for request in self.asked], [first, second])
        # The busy one is left alone for the time it asked for, and nobody waits.
        self.assertEqual(self._ask().status_code, 200)
        self.assertEqual([request['model'] for request in self.asked], [second])
        self.sleep.assert_not_called()

    def test_another_model_answers_when_one_fails(self):
        empty = SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content=None))])
        gone = NotFoundError('gone', response=httpx.Response(404, request=httpx.Request('POST', 'https://example.com')), body=None)
        self.answer = {llm.MODELS[0]: gone, llm.MODELS[1]: empty, '*': self.answer}
        with self.assertLogs('chatbot.llm', 'WARNING'):
            self.assertEqual(self._ask().status_code, 200)
        self.assertEqual(self.asked[-1]['model'], llm.MODELS[2])

    def test_a_slow_model_is_left_alone_for_a_minute(self):
        slow = APITimeoutError(request=httpx.Request('POST', 'https://example.com'))
        self.answer = {llm.MODELS[0]: slow, '*': self.answer}
        with self.assertLogs('chatbot.llm', 'WARNING'):
            self.assertEqual(self._ask().status_code, 200)
        self.assertEqual(self._ask().status_code, 200)
        self.assertEqual([request['model'] for request in self.asked], [llm.MODELS[1]])

    def test_waits_a_few_seconds_but_not_minutes(self):
        self.answer = {'*': self._limit(5)}
        with self.assertLogs('chatbot', 'WARNING'):
            self.assertEqual(self._ask().status_code, 429)
        self.assertEqual(self.sleep.call_count, 1)
        cache.clear()
        self.sleep.reset_mock()
        self.answer = {'*': self._limit(600)}
        with self.assertLogs('chatbot', 'WARNING'):
            self.assertEqual(self._ask().status_code, 429)
        self.sleep.assert_not_called()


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
