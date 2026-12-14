import datetime
import re

from django.core.exceptions import ValidationError
from django.db import models


class Event(models.Model):
    CATEGORY_CHOICES = [
        ('cultural', 'Cultural'),
        ('academic', 'Academic'),
        ('social', 'Social'),
        ('sports', 'Sports'),
        ('other', 'Other'),
    ]

    title = models.CharField(max_length=255)
    description = models.TextField()
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default='other')
    date = models.DateField()
    time = models.CharField(max_length=50, blank=True, null=True)
    location = models.CharField(max_length=255, blank=True, null=True)
    image = models.ImageField(upload_to='events/', blank=True, null=True)
    capacity = models.PositiveIntegerField(
        'Places disponibles', blank=True, null=True,
        help_text="Nombre maximum de participants. Laisser vide pour un nombre illimité.",
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title

    class Meta:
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
    title = models.CharField(max_length=255)
    excerpt = models.TextField(blank=True)
    content = models.TextField()
    image = models.ImageField(upload_to='news/', blank=True, null=True)
    date = models.DateField(auto_now_add=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title

    class Meta:
        ordering = ['-date', '-created_at']


class Opportunity(models.Model):
    TYPE_CHOICES = [
        ('job', 'Job'),
        ('internship', 'Internship'),
        ('scholarship', 'Scholarship'),
        ('project', 'Project'),
        ('other', 'Other'),
    ]

    title = models.CharField(max_length=255)
    company = models.CharField(max_length=255, blank=True, null=True)
    location = models.CharField(max_length=255, blank=True, null=True)
    description = models.TextField()
    opportunity_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='job')
    link = models.URLField(blank=True, null=True)
    deadline = models.DateField(blank=True, null=True)
    image = models.ImageField(upload_to='opportunities/', blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title

    class Meta:
        ordering = ['-created_at']


class Mandate(models.Model):
    title = models.CharField(max_length=255, default='Mandat Général')
    academic_year = models.CharField(max_length=50, default='2025 - 2026')
    president_name = models.CharField(max_length=255, blank=True, null=True)
    start_date = models.DateField(blank=True, null=True)
    end_date = models.DateField(blank=True, null=True)
    is_current = models.BooleanField(default=True)
    description = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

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
        ('presidency', 'Presidency'),
        ('secretariat', 'Secretariat'),
        ('treasury', 'Treasury'),
        ('social', 'Social Department'),
        ('culture', 'Culture Department'),
        ('media', 'Media Department'),
        ('sport', 'Sport Department'),
    ]

    mandate = models.ForeignKey(Mandate, on_delete=models.SET_NULL, null=True, blank=True, related_name='members')
    name = models.CharField(max_length=255)
    role = models.CharField(max_length=255)
    position = models.CharField(max_length=20, choices=POSITION_CHOICES, default='presidency')
    image = models.ImageField(upload_to='members/', blank=True, null=True)
    bio = models.TextField(blank=True)
    full_story = models.TextField(blank=True)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=50, blank=True)
    social = models.JSONField(default=dict, blank=True)
    focus_position = models.CharField(max_length=50, blank=True, default='50% 10%')
    academic_year = models.CharField(max_length=50, default='2025 - 2026')
    is_current = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    is_alumni = models.BooleanField(default=False)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'name']
        verbose_name = 'Membre du comité'
        verbose_name_plural = 'Comité'

    def __str__(self):
        return self.name



class Partner(models.Model):
    name = models.CharField(max_length=255)
    partner_type = models.CharField(max_length=100, default='Partner')
    description = models.TextField(blank=True)
    logo = models.ImageField(upload_to='partners/', blank=True, null=True)
    website = models.URLField(blank=True, null=True)
    is_active = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'name']

    def __str__(self):
        return self.name


class Alumni(models.Model):
    name = models.CharField(max_length=255)
    role = models.CharField(max_length=255)
    bio = models.TextField(blank=True)
    image = models.ImageField(upload_to='alumni/', blank=True, null=True)
    academic_year = models.CharField(max_length=50, blank=True)
    is_active = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'name']

    def __str__(self):
        return self.name


class FAQ(models.Model):
    question = models.CharField(max_length=500)
    answer = models.TextField()
    is_active = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order']

    def __str__(self):
        return self.question


class Document(models.Model):
    CATEGORY_CHOICES = [
        ('constitution', 'Constitution'),
        ('regulations', 'Regulations'),
        ('minutes', 'Meeting Minutes'),
        ('letters', 'Letters'),
        ('notices', 'Notices'),
        ('other', 'Other'),
    ]

    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    file = models.FileField(upload_to='documents/')
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default='other')
    other_category_name = models.CharField(max_length=255, blank=True, null=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title

    class Meta:
        ordering = ['-uploaded_at']
