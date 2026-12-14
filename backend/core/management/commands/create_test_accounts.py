"""Create local test accounts for the member portal and the president dashboard.

Usage:
    python manage.py create_test_accounts            create them, or reset their passwords
    python manage.py create_test_accounts --remove   delete them and their sample data

Passwords are short on purpose and only written to two files that Git ignores:
backend/.env.test-accounts, and frontend/.env.development.local, which lets the local
login page show one-click test logins. Production builds never include them.
"""
import datetime
import secrets

from django.conf import settings
from django.contrib.auth.models import User
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from census.models import CensusData
from core.models import MembershipPayment, UserProfile

MEMBER_EMAIL = 'membre@neuca.test'
PRESIDENT_EMAIL = 'president@neuca.test'
TEST_EMAILS = (MEMBER_EMAIL, PRESIDENT_EMAIL)


class Command(BaseCommand):
    help = 'Create (or remove) local test accounts for the member and president spaces.'

    def add_arguments(self, parser):
        parser.add_argument('--remove', action='store_true', help='Delete the test accounts and their sample data.')

    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError('Test accounts can only be managed on a local installation (DEBUG=True).')

        credentials_file = settings.BASE_DIR / '.env.test-accounts'
        frontend_file = settings.BASE_DIR.parent / 'frontend' / '.env.development.local'

        if options['remove']:
            with transaction.atomic():
                CensusData.objects.filter(email__in=TEST_EMAILS).delete()
                User.objects.filter(username__in=TEST_EMAILS).delete()
            credentials_file.unlink(missing_ok=True)
            frontend_file.unlink(missing_ok=True)
            self.stdout.write(self.style.SUCCESS('Test accounts removed.'))
            return

        member_password = f'membre{secrets.randbelow(9000) + 1000}'
        president_password = f'president{secrets.randbelow(9000) + 1000}'

        with transaction.atomic():
            member = self._account(MEMBER_EMAIL, member_password, 'Membre', 'member')
            president = self._account(PRESIDENT_EMAIL, president_password, 'Président', 'president')
            self._member_data(member)
            # Recent payments also keep the unpaid-dues reminder email from being triggered.
            self._payments(member)
            self._payments(president)

        credentials_file.write_text(
            '# Local test accounts. Never commit this file.\n'
            f'MEMBER_EMAIL={MEMBER_EMAIL}\n'
            f'MEMBER_PASSWORD={member_password}\n\n'
            f'PRESIDENT_EMAIL={PRESIDENT_EMAIL}\n'
            f'PRESIDENT_PASSWORD={president_password}\n',
            encoding='utf-8',
        )
        if frontend_file.parent.is_dir():
            frontend_file.write_text(
                '# Local test logins. Never commit this file.\n'
                f'VITE_TEST_MEMBER={MEMBER_EMAIL}:{member_password}\n'
                f'VITE_TEST_PRESIDENT={PRESIDENT_EMAIL}:{president_password}\n',
                encoding='utf-8',
            )
        self.stdout.write(self.style.SUCCESS(f'Test accounts ready. Passwords are in {credentials_file}'))

    def _account(self, email, password, first_name, role):
        user, _ = User.objects.get_or_create(username=email, defaults={'email': email})
        user.email = email
        user.first_name = first_name
        user.last_name = 'Test'
        user.set_password(password)
        user.save()
        UserProfile.objects.update_or_create(user=user, defaults={'role': role, 'approval_status': 'approved'})
        return user

    def _member_data(self, member):
        """Give the member a census record so every tab has content."""
        today = datetime.date.today()
        record, _ = CensusData.objects.update_or_create(
            email=MEMBER_EMAIL,
            defaults={
                'user': member,
                'first_name': 'Membre',
                'last_name': 'Test',
                'post_name': 'Exemple',
                'gender': 'Female',
                'place_of_birth': 'Kinshasa',
                'date_of_birth': datetime.date(2002, 5, 14),
                'status': 'student',
                'student_number': 'TEST-0001',
                'faculty': 'Faculté de test',
                'department': 'Département de test',
                'field_of_study': 'Informatique',
                'level_of_study': 'Licence 3',
                'year_of_arrival': datetime.date(2023, 9, 15),
                'home_country_residence': 'Adresse de test, Kinshasa',
                'street_name': 'Rue de test',
                'building_name': 'Bâtiment A',
                'apartment_number': '1',
                'door_number': '1',
                'city_of_residence': 'Lefkoşa',
                'latitude': '35.1856000',
                'longitude': '33.3823000',
                'phone_number': '+905550000000',
                'whatsapp_number': '+905550000000',
                'passport_number': 'TEST00000',
                'passport_expiration_date': today + datetime.timedelta(days=120),
                'father_name': 'Père Test',
                'father_phone': '+243000000000',
                'mother_name': 'Mère Test',
                'mother_phone': '+243000000000',
            },
        )
        UserProfile.objects.filter(user=member).update(census_record=record)

    def _payments(self, user):
        month = datetime.date.today().replace(day=1)
        for _ in range(8):
            MembershipPayment.objects.get_or_create(user=user, payment_month=month, defaults={'amount': 200})
            month = (month - datetime.timedelta(days=1)).replace(day=1)
