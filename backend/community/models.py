"""Community life: newcomer guide, emergency numbers, testimonials, classifieds and votes."""

import datetime

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone

from core.models import PrivateStorage


class GuideStep(models.Model):
    """One step of the « Guide du nouvel arrivant »."""

    PHASE_CHOICES = [
        ('before', 'Avant le départ'),
        ('arrival', 'Les premiers jours'),
        ('first_month', 'Le premier mois'),
        ('daily', 'La vie de tous les jours'),
    ]

    phase = models.CharField('Moment', max_length=20, choices=PHASE_CHOICES, default='arrival')
    title = models.CharField('Titre', max_length=160)
    description = models.TextField('Explication')
    link_url = models.CharField('Lien (facultatif)', max_length=300, blank=True, help_text='Une adresse web, ou une page du site comme /services.')
    link_label = models.CharField('Texte du lien', max_length=80, blank=True)
    order = models.PositiveIntegerField('Ordre', default=0)
    is_active = models.BooleanField('Visible', default=True)

    class Meta:
        ordering = ['order', 'id']
        verbose_name = 'Étape du guide du nouvel arrivant'
        verbose_name_plural = 'Guide du nouvel arrivant'

    def __str__(self):
        return self.title


class EmergencyContact(models.Model):
    CATEGORY_CHOICES = [
        ('emergency', 'Urgences'),
        ('health', 'Santé'),
        ('university', 'Université'),
        ('embassy', 'Ambassade et consulat'),
        ('association', 'La NEUCA'),
        ('other', 'Autres'),
    ]

    category = models.CharField('Catégorie', max_length=20, choices=CATEGORY_CHOICES, default='emergency')
    name = models.CharField('Nom', max_length=160)
    phone = models.CharField('Téléphone', max_length=40)
    note = models.CharField('Précision', max_length=255, blank=True)
    order = models.PositiveIntegerField('Ordre', default=0)
    is_active = models.BooleanField('Visible', default=True)

    class Meta:
        ordering = ['order', 'id']
        verbose_name = "Numéro d'urgence"
        verbose_name_plural = "Numéros d'urgence"

    def __str__(self):
        return f'{self.name} — {self.phone}'


REVIEW_CHOICES = [
    ('pending', 'À valider'),
    ('approved', 'Publié'),
    ('rejected', 'Refusé'),
]


class Testimonial(models.Model):
    """The story of a member or graduate.  Whoever writes it, even the president, it waits until it is approved."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='testimonials', verbose_name='Compte')
    name = models.CharField('Nom', max_length=160)
    role = models.CharField('Qui est-ce ?', max_length=160, blank=True, help_text='Par exemple : Diplômé 2024, Génie civil.')
    quote = models.TextField('Témoignage', max_length=3000)
    photo = models.ImageField('Photo', upload_to='testimonials/', blank=True, null=True)
    status = models.CharField('Validation', max_length=10, choices=REVIEW_CHOICES, default='pending')
    reason = models.CharField('Raison du refus', max_length=255, blank=True)
    reviewed_at = models.DateTimeField('Validé ou refusé le', null=True, blank=True)
    reviewed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewed_testimonials', verbose_name='Par')
    order = models.PositiveIntegerField('Ordre', default=0)
    created_at = models.DateTimeField('Envoyé le', auto_now_add=True)

    class Meta:
        ordering = ['order', '-created_at']
        verbose_name = 'Témoignage'
        verbose_name_plural = 'Témoignages'

    def __str__(self):
        return self.name


class MemberReminder(models.Model):
    """What the site remembers about a member's automatic messages (the birthday wishes of the year)."""

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='member_reminder', verbose_name='Compte')
    birthday_wished_year = models.PositiveSmallIntegerField('Vœux envoyés en', null=True, blank=True, editable=False)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Suivi des vœux'
        verbose_name_plural = 'Suivi des vœux'

    def __str__(self):
        return str(self.user)


def _default_expiry():
    return timezone.localdate() + datetime.timedelta(days=60)


