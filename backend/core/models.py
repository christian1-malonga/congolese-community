import os

from django.conf import settings
from django.core.files.storage import FileSystemStorage
from django.db import models
from django.contrib.auth.models import User
from census.models import CensusData

class UserProfile(models.Model):
    ROLE_CHOICES = [
        ('visitor', 'Visitor'),
        ('member', 'Member'),
        ('user', 'User'),
        ('president', 'President'),
        ('admin', 'Admin'),
    ]

    APPROVAL_CHOICES = [
        ('pending', 'Pending Approval'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='user')
    approval_status = models.CharField(max_length=20, choices=APPROVAL_CHOICES, default='pending')
    census_record = models.ForeignKey(CensusData, on_delete=models.SET_NULL, null=True, blank=True, related_name='user_profiles')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    debt_reminder_sent_at = models.DateTimeField(null=True, blank=True)
    dues_start_date = models.DateField(
        null=True, blank=True, verbose_name='Cotise depuis',
        help_text="Premier mois de cotisation dû. Vide : mois de création du compte.",
    )

    class Meta:
        app_label = 'core'

    def __str__(self):
        return f"{self.user.username} ({self.role}) - {self.approval_status}"


class Notification(models.Model):
    KIND_CHOICES = [
        ('passport', 'Passeport'),
        ('account', 'Compte'),
        ('community', 'Communauté'),
        ('system', 'Système'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    kind = models.CharField(max_length=20, choices=KIND_CHOICES, default='system')
    title = models.CharField(max_length=255)
    body = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.email}: {self.title}"


def person_name(user):
    """The name from the census record, else the account's name."""
    profile = getattr(user, 'profile', None)
    record = getattr(profile, 'census_record', None)
    if record:
        return f'{record.first_name} {record.last_name}'.strip()
    return user.get_full_name() or user.username


CURRENCY_CHOICES = [('TRY', 'Livre turque (TL)'), ('USD', 'Dollar ($)'), ('EUR', 'Euro (€)'), ('GBP', 'Livre sterling (£)')]
CURRENCY_SYMBOLS = {'TRY': 'TL', 'USD': '$', 'EUR': '€', 'GBP': '£'}


def currency_field(**extra):
    return models.CharField('Monnaie', max_length=3, choices=CURRENCY_CHOICES, default='TRY', **extra)


class ExchangeRate(models.Model):
    """How many TL one dollar, euro or pound is worth.  Updated each day by the site (European Central Bank);
    a rate set by hand by the bureau is kept until the bureau gives it back to the automatic update."""

    currency = models.CharField('Monnaie', max_length=3, choices=CURRENCY_CHOICES[1:], unique=True)
    rate = models.DecimalField('Valeur en TL', max_digits=12, decimal_places=4)
    is_manual = models.BooleanField('Fixé à la main', default=False, help_text='Coché : la mise à jour automatique ne le change plus.')
    rate_date = models.DateField('Taux du', null=True, blank=True)
    updated_at = models.DateTimeField('Mis à jour le', auto_now=True)

    class Meta:
        ordering = ['currency']
        verbose_name = 'Taux de change'
        verbose_name_plural = 'Taux de change'

    def __str__(self):
        return f'1 {CURRENCY_SYMBOLS[self.currency]} = {self.rate} TL'


class MembershipPayment(models.Model):
    # Money received stays in the cash box even when the member's account is deleted.
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='membership_payments')
    member_name = models.CharField(max_length=255, blank=True, help_text='Kept so the cash box still says who paid after the account is gone.')
    amount = models.DecimalField(max_digits=10, decimal_places=2, default=200, help_text='Toujours en TL : c’est ce qui compte pour les mois payés.')
    currency = currency_field(help_text='La monnaie dans laquelle le membre a payé.')
    paid_amount = models.DecimalField('Montant payé dans sa monnaie', max_digits=12, decimal_places=2, null=True, blank=True)
    exchange_rate = models.DecimalField('Taux utilisé', max_digits=12, decimal_places=4, null=True, blank=True)
    payment_month = models.DateField()
    payment_date = models.DateField(auto_now_add=True)
    note = models.CharField(max_length=255, blank=True)
    recorded_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='recorded_membership_payments')
    recorded_by_name = models.CharField(max_length=255, blank=True)

    def save(self, *args, **kwargs):
        if self.user_id and not self.member_name:
            self.member_name = person_name(self.user)
        if self.recorded_by_id and not self.recorded_by_name:
            self.recorded_by_name = person_name(self.recorded_by)
        super().save(*args, **kwargs)

    class Meta:
        ordering = ['-payment_month']
        constraints = [
            models.UniqueConstraint(fields=['user', 'payment_month'], name='unique_membership_payment_month'),
        ]

    def __str__(self):
        return f"{self.member_name or (self.user.email if self.user else 'Ancien membre')} — {self.payment_month:%Y-%m} — {self.amount} TL"


