"""Corrects what the site says about itself: Instagram account, members, contribution, names of the pages."""

from django.db import migrations

# (part of the question, text to replace, new text)
ANSWERS = [
    ('Qui contacter', '(@neucongoleseassociation).', '(@neucongoleseassociation1).'),
    (
        'Qui peut devenir membre', 'Tout étudiant congolais inscrit à Near East University peut rejoindre la communauté.',
        'Tous les Congolais de Near East University, étudiants et travailleurs, peuvent rejoindre la communauté.',
    ),
    (
        'cotisation', 'une cotisation mensuelle fait vivre la communauté. Le comité communique le montant. Vous la payez',
        'une cotisation de 200 TL par mois fait vivre la communauté. Vous la payez',
    ),
    ('business', 'à la page Business', 'à la page Marketplace'),
    ('urgence', 'En Chypre du Nord', 'À Chypre du Nord'),
]


def correct(apps, schema_editor):
    FAQ = apps.get_model('content', 'FAQ')
    for question, old, new in ANSWERS:
        for item in FAQ.objects.filter(question__icontains=question, answer__contains=old):
            item.answer = item.answer.replace(old, new)
            item.save(update_fields=['answer'])

    for page in apps.get_model('content', 'AboutPage').objects.all():
        history = [{**step, 'text': step.get('text', '').replace('Ngitukukulu', 'Ngitukulu')} for step in page.history or []]
        if history != page.history:
            page.history = history
            page.save(update_fields=['history'])


class Migration(migrations.Migration):
    dependencies = [('content', '0019_french_labels')]
    operations = [migrations.RunPython(correct, migrations.RunPython.noop)]
