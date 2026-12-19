"""What Nika knows about the site.

Everything is read at the moment of the question: the database for what the
president publishes, the website's own text file for the fixed pages. Only
what a visitor can already see is used. Census records, accounts, payments,
messages and event registrations are never read here.

The whole site is too long for one request, so a short summary is always sent,
with the passages that match the question.
"""
import datetime
import json
import logging
import math
import re
import unicodedata
from functools import lru_cache
from html import unescape

from django.conf import settings
from django.utils import timezone

from community.models import AcademicDate, EmergencyContact, GuideStep, Testimonial
from content.models import AboutPage, Alumni, Document, Event, FAQ, Faculty, Mandate, Member, NewsArticle, Opportunity, Partner, Service, ShuttleLine, faculty_key
from gallery.models import GalleryHighlight
from marketplace.models import Brand

from .documents import MAX_SITE_DOCUMENT_LENGTH, UnreadableDocument, read_document

logger = logging.getLogger(__name__)

FRONTEND = settings.BASE_DIR.parent / 'frontend' / 'src'
CHUNK_LENGTH = 1500
MAX_PASSAGE = 3200  # One long text must not leave out the others.
STOP_WORDS = set(
    'les des une que qui quoi est sont dans pour par sur avec aux ces cette mon mes ton tes son ses nos vos votre notre '
    'comment quel quelle quels quelles puis peux peut faire fait être avoir avez elle ils elles nous vous pas plus tout '
    'tous toute toutes moi toi suis ont était mais donc aussi bien merci bonjour bonsoir salut nika veux savoir dire parle '
    'the and are was were what which who how when where does did can you your our his her its this that these those with '
    'from for about have has had there their them they all any not please tell want know give show hello thanks will would'.split()
)


def _plain(value):
    """« Trésorière » and « tresoriere » are the same word."""
    return ''.join(letter for letter in unicodedata.normalize('NFKD', str(value).lower()) if not unicodedata.combining(letter))


_STOP = {_plain(word) for word in STOP_WORDS}


def _words(text):
    """The useful words of a text, cut short so that plurals and feminines match."""
    return {word[:6] for word in re.findall(r'\w+', _plain(text)) if len(word) > 2 and word not in _STOP}


def _clean(text):
    text = re.sub(r'<(?:/p|/li|br)[^>]*>', ' ', str(text or ''))
    return re.sub(r'\s+', ' ', unescape(re.sub(r'<[^>]+>', '', text))).strip()


class Section:
    """A passage of the site. `keywords` are the words, French and English, people use to ask for it."""

    def __init__(self, title, path, text, keywords=''):
        self.title, self.path, self.text = title, path, text.strip()
        self.strong = _words(f'{title} {keywords}')
        self.words = self.strong | _words(text)

    def __str__(self):
        return f'## {self.title} (page {self.path})\n{self.text}'


def _join(*parts):
    return ' | '.join(_clean(part) for part in parts if part)


# ── Published by the president ────────────────────────────────────────────────

def _committees(today):
    """Every committee, the latest first, with the members and their functions."""
    committees = []
    mandates = sorted(Mandate.objects.all(), key=lambda item: (item.start_date.year if item.start_date else 0, item.academic_year), reverse=True)
    members = list(Member.objects.filter(is_active=True))
    for mandate in mandates:
        if mandate.is_in_current_period:
            state = 'in office now'
        elif mandate.start_date and mandate.start_date > today:
            state = 'not started yet'
        else:
            state = 'ended, former committee'
        period = f', from {mandate.start_date or "?"} to {mandate.end_date or "?"}' if mandate.start_date or mandate.end_date else ''
        people = '; '.join(f'{member.role}: {member.name}' for member in members if member.mandate_id == mandate.pk)
        president = f'\nPresident: {mandate.president_name}' if mandate.president_name else ''
        committees.append(f'{mandate.title}, mandate {mandate.academic_year}{period} ({state}).{president}\nMembers: {people or "none listed"}')
    others = [f'{member.role}: {member.name} ({member.academic_year})' for member in members if member.mandate_id is None]
    if others:
        committees.append('Members without a mandate: ' + '; '.join(others))
    if mandates and not any(mandate.is_in_current_period for mandate in mandates):
        committees.insert(0, 'No mandate covers today. The first committee below is the latest one known: for questions about the president or the current committee, '
            'name its people first, then add that its mandate ended on the date given and that no newer committee is published. Do not say that there is no president.')
    return '\n\n'.join(committees) or 'No committee is published.'


