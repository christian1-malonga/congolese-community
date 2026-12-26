import core.models
import census.models
from django.db import migrations, models


def keep_the_only_answer(apps, schema_editor):
    """field_of_study repeated the faculty or the profession. Where it was the only answer, it is moved, not lost."""
    CensusData = apps.get_model('census', 'CensusData')
    for record in CensusData.objects.exclude(field_of_study=None).exclude(field_of_study='').exclude(field_of_study='Non spécifié'):
        target = 'profession' if record.status == 'worker' else 'faculty'
        if not getattr(record, target):
            setattr(record, target, record.field_of_study)
            record.save(update_fields=[target])


class Migration(migrations.Migration):

    dependencies = [
        ('census', '0007_president_designated_at'),
    ]

    operations = [
        migrations.RunPython(keep_the_only_answer, migrations.RunPython.noop),
        migrations.RemoveField(model_name='censusdata', name='field_of_study'),
        migrations.AlterField(
            model_name='censusdata',
            name='level_of_study',
            field=models.CharField(blank=True, max_length=200, null=True, verbose_name='Level of Study'),
        ),
        migrations.AddField(
            model_name='censusdata',
            name='passport_file',
            field=models.FileField(blank=True, storage=core.models.PrivateStorage(), upload_to=census.models._passport_path),
        ),
    ]
