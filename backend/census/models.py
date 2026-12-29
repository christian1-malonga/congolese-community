import os
import uuid

from django.db import models
from django.contrib.auth.models import User
from django.db.models.signals import post_delete
from django.dispatch import receiver
from django.utils import timezone

from core.storage import PrivateStorage


def _passport_path(instance, filename):
    """A random name: the person cannot be guessed from the folder."""
    return f'passports/{timezone.localdate():%Y/%m}/{uuid.uuid4().hex}{os.path.splitext(filename)[1].lower()}'


class CensusData(models.Model):
    GENDER_CHOICES = [
        ('Male', 'Masculin'),
        ('Female', 'Féminin'),
    ]
    
    STATUS_CHOICES = [
        ('student', 'Étudiant'),
        ('worker', 'Travailleur'),
    ]

    CITY_CHOICES = [
        ('Lefkoşa', 'Lefkoşa'),
        ('Girne', 'Girne'),
        ('Lefke', 'Lefke'),
        ('Mağusa', 'Mağusa'),
        ('Güzelyurt', 'Güzelyurt'),
    ]

    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='census_records', verbose_name='Compte')

    # Personal Identity
    first_name = models.CharField('Prénom', max_length=100)
    last_name = models.CharField('Nom', max_length=100)
    post_name = models.CharField('Post-nom', max_length=100, blank=True, null=True)
    gender = models.CharField('Genre', max_length=10, choices=GENDER_CHOICES)
    place_of_birth = models.CharField('Lieu de naissance', max_length=200)
    date_of_birth = models.DateField('Date de naissance')
    status = models.CharField('Statut', max_length=20, choices=STATUS_CHOICES)
    other_status = models.CharField('Autre statut', max_length=100, blank=True, null=True)
    student_number = models.CharField('Numéro étudiant', max_length=50, blank=True, null=True)

    # Academic fields (for students)
    faculty = models.CharField('Faculté', max_length=200, blank=True, null=True)
    department = models.CharField('Département', max_length=200, blank=True, null=True)

    # Professional fields (for workers)
    profession = models.CharField('Profession', max_length=200, blank=True, null=True)

    # Residence & Contact
    home_country_residence = models.TextField(verbose_name='Adresse en RDC')
    street_name = models.CharField(max_length=200, blank=True, null=True, verbose_name='Avenue')
    building_name = models.CharField('Bâtiment', max_length=200, blank=True, null=True)
    apartment_number = models.CharField('Appartement', max_length=50, blank=True, null=True)
    door_number = models.CharField('Numéro de porte', max_length=50, blank=True, null=True)
    city_of_residence = models.CharField('Ville de résidence', max_length=100)
    latitude = models.DecimalField('Latitude', max_digits=10, decimal_places=7, blank=True, null=True)
    longitude = models.DecimalField('Longitude', max_digits=10, decimal_places=7, blank=True, null=True)
    email = models.EmailField('E-mail')
    phone_number = models.CharField('Téléphone', max_length=20, blank=True, null=True)
    whatsapp_number = models.CharField('WhatsApp', max_length=20, blank=True, null=True)

    # Occupation & Travel
    level_of_study = models.CharField(max_length=200, verbose_name='Niveau d’études', blank=True, null=True)
    year_of_arrival = models.DateField('Date d’arrivée', blank=True, null=True)
    passport_number = models.CharField('Numéro du passeport', max_length=50, blank=True, null=True)
    passport_expiration_date = models.DateField('Expiration du passeport', blank=True, null=True)
    passport_file = models.FileField('Copie du passeport', storage=PrivateStorage(), upload_to=_passport_path, blank=True)
    passport_reminder_sent_at = models.DateTimeField('Rappel passeport envoyé le', blank=True, null=True)
    passport_whatsapp_reminder_sent_at = models.DateTimeField('Rappel passeport WhatsApp envoyé le', blank=True, null=True)
    president_designated_at = models.DateTimeField('Nommé président le', blank=True, null=True)

    # Health & Emergency
    is_ill = models.BooleanField('Problème de santé', default=False)
    illness_type = models.CharField('Type de maladie', max_length=100, blank=True, null=True)
    other_illness = models.CharField('Autre maladie', max_length=200, blank=True, null=True)
    father_name = models.CharField('Nom du père', max_length=200, blank=True, null=True)
    father_phone = models.CharField('Téléphone du père', max_length=20, blank=True, null=True)
    mother_name = models.CharField('Nom de la mère', max_length=200, blank=True, null=True)
    mother_phone = models.CharField('Téléphone de la mère', max_length=20, blank=True, null=True)

    submitted_at = models.DateTimeField('Envoyé le', auto_now_add=True)

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.city_of_residence})"

    class Meta:
        verbose_name = 'Fiche de recensement'
        verbose_name_plural = 'Recensement'
        ordering = ['-submitted_at']


@receiver(post_delete, sender=CensusData)
def delete_passport_file(sender, instance, **kwargs):
    """A deleted form takes the copy of the passport with it."""
    if instance.passport_file:
        instance.passport_file.delete(save=False)