def _event_line(event, today):
    state = 'today' if event.date == today else 'upcoming' if event.date > today else 'past'
    return _join(f'{event.title} ({state})', event.date, event.time, event.location)


def _published_sections(today, member):
    sections = [
        Section(
            f'Committee member: {person.name}', '/committee', _join(person.role, person.mandate and person.mandate.academic_year, person.bio, person.full_story),
            'biographie bio profil',
        )
        for person in Member.objects.filter(is_active=True).select_related('mandate') if person.bio or person.full_story
    ]
    for event in Event.objects.filter(is_active=True):
        taken = event.registrations.count()
        places = f'{taken} registered' + (f' of {event.capacity} places' if event.capacity else ', no limit')
        sections.append(Section(f'Event: {event.title}', f'/events/{event.pk}', _join(_event_line(event, today), places, event.description), 'événement event activité inscription participer register'))
    for article in NewsArticle.objects.filter(is_active=True):
        sections.append(Section(f'News: {article.title}', f'/news/{article.pk}', _join(article.date, article.excerpt, article.content), 'actualité news nouvelle article'))
    for service in Service.objects.filter(is_active=True).prefetch_related('steps'):
        sections.append(Section(f'Guide: {service.title}', '/services', _service_text(service), SERVICE_KEYWORDS.get(service.icon, 'service guide procédure démarche')))
    for line in ShuttleLine.objects.filter(is_active=True):
        sections.append(Section(f'NEU shuttle: {line.name}', '/services', _shuttle_text(line), f'{SHUTTLE_KEYWORDS} {line.area}'))
    sections += _faculty_sections()
    sections += _about_sections()
    for question in FAQ.objects.filter(is_active=True):
        sections.append(Section(f'FAQ: {question.question}', '/faq', _clean(question.answer), 'faq question'))
    for brand in Brand.objects.prefetch_related('articles'):
        products = '; '.join(_join(item.name, item.price, item.short_description) for item in brand.articles.all())
        sections.append(Section(
            f'Business: {brand.name}', f'/marketplace/{brand.pk}',
            _join(brand.short_tagline, f'Owner: {brand.owner_name} ({brand.owner_position})', f'WhatsApp: {brand.whatsapp_number}', f'Products: {products}', brand.full_description),
            'business commerce commerçant vendeur entreprise marque boutique magasin marketplace produit acheter vendre prix shop buy price product',
        ))
    for album in GalleryHighlight.objects.filter(is_active=True).prefetch_related('images'):
        sections.append(Section(f'Photo album: {album.title}', f'/gallery/{album.pk}', _join(album.event_date, f'{album.images.count()} photos and videos', album.description), 'galerie gallery album photo image'))
    for partner in Partner.objects.filter(is_active=True):
        sections.append(Section(f'Partner: {partner.name}', '/partners', _join(partner.partner_type, partner.description, partner.website), 'partenaire partner sponsor'))
    for step in GuideStep.objects.filter(is_active=True):
        sections.append(Section(f'Newcomer guide: {step.title}', '/guide', _join(step.get_phase_display(), step.description), 'nouvel arrivant nouveau arrivée newcomer guide étape démarche installation'))
    contacts = EmergencyContact.objects.filter(is_active=True)
    if contacts:
        sections.append(Section('Emergency numbers', '/urgences', '; '.join(_join(c.name, c.phone, c.note) for c in contacts), 'urgence emergency police ambulance pompiers hôpital numéro téléphone secours'))
    for item in Testimonial.objects.filter(status='approved'):
        sections.append(Section(f'Testimonial: {item.name}', '/temoignages', _join(item.role, item.quote), 'témoignage testimonial histoire parcours'))
    for date in AcademicDate.objects.filter(is_active=True, start_date__gte=timezone.localdate() - datetime.timedelta(days=60)):
        period = f'{date.start_date:%d/%m/%Y}' + (f' to {date.end_date:%d/%m/%Y}' if date.end_date and date.end_date != date.start_date else '')
        sections.append(Section(f'University calendar: {date.title}', '/calendrier', _join(date.get_kind_display(), period, date.note), 'calendrier calendar examen exam vacances holiday inscription registration date limite deadline semestre rentrée'))
    sections.append(Section('Course bank (members)', '/portal#cours', 'Approved members share courses, summaries and old exams by faculty and subject in their portal, tab « Cours et examens ». The bureau checks each file before it is shown.', 'cours course examen exam ancien sujet résumé fiche notes partager banque'))
    sections.append(Section('Suggestion box (members)', '/portal#idees', 'Approved members can write an anonymous idea, complaint or question to the bureau from their portal, tab « Boîte à idées ». No name is kept.', 'boîte à idées suggestion idée plainte anonyme proposition'))
    sections.append(Section('Support NEUCA (donations)', '/soutenir', 'Alumni, families and friends can donate to NEUCA by bank transfer; the account is shown on the page.', 'don donation soutenir aider support virement'))
    for person in Alumni.objects.filter(is_active=True):
        sections.append(Section(f'NEUCA graduate: {person.name}', '/alumni', _join(person.role, f"graduated in {person.graduation_date:%B %Y}" if person.graduation_date else person.academic_year, person.bio), 'alumni ancien diplômé graduate promotion former'))
    for document in Document.objects.all():
        sections += _document_sections(document)

    keywords = 'opportunité opportunity emploi travail job stage internship bourse scholarship projet'
    if member:
        offers = [_join(offer.title, offer.opportunity_type, offer.company, offer.location, offer.deadline and f'deadline {offer.deadline}', offer.link, offer.description) for offer in Opportunity.objects.filter(is_active=True)]
        text = '\n'.join(offers) or 'No opportunity is published at the moment.'
    else:
        text = 'Private: jobs, internships and scholarships are shown only to the Congolese students of Near East University whose account is approved, after signing in on /login. Never describe them to anyone else.'
    sections.append(Section('Opportunities', '/opportunities', text, keywords))
    return sections


