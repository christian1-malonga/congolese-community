"""What Nika knows about the site.

Everything is read at the moment of the question: the database for what the
president publishes, the website's own text file for the fixed pages. Only
what a visitor can already see is used. Census records, accounts, payments,
messages and event registrations are never read here.

The whole site is too long for one request, so a short summary is always sent,
with the few passages that match the question. A passage about something else does
harm: it leads the answer astray.
"""
import datetime
import json
import logging
import math
import re
import unicodedata
from collections import Counter
from functools import lru_cache
from html import unescape

from django.conf import settings
from django.utils import timezone

from community.models import AcademicDate, EmergencyContact, Testimonial
from content.models import AboutPage, Alumni, Document, Event, FAQ, Faculty, Mandate, Member, NewsArticle, Opportunity, Partner, Service, ShuttleLine, faculty_key
from gallery.models import GalleryHighlight
from marketplace.models import Brand

from .documents import MAX_SITE_DOCUMENT_LENGTH, UnreadableDocument, read_document

logger = logging.getLogger(__name__)

FRONTEND = settings.BASE_DIR.parent / 'frontend' / 'src'
CHUNK_LENGTH = 1500
MAX_PASSAGE = 3200  # One long text must not leave out the others.
MAX_PASSAGES = 7
STOP_WORDS = set(
    'les des une que qui quoi est sont dans pour par sur avec aux ces cette mon mes ton tes son ses nos vos votre notre '
    'neu near east comment quel quelle quels quelles puis peux peut faire fait être avoir avez elle ils elles nous vous pas plus tout '
    'tous toute toutes moi toi suis ont était mais donc aussi bien merci bonjour bonsoir salut nika veux savoir dire parle site page '
    'the and are was were what which who how when where does did can you your our his her its this that these those with '
    'from for about have has had there their them they all any not please tell want know give show hello thanks will would'.split()
)


def _plain(value):
    """« Trésorière » and « tresoriere » are the same word."""
    return ''.join(letter for letter in unicodedata.normalize('NFKD', str(value).lower()) if not unicodedata.combining(letter))


_STOP = {_plain(word) for word in STOP_WORDS}
# « Un marché congolais » is the marketplace; without its accent, « comment ça marche ? » is another word.
MARKET = re.compile(r'\bmarchés?\b', re.IGNORECASE)
WHOLE_WORDS = {'marketing'}  # Cut short, it would be the word « market ».


def _words(text):
    """The useful words of a text, cut short so that plurals and feminines match."""
    text = _plain(MARKET.sub('market', unicodedata.normalize('NFC', str(text))))
    articles = {f'article{number}' for number in re.findall(r'\barticles?\s+(\d+)', text)}  # « article 45 » is one word.
    return articles | {word if word in WHOLE_WORDS else word[:6] for word in re.findall(r'\w+', text) if len(word) > 2 and word not in _STOP}


# What people say, and the words of the statutes for the same thing.
UNPAID = re.compile(r"pa(?:ie|ye|yer|yes|yé|yée|yons) (?:pas|plus)|pas pay|non pay|impay|conséquence|expuls|exclu|renvoy|puni|unpaid|not pay|n.t pay|expel|consequence", re.IGNORECASE)
UNPAID_WORDS = {'sanctions devoirs': 2.5, 'fautes disciplinaires cotisation': 1}
TRADE = re.compile(r"(?<!bon )(?<!de )\bmarchés?\b|\bmarket(?:s|place)?\b|\bboutiques?\b|\bvendeu(?:r|se)s?\b|\bqui vend", re.IGNORECASE)  # Not « bon marché » nor « étude de marché ».
TRADE_WORDS = {'business': 2.5, 'marketplace vendeur': 1}
RELATED_WORDS = ((UNPAID, UNPAID_WORDS), (TRADE, TRADE_WORDS))


def _clean(text):
    text = re.sub(r'<(?:/p|/li|br)[^>]*>', ' ', str(text or ''))
    return re.sub(r'\s+', ' ', unescape(re.sub(r'<[^>]+>', '', text))).strip()


class Section:
    """A passage of the site. `keywords` are the words, French and English, people use to ask for it.

    `complete` marks a passage that names all the items of a page: it is given when several of them are found.
    `weight` puts a passage before others that are as close, such as an official procedure before an old news.
    """

    def __init__(self, title, path, text, keywords='', complete=False, weight=1):
        self.title, self.path, self.text, self.complete, self.weight = title, path, text.strip(), complete, weight
        self.strong = _words(f'{title} {keywords}')
        self.words = self.strong | _words(text)

    def __str__(self):
        return f'## {self.title} (page {self.path})\n{self.text}'


def _join(*parts):
    return ' | '.join(_clean(part) for part in parts if part)


# ── Published by the president ────────────────────────────────────────────────