class Classified(models.Model):
    CATEGORY_CHOICES = [
        ('sale', 'À vendre'),
        ('housing', 'Logement et colocation'),
        ('ride', 'Covoiturage'),
        ('lost', 'Perdu ou trouvé'),
        ('service', 'Service et aide'),
        ('other', 'Autre'),
    ]

    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='classifieds', verbose_name='Auteur')
    author_name = models.CharField('Nom de l’auteur', max_length=160, blank=True)
    category = models.CharField('Catégorie', max_length=20, choices=CATEGORY_CHOICES, default='sale')
    title = models.CharField('Titre', max_length=120)
    description = models.TextField('Description', max_length=2000)
    price = models.DecimalField('Prix', max_digits=10, decimal_places=2, null=True, blank=True)
    currency = models.CharField('Monnaie', max_length=3, choices=[('TRY', 'Livre turque (TL)'), ('USD', 'Dollar ($)'), ('EUR', 'Euro (€)'), ('GBP', 'Livre sterling (£)')], default='TRY')
    contact = models.CharField('Contact', max_length=120, help_text='Téléphone, WhatsApp ou e-mail.')
    image = models.ImageField('Photo', upload_to='classifieds/', blank=True, null=True)
    STATUS_CHOICES = [
        ('pending', 'À valider'),
        ('approved', 'Publiée'),
        ('rejected', 'Refusée'),
    ]
    status = models.CharField('Validation', max_length=10, choices=STATUS_CHOICES, default='pending')
    reason = models.CharField('Raison du refus', max_length=255, blank=True)
    reviewed_at = models.DateTimeField('Validée ou refusée le', null=True, blank=True)
    reviewed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewed_classifieds', verbose_name='Par')
    is_closed = models.BooleanField('Terminée', default=False)
    created_at = models.DateTimeField('Envoyée le', auto_now_add=True)
    expires_on = models.DateField('Visible jusqu’au', default=_default_expiry)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Petite annonce'
        verbose_name_plural = 'Petites annonces'

    def save(self, *args, **kwargs):
        if not self.author_name and self.author_id:
            from core.models import person_name
            self.author_name = person_name(self.author)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.title


class Poll(models.Model):
    """An election or a simple poll.  One member, one vote; the ballot stays secret."""

    KIND_CHOICES = [
        ('poll', 'Sondage'),
        ('election', 'Élection'),
    ]

    kind = models.CharField('Type', max_length=20, choices=KIND_CHOICES, default='poll')
    title = models.CharField('Question ou poste', max_length=200)
    description = models.TextField('Explication', blank=True)
    opens_at = models.DateTimeField('Ouverture', default=timezone.now)
    closes_at = models.DateTimeField('Clôture')
    is_published = models.BooleanField('Publié', default=True)
    show_results_live = models.BooleanField(
        'Résultats visibles pendant le vote', default=False,
        help_text='Laisser décoché pour une élection : les résultats apparaissent à la clôture.',
    )
    announced_at = models.DateTimeField('Ouverture annoncée le', null=True, blank=True, editable=False)
    results_announced_at = models.DateTimeField('Résultats annoncés le', null=True, blank=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-opens_at']
        verbose_name = 'Vote'
        verbose_name_plural = 'Votes en ligne'

    def clean(self):
        if self.closes_at and self.opens_at and self.closes_at <= self.opens_at:
            raise ValidationError({'closes_at': 'La clôture doit venir après l’ouverture.'})

    @property
    def state(self):
        now = timezone.now()
        if now < self.opens_at:
            return 'upcoming'
        if now >= self.closes_at:
            return 'closed'
        return 'open'

    def __str__(self):
        return self.title


class PollOption(models.Model):
    poll = models.ForeignKey(Poll, on_delete=models.CASCADE, related_name='options', verbose_name='Vote')
    label = models.CharField('Choix ou candidat', max_length=160)
    description = models.CharField('Précision', max_length=255, blank=True)
    order = models.PositiveIntegerField('Ordre', default=0)
    votes = models.PositiveIntegerField('Voix', default=0, editable=False)

    class Meta:
        ordering = ['order', 'id']
        verbose_name = 'Choix'
        verbose_name_plural = 'Choix'

    def __str__(self):
        return self.label


class PollParticipation(models.Model):
    """Who has voted, never for whom: the choice only adds one to the option's count."""

    poll = models.ForeignKey(Poll, on_delete=models.CASCADE, related_name='participations')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='poll_participations')
    voted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['poll', 'user'], name='one_vote_per_member')]

    def __str__(self):
        return f'{self.user} — {self.poll}'