@lru_cache(maxsize=64)
def _document_text(path, modified):
    """The text inside a published document, kept until the file changes."""
    with Document._meta.get_field('file').storage.open(path) as upload:
        return read_document(upload, MAX_SITE_DOCUMENT_LENGTH)[0]


def _document_sections(document):
    keywords = f'document fichier file télécharger download {document.category} {document.get_category_display()} {document.other_category_name or ""} statut règlement rule'
    description = _join(document.get_category_display(), document.other_category_name, document.description)
    try:
        text = _document_text(document.file.name, document.file.storage.get_modified_time(document.file.name))
    except (UnreadableDocument, OSError, ValueError) as error:
        logger.info('Document %s cannot be read for the chatbot: %s', document.pk, error)
        text = ''
    # Only the first part answers « what documents are there? »; the others must match by their content,
    # so the description is not repeated in them.
    sections = [Section(f'Document: {document.title}', '/documents', description, keywords)]
    articles = _articles(text)
    if articles:
        for heading, body in articles:
            sections.append(Section(f'{document.title}, {heading}', '/documents', body[:CHUNK_LENGTH * 2]))
        return sections
    parts = [text[start:start + CHUNK_LENGTH] for start in range(0, len(text), CHUNK_LENGTH)]
    sections[0] = Section(f'Document: {document.title}', '/documents', f'{description}\n{parts[0] if parts else ""}', keywords)
    sections += [Section(f'Document: {document.title}, part {number}', '/documents', part) for number, part in enumerate(parts[1:], 2)]
    return sections


ARTICLE = re.compile(r'^\s*(Article\s+\d+\s*(?:[:.–-][^\n]*)?)$', re.MULTILINE | re.IGNORECASE)


def _articles(text):
    """Statutes and rules, cut article by article, each with its title (« Article 45 : Cotisation »)."""
    marks = list(ARTICLE.finditer(text))
    if len(marks) < 3:
        return []
    return [
        (' '.join(mark.group(1).split()), text[mark.start():marks[index + 1].start() if index + 1 < len(marks) else len(text)].strip())
        for index, mark in enumerate(marks)
    ]


# ── Fixed pages of the site ───────────────────────────────────────────────────

