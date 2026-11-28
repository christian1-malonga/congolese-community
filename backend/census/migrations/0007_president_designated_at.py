from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ('census', '0006_passport_reminder_fields'),
    ]

    operations = [
        migrations.AddField(
            model_name='censusdata',
            name='president_designated_at',
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
