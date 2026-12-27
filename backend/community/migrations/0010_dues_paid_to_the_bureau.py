"""Dues are no longer paid by bank transfer on the site: the newcomer guide says so."""

from django.db import migrations

OLD, NEW = 'pour les transferts et pour payer la cotisation par virement.', 'pour recevoir et envoyer de l’argent.'


def update(apps, schema_editor):
    GuideStep = apps.get_model('community', 'GuideStep')
    for step in GuideStep.objects.filter(description__contains=OLD):
        step.description = step.description.replace(OLD, NEW)
        step.save(update_fields=['description'])


class Migration(migrations.Migration):

    dependencies = [('community', '0009_poll_announcements')]

    operations = [migrations.RunPython(update, migrations.RunPython.noop)]
