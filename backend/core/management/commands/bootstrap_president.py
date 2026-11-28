import os

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.core.exceptions import ValidationError
from django.contrib.auth.password_validation import validate_password

from core.models import UserProfile


class Command(BaseCommand):
    help = 'Creates the first hosted presidency administrator from protected runtime settings.'

    def handle(self, *args, **options):
        email = os.environ.get('DJANGO_BOOTSTRAP_ADMIN_EMAIL', '').strip().lower()
        password = os.environ.get('DJANGO_BOOTSTRAP_ADMIN_PASSWORD', '')
        if not email or not password:
            raise CommandError('DJANGO_BOOTSTRAP_ADMIN_EMAIL and DJANGO_BOOTSTRAP_ADMIN_PASSWORD must be configured through protected settings.')
        if len(password) < 14:
            raise CommandError('The bootstrap administrator password must contain at least 14 characters.')

        User = get_user_model()
        existing = User.objects.filter(username__iexact=email).first() or User.objects.filter(email__iexact=email).first()
        if existing is not None:
            if not existing.is_superuser:
                raise CommandError('The bootstrap email already belongs to a non-administrator account; no account was changed.')
            profile, _ = UserProfile.objects.get_or_create(user=existing)
            if profile.role != 'admin' or profile.approval_status != 'approved':
                profile.role = 'admin'
                profile.approval_status = 'approved'
                profile.save(update_fields=['role', 'approval_status', 'updated_at'])
            self.stdout.write(self.style.SUCCESS('Existing bootstrap administrator verified; credentials were not reset.'))
            return

        user = User(username=email, email=email, is_staff=True, is_superuser=True, is_active=True)
        try:
            validate_password(password, user=user)
        except ValidationError as exc:
            raise CommandError('The configured bootstrap password does not pass Django password validation.') from exc
        user.set_password(password)
        user.save()
        UserProfile.objects.update_or_create(
            user=user,
            defaults={'role': 'admin', 'approval_status': 'approved'},
        )
        self.stdout.write(self.style.SUCCESS('Initial presidency administrator created.'))
