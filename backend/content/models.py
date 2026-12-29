import datetime
import re

from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone


class Event(models.Model):
    CATEGORY_CHOICES = [
        ('cultural', 'Culturel'),
        ('academic', 'Académique'),
        ('social', 'Social'),
        ('sports', 'Sport'),
        ('other', 'Autre'),
    ]

    title = models.CharField('Titre', max_length=255)
    description = models.TextField('Description')
    category = models.CharField('Catégorie', max_length=20, choices=CATEGORY_CHOICES, default='other')
    date = models.DateField('Date')
    time = models.CharField('Heure', max_length=50, blank=True, null=True)
    location = models.CharField('Lieu', max_length=255, blank=True, null=True)
    image = models.ImageField('Image', upload_to='events/', blank=True, null=True)
    album = models.ForeignKey(
        'gallery.GalleryHighlight', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='+', verbose_name='Album photo',
    )
    capacity = models.PositiveIntegerField(
        'Places disponibles', blank=True, null=True,
        help_text="Nombre maximum de participants. Laisser vide pour un nombre illimité.",
    )
    is_active = models.BooleanField('Visible sur le site', default=True)
    reminder_refused = models.BooleanField(
        'Rappel refusé', default=False,
        help_text='Le bureau a choisi de ne pas envoyer le rappel de la veille aux inscrits.',
    )
    created_at = models.DateTimeField('Créé le', auto_now_add=True)

    def __str__(self):
        return self.title

    class Meta:
        verbose_name = 'Événement'
        verbose_name_plural = 'Événements'
        ordering = ['-date']