def _texts(value):
    """All the texts of a block of the translation file, in order."""
    if isinstance(value, dict):
        return [text for item in value.values() for text in _texts(item)]
    if isinstance(value, list):
        return [text for item in value for text in _texts(item)]
    return [_clean(value)] if isinstance(value, str) and value else []


SERVICE_KEYWORDS = {
    'passport': 'passeport passport renouveler renouvellement renew nif biométrique capture equity documents identité',
    'residence': 'permis séjour ikamet residence permit immigration visa médical hôpital examen taxe',
    'card': 'carte card application app étudiant student qr adakart',
    'bus': 'bus navette shuttle transport',
    'health': 'santé health hôpital hospital médecin doctor assurance insurance',
    'money': 'argent money banque bank paiement payment',
    'home': 'logement housing dortoir dormitory maison appartement',
    'school': 'université university inscription registration cours',
}
SHUTTLE_KEYWORDS = 'navette shuttle bus horaire timetable schedule transport arrêt stop ville city'


def _service_text(service):
    lines = [service.summary]
    for step in service.steps.all():
        lines.append(f"{step.title}: " + ' '.join(step.point_list))
    if service.document_list:
        lines.append('Documents: ' + '; '.join(service.document_list))
    return '\n'.join(lines + service.note_list)


def _shuttle_text(line):
    def times(value):
        return value.strip() or 'NO BUS on this day'

    weekdays = f"Monday to Friday: {times(line.weekday)}"
    if line.city_to_campus:
        weekdays = f"Monday to Friday, campus to city: {times(line.weekday)}\nMonday to Friday, city to campus: {times(line.city_to_campus)}"
    return f"Stops: {', '.join(line.stop_list)}\n{weekdays}\nSaturday: {times(line.saturday)}\nSunday: {times(line.sunday)}"


def _page_sections(texts):
    sections = []

    people = texts['rdc_timeline']['people'].values()
    keywords = 'rdc drc congo histoire history chronologie timeline figure pays country'
    sections.append(Section('Timeline of the DR Congo', '/rdc-timeline', '\n'.join(f"{person['name']}: {person['title']}" for person in people), f'{keywords} présidents presidents république republic'))
    for person in people:
        sections.append(Section(person['name'], '/rdc-timeline', f"{person['title']}. {_clean(person['description'])}"))
    return sections


def _about_sections():
    about = AboutPage.load()
    sections = [Section(
        'Mission and values', '/about',
        _join(about.title, about.intro, about.mission_text, ' '.join(about.mission_points), about.mission_quote,
              ' '.join(f"{item['title']}: {item['text']}" for item in about.values + about.activities)),
        'mission valeur value but objectif goal communauté community association neuca propos about activité',
    )]
    if about.history:
        sections.append(Section('History of the community', '/about', '\n'.join(f"{item['year']}: {item['title']}. {item['text']}" for item in about.history),
                                'histoire history fondation créée création founded created année year origine depuis since'))
    if about.president_quote:
        sections.append(Section('A word from the president', '/about', about.president_quote, 'mot message président president word vision'))
    if about.advisor_name:
        sections.append(Section(f'Community advisor: {about.advisor_name}', '/about', _join(about.advisor_role, about.advisor_text),
                                'conseiller advisor adviser parrain mentor kabongo'))
    return sections


FACULTY_KEYWORDS = 'faculté faculty université university étude study département department programme filière cours'


