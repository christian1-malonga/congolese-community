"""The guides and shuttle lines that were written in the site before they moved to the database."""
from django.db import migrations

GUIDES = [
    {
        "title": "Renouveler son passeport congolais",
        "summary": "Du NIF au paiement : les trois étapes en ligne, puis les consignes pour la capture biométrique.",
        "icon": "passport",
        "documents": "Document PDF de 3 pages intitulé « Demande de E-Passeport »\nReçu ou preuve de paiement Equity Bank\nPasseport actuel ou photocopie",
        "notes": "Pour toute information complémentaire concernant la procédure, contactez la Communauté congolaise.",
        "order": 1,
        "steps": [
            {
                "title": "Obtenir le NIF (Numéro d'Impôt Fiscal)",
                "points": "Lisez attentivement les informations, comprenez les questions posées et remplissez correctement toutes les rubriques du formulaire en ligne : https://e-nif.dgirdc.cd/.\nAprès la soumission, vous recevrez un accusé de réception vous invitant à patienter environ 24 heures pour l'obtention du NIF.\nSi vous ne recevez pas votre NIF après ce délai, recherchez directement votre numéro sur https://e-nif.dgirdc.cd/recherche-nif.\nATTENTION : n'utilisez pas une adresse e-mail déjà utilisée pour cette même procédure, par vous-même ou par une autre personne. Selon la charge du système, le NIF peut parfois être obtenu après seulement 3 à 5 heures.",
                "order": 1
            },
            {
                "title": "Remplir le formulaire de demande de passeport",
                "points": "Après l'obtention du NIF, remplissez le formulaire officiel sur https://passeport.gouv.cd/.\nLe formulaire comporte 8 pages et n'est accessible qu'après l'obtention du NIF.\nLes informations renseignées figureront sur votre passeport.\nAprès la soumission, vous recevrez un accusé de réception et les instructions pour récupérer le PDF de votre demande.\nLe PDF comporte 3 pages et porte le titre « Demande de E-Passeport ». Il reprend les informations saisies dans le formulaire de 8 pages.\nATTENTION : avant de soumettre le formulaire, vérifiez minutieusement vos noms, prénoms, dates, lieux de naissance et toutes les autres informations. Toute erreur risque de se retrouver sur votre document de voyage.",
                "order": 2
            },
            {
                "title": "Payer les frais de passeport",
                "points": "Le paiement peut être effectué en ligne via Equity Bank.\nVous pouvez également payer directement dans une agence Equity Bank, par vous-même ou par l'intermédiaire d'une autre personne.\nPour le paiement en ligne, lisez les instructions figurant dans le PDF de 3 pages « Demande de E-Passeport », notamment sur la première page.\nATTENTION : après le paiement, vous obtiendrez un reçu de paiement. Conservez-le précieusement, car il devra être présenté lors de la capture biométrique.",
                "order": 3
            },
            {
                "title": "Capture biométrique : documents à présenter",
                "points": "ATTENTION : après avoir accompli les trois étapes précédentes, présentez-vous au centre de capture biométrique avec les trois éléments suivants : le document PDF de 3 pages intitulé « Demande de E-Passeport », votre preuve de paiement et votre passeport actuel ou sa photocopie.",
                "order": 4
            }
        ]
    },
    {
        "title": "Obtenir son permis de séjour (ikamet)",
        "summary": "La procédure complète pour les nouveaux étudiants de Near East University, de l'inscription à la carte de séjour.",
        "icon": "residence",
        "documents": "",
        "notes": "Conseil important : Ne tardez pas. Commencez la procédure dès votre inscription à l'université pour éviter tout problème avec l'immigration.",
        "order": 2,
        "steps": [
            {
                "title": "Inscription à Near East University",
                "points": "Finalisez votre inscription académique à Near East University\nDéposez tous vos documents au Bureau International\nObtenez votre statut étudiant officiel\nIMPORTANT : Sans inscription universitaire valide, aucune demande de permis n'est possible.",
                "order": 1
            },
            {
                "title": "Période accordée par l'immigration",
                "points": "Le service de l'immigration accorde entre 30 et 90 jours aux nouveaux étudiants\nEn général : 60 à 90 jours\nCertains reçoivent 30 jours, d'autres 60 ou 90, cela dépend du cas\nIMPORTANT : Durant cette période, vous devez absolument initier et finaliser la procédure de permis de séjour.",
                "order": 2
            },
            {
                "title": "Demande en ligne de permis de séjour",
                "points": "Cliquez sur le lien officiel du permis de séjour : https://permissions.gov.ct.tr/login\nChoisissez Sign Up\nRemplissez toutes les informations demandées (passeport, adresse, université, etc.)\nCréez votre compte et connectez-vous\nUne fois connecté : sélectionnez “Student Residence Permit” (Permis de séjour étudiant).\nÀ cette étape, votre demande sera d'environ 40 %.",
                "order": 3
            },
            {
                "title": "Paiement des examens médicaux",
                "points": "Vous devez payer les frais des examens médicaux\nLe montant varie selon le service de l'immigration\nAprès paiement : le système indique l'hôpital où passer les examens\nEn général, c'est l'hôpital de Near East University",
                "order": 4
            },
            {
                "title": "Examens médicaux obligatoires",
                "points": "À l'hôpital, vous devez obligatoirement passer deux examens : le bilan sanguin et la radiographie\nIMPORTANT : Si vous ne faites qu'un seul examen, vos résultats ne seront pas validés. Les deux sont obligatoires.",
                "order": 5
            },
            {
                "title": "Attente des résultats médicaux",
                "points": "Après les examens, vous devez attendre\nUne fois les résultats disponibles et validés : votre dossier passe de 40 % à 60 %",
                "order": 6
            },
            {
                "title": "Paiement de la taxe du permis de séjour",
                "points": "Vous devez ensuite payer la taxe finale du permis\nLe montant varie à nouveau selon le service de l'immigration\nAprès paiement de cette taxe : votre dossier passe automatiquement à 100 % et votre demande de permis est complète",
                "order": 7
            },
            {
                "title": "En cas de problèmes (60 %, 80 %, blocage…)",
                "points": "Il peut arriver que : le dossier reste à 60 % ou 80 % ou que le système soit bloqué ou qu'un document manque ou ne soit pas validé\nDans ce cas : rendez-vous directement au Bureau International de Near East University\nIls vérifieront votre dossier et vous expliqueront exactement ce qui manque ou corrigera le problème",
                "order": 8
            },
            {
                "title": "RÉSUMÉ RAPIDE DES POURCENTAGES",
                "points": "40 % : Demande en ligne complétée\n60 % : Examens médicaux effectués et validés\n100 % : Taxe du permis payée → dossier complété",
                "order": 9
            }
        ]
    },
    {
        "title": "Activer sa carte Adakart étudiante",
        "summary": "L'application des bus de Chypre du Nord : créer son compte, vérifier son statut étudiant et utiliser son QR code.",
        "icon": "card",
        "documents": "",
        "notes": "",
        "order": 3,
        "steps": [
            {
                "title": "Télécharger l'application",
                "points": "Rendez-vous sur Play Store ou App Store.\nRecherchez Adakart et installez l'application.",
                "order": 1
            },
            {
                "title": "Créer un compte Adakart standard",
                "points": "Ouvrez l'application.\nCliquez sur “Agree and Start”.\nLisez les instructions ou cliquez sur “Skip”.\nSaisissez un numéro de téléphone ou une adresse e-mail.\nRecevez le code de vérification à 4 chiffres (SMS ou e-mail).\nSaisissez le code reçu.\nCréez un code PIN.",
                "order": 2
            },
            {
                "title": "Vérification du statut étudiant",
                "points": "Rendez-vous dans le Menu.\nCliquez sur “Verify Student Registration”.\nSélectionnez Near East University.\nSaisissez le numéro étudiant.\nConfirmez.\nChoisissez le mode de réception du code (e-mail ou téléphone).\nSaisissez le code à 6 chiffres reçu.",
                "order": 3
            },
            {
                "title": "Activation de la carte Adakart étudiante",
                "points": "Après confirmation, la carte Adakart étudiante est automatiquement activée.",
                "order": 4
            },
            {
                "title": "Utilisation de l'application",
                "points": "Pour afficher le QR Code, cliquez sur le bouton central.\nPour consulter les itinéraires et positions des bus, cliquez sur “Routes”.",
                "order": 5
            },
            {
                "title": "Problèmes possibles",
                "points": "Si l'inscription échoue :\nvérifiez le numéro étudiant,\nou rendez-vous au Bureau International si le système universitaire est verrouillé.",
                "order": 6
            }
        ]
    }
]

