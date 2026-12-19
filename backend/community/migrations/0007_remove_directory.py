from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    """The members' directory is removed.  Only the birthday follow-up of each member is kept."""

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('community', '0006_messages_and_proposals'),
    ]

    operations = [
        migrations.RenameModel('DirectoryProfile', 'MemberReminder'),
        migrations.RemoveField('memberreminder', 'is_visible'),
        migrations.RemoveField('memberreminder', 'show_email'),
        migrations.RemoveField('memberreminder', 'show_phone'),
        migrations.RemoveField('memberreminder', 'show_whatsapp'),
        migrations.RemoveField('memberreminder', 'headline'),
        migrations.AlterField(
            'memberreminder', 'user',
            models.OneToOneField(on_delete=models.deletion.CASCADE, related_name='member_reminder', to=settings.AUTH_USER_MODEL, verbose_name='Compte'),
        ),
        migrations.AlterModelOptions('memberreminder', {'verbose_name': 'Suivi des vœux', 'verbose_name_plural': 'Suivi des vœux'}),
    ]
