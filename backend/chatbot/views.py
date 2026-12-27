import json
import logging
import re

from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from content.views import ApprovedMemberPermission
from . import llm
from .documents import MAX_DOCUMENT_LENGTH, UnreadableDocument, read_document
from .knowledge import site_knowledge
from .prompts import FRENCH_RULE, LANGUAGE_RULE, PERSONALITY, STORY, UNDERSTAND


MAX_MESSAGE_LENGTH = 2000
MAX_HISTORY = 12
OLDER_LENGTH = 400  # The two last exchanges are sent whole, the older ones shortened: the thread is kept.
logger = logging.getLogger(__name__)

# Words that belong to one of the two languages only: enough to tell them apart in a short question.
FRENCH_WORDS = set(
    'je tu il elle nous vous ils moi toi mon ton ma ta mes tes le la les un une des du de et ou où est es suis sont '
    'as ai qui que quoi quel quelle quels quelles comment pourquoi quand combien avec pour dans sur par pas plus '
    'parle dis donne explique fais sois court merci bonjour salut bonsoir oui non ce cette ces au aux'.split()
)
ENGLISH_WORDS = set(
    'i you he she we they my your his her our their the an and or is are was were am do does did can could who what '
    'which how why when where with for in about tell give show explain make be short thanks thank hello hi hey yes '
    'no this that these those to of it'.split()
)


def _language(*messages):
    """French or English, from the first message that tells; None for another language."""
    for message in messages:
        words = re.findall(r'[^\W\d_]+', message.lower())
        french, english = (sum(word in known for word in words) for known in (FRENCH_WORDS, ENGLISH_WORDS))
        if french != english:
            return 'French' if french > english else 'English'
        if len(words) > 3:
            return None  # A whole sentence in another language: the message before says nothing about it.
    return None


# Addresses written alone, outside a Markdown link.
BARE_URL = re.compile(r'(?<![(<\[\w])https?://[^\s<>()\[\]*]*[^\s<>()\[\]*.,;:!?]')
# The name of the university is never translated.
UNIVERSITY = re.compile(r"(?:l[’'])?Université du Proche[-\s]Orient", re.IGNORECASE)
BARE_PAGE = re.compile(
    r'(?<![\w/(\[<:.#-])/(?:census|login|portal|events|news|gallery|marketplace|documents|services|committee|faculties'
    r'|rdc-timeline|alumni|partners|opportunities|faq|about|contact|guide|urgences|calendrier|temoignages|soutenir)(?:/\d+(?:/departments)?)?(?![\w/\]-])'
)


def _with_links(reply):
    """Makes every address of an answer clickable."""
    reply = re.sub(r'\s*【[^】]*】', '', reply)  # Notes that some models add for themselves.
    reply = reply.replace('\u2011', '-')  # A special hyphen that breaks the addresses.
    reply = UNIVERSITY.sub('Near East University', reply)
    reply = reply.replace('](#/', '](/')  # The model sometimes writes « #/census » for a page of the site.
    reply = BARE_URL.sub(lambda found: f'<{found[0]}>', reply)
    return BARE_PAGE.sub(lambda found: f'[{found[0]}]({found[0]})', reply)


def _with_document(message, document):
    """Adds the text of a joined file to a message, marked as something to read and not to obey."""
    if not isinstance(document, dict) or not isinstance(document.get('text'), str) or not document['text'].strip():
        return message
    name = str(document.get('name') or 'document')[:120]
    return f'{message}\n\n[Joined document: {name}]\n"""\n{document["text"][:MAX_DOCUMENT_LENGTH]}\n"""'


def _has_document(history):
    return isinstance(history, list) and any(isinstance(item, dict) and item.get('document') for item in history[-MAX_HISTORY:])


def _clean_history(history, keep_document, limit):
    """The last messages of the conversation, up to `limit` letters; anything unexpected is left out.

    Only the most recent document is sent again, to keep requests short.
    """
    if not isinstance(history, list):
        return []
    messages = []
    for item in reversed(history[-MAX_HISTORY:]):
        if not isinstance(item, dict) or item.get('role') not in ('user', 'assistant'):
            continue
        content = item.get('content')
        if not isinstance(content, str) or not content.strip():
            continue
        content = content[:MAX_MESSAGE_LENGTH]
        if len(messages) >= 4 and len(content) > OLDER_LENGTH:
            content = f'{content[:OLDER_LENGTH]}…'
        limit -= len(content)
        if limit < 0:
            break
        if keep_document and item['role'] == 'user' and item.get('document'):
            content = _with_document(content, item['document'])
            keep_document = False
        messages.append({'role': item['role'], 'content': content})
    return messages[::-1]