class EventRegistration(models.Model):
    """A participant who clicked « Je participe » on an event."""

    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='registrations', verbose_name='Événement')
    user = models.ForeignKey(
        'auth.User', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='event_registrations', verbose_name='Compte',
    )
    name = models.CharField('Nom complet', max_length=255)
    email = models.EmailField('E-mail')
    phone = models.CharField('Téléphone', max_length=50, blank=True)
    created_at = models.DateTimeField('Inscrit le', auto_now_add=True)
    reminder_sent_at = models.DateTimeField('Rappel envoyé le', null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Inscription à un événement'
        verbose_name_plural = 'Inscriptions aux événements'
        constraints = [
            models.UniqueConstraint(fields=['event', 'email'], name='unique_event_registration_email'),
        ]

    def __str__(self):
        return f'{self.name} — {self.event}'


class NewsArticle(models.Model):
    title = models.CharField('Titre', max_length=255)
    excerpt = models.TextField('Résumé', blank=True)
    content = models.TextField('Texte')
    image = models.ImageField('Image', upload_to='news/', blank=True, null=True)
    album = models.ForeignKey(
        'gallery.GalleryHighlight', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='+', verbose_name='Album photo',
    )
    # Day of publication. Editable, so that an older post keeps its own date.
    date = models.DateField('Date de publication', default=timezone.localdate)
    is_active = models.BooleanField('Visible sur le site', default=True)
    created_at = models.DateTimeField('Créé le', auto_now_add=True)

    def __str__(self):
        return self.title

    class Meta:
        verbose_name = 'Actualité'
        verbose_name_plural = 'Actualités'
        ordering = ['-date', '-created_at']


class ContentMedia(models.Model):
    """A photo or a video shown on the page of one event or one news article."""

    event = models.ForeignKey(Event, on_delete=models.CASCADE, null=True, blank=True, related_name='media', verbose_name='Événement')
    article = models.ForeignKey(NewsArticle, on_delete=models.CASCADE, null=True, blank=True, related_name='media', verbose_name='Actualité')
    file = models.FileField('Photo ou vidéo', upload_to='content/media/')
    poster = models.ImageField('Image avant lecture', upload_to='content/posters/', blank=True)
    order = models.PositiveIntegerField('Ordre', default=0)

    class Meta:
        ordering = ['order', 'id']
        verbose_name = 'Photo ou vidéo'
        verbose_name_plural = 'Photos et vidéos'
        constraints = [
            models.CheckConstraint(
                condition=models.Q(event__isnull=False, article__isnull=True) | models.Q(event__isnull=True, article__isnull=False),
                name='content_media_one_parent',
            ),
        ]

    def __str__(self):
        return self.file.name

    @property
    def is_video(self):
        return self.file.name.lower().endswith(('.mp4', '.webm', '.ogg', '.mov'))


class Opportunity(models.Model):
    TYPE_CHOICES = [
        ('job', 'Emploi'),
        ('internship', 'Stage'),
        ('scholarship', 'Bourse'),
        ('project', 'Projet'),
        ('other', 'Autre'),
    ]

    title = models.CharField('Titre', max_length=255)
    company = models.CharField('Entreprise ou organisme', max_length=255, blank=True, null=True)
    location = models.CharField('Lieu', max_length=255, blank=True, null=True)
    description = models.TextField('Description')
    opportunity_type = models.CharField('Type', max_length=20, choices=TYPE_CHOICES, default='job')
    link = models.URLField('Lien', blank=True, null=True)
    deadline = models.DateField('Date limite', blank=True, null=True)
    image = models.ImageField('Image', upload_to='opportunities/', blank=True, null=True)
    is_active = models.BooleanField('Visible sur le site', default=True)
    created_at = models.DateTimeField('Créé le', auto_now_add=True)

    def __str__(self):
        return self.title

    class Meta:
        verbose_name = 'Opportunité'
        verbose_name_plural = 'Opportunités'
        ordering = ['-created_at']


class Mandate(models.Model):
    title = models.CharField('Titre', max_length=255, default='Mandat Général')
    academic_year = models.CharField('Année universitaire', max_length=50, default='2025 - 2026')
    president_name = models.CharField('Président', max_length=255, blank=True, null=True)
    start_date = models.DateField('Début', blank=True, null=True)
    end_date = models.DateField('Fin', blank=True, null=True)
    is_current = models.BooleanField('En cours', default=True)
    description = models.TextField('Description', blank=True, null=True)
    created_at = models.DateTimeField('Créé le', auto_now_add=True)

    def __str__(self):
        return f"Mandat {self.academic_year} ({'Actuel' if self.is_in_current_period else 'Historique'})"

    @property
    def is_in_current_period(self):
        today = datetime.date.today()
        start_date = self.start_date
        end_date = self.end_date
        if not start_date and not end_date:
            years = [int(year) for year in re.findall(r'\b(?:19|20)\d{2}\b', self.academic_year or '')]
            if len(years) >= 2:
                start_date = datetime.date(years[0], 1, 1)
                end_date = datetime.date(years[1], 12, 31)
        return (
            (start_date is None or start_date <= today)
            and (end_date is None or today <= end_date)
        )

    def clean(self):
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValidationError({'end_date': 'La date de fin doit être postérieure ou égale à la date de début.'})

    def save(self, *args, **kwargs):
        if self.start_date or self.end_date:
            self.is_current = self.is_in_current_period
        super().save(*args, **kwargs)

    class Meta:
        ordering = ['-is_current', '-created_at']
        verbose_name = 'Mandat'
        verbose_name_plural = 'Mandats'


class Member(models.Model):
    POSITION_CHOICES = [
        ('presidency', 'Présidence'),
        ('secretariat', 'Secrétariat'),
        ('treasury', 'Trésorerie'),
        ('social', 'Affaires sociales'),
        ('culture', 'Culture'),
        ('media', 'Médias'),
        ('sport', 'Sport'),
    ]

    mandate = models.ForeignKey(Mandate, on_delete=models.SET_NULL, null=True, blank=True, related_name='members', verbose_name='Mandat')
    name = models.CharField('Nom', max_length=255)
    role = models.CharField('Fonction', max_length=255)
    position = models.CharField('Pôle', max_length=20, choices=POSITION_CHOICES, default='presidency')
    image = models.ImageField('Photo', upload_to='members/', blank=True, null=True)
    bio = models.TextField('Présentation courte', blank=True)
    full_story = models.TextField('Présentation complète', blank=True)
    email = models.EmailField('E-mail', blank=True)
    phone = models.CharField('Téléphone', max_length=50, blank=True)
    social = models.JSONField('Réseaux sociaux', default=dict, blank=True)
    focus_position = models.CharField('Cadrage de la photo', max_length=50, blank=True, default='50% 10%')
    academic_year = models.CharField('Année universitaire', max_length=50, default='2025 - 2026')
    is_current = models.BooleanField('En fonction', default=True)
    is_active = models.BooleanField('Visible sur le site', default=True)
    is_alumni = models.BooleanField('Diplômé', default=False)
    order = models.PositiveIntegerField('Ordre', default=0)

    class Meta:
        ordering = ['order', 'name', 'id']
        verbose_name = 'Membre du comité'
        verbose_name_plural = 'Comité'

    def __str__(self):
        return self.name



class Partner(models.Model):
    name = models.CharField('Nom', max_length=255)
    partner_type = models.CharField('Type de partenaire', max_length=100, default='Partner')
    description = models.TextField('Description', blank=True)
    logo = models.ImageField('Logo', upload_to='partners/', blank=True, null=True)
    website = models.URLField('Site web', blank=True, null=True)
    is_active = models.BooleanField('Visible sur le site', default=True)
    order = models.PositiveIntegerField('Ordre', default=0)

    class Meta:
        verbose_name = 'Partenaire'
        verbose_name_plural = 'Partenaires'
        ordering = ['order', 'name']

    def __str__(self):
        return self.name


class Alumni(models.Model):
    name = models.CharField('Nom', max_length=255)
    role = models.CharField('Diplôme ou métier', max_length=255)
    bio = models.TextField('Présentation', blank=True)
    image = models.ImageField('Photo', upload_to='alumni/', blank=True, null=True)
    academic_year = models.CharField('Année universitaire', max_length=50, blank=True)
    # The graduation the person belongs to: the site shows its month and year, such as « juin 2026 ».
    graduation_date = models.DateField('Date de diplôme', blank=True, null=True)
    is_active = models.BooleanField('Visible sur le site', default=True)
    order = models.PositiveIntegerField('Ordre', default=0)

    class Meta:
        verbose_name = 'Diplômé'
        verbose_name_plural = 'Diplômés'
        # People without a date come last, with any database.
        ordering = [models.F('graduation_date').desc(nulls_last=True), 'order', 'name', 'id']

    def __str__(self):
        return self.name


class FAQ(models.Model):
    question = models.CharField('Question', max_length=500)
    answer = models.TextField('Réponse')
    is_active = models.BooleanField('Visible sur le site', default=True)
    order = models.PositiveIntegerField('Ordre', default=0)

    class Meta:
        verbose_name = 'Question fréquente'
        verbose_name_plural = 'Questions fréquentes'
        ordering = ['order']

    def __str__(self):
        return self.question


class Document(models.Model):
    CATEGORY_CHOICES = [
        ('constitution', 'Statuts / constitution'),
        ('regulations', 'Règlements'),
        ('minutes', 'Procès-verbaux'),
        ('letters', 'Lettres'),
        ('notices', 'Avis et communiqués'),
        ('other', 'Autre'),
    ]

    title = models.CharField('Titre', max_length=255)
    description = models.TextField('Description', blank=True, help_text='Une ou deux phrases : ce que contient le document et à qui il sert.')
    file = models.FileField('Fichier', upload_to='documents/', help_text='PDF de préférence : il s’ouvre directement dans le navigateur.')
    category = models.CharField('Catégorie', max_length=20, choices=CATEGORY_CHOICES, default='other')
    other_category_name = models.CharField('Nom de la catégorie (si « Autre »)', max_length=255, blank=True, null=True)
    uploaded_at = models.DateTimeField('Ajouté le', auto_now_add=True)

    def __str__(self):
        return self.title

    class Meta:
        verbose_name = 'Document'
        verbose_name_plural = 'Documents'
        ordering = ['-uploaded_at']


def _lines(text):
    """Text typed one item per line in the admin, as a list without the empty lines."""
    return [line.strip().lstrip('-•').strip() for line in (text or '').splitlines() if line.strip().lstrip('-•').strip()]


class Service(models.Model):
    """A practical guide of the Services page (passport, residence permit, Adakart…)."""
    ICON_CHOICES = [
        ('passport', 'Passeport'),
        ('residence', 'Permis de séjour'),
        ('card', 'Carte / application'),
        ('bus', 'Transport'),
        ('health', 'Santé'),
        ('money', 'Argent / banque'),
        ('home', 'Logement'),
        ('school', 'Université'),
        ('info', 'Information'),
    ]

    title = models.CharField('Titre', max_length=200)
    summary = models.CharField('Résumé', max_length=300, help_text='Une phrase qui dit à quoi sert ce guide.')
    icon = models.CharField('Icône', max_length=20, choices=ICON_CHOICES, default='info')
    documents = models.TextField('Documents à préparer', blank=True, help_text='Un document par ligne.')
    notes = models.TextField('À savoir', blank=True, help_text='Un conseil par ligne.')
    order = models.PositiveIntegerField('Ordre', default=0)
    is_active = models.BooleanField('Visible sur le site', default=True)
    updated_at = models.DateTimeField('Mis à jour le', auto_now=True)

    class Meta:
        ordering = ['order', 'id']
        verbose_name = 'Service (guide)'
        verbose_name_plural = 'Services (guides)'

    def __str__(self):
        return self.title

    @property
    def document_list(self):
        return _lines(self.documents)

    @property
    def note_list(self):
        return _lines(self.notes)


class ServiceStep(models.Model):
    KIND_CHOICES = [('step', 'Étape à faire'), ('info', 'Information à lire')]

    service = models.ForeignKey(Service, on_delete=models.CASCADE, related_name='steps', verbose_name='Service')
    kind = models.CharField('Type', max_length=10, choices=KIND_CHOICES, default='step', help_text='Une étape se coche et se compte. Une information se lit seulement.')
    title = models.CharField('Titre de l’étape', max_length=255)
    points = models.TextField('Détails', help_text='Un point par ligne. Commencez par « Important : » ou « Attention : » pour le mettre en avant. Les liens https://… deviennent cliquables.')
    order = models.PositiveIntegerField('Ordre', default=0)

    class Meta:
        ordering = ['order', 'id']
        verbose_name = 'Étape'
        verbose_name_plural = 'Étapes'

    def __str__(self):
        return self.title

    @property
    def point_list(self):
        return _lines(self.points)


class ShuttleLine(models.Model):
    """A Near East University shuttle line, with its stops and departure times."""
    KIND_CHOICES = [('circular', 'Circulaire (boucle)'), ('city', 'Campus ⇄ ville')]

    name = models.CharField('Nom de la ligne', max_length=120)
    area = models.CharField('Région', max_length=120, blank=True, help_text='Par exemple : Nicosie, Kyrenia…')
    kind = models.CharField('Type', max_length=20, choices=KIND_CHOICES, default='circular')
    stops = models.TextField('Arrêts', help_text='Un arrêt par ligne, dans l’ordre.')
    weekday = models.CharField('Départs du lundi au vendredi', max_length=400, blank=True, help_text='Heures séparées par des virgules : 07:15, 08:15… Pour une ligne campus ⇄ ville : départs du campus.')
    saturday = models.CharField('Départs le samedi', max_length=400, blank=True)
    sunday = models.CharField('Départs le dimanche', max_length=400, blank=True)
    city_to_campus = models.CharField('Retours ville → campus (lundi au vendredi)', max_length=400, blank=True)
    order = models.PositiveIntegerField('Ordre', default=0)
    is_active = models.BooleanField('Visible sur le site', default=True)

    class Meta:
        ordering = ['order', 'id']
        verbose_name = 'Ligne de navette'
        verbose_name_plural = 'Lignes de navette'

    def __str__(self):
        return self.name

    @property
    def stop_list(self):
        return _lines(self.stops)


def faculty_key(name):
    """'Faculty of Engineering', 'faculty of engineering ' and 'Engineering' give the same key."""
    name = ' '.join((name or '').lower().split())
    for prefix in ('faculty of ', 'faculté des ', 'faculté de ', 'faculté d\'', 'faculté '):
        if name.startswith(prefix):
            return name[len(prefix):]
    return name


class Faculty(models.Model):
    """A faculty of Near East University, edited in the admin."""
    AREA_CHOICES = [
        ('sciences', 'Sciences'),
        ('technology', 'Technologie et ingénierie'),
        ('business', 'Économie et gestion'),
        ('humanities', 'Droit et lettres'),
        ('social', 'Sciences sociales et éducation'),
        ('arts', 'Arts et communication'),
        ('health', 'Santé'),
    ]
    ICON_CHOICES = [
        ('education', 'Éducation'), ('health', 'Santé'), ('social', 'Social'), ('art', 'Art'), ('law', 'Droit'),
        ('business', 'Économie'), ('engineering', 'Ingénierie'), ('media', 'Médias'), ('architecture', 'Architecture'),
        ('computer', 'Informatique'), ('environment', 'Environnement'), ('science', 'Sciences'), ('language', 'Langues'),
        ('sport', 'Sport'), ('medicine', 'Médecine'), ('tourism', 'Tourisme'), ('agriculture', 'Agriculture'),
        ('veterinary', 'Vétérinaire'), ('theology', 'Théologie'), ('pharmacy', 'Pharmacie'), ('dentistry', 'Dentaire'),
    ]

    name = models.CharField('Nom officiel', max_length=200, unique=True)
    area = models.CharField('Domaine', max_length=20, choices=AREA_CHOICES, default='sciences')
    icon = models.CharField('Icône', max_length=20, choices=ICON_CHOICES, default='science')
    description = models.TextField('Présentation', blank=True)
    teaching_language = models.CharField('Langue(s) d’enseignement', max_length=120, blank=True, help_text='Par exemple : Anglais, Turc. Laisser vide si vous n’êtes pas sûr.')
    duration = models.CharField('Durée des études', max_length=60, blank=True, help_text='Par exemple : 4 ans. Laisser vide si vous n’êtes pas sûr.')
    dean = models.CharField('Doyen', max_length=200, blank=True, help_text='Seulement un nom vérifié sur le site officiel.')
    official_url = models.URLField('Page officielle', blank=True, help_text='Lien vers la page de la faculté sur neu.edu.tr.')
    order = models.PositiveIntegerField('Ordre', default=0)
    is_active = models.BooleanField('Visible sur le site', default=True)

    class Meta:
        ordering = ['order', 'name']
        verbose_name = 'Faculté'
        verbose_name_plural = 'Facultés'

    def __str__(self):
        return self.name


class Department(models.Model):
    faculty = models.ForeignKey(Faculty, on_delete=models.CASCADE, related_name='departments', verbose_name='Faculté')
    name = models.CharField('Nom officiel', max_length=255)
    description = models.TextField('Présentation', blank=True)
    teaching_language = models.CharField('Langue(s) d’enseignement', max_length=120, blank=True)
    duration = models.CharField('Durée des études', max_length=60, blank=True)
    head = models.CharField('Chef de département', max_length=200, blank=True, help_text='Seulement un nom vérifié sur le site officiel.')
    official_url = models.URLField('Page officielle / liste des cours', blank=True)
    order = models.PositiveIntegerField('Ordre', default=0)
    is_active = models.BooleanField('Visible sur le site', default=True)

    class Meta:
        ordering = ['order', 'name']
        verbose_name = 'Département'
        verbose_name_plural = 'Départements'
        constraints = [models.UniqueConstraint(fields=['faculty', 'name'], name='unique_department_per_faculty')]

    def __str__(self):
        return self.name


class AboutPage(models.Model):
    """The single editable text of the About page. The president edits it from the presidency space."""

    title = models.CharField('Titre', max_length=200)
    intro = models.TextField('Introduction')
    hero_image = models.ImageField('Image du haut', upload_to='about/', blank=True, null=True)
    mission_title = models.CharField('Titre de la mission', max_length=200)
    mission_text = models.TextField('Texte de la mission')
    mission_points = models.JSONField('Points de la mission', default=list, blank=True)
    mission_quote = models.CharField('Phrase de la mission', max_length=300, blank=True)
    activities = models.JSONField('Activités', default=list, blank=True)
    values = models.JSONField('Valeurs', default=list, blank=True)
    president_quote = models.TextField('Mot du président', blank=True)
    advisor_name = models.CharField('Nom du conseiller', max_length=200, blank=True)
    advisor_role = models.CharField('Fonction du conseiller', max_length=200, blank=True)
    advisor_text = models.TextField('Présentation du conseiller', blank=True)
    advisor_photo = models.ImageField('Photo du conseiller', upload_to='about/', blank=True, null=True)
    history = models.JSONField('Histoire', default=list, blank=True)
    cta_title = models.CharField('Titre du bas de page', max_length=200, blank=True)
    cta_text = models.TextField('Texte du bas de page', blank=True)
    updated_at = models.DateTimeField('Mis à jour le', auto_now=True)

    class Meta:
        verbose_name = 'Page À propos'
        verbose_name_plural = 'Page À propos'

    def __str__(self):
        return 'Page À propos'

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        page = cls.objects.filter(pk=1).first()
        return page or cls.objects.create(pk=1, **DEFAULT_ABOUT)


DEFAULT_ABOUT = {
    'title': 'Une famille congolaise au cœur de NEU',
    'intro': 'La NEUCA rassemble les étudiants et travailleurs congolais de Near East University. Nous accueillons les nouveaux, nous nous entraidons et nous faisons vivre la culture de la RDC, loin de chez nous.',
    'mission_title': 'Que personne ne se sente seul, loin de la RDC',
    'mission_text': 'Arriver à Chypre du Nord, c’est découvrir une nouvelle langue, une nouvelle université et des démarches inconnues. La communauté est là pour que chaque Congolais trouve, dès son arrivée, des visages familiers et des réponses claires.',
    'mission_points': [
        'Accueillir les nouveaux étudiants et les guider dans leurs premières démarches.',
        'Soutenir chaque membre en cas de difficulté : santé, études, argent ou moral.',
        'Faire connaître et célébrer la culture congolaise sur le campus.',
        'Aider chacun à grandir : études, leadership et opportunités professionnelles.',
    ],
    'mission_quote': 'Ambassadeurs de la RDC, nous avançons ensemble dans l’unité, la dignité et le progrès.',
    'activities': [
        {'title': 'Accueil des nouveaux', 'text': 'Aéroport, logement, inscription : un membre vous accompagne pour vos premiers pas.', 'link': '/services'},
        {'title': 'Entraide et solidarité', 'text': 'Quand un membre traverse un moment difficile, la communauté se mobilise.', 'link': '/contact'},
        {'title': 'Culture et fêtes', 'text': 'Fête de l’indépendance, soirées et journées culturelles aux couleurs du Congo.', 'link': '/events'},
        {'title': 'Sport', 'text': 'Matchs, tournois et sorties pour garder la forme et l’esprit d’équipe.', 'link': '/gallery'},
        {'title': 'Démarches et services', 'text': 'Résidence, passeport, bus : des guides simples pour la vie à Chypre du Nord.', 'link': '/services'},
        {'title': 'Business de la communauté', 'text': 'Nous mettons en avant les activités et les talents de nos membres.', 'link': '/marketplace'},
    ],
    'values': [
        {'title': 'Solidarité', 'text': 'Nous ne laissons personne seul face aux difficultés.'},
        {'title': 'Excellence', 'text': 'Nous encourageons la réussite dans les études et au travail.'},
        {'title': 'Unité', 'text': 'Toutes les provinces, une seule communauté.'},
        {'title': 'Ouverture', 'text': 'Nous partageons notre culture et accueillons celle des autres.'},
    ],
    'president_quote': 'Notre force, c’est d’être ensemble. Chaque membre compte, et chaque nouveau doit se sentir chez lui dès le premier jour.',
    'advisor_name': 'Nick Kabongo',
    'advisor_role': 'Conseiller de la communauté',
    'advisor_text': 'M. Nick Kabongo accompagne le comité de son expérience et de ses conseils, pour que la communauté avance avec sagesse.',
    'history': [
        {'year': '2019', 'title': 'La naissance', 'text': 'La communauté congolaise de Near East University est créée pour représenter et rassembler les Congolais du campus.'},
        {'year': '2019 – 2022', 'title': 'Des années difficiles', 'text': 'Des défis d’organisation ralentissent les activités, mais le lien entre les membres demeure.'},
        {'year': '2023', 'title': 'La renaissance', 'text': 'Sous la direction de M. Henock Ngitukulu, la communauté retrouve une structure, un comité et de l’élan.'},
        {'year': 'Depuis 2025', 'title': 'Croissance et stabilité', 'text': 'Avec M. Christian Malonga comme président, la communauté se modernise : recensement, site web, services et nouveaux projets.'},
    ],
    'cta_title': 'Faites partie de notre histoire',
    'cta_text': 'Faites-vous recenser pour être accueilli, informé et soutenu. Une question ? Le comité vous répond.',
}
