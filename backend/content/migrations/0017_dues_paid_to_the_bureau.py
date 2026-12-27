"""Dues are no longer paid on the site: the frequent question about them says so."""

from django.db import migrations

OLD = 'Vous suivez et payez vos cotisations depuis votre espace membre.'
NEW = 'Vous la payez auprès du bureau, qui l’enregistre, et vous suivez vos mois payés depuis votre espace membre.'


def update(apps, schema_editor):
    FAQ = apps.get_model('content', 'FAQ')
    for question in FAQ.objects.filter(answer__contains=OLD):
        question.answer = question.answer.replace(OLD, NEW)
        question.save(update_fields=['answer'])


class Migration(migrations.Migration):

    dependencies = [('content', '0016_same_order_with_any_database')]

    operations = [migrations.RunPython(update, migrations.RunPython.noop)]