COMMITTEE_KEYWORDS = 'comité committee bureau membre member président president vice trésorier treasurer secrétaire secretary ministre minister mandat mandate équipe team'


def _committees(today):
    """The latest committee, and the former ones, each with its members and their functions."""
    members = list(Member.objects.filter(is_active=True))
    mandates = sorted(Mandate.objects.all(), key=lambda item: (item.start_date.year if item.start_date else 0, item.academic_year), reverse=True)
    texts = []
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
        text = f'{mandate.title}, mandate {mandate.academic_year}{period} ({state}).{president}\nMembers: {people or "none listed"}'
        texts.append((mandate, text))
    present = [text for mandate, text in texts if mandate.is_in_current_period]
    former = [(mandate, text) for mandate, text in texts if not mandate.is_in_current_period]
    if not present and former:
        present = ['No mandate covers today. The committee below is the latest one known: for questions about the president or the current committee, '
                   'name its people first, then add that its mandate ended on the date given and that no newer committee is published. Do not say that there is no president.',
                   former.pop(0)[1]]
    others = [f'{member.role}: {member.name} ({member.academic_year})' for member in members if member.mandate_id is None]
    if others:
        present.append('Members without a mandate: ' + '; '.join(others))
    return '\n'.join(present) or 'No committee is published.', [
        Section(f'Former committee {mandate.academic_year}: {mandate.title}', '/committee', text, f'{COMMITTEE_KEYWORDS} ancien passé former avant précédent')
        for mandate, text in former
    ]


def _event_line(event, today):
    state = 'today' if event.date == today else 'upcoming' if event.date > today else 'past'
    return _join(f'{event.title} ({state})', event.date, event.time, event.location)


def _lists():
    """What exists of each kind, for questions such as « which businesses are there? »."""
    kinds = (
        ('All the businesses of the community', '/marketplace', [f'{brand.name} ({brand.get_category_display()}: {_clean(brand.short_tagline)})' for brand in Brand.objects.order_by('name')[:40]], BUSINESS_KEYWORDS),
        ('All the photo albums', '/gallery', [album.title for album in GalleryHighlight.objects.filter(is_active=True)[:40]], 'galerie gallery album photo image vidéo souvenir'),
        ('All the documents', '/documents', [document.title for document in Document.objects.all()[:40]], 'document fichier file télécharger download officiel'),
        ('All the partners', '/partners', [partner.name for partner in Partner.objects.filter(is_active=True)[:40]], 'partenaire partner sponsor'),
        ('All the graduates', '/alumni', [person.name for person in Alumni.objects.filter(is_active=True)[:60]], 'alumni ancien diplômé graduate promotion former'),
        ('All the news', '/news', [f'{article.title} ({article.date})' for article in NewsArticle.objects.filter(is_active=True)[:15]], 'actualité news nouvelle article dernière récent latest'),
        ('All the events, the latest first', '/events', [f'{event.title} ({event.date})' for event in Event.objects.filter(is_active=True).order_by('-date')[:25]], 'événement event activité activity sortie fête soirée passé past'),
    )
    return [Section(title, path, '; '.join(names), keywords, complete=True) for title, path, names, keywords in kinds if names]


CURRENCIES = {'TRY': 'TL', 'USD': '$', 'EUR': '€', 'GBP': '£'}
# For the list and for each business: people say « le market », « un marché », « une boutique », « qui vend… ? ».
TRADE_KEYWORDS = 'business marketplace commerce commerçant vendeur vend vendre achat acheter entreprise marque boutique magasin prix shop store seller sell buy price'
BUSINESS_KEYWORDS = f'{TRADE_KEYWORDS} produit product coiffure beauté cuisine repas nourriture vêtement habit pagne photographe service'


