"""The faculties and departments that used to be written in the page, without the example deans and addresses."""
from django.db import migrations

FACULTIES = [
    {
        "name": "Ataturk Faculty of Education",
        "area": "social",
        "icon": "education",
        "description": "Dédié à la formation des futurs éducateurs et au progrès de la recherche pédagogique.",
        "order": 1,
        "departments": [
            {
                "name": "Department for Teaching the Mentally Disadvantaged",
                "description": "Se concentre sur les approches pédagogiques et les stratégies inclusives pour enseigner aux élèves présentant des handicaps mentaux, assurant leur intégration et leur apprentissage efficaces dans le système éducatif.",
                "order": 1
            },
            {
                "name": "Department of Geography Teaching",
                "description": "Prépare les éducateurs à enseigner les concepts géographiques, la sensibilisation à l'environnement et la citoyenneté mondiale, en utilisant des méthodes pédagogiques modernes et des études de terrain.",
                "order": 2
            },
            {
                "name": "Department of Science Teaching",
                "description": "Forme les futurs enseignants de sciences dans diverses disciplines (biologie, chimie, physique), en mettant l'accent sur l'apprentissage pratique, la démarche scientifique et la pensée critique.",
                "order": 3
            },
            {
                "name": "Department of English Language Teaching",
                "description": "Développe des enseignants de langue anglaise hautement qualifiés, maîtrisant des méthodologies innovantes pour l'acquisition des langues, la linguistique et les études culturelles.",
                "order": 4
            },
            {
                "name": "Department of Music Education",
                "description": "Forme des éducateurs musicaux experts en théorie musicale, interprétation, histoire et pédagogie, prêts à inspirer les élèves dans divers environnements musicaux.",
                "order": 5
            },
            {
                "name": "Department of Pre-School Teaching",
                "description": "Se concentre sur le développement complet des jeunes enfants (0-6 ans), en équipant les enseignants de compétences en éducation de la petite enfance, psychologie de l'enfant et apprentissage créatif.",
                "order": 6
            },
            {
                "name": "Department of Teaching Art",
                "description": "Forme des enseignants d'art pour favoriser la créativité, l'expression artistique et l'appréciation chez les élèves à travers diverses formes artistiques et contextes historiques.",
                "order": 7
            },
            {
                "name": "Department of Classroom Teaching",
                "description": "Prépare les enseignants du primaire à un enseignement pluridisciplinaire, à la gestion de classe et à des approches pédagogiques centrées sur l'enfant.",
                "order": 8
            },
            {
                "name": "Department of Social Sciences",
                "description": "Forme des éducateurs à enseigner les sciences sociales, la sociologie, les sciences politiques et l'anthropologie, en favorisant la compréhension critique des structures sociétales et des enjeux mondiaux.",
                "order": 9
            },
            {
                "name": "Department of History Teaching",
                "description": "Se concentre sur la préparation des enseignants d'histoire à engager les élèves avec les événements historiques, l'analyse critique et la compréhension de la pertinence du passé pour le présent.",
                "order": 10
            },
            {
                "name": "Department of Technology Design Teaching",
                "description": "Équipe les enseignants d'une expertise en pensée design, intégration technologique et culture numérique, les préparant à guider les élèves dans un monde technologique en évolution rapide.",
                "order": 11
            },
            {
                "name": "Department of Turkish Language Teaching",
                "description": "Forme des enseignants de langue et littérature turques, en se concentrant sur les compétences linguistiques, l'analyse littéraire et la communication efficace en turc.",
                "order": 12
            },
            {
                "name": "Department of Gifted Education",
                "description": "Se spécialise dans la préparation des éducateurs à identifier, encourager et challenger les élèves surdoués et talentueux, en développant des programmes d'apprentissage individualisés.",
                "order": 13
            },
            {
                "name": "Department of Adult Education Teaching",
                "description": "Se concentre sur les théories et pratiques de l'apprentissage adulte, préparant les éducateurs à concevoir et dispenser des programmes efficaces pour l'apprentissage tout au long de la vie et le développement professionnel.",
                "order": 14
            },
            {
                "name": "Department of Computer Education and Educational Technologies",
                "description": "Combine l'informatique avec la pédagogie éducative, formant des enseignants à intégrer la technologie dans les environnements d'apprentissage et à développer des ressources éducatives numériques.",
                "order": 15
            },
            {
                "name": "Department of Mathematics Teaching for Elementary Schools",
                "description": "Prépare les enseignants de mathématiques du primaire, en se concentrant sur les concepts mathématiques fondamentaux, la résolution de problèmes et des stratégies d'enseignement engageantes pour les jeunes apprenants.",
                "order": 16
            },
            {
                "name": "Department of Mathematics Teaching for Secondary Schools",
                "description": "Forme les enseignants de mathématiques du secondaire, en se spécialisant dans les théories mathématiques avancées, le développement de programmes et des méthodes favorisant la pensée analytique.",
                "order": 17
            },
            {
                "name": "Department of Psychological Counselling and Guidance",
                "description": "Forme des conseillers pour fournir un soutien psychologique, une orientation et des conseils de carrière aux élèves, répondant à leurs besoins académiques, sociaux et émotionnels.",
                "order": 18
            },
            {
                "name": "Department of Turkish Language & Literature Teaching",
                "description": "Prépare des enseignants spécialisés en langue et littérature turques, en mettant l'accent sur l'analyse littéraire, l'écriture créative et les études linguistiques avancées.",
                "order": 19
            }
        ]
    },
    {
        "name": "Faculty of Dentistry",
        "area": "health",
        "icon": "dentistry",
        "description": "Fournit une éducation et une formation complètes en santé bucco-dentaire et en soins dentaires.",
        "order": 2,
        "departments": [
            {
                "name": "Department of Dentistry",
                "description": "Se concentre sur l'étude et la pratique complètes de la santé bucco-dentaire, y compris le diagnostic, le traitement et la prévention des maladies de la cavité buccale.",
                "order": 1
            }
        ]
    },
    {
        "name": "Faculty of Pharmacy",
        "area": "health",
        "icon": "pharmacy",
        "description": "Forme les futurs pharmaciens et contribue à la science pharmaceutique et aux soins de santé.",
        "order": 3,
        "departments": [
            {
                "name": "Department of Pharmaceutical Basic Sciences",
                "description": "Se concentre sur les principes scientifiques fondamentaux qui sous-tendent l'action pharmaceutique et la découverte de médicaments.",
                "order": 1
            },
            {
                "name": "Department of Pharmaceutical Sciences",
                "description": "Explore les sujets avancés du développement de médicaments, de la pharmacologie, de la toxicologie et de l'analyse pharmaceutique.",
                "order": 2
            },
            {
                "name": "Department of Pharmaceutical Technology",
                "description": "Traite de la formulation, de la fabrication et du contrôle qualité des formes pharmaceutiques et des systèmes d'administration de médicaments.",
                "order": 3
            }
        ]
    },
    {
        "name": "Faculty of Arts and Sciences",
        "area": "social",
        "icon": "science",
        "description": "Offre une diversité de programmes en sciences humaines, sciences sociales et sciences naturelles.",
        "order": 4,
        "departments": [
            {
                "name": "Department of English Language and Literature",
                "description": "Explore la langue anglaise, la linguistique et les œuvres littéraires de diverses périodes et genres.",
                "order": 1
            },
            {
                "name": "Department of Mathematics",
                "description": "Fournit une base solide en mathématiques pures et appliquées, favorisant les compétences analytiques et de résolution de problèmes.",
                "order": 2
            },
            {
                "name": "Department of Molecular Biology and Genetics",
                "description": "Étudie les mécanismes moléculaires de la vie, l'hérédité génétique et les applications biotechnologiques.",
                "order": 3
            },
            {
                "name": "Department of Translation and Interpretation",
                "description": "Forme des professionnels de la médiation linguistique et culturelle, axés sur les techniques de traduction écrite et orale.",
                "order": 4
            },
            {
                "name": "Department of Turkish Language and Literature",
                "description": "Étudie la langue, la littérature, la culture et l'histoire turques, en renforçant les compétences linguistiques et l'analyse littéraire.",
                "order": 5
            },
            {
                "name": "Department of Psychology",
                "description": "Examine le comportement humain, la cognition, les émotions et le développement à travers la recherche scientifique et l'application clinique.",
                "order": 6
            },
            {
                "name": "Department of Geography",
                "description": "Explore les paysages, les environnements et les sociétés humaines de la Terre, en mettant l'accent sur l'analyse spatiale et les problématiques environnementales.",
                "order": 7
            },
            {
                "name": "Department of Physics",
                "description": "Étudie les lois fondamentales de la nature, la matière et l'énergie, couvrant les théories de la physique classique et moderne.",
                "order": 8
            }
        ]
    },
    {
        "name": "Faculty of Fine Arts and Design",
        "area": "arts",
        "icon": "art",
        "description": "Cultive la créativité et l'innovation dans diverses disciplines artistiques et de design.",
        "order": 5,
        "departments": [
            {
                "name": "Department of Graphic Design",
                "description": "Se concentre sur la communication visuelle, les principes de design graphique et les médias numériques.",
                "order": 1
            },
            {
                "name": "Department of Plastic Arts (Painting, Sculpture, Ceramics, Printmaking)",
                "description": "Explore divers arts plastiques, notamment la peinture, la sculpture, la céramique et la gravure.",
                "order": 2
            },
            {
                "name": "Art and Design Master's Programme (M.A.)",
                "description": "Études avancées en art et design menant à un Master of Arts.",
                "order": 3
            },
            {
                "name": "Art and Design Doctoral Programme (Ph.D.)",
                "description": "Programme doctoral pour une recherche approfondie et des contributions savantes en art et design.",
                "order": 4
            },
            {
                "name": "Proficiency in Art Programme",
                "description": "Programme de compétence artistique, axé sur la pratique artistique avancée et les connaissances théoriques.",
                "order": 5
            }
        ]
    },
    {
        "name": "Faculty of Nursing",
        "area": "health",
        "icon": "health",
        "description": "Prépare des professionnels infirmiers compétents et compatissants pour répondre aux exigences des soins de santé.",
        "order": 6,
        "departments": [
            {
                "name": "Department of Nursing",
                "description": "Fournit une éducation complète et une formation clinique pour préparer des professionnels infirmiers hautement qualifiés et compatissants.",
                "order": 1
            }
        ]
    },
    {
        "name": "Faculty of Law",
        "area": "humanities",
        "icon": "law",
        "description": "Forme les esprits juridiques et contribue à la justice et à la recherche juridique.",
        "order": 7,
        "departments": [
            {
                "name": "Law - Bachelor's Degree",
                "description": "Programme de licence complet couvrant les principes, théories et pratiques juridiques fondamentaux.",
                "order": 1
            },
            {
                "name": "International Law - Bachelor's Degree",
                "description": "Programme de licence axé sur le cadre juridique régissant les relations internationales, les traités et les questions juridiques mondiales.",
                "order": 2
            }
        ]
    },
    {
        "name": "Faculty of Economics and Administrative Sciences",
        "area": "business",
        "icon": "business",
        "description": "Développe des leaders en économie, commerce et administration publique.",
        "order": 8,
        "departments": [
            {
                "name": "Department of Banking and Accounting",
                "description": "Fournit une éducation en opérations bancaires, comptabilité financière, audit et gestion financière.",
                "order": 1
            },
            {
                "name": "Department of Banking and Finance",
                "description": "Se concentre sur les marchés financiers, les institutions, les investissements et la finance d'entreprise.",
                "order": 2
            },
            {
                "name": "Department of Business Administration",
                "description": "Offre un programme complet en gestion, marketing, finance et ressources humaines pour les futurs leaders d'entreprise.",
                "order": 3
            },
            {
                "name": "Department of Computer Information Systems",
                "description": "Combine l'informatique avec les applications commerciales, en se concentrant sur la gestion des données, l'analyse des systèmes et le développement de logiciels.",
                "order": 4
            },
            {
                "name": "Department of Economics",
                "description": "Examine les théories, politiques et systèmes économiques, préparant les étudiants à des carrières en analyse et recherche économiques.",
                "order": 5
            },
            {
                "name": "Department of European Union Relations",
                "description": "Étudie les dynamiques politiques, économiques et sociales de l'Union européenne, y compris ses politiques et ses relations internationales.",
                "order": 6
            },
            {
                "name": "Department of Human Resource Management",
                "description": "Se concentre sur l'acquisition de talents, le développement des employés, la rémunération et les relations de travail au sein des organisations.",
                "order": 7
            },
            {
                "name": "Department of Insurance and Actuarial Sciences",
                "description": "Fournit des connaissances spécialisées en gestion des risques, principes d'assurance et science actuarielle pour des carrières dans le secteur de l'assurance.",
                "order": 8
            },
            {
                "name": "Department of International Business",
                "description": "Explore les stratégies commerciales mondiales, le commerce international, l'investissement direct étranger et la gestion interculturelle.",
                "order": 9
            },
            {
                "name": "Department of International Relations",
                "description": "Analyse la politique mondiale, la politique étrangère, les organisations internationales et les pratiques diplomatiques.",
                "order": 10
            },
            {
                "name": "Department of Management Information Systems",
                "description": "Intègre les connaissances commerciales aux technologies de l'information pour concevoir, mettre en œuvre et gérer des systèmes d'information efficaces.",
                "order": 11
            },
            {
                "name": "Department of Marketing",
                "description": "Se concentre sur l'étude de marché, le comportement du consommateur, le développement de produits, les stratégies de prix et la promotion.",
                "order": 12
            },
            {
                "name": "Department of Political Science",
                "description": "Examine les systèmes politiques, les idéologies, les politiques publiques et le comportement politique aux niveaux local, national et international.",
                "order": 13
            },
            {
                "name": "Department of Public Administration",
                "description": "Prépare les étudiants à des carrières dans le service public, en se concentrant sur la politique publique, la gouvernance et la gestion des organisations publiques.",
                "order": 14
            }
        ]
    },
    {
        "name": "Faculty of Civil and Environmental Engineering",
        "area": "technology",
        "icon": "environment",
        "description": "Se concentre sur les infrastructures durables et la protection de l'environnement.",
        "order": 9,
        "departments": [
            {
                "name": "Civil Engineering Department",
                "description": "Offre une éducation complète en génie des structures, géotechnique, ressources en eau et transports.",
                "order": 1
            },
            {
                "name": "Department of Environmental Engineering",
                "description": "Se concentre sur la protection de l'environnement, le contrôle de la pollution, la gestion des déchets et le développement durable des ressources.",
                "order": 2
            },
            {
                "name": "Construction Technology (2 years)",
                "description": "Fournit des compétences pratiques et des connaissances théoriques sur les méthodes de construction, les matériaux et la gestion de projets.",
                "order": 3
            },
            {
                "name": "Construction and Technical Drawing Technologies High Technician Program (3 years)",
                "description": "Programme avancé couvrant les techniques de construction, le dessin technique, la CAO et la supervision de projets.",
                "order": 4
            },
            {
                "name": "Traffic and Transportation Engineering",
                "description": "Se spécialise dans la planification, la conception, l'exploitation et la gestion des systèmes de transport pour assurer un déplacement efficace et sûr des personnes et des marchandises.",
                "order": 5
            }
        ]
    },
    {
        "name": "Faculty of Theology",
        "area": "social",
        "icon": "theology",
        "description": "Explore les études religieuses, l'éthique et le dialogue interreligieux.",
        "order": 10,
        "departments": [
            {
                "name": "Theology (with teacher training)",
                "description": "Offre un programme complet d'études théologiques, y compris la formation des enseignants pour l'éducation religieuse.",
                "order": 1
            },
            {
                "name": "Post-Preparatory Academic Curriculum",
                "description": "Programme avancé pour les étudiants ayant terminé leurs études théologiques préparatoires, axé sur la recherche académique approfondie et la spécialisation.",
                "order": 2
            }
        ]
    },
    {
        "name": "Faculty of Communication",
        "area": "arts",
        "icon": "media",
        "description": "Forme des professionnels des médias, du journalisme, des relations publiques et de la communication numérique.",
        "order": 11,
        "departments": [
            {
                "name": "Department of Cartoon and Animation",
                "description": "Se concentre sur les aspects créatifs et techniques du dessin animé et de l'animation, y compris la conception de personnages, la narration et les techniques d'animation numérique.",
                "order": 1
            },
            {
                "name": "Department of Filmmaking and Broadcasting",
                "description": "Couvre toutes les étapes de la production cinématographique et télévisuelle, de l'écriture du scénario et de la réalisation à la post-production et à la diffusion.",
                "order": 2
            },
            {
                "name": "Department of Journalism",
                "description": "Forme les étudiants à la collecte d'informations, au reportage, à la rédaction et aux pratiques éthiques sur diverses plateformes médiatiques.",
                "order": 3
            },
            {
                "name": "Department of Visual Communication Design",
                "description": "Met l'accent sur le design graphique, la typographie, l'image de marque et le développement multimédia pour une communication visuelle efficace.",
                "order": 4
            },
            {
                "name": "Department of Radio, Television and Cinema",
                "description": "Explore les théories et pratiques de la radio, de la télévision et du cinéma, y compris la production, la critique et l'analyse de l'industrie.",
                "order": 5
            },
            {
                "name": "Department of Public Relations and Publicity",
                "description": "Se concentre sur la communication stratégique, la gestion de la réputation, les relations avec les médias et le développement de campagnes pour les organisations.",
                "order": 6
            }
        ]
    },
    {
        "name": "Faculty of Architecture",
        "area": "technology",
        "icon": "architecture",
        "description": "Conçoit des environnements bâtis innovants et durables.",
        "order": 12,
        "departments": [
            {
                "name": "Department of Architecture (English)",
                "description": "Offre un programme international axé sur la conception architecturale, l'histoire, la théorie et la technologie.",
                "order": 1
            },
            {
                "name": "Department of Interior Architecture",
                "description": "Se spécialise dans la conception d'espaces intérieurs, en tenant compte de la fonctionnalité, de l'esthétique et de l'expérience utilisateur.",
                "order": 2
            },
            {
                "name": "Department of Architecture (Turkish)",
                "description": "Fournit une éducation complète en architecture avec un programme enseigné en turc.",
                "order": 3
            },
            {
                "name": "Department of Interior Architecture (Turkish)",
                "description": "Se concentre sur les principes et pratiques de design d'intérieur, avec un enseignement en turc.",
                "order": 4
            },
            {
                "name": "Department of Interior Architecture (English)",
                "description": "Un programme en anglais dédié aux aspects créatifs et techniques de la conception d'espaces intérieurs.",
                "order": 5
            }
        ]
    },
    {
        "name": "Faculty of Engineering",
        "area": "technology",
        "icon": "engineering",
        "description": "Fait progresser les connaissances et la pratique dans diverses disciplines d'ingénierie.",
        "order": 13,
        "departments": [
            {
                "name": "Department of Industrial Engineering",
                "description": "Optimise les processus, systèmes et organisations complexes pour améliorer l'efficacité et la productivité.",
                "order": 1
            },
            {
                "name": "Department of Mechanical Engineering",
                "description": "Se concentre sur la conception, l'analyse, la fabrication et la maintenance des systèmes mécaniques.",
                "order": 2
            },
            {
                "name": "Department of Biomedical Engineering",
                "description": "Applique les principes d'ingénierie à la médecine et à la biologie pour des solutions de santé, y compris les dispositifs médicaux et les outils de diagnostic.",
                "order": 3
            },
            {
                "name": "Department of Automotive Engineering",
                "description": "Se spécialise dans la conception, le développement, la fabrication et les tests des automobiles et de leurs composants.",
                "order": 4
            },
            {
                "name": "Department of Bioengineering",
                "description": "Intègre les sciences biologiques et d'ingénierie pour développer des solutions innovantes en santé, agriculture et protection de l'environnement.",
                "order": 5
            },
            {
                "name": "Department of Mechatronics Engineering",
                "description": "Combine le génie mécanique, l'électronique, le génie informatique et le génie de contrôle pour concevoir et faire fonctionner des systèmes intelligents.",
                "order": 6
            },
            {
                "name": "Department of Electrical and Electronic Engineering",
                "description": "Couvre l'étude et l'application de l'électricité, de l'électronique et de l'électromagnétisme pour divers systèmes et dispositifs.",
                "order": 7
            },
            {
                "name": "Department of Materials Science and Nanotechnology Engineering",
                "description": "Se concentre sur la découverte, la conception et l'application de nouveaux matériaux, y compris les structures nanométriques, pour des technologies avancées.",
                "order": 8
            },
            {
                "name": "Department of Petroleum and Natural Gas Engineering",
                "description": "Traite de l'exploration, de l'extraction et de la production des ressources pétrolières et gazières, en mettant l'accent sur le génie des réservoirs et les pratiques durables.",
                "order": 9
            }
        ]
    },
    {
        "name": "Faculty of Health Sciences",
        "area": "health",
        "icon": "health",
        "description": "Promeut la santé et le bien-être à travers l'éducation et la recherche dans divers domaines de la santé.",
        "order": 14,
        "departments": [
            {
                "name": "Department of Audiology",
                "description": "Se concentre sur la science de l'audition, de l'équilibre et des troubles associés, y compris le diagnostic et la rééducation.",
                "order": 1
            },
            {
                "name": "Department of Nutrition and Dietetics",
                "description": "Fournit une expertise en science alimentaire, nutrition humaine et diététique pour la promotion de la santé et la gestion des maladies.",
                "order": 2
            },
            {
                "name": "Department of Physiotherapy and Rehabilitation",
                "description": "Dédié à la restauration du mouvement et de la fonction chez les personnes touchées par une blessure, une maladie ou un handicap, grâce à la physiothérapie et aux techniques de rééducation.",
                "order": 3
            }
        ]
    },
    {
        "name": "Faculty of Sports Sciences",
        "area": "social",
        "icon": "sport",
        "description": "Explore la science du sport, de l'exercice et de l'éducation physique.",
        "order": 15,
        "departments": [
            {
                "name": "Coaching Education",
                "description": "Se concentre sur les aspects théoriques et pratiques de l'entraînement sportif, développant des compétences en développement des athlètes, méthodologies d'entraînement et gestion d'équipe.",
                "order": 1
            },
            {
                "name": "Physical Education and Sport Teaching",
                "description": "Prépare les éducateurs à enseigner l'éducation physique et le sport dans les écoles et autres environnements éducatifs, en mettant l'accent sur les compétences pédagogiques et le développement de programmes.",
                "order": 2
            },
            {
                "name": "Recreation",
                "description": "Explore la planification, l'organisation et la gestion d'activités et de programmes récréatifs pour diverses populations, favorisant des modes de vie sains et actifs.",
                "order": 3
            },
            {
                "name": "Sports Management",
                "description": "Fournit des compétences commerciales et de gestion adaptées à l'industrie du sport, y compris le marketing, la finance, la gestion d'événements et les opérations d'installations.",
                "order": 4
            }
        ]
    },
    {
        "name": "Faculty of Medicine",
        "area": "health",
        "icon": "medicine",
        "description": "Forme les futurs médecins et contribue à la recherche médicale et aux soins des patients.",
        "order": 16,
        "departments": [
            {
                "name": "Department of Medicine",
                "description": "Formation médicale complète couvrant diverses spécialités, la pratique clinique et la recherche en santé humaine.",
                "order": 1
            }
        ]
    },
    {
        "name": "Faculty of Tourism",
        "area": "business",
        "icon": "tourism",
        "description": "Prépare des professionnels pour l'industrie touristique dynamique et mondiale.",
        "order": 17,
        "departments": [
            {
                "name": "Tourism and Hotel Management Two Years Program",
                "description": "Un programme complet de deux ans axé sur les compétences opérationnelles et de gestion dans les secteurs du tourisme et de l'hôtellerie.",
                "order": 1
            },
            {
                "name": "Tourism and Hotel Management Undergraduate Programme",
                "description": "Un programme de licence complet couvrant tous les aspects de la gestion touristique et hôtelière, préparant les étudiants à des rôles de leadership dans l'industrie.",
                "order": 2
            },
            {
                "name": "Postgraduate Study (MSc) on Tourism Management",
                "description": "Un programme de niveau master conçu pour une étude avancée en gestion touristique, axé sur la recherche, la planification stratégique et le développement du tourisme durable.",
                "order": 3
            }
        ]
    },
    {
        "name": "Faculty of Veterinary Medicine",
        "area": "health",
        "icon": "medicine",
        "description": "Forme des vétérinaires et fait progresser la santé et le bien-être des animaux.",
        "order": 18,
        "departments": [
            {
                "name": "Basic Veterinary Sciences",
                "description": "Couvre les sciences fondamentales essentielles à la médecine vétérinaire, y compris l'anatomie, la physiologie, la biochimie et la génétique des animaux.",
                "order": 1
            },
            {
                "name": "Department of Preclinical Sciences",
                "description": "Se concentre sur l'étude de la pharmacologie vétérinaire, de la toxicologie, de la pathologie et de la microbiologie, fournissant les connaissances de base pour la pratique clinique.",
                "order": 2
            },
            {
                "name": "Department of Clinical Sciences",
                "description": "Implique le diagnostic, le traitement et la prévention des maladies chez diverses espèces animales grâce à une formation clinique pratique et des techniques médicales avancées.",
                "order": 3
            },
            {
                "name": "Department of Zootechnics and Animal Nutrition",
                "description": "Étudie l'élevage, la génétique et les pratiques nutritionnelles optimales pour le bétail et les animaux de compagnie afin d'améliorer la santé et la productivité.",
                "order": 4
            },
            {
                "name": "Department of Food Hygiene and Technology",
                "description": "Assure la sécurité et la qualité des produits alimentaires d'origine animale, couvrant la transformation des aliments, les normes d'hygiène et les réglementations de santé publique.",
                "order": 5
            }
        ]
    },
    {
        "name": "Faculty of Artificial Intelligence and Informatics",
        "area": "technology",
        "icon": "computer",
        "description": "Pionnier de la recherche et de l'éducation en intelligence artificielle et technologies de l'information.",
        "order": 19,
        "departments": [
            {
                "name": "Department of Software Engineering",
                "description": "Se concentre sur l'approche systématique de la conception, du développement, du déploiement et de la maintenance des systèmes logiciels.",
                "order": 1
            },
            {
                "name": "Department of Computer Information Systems",
                "description": "Combine les connaissances commerciales aux technologies de l'information pour concevoir, mettre en œuvre et gérer des systèmes d'information efficaces.",
                "order": 2
            },
            {
                "name": "Department of Artificial Intelligence Engineering",
                "description": "Se spécialise dans le développement et l'application de systèmes intelligents, d'apprentissage automatique et de science des données pour divers problèmes d'ingénierie.",
                "order": 3
            },
            {
                "name": "Department of Information Systems Engineering",
                "description": "Intègre les principes d'ingénierie aux technologies de l'information pour concevoir et gérer des systèmes d'information complexes.",
                "order": 4
            },
            {
                "name": "Department of Computer Engineering",
                "description": "Couvre la conception, la construction et l'exploitation de systèmes informatiques, y compris le développement matériel et logiciel.",
                "order": 5
            },
            {
                "name": "Department of Data Analytics Engineering",
                "description": "Se concentre sur la collecte, le traitement et l'analyse de grands ensembles de données pour extraire des informations et soutenir la prise de décision fondée sur les données.",
                "order": 6
            },
            {
                "name": "Department of Cybersecurity Engineering",
                "description": "Se spécialise dans la protection des systèmes informatiques, des réseaux et des données contre les menaces cybernétiques, en se concentrant sur la conception de la sécurité, l'analyse et la réponse aux incidents.",
                "order": 7
            },
            {
                "name": "Department of Management Information Systems",
                "description": "Combine les connaissances commerciales aux technologies de l'information pour concevoir, mettre en œuvre et gérer des systèmes d'information efficaces.",
                "order": 8
            }
        ]
    },
    {
        "name": "Faculty of Agriculture",
        "area": "sciences",
        "icon": "agriculture",
        "description": "Fait progresser les pratiques agricoles durables et la sécurité alimentaire.",
        "order": 20,
        "departments": [
            {
                "name": "Food Engineering Turkish Program",
                "description": "Programme complet de génie alimentaire avec un enseignement en turc, couvrant la transformation, la sécurité et le contrôle qualité des aliments.",
                "order": 1
            },
            {
                "name": "Food Engineering English Program",
                "description": "Programme international de génie alimentaire avec un enseignement en anglais, axé sur les défis et solutions de la production alimentaire mondiale.",
                "order": 2
            },
            {
                "name": "Landscape Architecture English Program",
                "description": "Programme en anglais d'architecture du paysage, axé sur la conception et la gestion des espaces extérieurs, la planification environnementale et les pratiques d'aménagement durables.",
                "order": 3
            },
            {
                "name": "Animal Science",
                "description": "Étudie la biologie, l'élevage, la nutrition et la gestion du bétail et des animaux de compagnie pour la production, la santé et le bien-être.",
                "order": 4
            }
        ]
    }
]


def add(apps, schema_editor):
    Faculty, Department = apps.get_model('content', 'Faculty'), apps.get_model('content', 'Department')
    if Faculty.objects.exists():
        return
    for item in FACULTIES:
        departments = item['departments']
        faculty = Faculty.objects.create(**{key: value for key, value in item.items() if key != 'departments'})
        Department.objects.bulk_create(Department(faculty=faculty, **department) for department in departments)


class Migration(migrations.Migration):
    dependencies = [('content', '0010_faculties')]
    operations = [migrations.RunPython(add, migrations.RunPython.noop)]
