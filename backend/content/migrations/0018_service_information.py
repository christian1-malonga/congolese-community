"""Guides: what is only read is no longer counted as a step to do, and the texts of the first guides are clearer."""

from django.db import migrations, models

INFORMATION = [
    'Période accordée par l’immigration', 'En cas de problèmes (60 %, 80 %, blocage…)', 'RÉSUMÉ RAPIDE DES POURCENTAGES', 'Problèmes possibles',
]

# Texts of the guides installed with the site, found by the title of their step.
TITLES = {
    'RÉSUMÉ RAPIDE DES POURCENTAGES': 'Que veut dire le pourcentage de mon dossier ?',
    'En cas de problèmes (60 %, 80 %, blocage…)': 'Dossier bloqué à 60 % ou à 80 % ?',
    'Période accordée par l’immigration': 'Combien de temps avez-vous ?',
    'Problèmes possibles': 'L’inscription ne marche pas ?',
}
POINTS = {
    'Inscription à Near East University': [
        'Finalisez votre inscription académique à Near East University.',
        'Déposez tous vos documents au Bureau International.',
        'Obtenez votre statut étudiant officiel.',
        'Important : sans inscription universitaire valide, aucune demande de permis n’est possible.',
    ],
    'Période accordée par l’immigration': [
        'L’immigration donne entre 30 et 90 jours aux nouveaux étudiants, le plus souvent 60 ou 90.',
        'Important : commencez et terminez votre demande de permis de séjour pendant cette période.',
    ],
    'Demande en ligne de permis de séjour': [
        'Ouvrez le site officiel du permis de séjour : https://permissions.gov.ct.tr/login',
        'Choisissez « Sign Up » pour créer votre compte.',
        'Remplissez toutes les informations demandées (passeport, adresse, université…).',
        'Connectez-vous, puis choisissez « Student Residence Permit » (permis de séjour étudiant).',
        'Une fois la demande envoyée, votre dossier est à 40 %.',
    ],
    'Paiement des examens médicaux': [
        'Payez les frais des examens médicaux. Le montant est fixé par l’immigration et peut changer.',
        'Après le paiement, le système indique l’hôpital où passer les examens : en général, celui de Near East University.',
    ],
    'Examens médicaux obligatoires': [
        'À l’hôpital, passez les deux examens : le bilan sanguin et la radiographie.',
        'Important : si vous ne faites qu’un seul examen, vos résultats ne seront pas validés.',
    ],
    'Attente des résultats médicaux': [
        'Attendez que l’hôpital publie vos résultats.',
        'Quand ils sont validés, votre dossier passe de 40 % à 60 %.',
    ],
    'Paiement de la taxe du permis de séjour': [
        'Payez la taxe finale du permis. Le montant est fixé par l’immigration et peut changer.',
        'Après ce paiement, votre dossier passe à 100 % : votre demande est complète.',
    ],
    'En cas de problèmes (60 %, 80 %, blocage…)': [
        'Cela arrive quand un document manque, quand il n’est pas validé, ou quand le système est bloqué.',
        'Allez directement au Bureau International de Near East University : on vérifiera votre dossier, on vous dira ce qui manque et on corrigera le problème.',
    ],
    'RÉSUMÉ RAPIDE DES POURCENTAGES': [
        '40 % : la demande en ligne est envoyée.',
        '60 % : les examens médicaux sont faits et validés.',
        '100 % : la taxe du permis est payée, le dossier est complet.',
    ],
    'Payer les frais de passeport': [
        'Le prix officiel annoncé en juin 2025 est de 75 dollars américains. Vérifiez le montant écrit sur votre demande avant de payer.',
        'Vous pouvez payer en ligne via Equity Bank.',
        'Vous pouvez aussi payer dans une agence Equity Bank, vous-même ou par l’intermédiaire d’une autre personne.',
        'Pour le paiement en ligne, lisez les instructions du PDF de 3 pages « Demande de E-Passeport », surtout la première page.',
        'Attention : gardez bien le reçu de paiement. On vous le demandera lors de la capture biométrique.',
    ],
    'Télécharger l’application': [
        'Ouvrez le Play Store (Android) ou l’App Store (iPhone).',
        'Recherchez « Adakart » et installez l’application.',
    ],
    'Créer un compte Adakart standard': [
        'Ouvrez l’application.',
        'Touchez « Agree and Start ».',
        'Lisez les instructions ou touchez « Skip ».',
        'Saisissez un numéro de téléphone ou une adresse e-mail.',
        'Saisissez le code à 4 chiffres reçu par SMS ou par e-mail.',
        'Créez un code PIN.',
    ],
    'Vérification du statut étudiant': [
        'Ouvrez le menu.',
        'Touchez « Verify Student Registration ».',
        'Choisissez Near East University.',
        'Saisissez votre numéro étudiant et confirmez.',
        'Choisissez où recevoir le code (e-mail ou téléphone).',
        'Saisissez le code à 6 chiffres reçu.',
    ],
    'Activation de la carte Adakart étudiante': [
        'Après la confirmation, la carte Adakart étudiante est activée automatiquement.',
    ],
    'Utilisation de l’application': [
        'Pour afficher le QR code, touchez le bouton central.',
        'Pour voir les itinéraires et la position des bus, touchez « Routes ».',
    ],
    'Problèmes possibles': [
        'Vérifiez d’abord votre numéro étudiant.',
        'Si le système de l’université est bloqué, allez au Bureau International.',
    ],
}
PERMIT_DOCUMENTS = [
    'Passeport en cours de validité',
    'Preuve d’inscription à Near East University',
    'Votre adresse à Chypre du Nord',
    'Reçus de paiement (examens médicaux, puis taxe du permis)',
    'Résultats des examens médicaux',
]
PERMIT_NOTE = 'La liste des documents peut changer : demandez la dernière version au Bureau International avant de commencer.'
LINES = {'Kyrenia (Girne)': ('Kyrénia (Girne)', 'Kyrénia'), 'Famagusta (Gazimağusa)': ('Famagouste (Gazimağusa)', 'Famagouste')}