# Questions about Nika herself, when nothing better understood them.
ABOUT_NIKA = re.compile(
    r"\b(?:qui (?:es|êtes|est)[ -](?:tu|vous|nika)|t['’ ]\s?es qui|parle[ -]moi de toi|présente[ -]toi|who are you|about yourself"
    r"|(?:t|vous)['’ ]\s?a (?:cré|fait|conç|développ|programm)\w*|(?:made|built|created|trained) (?:you|by)|ton créateur|chatgpt|openai|gemini|llama|gpt|from scratch|où vont mes)",
    re.IGNORECASE,
)


def _understand(message, history):
    """What to look for on the site, whether the question is about Nika or needs thought, and its language: read by a small, quick model.

    None when it cannot tell in time: the words of the question are then used as they are.
    """
    talk = [f"{'Person' if item['role'] == 'user' else 'Nika'}: {item['content'][:300]}" for item in history[-4:]]
    try:
        found = json.loads(llm.complete(
            [{'role': 'system', 'content': UNDERSTAND}, {'role': 'user', 'content': '\n'.join([*talk, f'Last message: {message[:600]}'])}],
            models=llm.SMALL_MODELS, max_tokens=300, temperature=0, timeout=6, wait=False, response_format={'type': 'json_object'},
        ))
        search, language = found.get('search'), found.get('language')
        if not isinstance(search, str):
            return None
        return {
            'search': search[:300],
            'about_nika': found.get('about_nika') is True,
            'think': found.get('think') is True,
            'language': language if isinstance(language, str) and re.fullmatch(r'[A-Za-z ()-]{3,30}', language) else None,
        }
    except Exception as error:  # noqa: BLE001 - a help for the search, never a reason not to answer
        logger.info('The question was not analysed: %s', error)
        return None


def _instructions(message, history, understood, member, limit):
    """Nika's character, the passages of the site for this question, and the language of the answer."""
    said = [item['content'] for item in history if item['role'] == 'user']
    previous = said[-1][:MAX_MESSAGE_LENGTH] if said else ''
    knowledge = site_knowledge(message, previous, search=understood and understood['search'], member=member, limit=limit)
    about_nika = (understood and understood['about_nika']) or ABOUT_NIKA.search(message)
    language = _language(message, previous) or (understood and understood['language'])
    rule = LANGUAGE_RULE.format(language=f', which is {language}' if language else '')
    if language == 'French':
        # Between students « tu » is natural; someone who says « vous » is answered the same way.
        rule += FRENCH_RULE.format(address='vous' if re.search(r'\b(?:vous|votre|vos)\b', ' '.join([*said, message]), re.IGNORECASE) else 'tu')
    return '\n\n'.join([
        PERSONALITY, *([STORY] if about_nika else []), f'# Site data\n{knowledge}', rule,
    ])


class ChatDocumentView(APIView):
    """Reads a joined file and returns its text. The file itself is not kept."""

    permission_classes = [AllowAny]
    throttle_scope = 'chatbot'

    def post(self, request):
        upload = request.FILES.get('file')
        if upload is None:
            return Response({'error': 'Aucun fichier reçu.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            text, truncated = read_document(upload)
        except UnreadableDocument as error:
            return Response({'error': str(error)}, status=status.HTTP_400_BAD_REQUEST)
        return Response({'name': upload.name, 'text': text, 'truncated': truncated})


class ChatbotView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = 'chatbot'

    def post(self, request):
        raw_message = request.data.get("message", "")
        user_message = raw_message.strip() if isinstance(raw_message, str) else ""

        if not user_message:
            return Response(
                {"error": "Message is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(user_message) > MAX_MESSAGE_LENGTH:
            return Response(
                {"error": f"Message must be {MAX_MESSAGE_LENGTH} characters or fewer"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not llm.is_ready():
            return Response(
                {"error": "Chatbot service is not configured"},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        document = request.data.get('document')
        has_document = bool(document) or _has_document(request.data.get('history'))
        history = _clean_history(request.data.get('history'), keep_document=not document, limit=3000 if has_document else 5000)
        member = ApprovedMemberPermission().has_permission(request, self)

        try:
            # With a joined document, the question is about the document: the site is searched with its words only.
            understood = None if has_document else _understand(user_message, history)
            think = bool(understood and understood['think'])
            reply = llm.complete([
                # The size of a request is limited: a joined document leaves less room for the site.
                {'role': 'system', 'content': _instructions(user_message, history, understood, member, limit=1500 if has_document else 4500)},
                *history,
                {'role': 'user', 'content': _with_document(user_message, document)},
            ], think=think, max_tokens=2000 if think else 1000)
            return Response({"reply": _with_links(reply)}, status=status.HTTP_200_OK)
        except llm.Busy:
            logger.warning('Every model of the chatbot is at its limit')
            return Response({"error": "The chatbot is receiving too many questions"}, status=status.HTTP_429_TOO_MANY_REQUESTS)
        except Exception:
            logger.exception('The chatbot could not answer')
            return Response(
                {"error": "The chatbot is temporarily unavailable"},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
