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


class MembershipPayment(models.Model):
    # Money received stays in the cash box even when the member's account is deleted.
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='membership_payments')
    member_name = models.CharField(max_length=255, blank=True, help_text='Kept so the cash box still says who paid after the account is gone.')
    amount = models.DecimalField(max_digits=10, decimal_places=2, default=200)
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
