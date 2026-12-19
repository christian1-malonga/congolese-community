from django.db import migrations

GUIDE = [
    ('before', 'Préparer ses documents', "Passeport valide encore longtemps, lettre d'admission, diplômes et relevés de notes certifiés, photos d'identité. Gardez aussi une copie numérique de chaque document sur votre téléphone.", '', ''),
    ('before', 'Prévenir la NEUCA de votre arrivée', "Écrivez-nous avant le départ : un membre peut vous conseiller pour le trajet depuis l'aéroport et vos premiers jours.", '/contact', 'Contacter la NEUCA'),
    ('arrival', "Arriver à l'aéroport d'Ercan", "La plupart des étudiants arrivent par l'aéroport d'Ercan, souvent avec une escale en Turquie. En taxi, mettez-vous d'accord sur le prix avant de monter.", '', ''),
    ('arrival', "Se présenter au bureau international de l'université", "Finalisez votre inscription, retirez votre carte étudiante et demandez la liste des démarches et des délais à respecter.", '', ''),
    ('arrival', 'Prendre une carte SIM locale', "Achetez une carte SIM de Chypre du Nord (par exemple Turkcell KKTC ou Telsim) avec votre passeport. Vous pourrez rejoindre les groupes WhatsApp de la communauté.", '', ''),
    ('arrival', 'Faire son recensement NEUCA', "Remplissez la fiche de recensement : elle permet au bureau de vous connaître, de vous aider et de vous prévenir avant l'expiration de votre passeport.", '/census', 'Faire mon recensement'),
    ('first_month', 'Demander le permis de séjour', "Le permis de séjour étudiant se fait avec l'aide de l'université, dans les délais qu'elle indique (avec un contrôle médical). Ne laissez pas passer la date et gardez le récépissé sur vous.", '', ''),
    ('first_month', 'Trouver un logement', "Résidence universitaire ou appartement : visitez avant de payer et demandez un contrat écrit. Les petites annonces du portail membre aident à trouver une colocation.", '/portal', 'Voir les petites annonces'),
    ('first_month', 'Ouvrir un compte bancaire', "Ce n'est pas obligatoire, mais c'est pratique pour les transferts et pour payer la cotisation par virement. Il faut en général votre passeport et une attestation de l'université.", '', ''),
    ('first_month', 'Apprendre à se déplacer', "Les bus de l'université relient le campus aux quartiers et aux villes proches. Les horaires et les lignes sont dans la page Services.", '/services', 'Voir les bus et les services'),
    ('daily', 'Se soigner', "Gardez sur vous votre carte d'assurance santé. En cas d'urgence, les numéros utiles sont réunis dans une seule page.", '/urgences', "Voir les numéros d'urgence"),
    ('daily', 'Garder son passeport à jour', "Commencez le renouvellement au moins six mois avant l'expiration. Le portail membre vous rappelle la date.", '/portal', 'Ouvrir mon portail'),
    ('daily', 'Vivre la communauté', "Venez aux activités, cotisez chaque mois et proposez vos idées au bureau : la NEUCA, c'est vous.", '/events', 'Voir les événements'),
]

CONTACTS = [
    ('emergency', 'Ambulance', '112', 'Urgence médicale, 24 h sur 24.'),
    ('emergency', 'Police', '155', 'Vol, agression, accident.'),
    ('emergency', 'Pompiers', '199', 'Incendie.'),
    ('association', 'Bureau de la NEUCA', '+90 533 862 8497', 'Appel ou WhatsApp.'),
]


def add(apps, schema_editor):
    GuideStep = apps.get_model('community', 'GuideStep')
    EmergencyContact = apps.get_model('community', 'EmergencyContact')
    if not GuideStep.objects.exists():
        GuideStep.objects.bulk_create([
            GuideStep(phase=phase, title=title, description=text, link_url=url, link_label=label, order=(i + 1) * 10)
            for i, (phase, title, text, url, label) in enumerate(GUIDE)
        ])
    if not EmergencyContact.objects.exists():
        EmergencyContact.objects.bulk_create([
            EmergencyContact(category=category, name=name, phone=phone, note=note, order=(i + 1) * 10)
            for i, (category, name, phone, note) in enumerate(CONTACTS)
        ])


class Migration(migrations.Migration):
    dependencies = [('community', '0001_initial')]
    operations = [migrations.RunPython(add, migrations.RunPython.noop)]