def _same(text):
    return text.replace("'", '’').strip()


def update(apps, schema_editor):
    Step, Service, Line = (apps.get_model('content', name) for name in ('ServiceStep', 'Service', 'ShuttleLine'))
    for step in Step.objects.all():
        title = _same(step.title)
        if title in INFORMATION:
            step.kind = 'info'
        if title in POINTS:
            step.points = '\n'.join(POINTS[title])
        step.title = TITLES.get(title, title)
        step.save()
    for service in Service.objects.filter(icon='residence', documents=''):
        service.documents = '\n'.join(PERMIT_DOCUMENTS)
        service.notes = '\n'.join(filter(None, [service.notes.replace('Ne tardez pas. Commencez', 'ne tardez pas. Commencez'), PERMIT_NOTE]))
        service.save()
    for old, (name, area) in LINES.items():
        for line in Line.objects.filter(name=old):
            line.name, line.area = name, area
            line.save()
    for line in Line.objects.filter(kind='city'):
        line.stops = line.stops.replace('Famagusta Terminal', 'Terminal de Famagouste').replace('Güzelyurt Terminal', 'Terminal de Güzelyurt')
        line.save()


class Migration(migrations.Migration):

    dependencies = [('content', '0017_dues_paid_to_the_bureau')]

    operations = [
        migrations.AddField(
            model_name='servicestep',
            name='kind',
            field=models.CharField(choices=[('step', 'Étape à faire'), ('info', 'Information à lire')], default='step', help_text='Une étape se coche et se compte. Une information se lit seulement.', max_length=10, verbose_name='Type'),
        ),
        migrations.RunPython(update, migrations.RunPython.noop),
    ]