class PrivateStorage(FileSystemStorage):
    """Receipts are kept outside the public media folder, in PRIVATE_MEDIA_ROOT (read at each use)."""

    @property
    def base_location(self):
        return settings.PRIVATE_MEDIA_ROOT

    @property
    def location(self):
        return os.path.abspath(self.base_location)


class BankDetails(models.Model):
    """The association's bank account, shown to members who pay their dues by transfer. One row only."""
    account_holder = models.CharField(max_length=150, blank=True)
    bank_name = models.CharField(max_length=150, blank=True)
    iban = models.CharField(max_length=42, blank=True)
    instructions = models.TextField(blank=True, help_text='Extra advice shown to members, for instance what to write as the transfer reference.')
    updated_at = models.DateTimeField(auto_now=True)

    @classmethod
    def current(cls):
        return cls.objects.get_or_create(pk=1)[0]

    def __str__(self):
        return self.iban or 'Compte bancaire'


class PaymentClaim(models.Model):
    """A member says they paid one or more months by bank transfer, with the receipt; the bureau confirms or refuses."""
    STATUS_CHOICES = [('pending', 'En attente'), ('confirmed', 'Confirmé'), ('rejected', 'Refusé')]

    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='payment_claims')
    member_name = models.CharField(max_length=255, blank=True)
    months = models.JSONField(default=list, help_text='Each month paid: {"month": "YYYY-MM-01", "amount": "200.00"}.')
    amount = models.DecimalField(max_digits=10, decimal_places=2, help_text='En TL : la somme des mois choisis.')
    currency = currency_field(help_text='La monnaie du virement.')
    paid_amount = models.DecimalField('Montant viré dans sa monnaie', max_digits=12, decimal_places=2, null=True, blank=True)
    exchange_rate = models.DecimalField('Taux utilisé', max_digits=12, decimal_places=4, null=True, blank=True)
    receipt = models.FileField(upload_to='receipts/%Y/%m/', storage=PrivateStorage())
    note = models.CharField(max_length=255, blank=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='pending')
    reason = models.CharField(max_length=255, blank=True, help_text='Why the claim was refused.')
    created_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    reviewed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewed_payment_claims')
    reviewed_by_name = models.CharField(max_length=255, blank=True)

    def save(self, *args, **kwargs):
        if self.user_id and not self.member_name:
            self.member_name = person_name(self.user)
        if self.reviewed_by_id and not self.reviewed_by_name:
            self.reviewed_by_name = person_name(self.reviewed_by)
        super().save(*args, **kwargs)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.member_name} — {self.paid_amount or self.amount} {CURRENCY_SYMBOLS[self.currency]} — {self.get_status_display()}"


class CashEntry(models.Model):
    """Money that enters or leaves the cash box, other than dues (dues stay in MembershipPayment)."""
    DIRECTION_CHOICES = [('out', 'Dépense'), ('in', 'Autre recette')]
    CATEGORY_CHOICES = [
        ('event', 'Événement'),
        ('equipment', 'Matériel'),
        ('social', 'Aide sociale'),
        ('communication', 'Communication'),
        ('transport', 'Transport'),
        ('donation', 'Don reçu'),
        ('sponsor', 'Partenaire ou sponsor'),
        ('other', 'Autre'),
    ]

    direction = models.CharField(max_length=3, choices=DIRECTION_CHOICES, default='out')
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default='other')
    label = models.CharField(max_length=200)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = currency_field()
    exchange_rate = models.DecimalField('Taux du jour (TL)', max_digits=12, decimal_places=4, default=1, help_text='Pour compter le mouvement en TL dans les totaux.')
    date = models.DateField()
    note = models.CharField(max_length=255, blank=True)
    receipt = models.FileField(upload_to='cash/%Y/%m/', storage=PrivateStorage(), blank=True)
    recorded_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='recorded_cash_entries')
    recorded_by_name = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if self.recorded_by_id and not self.recorded_by_name:
            self.recorded_by_name = person_name(self.recorded_by)
        super().save(*args, **kwargs)

    class Meta:
        ordering = ['-date', '-id']
        verbose_name = 'Mouvement de caisse'
        verbose_name_plural = 'Mouvements de caisse'

    def __str__(self):
        sign = '-' if self.direction == 'out' else '+'
        return f"{self.date} {sign}{self.amount} {CURRENCY_SYMBOLS[self.currency]} — {self.label}"