LINES = [
    {
        "name": "Nicosie (Lefkoşa)",
        "area": "Nicosie",
        "kind": "circular",
        "stops": "NEU Campus Main Station (8th Dormitory)\nNear East Bank\nHonda Stop\nÇangar Stop\nKaymaklı Old Cemetery Stop\nTerminal Stop\nGirne Kapısı Stop\nKumsal Park Stop\nMinistry of Health Stop\nTepehome Stop\nLefkoşa Hospital\nFuar Stop\nNEU Faculty of Law Stop\nNEU Campus Main Station",
        "weekday": "06:45, 07:15, 08:15, 09:15, 10:15, 11:15, 12:15, 13:15, 14:15, 15:15, 16:15, 17:15, 18:15, 19:15",
        "saturday": "06:45, 07:15, 08:15, 10:15, 12:15, 14:15, 17:15, 18:15, 19:15, 20:15, 22:15",
        "sunday": "10:00, 12:00, 14:00, 16:00, 18:00",
        "city_to_campus": "",
        "order": 1
    },
    {
        "name": "Kızılbaş",
        "area": "Nicosie",
        "kind": "circular",
        "stops": "NEU Campus Main Station\nNear East Bank\nHamitköy Primary School\nAydem Market\nCadde Mutfak\nAyşe Muhtar\nAtatürk Teachers Academy\nMunicipality Market\nCampaign Market\nDomuzcular Burnu\nDevpa\nNEU Faculty of Law Stop\nNEU Campus Main Station",
        "weekday": "07:15, 08:15, 09:15, 10:15, 11:15, 12:15, 13:15, 14:15, 15:15, 16:15, 17:15, 18:15, 19:15",
        "saturday": "07:15, 08:15, 10:15, 12:15, 14:15, 17:15, 18:15",
        "sunday": "",
        "city_to_campus": "",
        "order": 2
    },
    {
        "name": "Lefkoşa – Gönyeli",
        "area": "Gönyeli",
        "kind": "circular",
        "stops": "NEU Campus Main Station\nNear East Bank\nGönyeli Stadium Front\nLivera\nYalçın Park\nAsker\nBüyük Kiler\nDeniz Stationery\nLittle Kiler\nNEU Faculty of Law Stop\nNEU Campus Main Station",
        "weekday": "06:45, 07:15, 08:15, 09:15, 10:15, 11:15, 12:15, 13:15, 14:15, 15:15, 16:15, 17:15, 18:15, 19:15",
        "saturday": "07:15, 08:15, 10:15, 12:15, 14:15, 17:15, 18:15, 19:15, 20:15, 22:15",
        "sunday": "10:00, 12:00, 14:00, 16:00, 18:00",
        "city_to_campus": "",
        "order": 3
    },
    {
        "name": "Lefkoşa – Yenikent / Gönyeli",
        "area": "Yenikent",
        "kind": "circular",
        "stops": "NEU Campus Main Station\nNear East Bank\nOverpass Stop\nArda Market\nSarı Taşlar\nİr-Mar Market\nTalihsiz Market\nErsoy Apartments\nNEU Faculty of Law Stop\nNEU Campus Main Station",
        "weekday": "07:15, 08:15, 09:15, 10:15, 11:15, 12:15, 13:15, 14:15, 15:15, 16:15, 17:15, 18:15, 19:15, 20:15, 22:15",
        "saturday": "07:15, 08:15, 10:15, 12:15, 14:15, 17:15, 18:15, 19:15, 20:15, 22:15",
        "sunday": "10:00, 12:00, 14:00, 16:00, 18:00",
        "city_to_campus": "",
        "order": 4
    },
    {
        "name": "Lefkoşa – Yenikent",
        "area": "Yenikent",
        "kind": "circular",
        "stops": "NEU Campus Main Station\nNear East Bank\nDemir Market\nYeniyüzyıl School\nMetehan Roundabout\nBelça\nLittle Kiler\nArçelik\nGönyeli Municipality\nSkylap\nNEU Faculty of Law Stop\nNEU Campus Main Station",
        "weekday": "07:15, 08:15, 09:15, 10:15, 11:15, 12:15, 13:15, 14:15, 15:15, 16:15, 17:15, 18:15, 19:15, 20:15, 22:15",
        "saturday": "07:15, 08:15, 10:15, 12:15, 14:15, 17:15, 18:15",
        "sunday": "10:00, 12:00, 14:00, 16:00, 18:00",
        "city_to_campus": "",
        "order": 5
    },
    {
        "name": "Kyrenia (Girne)",
        "area": "Kyrenia",
        "kind": "city",
        "stops": "NEU Campus Main Station\nYılsay Lastikçi / Boğaz\nGirne Oto Galeri\nGöçmen Börekçi\nDr. Suat Günsel University of Kyrenia\nGrand Pasha Hotel\nKar Market\nBarış Parkı",
        "weekday": "07:00, 08:00, 10:00, 13:30, 15:30, 18:00",
        "saturday": "",
        "sunday": "",
        "city_to_campus": "07:30, 11:00, 13:00, 14:30, 17:00, 19:00",
        "order": 6
    },
    {
        "name": "Güzelyurt",
        "area": "Güzelyurt",
        "kind": "city",
        "stops": "NEU Campus Main Station\nGüzelyurt Terminal",
        "weekday": "08:00, 14:00, 18:00",
        "saturday": "",
        "sunday": "",
        "city_to_campus": "07:00",
        "order": 7
    },
    {
        "name": "Famagusta (Gazimağusa)",
        "area": "Famagusta",
        "kind": "city",
        "stops": "NEU Campus Main Station\nFamagusta Terminal",
        "weekday": "14:00, 18:00",
        "saturday": "",
        "sunday": "",
        "city_to_campus": "07:00, 11:00",
        "order": 8
    }
]


def add(apps, schema_editor):
    Service, ServiceStep, ShuttleLine = (apps.get_model('content', name) for name in ('Service', 'ServiceStep', 'ShuttleLine'))
    if Service.objects.exists() or ShuttleLine.objects.exists():
        return
    for guide in GUIDES:
        steps = guide.pop('steps')
        service = Service.objects.create(**guide)
        ServiceStep.objects.bulk_create(ServiceStep(service=service, **step) for step in steps)
        guide['steps'] = steps
    ShuttleLine.objects.bulk_create(ShuttleLine(**line) for line in LINES)


class Migration(migrations.Migration):
    dependencies = [('content', '0007_services_and_shuttles')]
    operations = [migrations.RunPython(add, migrations.RunPython.noop)]