def _published_sections(today, member):
    sections = _lists() + [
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
        sections.append(Section(f'Guide: {service.title}', f'/services#guide-{service.pk}', _service_text(service), SERVICE_KEYWORDS.get(service.icon, 'service guide procédure démarche'), weight=1.5))
    for line in ShuttleLine.objects.filter(is_active=True):
        sections.append(Section(f'NEU shuttle: {line.name}', '/services#navettes', _shuttle_text(line), f'{SHUTTLE_KEYWORDS} {line.area}'))
    sections += _faculty_sections()
    sections += _about_sections()
    for question in FAQ.objects.filter(is_active=True):
        sections.append(Section(f'FAQ: {question.question}', '/faq', _clean(question.answer), 'faq question', weight=1.3))
    for brand in Brand.objects.prefetch_related('articles'):
        products = '; '.join(_join(item.name, item.price and f'{item.price} {CURRENCIES[item.currency]}', item.short_description) for item in brand.articles.all())
        sections.append(Section(
            f'Business: {brand.name}', f'/marketplace/{brand.pk}',
            _join(brand.get_category_display(), brand.short_tagline, f'Owner: {brand.owner_name} ({brand.owner_position})', f'WhatsApp: {brand.whatsapp_number}', f'Products: {products}', brand.full_description),
            f'{TRADE_KEYWORDS} {brand.get_category_display()}',
        ))
    for album in GalleryHighlight.objects.filter(is_active=True).prefetch_related('images'):
        sections.append(Section(f'Photo album: {album.title}', f'/gallery/{album.pk}', _join(album.event_date, f'{album.images.count()} photos and videos', album.description), 'galerie gallery album photo image'))
    for partner in Partner.objects.filter(is_active=True):
        sections.append(Section(f'Partner: {partner.name}', '/partners', _join(partner.partner_type, partner.description, partner.website), 'partenaire partner sponsor'))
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
    sections.append(Section(
        'Paying the dues', '/portal#cotisations',
        'Dues are paid to the bureau, by hand, never on the site. The bureau records each payment and the member sees the months paid in the portal, tab « Mes cotisations ». '
        'The president chooses the first month each member owes when he approves the account; the months before are never asked. '
        'After three unpaid months in a row, the site sends the member a reminder each week. The duties and the possible sanctions are in the statutes.',
        'cotisation payer paiement impayé retard rappel dette arriéré mois combien dues pay payment late debt',
    ))
    sections.append(Section('Support NEUCA (donations)', '/soutenir', 'Alumni, families and friends who want to give money, equipment or an internship write to the bureau from the Contact page: it explains how to hand over the gift. Nothing is paid on the site.', 'don donation donner soutenir aider support argent'))
    for person in Alumni.objects.filter(is_active=True):
        sections.append(Section(f'Graduate: {person.name}', '/alumni', _join(person.role, f"graduated in {person.graduation_date:%B %Y}" if person.graduation_date else person.academic_year, person.bio), 'alumni ancien diplômé graduate promotion former'))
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


# The chapters of the page about the DR Congo are all read, a new one too: this only adds the words people use for them.
RDC_KEYWORDS = {
    'giant': 'rdc drc congo pays country superficie taille area capitale capital voisin frontière border devise motto population habitants provinces géographie',
    'modern': 'ville city cities Kinshasa Lubumbashi Goma Kolwezi moderne',
    'river': 'fleuve river rivière',
    'lakes': 'lac lake chute waterfall cascade',
    'forest': 'forêt forest parc park nature',
    'wildlife': 'animal animaux animals faune wildlife espèce endémique unique singe oiseau okapi bonobo gorille',
    'fish': 'poisson fish pêche',
    'flora': 'plante plant arbre tree fleur flore bois',
    'biodiversity': 'espèce species biodiversité nature',
    'volcanoes': 'volcan volcano montagne mountain Nyiragongo Ruwenzori',
    'energy': 'énergie energy électricité barrage dam Inga',
    'minerals': 'minerai minéraux mineral mine richesse ressource cobalt cuivre coltan diamant or gold lithium uranium',
    'land': 'agriculture terre culture café cacao manioc ferme',
    'wonders': 'merveille tourisme touristique visiter voyage tourism visit beautiful',
    'kingdoms': 'royaume kingdom empire roi king kongo luba lunda kuba',
    'masks': 'masque mask art sculpture statue tradition',
    'people': 'peuple people ethnie tribu langue language lingala swahili kikongo tshiluba culture musique rumba',
    'stories': 'anecdote saviez curiosité fact Ishango Ali Foreman Léopards',
}
NOT_CHAPTERS = {'nav', 'figures', 'timeline', 'credits'}


def _facts(value):
    """The facts of a chapter, one a line: « Cobalt: … », « débit moyen: … ». The captions of the photos say nothing more."""
    if isinstance(value, list):
        return ['; '.join(map(_clean, value))] if all(isinstance(item, str) for item in value) else [line for item in value for line in _facts(item)]
    if not isinstance(value, dict):
        return [_clean(value)] if value else []
    if 'name' in value or 'value' in value:
        badge = f" ({_clean(value['badge'])})" if value.get('badge') else ''
        return [f"{_clean(value.get('name') or value['label'])}{badge}: {_clean(value.get('text') or value['value'])}"]
    lines = []
    for key, item in value.items():
        if 'caption' in key or key.endswith('title') or key in ('credit', 'photo'):
            continue  # A title left alone would seem to announce all that follows.
        facts, label = _facts(item), value.get(f"{key.removesuffix('_text')}_title")
        lines += [f'{_clean(label)}: {facts[0]}', *facts[1:]] if label and facts else facts
    return lines


def _rdc_sections(page):
    """The page « La RDC » (nature, cities, peoples, kingdoms, masks…), chapter by chapter, cut between two facts."""
    sections = []
    for name, chapter in page.items():
        if name in NOT_CHAPTERS or not isinstance(chapter, dict):
            continue
        lines = [*_facts([page['lead'], page['figures']]), *_facts(chapter)] if name == 'giant' else _facts(chapter)
        parts = ['']
        for line in lines:
            if parts[-1] and len(parts[-1]) + len(line) > CHUNK_LENGTH:
                parts.append('')
            parts[-1] += f'{line}\n'
        sections += [Section(f"DR Congo: {chapter['title']}", '/rdc', part, RDC_KEYWORDS.get(name, '')) for part in parts]
    return sections


def _privacy_sections(page):
    keywords = 'confidentialité confidentiel privacy private données data personnelles'
    return [
        Section(f"Privacy: {page['title']}", '/confidentialite', ' '.join(_facts(page['summary'])), keywords),
        *(Section(f"Privacy: {part['title']}", '/confidentialite', '\n'.join(_facts(part)), keywords) for part in page['sections']),
    ]


def _page_sections(texts):
    sections = [*_rdc_sections(texts['rdc_page']), *_privacy_sections(texts['privacy_page'])]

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
    sections = [Section('Faculties of Near East University', '/faculties', '; '.join(faculty.name for faculty in faculties), FACULTY_KEYWORDS, complete=True)]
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

def _summary(today, contact, committee):
    events = Event.objects.filter(is_active=True)
    shown = [*events.filter(date__gte=today).order_by('date')[:4], *events.filter(date__lt=today).order_by('-date')[:2]]
    news = NewsArticle.objects.filter(is_active=True)[:3]
    return '\n\n'.join([
        f'Today is {today:%A %d %B %Y}.',
        f'## Contact of the community (page /contact)\n{contact}',
        f'## Committee (page /committee)\n{committee}',
        '## Events (page /events)\n' + ('\n'.join(f'{_event_line(event, today)} | /events/{event.pk}' for event in shown) or 'No event is published.')
        + ('' if any(event.date >= today for event in shown) else '\nNo upcoming event is published for now.'),
        '## Latest news (page /news)\n' + ('\n'.join(f'{_join(article.title, article.date)} | /news/{article.pk}' for article in news) or 'No news is published.'),
    ])


def _best_passages(sections, words, limit):
    """The passages that carry the rarest words asked, the closest first. `words` gives the weight of each word."""
    weights = {}
    for word, weight in words.items():
        found = sum(word in section.words for section in sections)
        if found:
            weights[word] = weight * math.log(1 + len(sections) / found)
    average = sum(len(section.words) for section in sections) / max(len(sections), 1)

    def score(section):
        strong = 1 if section.complete else 3  # The keywords of a list are broad: an item that matches goes first.
        points = sum(weight * (strong if word in section.strong else 1) for word, weight in weights.items() if word in section.words)
        return section.weight * points / (0.75 + 0.25 * len(section.words) / average)  # A long text contains every word: that proves little.

    ranked = sorted(((score(section), index) for index, section in enumerate(sections)), key=lambda item: (-item[0], item[1]))
    chosen = [sections[index] for points, index in ranked[:MAX_PASSAGES] if points and points >= ranked[0][0] * 0.4]
    # Several items of the same page: the question is about all of them, so their complete list comes just before.
    page_of = {id(section): section.path.split('#')[0].rsplit('/', 1)[0] or section.path for section in chosen}
    several = {page for page, count in Counter(page_of.values()).items() if count >= 3}
    lists = {section.path: section for section in sections if section.complete and section.path in several}
    ordered = [item for section in chosen for item in (lists.get(page_of[id(section)]), section) if item]
    passages, length = [], 0
    for section in dict.fromkeys(ordered):
        if limit - length < 200:
            break  # A few words cut from a passage say nothing.
        passage = str(section)[:min(MAX_PASSAGE, limit - length)]
        passages.append(passage)
        length += len(passage)
    return passages


def site_knowledge(question, previous='', search=None, member=False, limit=4500):
    """The summary of the site, then the passages closest to the question.

    `search` holds the words chosen after reading the conversation: an empty text means that the site cannot help.
    Without it (None), the words of the question are used, with those of the question before (`previous`),
    so that « and on Sunday? » is understood.
    """
    today = timezone.localdate()
    contact, pages = _pages()
    committee, former = _committees(today)
    words = dict.fromkeys(_words(previous), 0.4) if search is None else {}
    words.update(dict.fromkeys(_words(question), 1 if search is None else 0.5))
    words.update(dict.fromkeys(_words(search or ''), 1))
    for pattern, related in RELATED_WORDS:
        if pattern.search(f'{question} {search or ""}'):
            for text, weight in related.items():
                words.update(dict.fromkeys(_words(text), weight))
    passages = [] if search == '' else _best_passages([*former, *_published_sections(today, member), *pages], words, limit)
    return '\n\n'.join([_summary(today, contact, committee), *passages])