# ── course bank ─────────────────────────────────────────────────────────────

def _study_path(instance, filename):
    import os
    import uuid
    return f'study/{uuid.uuid4().hex}{os.path.splitext(filename)[1].lower()}'


class StudyResource(models.Model):
    """A course, a summary or an old exam shared by a member.  Members only, after the bureau checks it."""

    KIND_CHOICES = [
        ('course', 'Cours'),
        ('summary', 'Résumé ou fiche'),
        ('exam', 'Ancien examen'),
        ('exercises', 'Exercices et corrigés'),
        ('other', 'Autre'),
    ]

    faculty = models.ForeignKey('content.Faculty', on_delete=models.SET_NULL, null=True, blank=True, related_name='study_resources', verbose_name='Faculté')
    course = models.CharField('Matière', max_length=160, help_text='Par exemple : Anatomie 1.')
    course_code = models.CharField('Code du cours', max_length=30, blank=True, help_text='Par exemple : ANA101.')
    kind = models.CharField('Type', max_length=20, choices=KIND_CHOICES, default='course')
    title = models.CharField('Titre', max_length=160)
    description = models.TextField('Précision', max_length=1000, blank=True)
    academic_year = models.CharField('Année universitaire', max_length=20, blank=True, help_text='Par exemple : 2025-2026.')
    file = models.FileField('Fichier', storage=PrivateStorage(), upload_to=_study_path)
    file_name = models.CharField('Nom du fichier', max_length=200, blank=True)
    file_size = models.PositiveIntegerField('Taille (octets)', default=0)
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='study_resources', verbose_name='Envoyé par')
    author_name = models.CharField('Nom de l’auteur', max_length=160, blank=True)
    status = models.CharField('Validation', max_length=10, choices=REVIEW_CHOICES, default='pending')
    reason = models.CharField('Raison du refus', max_length=255, blank=True)
    reviewed_at = models.DateTimeField('Validé ou refusé le', null=True, blank=True)
    reviewed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewed_study_resources', verbose_name='Par')
    downloads = models.PositiveIntegerField('Téléchargements', default=0, editable=False)
    created_at = models.DateTimeField('Envoyé le', auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Cours ou examen'
        verbose_name_plural = 'Cours et anciens examens'

    def save(self, *args, **kwargs):
        if not self.author_name and self.author_id:
            from core.models import person_name
            self.author_name = person_name(self.author)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.title


# ── academic calendar ──────────────────────────────────────────────────────

class AcademicDate(models.Model):
    """A date of the university year: exams, holidays, registrations, deadlines."""

    KIND_CHOICES = [
        ('classes', 'Début ou fin des cours'),
        ('exam', 'Examens'),
        ('registration', 'Inscriptions'),
        ('deadline', 'Date limite'),
        ('holiday', 'Vacances et jours fériés'),
        ('other', 'Autre'),
    ]

    title = models.CharField('Titre', max_length=160)
    kind = models.CharField('Type', max_length=20, choices=KIND_CHOICES, default='exam')
    start_date = models.DateField('Date (ou début)')
    end_date = models.DateField('Fin (facultatif)', null=True, blank=True)
    note = models.CharField('Précision', max_length=255, blank=True)
    link_url = models.URLField('Lien (facultatif)', blank=True, help_text='Par exemple : la page officielle de NEU.')
    remind_days_before = models.PositiveSmallIntegerField(
        'Rappel aux membres (jours avant)', default=3,
        help_text='Les membres reçoivent une notification et un e-mail ce nombre de jours avant. 0 = pas de rappel.',
    )
    reminder_sent_at = models.DateTimeField('Rappel envoyé le', null=True, blank=True, editable=False)
    is_active = models.BooleanField('Visible', default=True)

    class Meta:
        ordering = ['start_date', 'id']
        verbose_name = 'Date du calendrier universitaire'
        verbose_name_plural = 'Calendrier universitaire'

    def clean(self):
        if self.end_date and self.start_date and self.end_date < self.start_date:
            raise ValidationError({'end_date': 'La fin doit venir après le début.'})

    def __str__(self):
        return self.title


# ── suggestion box ─────────────────────────────────────────────────────────

class Suggestion(models.Model):
    """An anonymous message to the bureau.  No account, no name and no hour are kept."""

    CATEGORY_CHOICES = [
        ('idea', 'Idée'),
        ('complaint', 'Plainte'),
        ('question', 'Question'),
        ('other', 'Autre'),
    ]
    STATUS_CHOICES = [
        ('new', 'Nouvelle'),
        ('read', 'Lue'),
        ('done', 'Traitée'),
    ]

    category = models.CharField('Type', max_length=20, choices=CATEGORY_CHOICES, default='idea')
    message = models.TextField('Message', max_length=2000)
    created_on = models.DateField('Reçue le', default=timezone.localdate)
    status = models.CharField('Suivi', max_length=10, choices=STATUS_CHOICES, default='new')
    answer = models.TextField('Réponse du bureau', blank=True)
    is_public = models.BooleanField(
        'Montrer aux membres', default=False,
        help_text='Le message et la réponse apparaissent dans la boîte à idées des membres.',
    )

    class Meta:
        ordering = ['-created_on', '-id']
        verbose_name = 'Message de la boîte à idées'
        verbose_name_plural = 'Boîte à idées'

    def __str__(self):
        return self.message[:60]


class DailyJobRun(models.Model):
    """One line per day: the automatic e-mails and reminders of that day have been sent."""

    day = models.DateField('Jour', unique=True)
    started_at = models.DateTimeField('Commencé à', auto_now_add=True)
    finished_at = models.DateTimeField('Terminé à', null=True, blank=True)
    results = models.JSONField('Résultat', default=dict, blank=True)

    class Meta:
        ordering = ['-day']
        verbose_name = 'Envoi automatique du jour'
        verbose_name_plural = 'Envois automatiques'

    def __str__(self):
        return f'{self.day:%d/%m/%Y}'


class SentMessage(models.Model):
    """Every message the site sent to someone: automatic (birthday, passport…) or written by the bureau."""

    KIND_CHOICES = [
        ('birthday', 'Anniversaire'),
        ('passport', 'Passeport'),
        ('dues', 'Cotisation'),
        ('calendar', 'Calendrier universitaire'),
        ('event', 'Rappel d’événement'),
        ('vote', 'Vote en ligne'),
        ('manual', 'Message du bureau'),
    ]
    STATUS_CHOICES = [
        ('sent', 'Envoyé'),
        ('failed', 'Échec'),
        ('missing', 'Pas d’adresse ou de numéro'),
        ('not_set', 'Pas encore réglé'),
        ('off', 'Non choisi'),
    ]

    recipient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='received_messages', verbose_name='Destinataire')
    recipient_name = models.CharField('Nom', max_length=200)
    kind = models.CharField('Type', max_length=20, choices=KIND_CHOICES)
    subject = models.CharField('Objet', max_length=200)
    body = models.TextField('Message')
    site_status = models.CharField('Site', max_length=10, choices=STATUS_CHOICES, default='off')
    email_status = models.CharField('E-mail', max_length=10, choices=STATUS_CHOICES, default='off')
    whatsapp_status = models.CharField('WhatsApp', max_length=10, choices=STATUS_CHOICES, default='off')
    whatsapp_number = models.CharField('Numéro WhatsApp', max_length=30, blank=True, help_text='Gardé quand WhatsApp n’est pas parti, pour l’envoyer à la main.')
    sent_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='sent_messages', verbose_name='Écrit par')
    created_at = models.DateTimeField('Envoyé le', auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Message envoyé'
        verbose_name_plural = 'Messages envoyés'

    def __str__(self):
        return f'{self.subject} → {self.recipient_name}'
