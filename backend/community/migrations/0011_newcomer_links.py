"""Newcomer guide: each step leads to the page that really helps, without asking for an account."""

from django.db import migrations

HOUSING = (
    'Résidence universitaire ou appartement : visitez avant de payer et demandez un contrat écrit. '
    'Vous cherchez une colocation ? Écrivez au bureau. Une fois votre compte approuvé, vous verrez aussi les petites annonces des membres.'
)
PASSPORT = (
    'Commencez le renouvellement au moins six mois avant l’expiration. Le guide explique tout, du NIF au paiement. '
    'Une fois votre compte approuvé, le site vous rappelle aussi la date.'
)
# Title of the step: (address, text of the link, new explanation or None).
LINKS = {
    'Préparer ses documents': ('/services#passeport', 'Voir le guide du passeport', None),
    'Arriver à l’aéroport d’Ercan': ('https://www.google.com/maps/dir/?api=1&origin=Ercan+Airport&destination=Near+East+University', 'Voir le trajet jusqu’au campus', None),
    'Se présenter au bureau international de l’université': ('https://www.google.com/maps/search/?api=1&query=Near+East+University+Nicosia', 'Voir le campus sur la carte', None),
    'Prendre une carte SIM locale': ('https://wa.me/905338628497', 'Écrire à la NEUCA sur WhatsApp', None),
    'Demander le permis de séjour': ('/services#permis-de-sejour', 'Voir le guide du permis de séjour', None),
    'Trouver un logement': ('/contact', 'Demander de l’aide au bureau', HOUSING),
    'Ouvrir un compte bancaire': ('/contact', 'Demander conseil au bureau', None),
    'Apprendre à se déplacer': ('/services#navettes', 'Voir les lignes et les horaires', None),
    'Garder son passeport à jour': ('/services#passeport', 'Voir le guide du passeport', PASSPORT),
}


def update(apps, schema_editor):
    GuideStep = apps.get_model('community', 'GuideStep')
    for step in GuideStep.objects.all():
        title = step.title.replace("'", '’').strip()
        if title in LINKS:
            step.link_url, step.link_label, text = LINKS[title]
            step.description = text or step.description
        step.title, step.description = title, step.description.replace("'", '’')
        step.save()


class Migration(migrations.Migration):

    dependencies = [('community', '0010_dues_paid_to_the_bureau')]

    operations = [migrations.RunPython(update, migrations.RunPython.noop)]