def _faculty_sections():
    """Faculties and departments kept in the admin, with how many Congolese students the census counts in each."""
    from content.views import congolese_student_counts

    counts = congolese_student_counts()
    faculties = list(Faculty.objects.filter(is_active=True).prefetch_related('departments'))
    if not faculties:
        return []
    sections = [Section('Faculties of Near East University', '/faculties', '; '.join(faculty.name for faculty in faculties), FACULTY_KEYWORDS)]
    for faculty in faculties:
        departments = [item for item in faculty.departments.all() if item.is_active]
        students = counts.get(faculty_key(faculty.name), 0)
        sections.append(Section(faculty.name, f'/faculties/{faculty.pk}', _join(
            faculty.description,
            faculty.dean and f'Dean: {faculty.dean}',
            faculty.teaching_language and f'Teaching language: {faculty.teaching_language}',
            faculty.duration and f'Length of studies: {faculty.duration}',
            f'Congolese students of the community in the census: {students}',
            faculty.official_url and f'Official page: {faculty.official_url}',
            'Departments: ' + '; '.join(item.name for item in departments),
        ), f'{FACULTY_KEYWORDS} {faculty.get_area_display()}'))
        for item in departments:
            if item.description or item.teaching_language or item.duration or item.head:
                sections.append(Section(item.name, f'/faculties/{faculty.pk}#department-{item.pk}', _join(
                    f'Department of the {faculty.name}', item.description,
                    item.head and f'Head: {item.head}',
                    item.teaching_language and f'Teaching language: {item.teaching_language}',
                    item.duration and f'Length of studies: {item.duration}',
                    item.official_url and f'Official programme: {item.official_url}',
                ), 'département department filière programme cours'))
    return sections


@lru_cache(maxsize=2)
def _read_pages(locale_modified):
    """The fixed pages, read again when one of their files changes."""
    texts = json.loads((FRONTEND / 'locales' / 'fr.json').read_text(encoding='utf-8-sig'))
    contact = texts['contact']['info']
    sections = _page_sections(texts)
    return f"Address: {contact['address_value']}. Email: {contact['email_value']}. Phone: {contact['phone_value']}.", tuple(sections)


def _pages():
    try:
        return _read_pages((FRONTEND / 'locales' / 'fr.json').stat().st_mtime)
    except (OSError, ValueError, KeyError, TypeError):
        logger.exception('The fixed pages of the site cannot be read for the chatbot')
        return 'See the page /contact.', ()


# ── Answering a question ──────────────────────────────────────────────────────

def _summary(today, contact):
    events = sorted(Event.objects.filter(is_active=True), key=lambda event: abs((event.date - today).days))[:6]
    news = NewsArticle.objects.filter(is_active=True)[:4]
    return '\n\n'.join([
        f'Today is {today:%A %d %B %Y}.',
        f'## Contact of the community (page /contact)\n{contact}',
        f'## Committees (page /committee)\n{_committees(today)}',
        '## Events (page /events)\n' + ('\n'.join(f'{_event_line(event, today)} | /events/{event.pk}' for event in events) or 'No event is published.'),
        '## Also published\n' + '\n'.join(f"{label}: {', '.join(names) or 'none'}" for label, names in (
            ('Businesses (/marketplace)', [brand.name for brand in Brand.objects.order_by('name')[:15]]),
            ('Photo albums (/gallery)', [album.title for album in GalleryHighlight.objects.filter(is_active=True)[:15]]),
            ('Documents (/documents)', [document.title for document in Document.objects.all()[:15]]),
            ('Partners (/partners)', [partner.name for partner in Partner.objects.filter(is_active=True)[:15]]),
            ('Alumni (/alumni)', [person.name for person in Alumni.objects.filter(is_active=True)[:15]]),
        )),
        '## News (page /news)\n' + ('\n'.join(f'{_join(article.title, article.date)} | /news/{article.pk}' for article in news) or 'No news is published.'),
    ])


def site_knowledge(question, previous='', member=False, limit=7000):
    """The summary of the site, then the passages closest to the question.

    `previous` is the question before this one, so that « and on Sunday? » is understood.
    """
    today = timezone.localdate()
    contact, pages = _pages()
    sections = [*_published_sections(today, member), *pages]
    asked, before = _words(question), _words(previous)
    weights = {word: math.log(1 + len(sections) / sum(word in section.words for section in sections)) for word in asked | before if any(word in section.words for section in sections)}

    def score(section):
        return sum(
            weight * (1 if word in asked else 0.4) * (3 if word in section.strong else 1)
            for word, weight in weights.items() if word in section.words
        )

    ranked = sorted(((score(section), section) for section in sections), key=lambda item: item[0], reverse=True)
    best = ranked[0][0] if ranked else 0
    passages, length = [], 0
    for points, section in ranked:
        if not points or points < best * 0.35 or length >= limit:
            break
        passage = str(section)[:min(MAX_PASSAGE, limit - length)]
        passages.append(passage)
        length += len(passage)
    return '\n\n'.join([_summary(today, contact), *passages])
