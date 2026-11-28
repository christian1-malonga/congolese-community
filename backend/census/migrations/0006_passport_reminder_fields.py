from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ('census', '0005_censusdata_user_alter_censusdata_father_name_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='censusdata',
            name='passport_reminder_sent_at',
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='censusdata',
            name='passport_whatsapp_reminder_sent_at',
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
