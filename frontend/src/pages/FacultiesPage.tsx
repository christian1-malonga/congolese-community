/* eslint-disable react-refresh/only-export-components -- intentional shared UI helpers/entrypoint exports */
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiSearch, HiX, HiMail, HiAcademicCap, HiPhone } from 'react-icons/hi';
import {
  FaFlask, FaCalculator, FaBrain, FaGlobe, FaLaptopCode, FaBalanceScale,
  FaHeart, FaPalette, FaLanguage, FaChartLine, FaUsers, FaMicroscope,
  FaCogs, FaLeaf, FaBook, FaBriefcase, FaMusic, FaBuilding, FaFilm, FaDna
} from 'react-icons/fa';
import { type IconType } from 'react-icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNavigate } from 'react-router-dom'; // Import useNavigate
import { useTranslation } from 'react-i18next';

export const facultyIcons: { [key: string]: IconType } = {  science: FaFlask,
  math: FaCalculator,
  psychology: FaBrain,
  international: FaGlobe,
  computer: FaLaptopCode,
  law: FaBalanceScale,
  health: FaHeart,
  art: FaPalette,
  language: FaLanguage,
  business: FaChartLine,
  social: FaUsers,
  biology: FaMicroscope,
  engineering: FaCogs,
  environment: FaLeaf,
  education: FaBook,
  management: FaBriefcase,
  music: FaMusic,
  architecture: FaBuilding,
  media: FaFilm,
  biotech: FaDna,
};

let departmentIdCounter = 1; // Initialize a counter for department IDs

export const faculties = [
  { id: 1, name: 'Ataturk Faculty of Education', icon: 'education', type: 'social', dean: 'Dr. John Doe', email: 'education@neu.edu', description: 'Dédié à la formation des futurs éducateurs et au progrès de la recherche pédagogique.',
    departments: [
      { id: departmentIdCounter++, name: 'Department for Teaching the Mentally Disadvantaged', description: 'Se concentre sur les approches pédagogiques et les stratégies inclusives pour enseigner aux élèves présentant des handicaps mentaux, assurant leur intégration et leur apprentissage efficaces dans le système éducatif.', head: 'Prof. Ayşe Yılmaz', email: 'disadvantaged.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Geography Teaching', description: 'Prépare les éducateurs à enseigner les concepts géographiques, la sensibilisation à l\'environnement et la citoyenneté mondiale, en utilisant des méthodes pédagogiques modernes et des études de terrain.', head: 'Prof. Can Demir', email: 'geography.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Science Teaching', description: 'Forme les futurs enseignants de sciences dans diverses disciplines (biologie, chimie, physique), en mettant l\'accent sur l\'apprentissage pratique, la démarche scientifique et la pensée critique.', head: 'Prof. Elif Kaya', email: 'science.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of English Language Teaching', description: 'Développe des enseignants de langue anglaise hautement qualifiés, maîtrisant des méthodologies innovantes pour l\'acquisition des langues, la linguistique et les études culturelles.', head: 'Prof. Mehmet Öztürk', email: 'english.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Music Education', description: 'Forme des éducateurs musicaux experts en théorie musicale, interprétation, histoire et pédagogie, prêts à inspirer les élèves dans divers environnements musicaux.', head: 'Prof. Zeynep Arslan', email: 'music.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Pre-School Teaching', description: 'Se concentre sur le développement complet des jeunes enfants (0-6 ans), en équipant les enseignants de compétences en éducation de la petite enfance, psychologie de l\'enfant et apprentissage créatif.', head: 'Prof. Barış Tekin', email: 'preschool.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Teaching Art', description: 'Forme des enseignants d\'art pour favoriser la créativité, l\'expression artistique et l\'appréciation chez les élèves à travers diverses formes artistiques et contextes historiques.', head: 'Prof. Gamze Çelik', email: 'art.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Classroom Teaching', description: 'Prépare les enseignants du primaire à un enseignement pluridisciplinaire, à la gestion de classe et à des approches pédagogiques centrées sur l\'enfant.', head: 'Prof. Hakan Erdem', email: 'classroom.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Social Sciences', description: 'Forme des éducateurs à enseigner les sciences sociales, la sociologie, les sciences politiques et l\'anthropologie, en favorisant la compréhension critique des structures sociétales et des enjeux mondiaux.', head: 'Prof. Işıl Güneş', email: 'socialsciences.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of History Teaching', description: 'Se concentre sur la préparation des enseignants d\'histoire à engager les élèves avec les événements historiques, l\'analyse critique et la compréhension de la pertinence du passé pour le présent.', head: 'Prof. Kemal Doğan', email: 'history.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Technology Design Teaching', description: 'Équipe les enseignants d\'une expertise en pensée design, intégration technologique et culture numérique, les préparant à guider les élèves dans un monde technologique en évolution rapide.', head: 'Prof. Lale Deniz', email: 'techdesign.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Turkish Language Teaching', description: 'Forme des enseignants de langue et littérature turques, en se concentrant sur les compétences linguistiques, l\'analyse littéraire et la communication efficace en turc.', head: 'Prof. Mert Korkmaz', email: 'turkish.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Gifted Education', description: 'Se spécialise dans la préparation des éducateurs à identifier, encourager et challenger les élèves surdoués et talentueux, en développant des programmes d\'apprentissage individualisés.', head: 'Prof. Nihan Yıldız', email: 'gifted.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Adult Education Teaching', description: 'Se concentre sur les théories et pratiques de l\'apprentissage adulte, préparant les éducateurs à concevoir et dispenser des programmes efficaces pour l\'apprentissage tout au long de la vie et le développement professionnel.', head: 'Prof. Oğuzhan Kaplan', email: 'adult.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Computer Education and Educational Technologies', description: 'Combine l\'informatique avec la pédagogie éducative, formant des enseignants à intégrer la technologie dans les environnements d\'apprentissage et à développer des ressources éducatives numériques.', head: 'Prof. Pınar Aktaş', email: 'computer.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Mathematics Teaching for Elementary Schools', description: 'Prépare les enseignants de mathématiques du primaire, en se concentrant sur les concepts mathématiques fondamentaux, la résolution de problèmes et des stratégies d\'enseignement engageantes pour les jeunes apprenants.', head: 'Prof. Rıza Can', email: 'math.elementary.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Mathematics Teaching for Secondary Schools', description: 'Forme les enseignants de mathématiques du secondaire, en se spécialisant dans les théories mathématiques avancées, le développement de programmes et des méthodes favorisant la pensée analytique.', head: 'Prof. Seda Ekinci', email: 'math.secondary.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Psychological Counselling and Guidance', description: 'Forme des conseillers pour fournir un soutien psychologique, une orientation et des conseils de carrière aux élèves, répondant à leurs besoins académiques, sociaux et émotionnels.', head: 'Prof. Tuna Balcı', email: 'psych.counseling.edu@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Turkish Language & Literature Teaching', description: 'Prépare des enseignants spécialisés en langue et littérature turques, en mettant l\'accent sur l\'analyse littéraire, l\'écriture créative et les études linguistiques avancées.', head: 'Prof. Umut Fidan', email: 'turkish.lit.edu@neu.edu' }
    ]
  },
  { id: 2, name: 'Faculty of Dentistry', icon: 'health', type: 'health', dean: 'Dr. Jane Smith', email: 'dentistry@neu.edu', description: 'Fournit une éducation et une formation complètes en santé bucco-dentaire et en soins dentaires.',
    departments: [
      { id: departmentIdCounter++, name: 'Department of Dentistry', description: 'Se concentre sur l\'étude et la pratique complètes de la santé bucco-dentaire, y compris le diagnostic, le traitement et la prévention des maladies de la cavité buccale.', head: 'Dr. Jane Smith', email: 'dentistry@neu.edu' }
    ]
  },
  { id: 3, name: 'Faculty of Pharmacy', icon: 'health', type: 'health', dean: 'Dr. Robert Johnson', email: 'pharmacy@neu.edu', description: 'Forme les futurs pharmaciens et contribue à la science pharmaceutique et aux soins de santé.',
    departments: [
      { id: departmentIdCounter++, name: 'Department of Pharmaceutical Basic Sciences', description: 'Se concentre sur les principes scientifiques fondamentaux qui sous-tendent l\'action pharmaceutique et la découverte de médicaments.', head: 'Dr. Robert Johnson', email: 'pharmacy@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Pharmaceutical Sciences', description: 'Explore les sujets avancés du développement de médicaments, de la pharmacologie, de la toxicologie et de l\'analyse pharmaceutique.', head: 'Dr. Robert Johnson', email: 'pharmacy@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Pharmaceutical Technology', description: 'Traite de la formulation, de la fabrication et du contrôle qualité des formes pharmaceutiques et des systèmes d\'administration de médicaments.', head: 'Dr. Robert Johnson', email: 'pharmacy@neu.edu' }
    ]
  },
  { id: 4, name: 'Faculty of Arts and Sciences', icon: 'social', type: 'social', dean: 'Dr. Emily Brown', email: 'arts_sciences@neu.edu', description: 'Offre une diversité de programmes en sciences humaines, sciences sociales et sciences naturelles.',
    departments: [
      { id: departmentIdCounter++, name: 'Department for Teaching the Mentally Disadvantaged', description: 'Se concentre sur les approches pédagogiques et les stratégies inclusives pour enseigner aux élèves présentant des handicaps mentaux, assurant leur intégration et leur apprentissage efficaces dans le système éducatif.', head: 'Dr. Emily Brown', email: 'arts_sciences@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of English Language and Literature', description: 'Explore la langue anglaise, la linguistique et les œuvres littéraires de diverses périodes et genres.', head: 'Dr. Emily Brown', email: 'arts_sciences@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Mathematics', description: 'Fournit une base solide en mathématiques pures et appliquées, favorisant les compétences analytiques et de résolution de problèmes.', head: 'Dr. Emily Brown', email: 'arts_sciences@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Molecular Biology and Genetics', description: 'Étudie les mécanismes moléculaires de la vie, l\'hérédité génétique et les applications biotechnologiques.', head: 'Dr. Emily Brown', email: 'arts_sciences@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Translation and Interpretation', description: 'Forme des professionnels de la médiation linguistique et culturelle, axés sur les techniques de traduction écrite et orale.', head: 'Dr. Emily Brown', email: 'arts_sciences@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Turkish Language and Literature', description: 'Étudie la langue, la littérature, la culture et l\'histoire turques, en renforçant les compétences linguistiques et l\'analyse littéraire.', head: 'Dr. Emily Brown', email: 'arts_sciences@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Psychology', description: 'Examine le comportement humain, la cognition, les émotions et le développement à travers la recherche scientifique et l\'application clinique.', head: 'Dr. Emily Brown', email: 'arts_sciences@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Geography', description: 'Explore les paysages, les environnements et les sociétés humaines de la Terre, en mettant l\'accent sur l\'analyse spatiale et les problématiques environnementales.', head: 'Dr. Emily Brown', email: 'arts_sciences@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Physics', description: 'Étudie les lois fondamentales de la nature, la matière et l\'énergie, couvrant les théories de la physique classique et moderne.', head: 'Dr. Emily Brown', email: 'arts_sciences@neu.edu' }
    ]
  },
  { id: 5, name: 'Faculty of Fine Arts and Design', icon: 'art', type: 'arts', dean: 'Dr. Michael Davis', email: 'fine_arts@neu.edu', description: 'Cultive la créativité et l\'innovation dans diverses disciplines artistiques et de design.',
    departments: [
      { id: departmentIdCounter++, name: 'Grafik Tasarım Bölümü', description: 'Se concentre sur la communication visuelle, les principes de design graphique et les médias numériques.', head: 'Dr. Michael Davis', email: 'fine_arts@neu.edu' },
      { id: departmentIdCounter++, name: 'Plastik Sanatlar Bölümü (Resim-Heykel-Seramik-Baskı Resim)', description: 'Explore divers arts plastiques, notamment la peinture, la sculpture, la céramique et la gravure.', head: 'Dr. Michael Davis', email: 'fine_arts@neu.edu' },
      { id: departmentIdCounter++, name: 'Sanat ve Tasarım Yüksek Lisans Programı (M.A)', description: 'Études avancées en art et design menant à un Master of Arts.', head: 'Dr. Michael Davis', email: 'fine_arts@neu.edu' },
      { id: departmentIdCounter++, name: 'Sanat ve Tasarım Doktora Programı (Ph.D)', description: 'Programme doctoral pour une recherche approfondie et des contributions savantes en art et design.', head: 'Dr. Michael Davis', email: 'fine_arts@neu.edu' },
      { id: departmentIdCounter++, name: 'Sanatta Yeterlilik Programı', description: 'Programme de compétence artistique, axé sur la pratique artistique avancée et les connaissances théoriques.', head: 'Dr. Michael Davis', email: 'fine_arts@neu.edu' }
    ]
  },
  { id: 6, name: 'Faculty of Nursing', icon: 'health', type: 'health', dean: 'Dr. Sarah Wilson', email: 'nursing@neu.edu', description: 'Prépare des professionnels infirmiers compétents et compatissants pour répondre aux exigences des soins de santé.',
    departments: [
      { id: departmentIdCounter++, name: 'Department of Nursing', description: 'Fournit une éducation complète et une formation clinique pour préparer des professionnels infirmiers hautement qualifiés et compatissants.', head: 'Dr. Sarah Wilson', email: 'nursing@neu.edu' }
    ]
  },
  { id: 7, name: 'Faculty of Law', icon: 'law', type: 'humanities', dean: 'Dr. David Martinez', email: 'law@neu.edu', description: 'Forme les esprits juridiques et contribue à la justice et à la recherche juridique.',
    departments: [
      { id: departmentIdCounter++, name: 'Law - Bachelor\'s Degree', description: 'Programme de licence complet couvrant les principes, théories et pratiques juridiques fondamentaux.', head: 'Dr. David Martinez', email: 'law@neu.edu' },
      { id: departmentIdCounter++, name: 'International Law - Bachelor\'s Degree', description: 'Programme de licence axé sur le cadre juridique régissant les relations internationales, les traités et les questions juridiques mondiales.', head: 'Dr. David Martinez', email: 'law@neu.edu' }
    ]
  },
  { id: 8, name: 'Faculty of Economics and Administrative Sciences', icon: 'business', type: 'business', dean: 'Dr. Laura Garcia', email: 'economics@neu.edu', description: 'Développe des leaders en économie, commerce et administration publique.',
    departments: [
      { id: departmentIdCounter++, name: 'Department for Teaching the Mentally Disadvantaged', description: 'Se concentre sur les approches pédagogiques et les stratégies inclusives pour enseigner aux élèves présentant des handicaps mentaux, assurant leur intégration et leur apprentissage efficaces dans le système éducatif.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Banking and Accounting', description: 'Fournit une éducation en opérations bancaires, comptabilité financière, audit et gestion financière.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Banking and Finance', description: 'Se concentre sur les marchés financiers, les institutions, les investissements et la finance d\'entreprise.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Business Administration', description: 'Offre un programme complet en gestion, marketing, finance et ressources humaines pour les futurs leaders d\'entreprise.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Computer Information Systems', description: 'Combine l\'informatique avec les applications commerciales, en se concentrant sur la gestion des données, l\'analyse des systèmes et le développement de logiciels.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Economics', description: 'Examine les théories, politiques et systèmes économiques, préparant les étudiants à des carrières en analyse et recherche économiques.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of European Union Relations', description: 'Étudie les dynamiques politiques, économiques et sociales de l\'Union européenne, y compris ses politiques et ses relations internationales.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Human Resource Management', description: 'Se concentre sur l\'acquisition de talents, le développement des employés, la rémunération et les relations de travail au sein des organisations.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Insurance and Actuarial Sciences', description: 'Fournit des connaissances spécialisées en gestion des risques, principes d\'assurance et science actuarielle pour des carrières dans le secteur de l\'assurance.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of International Business', description: 'Explore les stratégies commerciales mondiales, le commerce international, l\'investissement direct étranger et la gestion interculturelle.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of International Relations', description: 'Analyse la politique mondiale, la politique étrangère, les organisations internationales et les pratiques diplomatiques.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Management Information Systems', description: 'Intègre les connaissances commerciales aux technologies de l\'information pour concevoir, mettre en œuvre et gérer des systèmes d\'information efficaces.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Marketing', description: 'Se concentre sur l\'étude de marché, le comportement du consommateur, le développement de produits, les stratégies de prix et la promotion.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Political Science', description: 'Examine les systèmes politiques, les idéologies, les politiques publiques et le comportement politique aux niveaux local, national et international.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Public Administration', description: 'Prépare les étudiants à des carrières dans le service public, en se concentrant sur la politique publique, la gouvernance et la gestion des organisations publiques.', head: 'Dr. Laura Garcia', email: 'economics@neu.edu' }
    ]
  },
  { id: 9, name: 'Faculty of Civil and Environmental Engineering', icon: 'engineering', type: 'technology', dean: 'Dr. James Rodriguez', email: 'civil_env@neu.edu', description: 'Se concentre sur les infrastructures durables et la protection de l\'environnement.',
    departments: [
      { id: departmentIdCounter++, name: 'Civil Engineering Department', description: 'Offre une éducation complète en génie des structures, géotechnique, ressources en eau et transports.', head: 'Dr. James Rodriguez', email: 'civil_env@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Environmental Engineering', description: 'Se concentre sur la protection de l\'environnement, le contrôle de la pollution, la gestion des déchets et le développement durable des ressources.', head: 'Dr. James Rodriguez', email: 'civil_env@neu.edu' },
      { id: departmentIdCounter++, name: 'Construction Technology (2 years)', description: 'Fournit des compétences pratiques et des connaissances théoriques sur les méthodes de construction, les matériaux et la gestion de projets.', head: 'Dr. James Rodriguez', email: 'civil_env@neu.edu' },
      { id: departmentIdCounter++, name: 'Construction and Technical Drawing Technologies High Technician Program (3 years)', description: 'Programme avancé couvrant les techniques de construction, le dessin technique, la CAO et la supervision de projets.', head: 'Dr. James Rodriguez', email: 'civil_env@neu.edu' },
      { id: departmentIdCounter++, name: 'Traffic and Transportation Engineering', description: 'Se spécialise dans la planification, la conception, l\'exploitation et la gestion des systèmes de transport pour assurer un déplacement efficace et sûr des personnes et des marchandises.', head: 'Dr. James Rodriguez', email: 'civil_env@neu.edu' }
    ]
  },
  { id: 10, name: 'Faculty of Theology', icon: 'social', type: 'social', dean: 'Dr. Maria Hernandez', email: 'theology@neu.edu', description: 'Explore les études religieuses, l\'éthique et le dialogue interreligieux.',
    departments: [
      { id: departmentIdCounter++, name: 'Theology (with teacher training)', description: 'Offre un programme complet d\'études théologiques, y compris la formation des enseignants pour l\'éducation religieuse.', head: 'Dr. Maria Hernandez', email: 'theology@neu.edu' },
      { id: departmentIdCounter++, name: 'Post-Preparatory Academic Curriculum', description: 'Programme avancé pour les étudiants ayant terminé leurs études théologiques préparatoires, axé sur la recherche académique approfondie et la spécialisation.', head: 'Dr. Maria Hernandez', email: 'theology@neu.edu' }
    ]
  },
  { id: 11, name: 'Faculty of Communication', icon: 'media', type: 'arts', dean: 'Dr. Charles Lee', email: 'communication@neu.edu', description: 'Forme des professionnels des médias, du journalisme, des relations publiques et de la communication numérique.',
    departments: [
      { id: departmentIdCounter++, name: 'Department of Cartoon and Animation', description: 'Se concentre sur les aspects créatifs et techniques du dessin animé et de l\'animation, y compris la conception de personnages, la narration et les techniques d\'animation numérique.', head: 'Dr. Charles Lee', email: 'communication@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Filmmaking and Broadcasting', description: 'Couvre toutes les étapes de la production cinématographique et télévisuelle, de l\'écriture du scénario et de la réalisation à la post-production et à la diffusion.', head: 'Dr. Charles Lee', email: 'communication@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Journalism', description: 'Forme les étudiants à la collecte d\'informations, au reportage, à la rédaction et aux pratiques éthiques sur diverses plateformes médiatiques.', head: 'Dr. Charles Lee', email: 'communication@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Visual Communication Design', description: 'Met l\'accent sur le design graphique, la typographie, l\'image de marque et le développement multimédia pour une communication visuelle efficace.', head: 'Dr. Charles Lee', email: 'communication@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Radio, Television and Cinema', description: 'Explore les théories et pratiques de la radio, de la télévision et du cinéma, y compris la production, la critique et l\'analyse de l\'industrie.', head: 'Dr. Charles Lee', email: 'communication@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Public Relations and Publicity', description: 'Se concentre sur la communication stratégique, la gestion de la réputation, les relations avec les médias et le développement de campagnes pour les organisations.', head: 'Dr. Charles Lee', email: 'communication@neu.edu' }
    ]
  },
  { id: 12, name: 'Faculty of Architecture', icon: 'architecture', type: 'technology', dean: 'Dr. Jessica Perez', email: 'architecture@neu.edu', description: 'Conçoit des environnements bâtis innovants et durables.',
    departments: [
      { id: departmentIdCounter++, name: 'Department of Architecture (English)', description: 'Offre un programme international axé sur la conception architecturale, l\'histoire, la théorie et la technologie.', head: 'Dr. Jessica Perez', email: 'architecture@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Interior Architecture', description: 'Se spécialise dans la conception d\'espaces intérieurs, en tenant compte de la fonctionnalité, de l\'esthétique et de l\'expérience utilisateur.', head: 'Dr. Jessica Perez', email: 'architecture@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Architecture (Turkish)', description: 'Fournit une éducation complète en architecture avec un programme enseigné en turc.', head: 'Dr. Jessica Perez', email: 'architecture@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Interior Architecture (Turkish)', description: 'Se concentre sur les principes et pratiques de design d\'intérieur, avec un enseignement en turc.', head: 'Dr. Jessica Perez', email: 'architecture@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Interior Architecture (English)', description: 'Un programme en anglais dédié aux aspects créatifs et techniques de la conception d\'espaces intérieurs.', head: 'Dr. Jessica Perez', email: 'architecture@neu.edu' }
    ]
  },
  { id: 13, name: 'Faculty of Engineering', icon: 'engineering', type: 'technology', dean: 'Dr. Daniel Chen', email: 'engineering@neu.edu', description: 'Fait progresser les connaissances et la pratique dans diverses disciplines d\'ingénierie.',
    departments: [
      { id: departmentIdCounter++, name: 'Department of Industrial Engineering', description: 'Optimise les processus, systèmes et organisations complexes pour améliorer l\'efficacité et la productivité.', head: 'Dr. Daniel Chen', email: 'engineering@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Mechanical Engineering', description: 'Se concentre sur la conception, l\'analyse, la fabrication et la maintenance des systèmes mécaniques.', head: 'Dr. Daniel Chen', email: 'engineering@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Biomedical Engineering', description: 'Applique les principes d\'ingénierie à la médecine et à la biologie pour des solutions de santé, y compris les dispositifs médicaux et les outils de diagnostic.', head: 'Dr. Daniel Chen', email: 'engineering@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Automotive Engineering', description: 'Se spécialise dans la conception, le développement, la fabrication et les tests des automobiles et de leurs composants.', head: 'Dr. Daniel Chen', email: 'engineering@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Bioengineering', description: 'Intègre les sciences biologiques et d\'ingénierie pour développer des solutions innovantes en santé, agriculture et protection de l\'environnement.', head: 'Dr. Daniel Chen', email: 'engineering@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Mechatronics Engineering', description: 'Combine le génie mécanique, l\'électronique, le génie informatique et le génie de contrôle pour concevoir et faire fonctionner des systèmes intelligents.', head: 'Dr. Daniel Chen', email: 'engineering@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Electrical and Electronic Engineering', description: 'Couvre l\'étude et l\'application de l\'électricité, de l\'électronique et de l\'électromagnétisme pour divers systèmes et dispositifs.', head: 'Dr. Daniel Chen', email: 'engineering@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Materials Science and Nanotechnology Engineering', description: 'Se concentre sur la découverte, la conception et l\'application de nouveaux matériaux, y compris les structures nanométriques, pour des technologies avancées.', head: 'Dr. Daniel Chen', email: 'engineering@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Petroleum and Natural Gas Engineering', description: 'Traite de l\'exploration, de l\'extraction et de la production des ressources pétrolières et gazières, en mettant l\'accent sur le génie des réservoirs et les pratiques durables.', head: 'Dr. Daniel Chen', email: 'engineering@neu.edu' }
    ]
  },
  { id: 14, name: 'Faculty of Health Sciences', icon: 'health', type: 'health', dean: 'Dr. Nancy King', email: 'health_sciences@neu.edu', description: 'Promeut la santé et le bien-être à travers l\'éducation et la recherche dans divers domaines de la santé.',
    departments: [
      { id: departmentIdCounter++, name: 'Department of Audiology', description: 'Se concentre sur la science de l\'audition, de l\'équilibre et des troubles associés, y compris le diagnostic et la rééducation.', head: 'Dr. Nancy King', email: 'health_sciences@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Nutrition and Dietetics', description: 'Fournit une expertise en science alimentaire, nutrition humaine et diététique pour la promotion de la santé et la gestion des maladies.', head: 'Dr. Nancy King', email: 'health_sciences@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Physiotherapy and Rehabilitation', description: 'Dédié à la restauration du mouvement et de la fonction chez les personnes touchées par une blessure, une maladie ou un handicap, grâce à la physiothérapie et aux techniques de rééducation.', head: 'Dr. Nancy King', email: 'health_sciences@neu.edu' }
    ]
  },
  { id: 15, name: 'Faculty of Sports Sciences', icon: 'social', type: 'social', dean: 'Dr. Paul Wright', email: 'sports@neu.edu', description: 'Explore la science du sport, de l\'exercice et de l\'éducation physique.',
    departments: [
      { id: departmentIdCounter++, name: 'Coaching Education', description: 'Se concentre sur les aspects théoriques et pratiques de l\'entraînement sportif, développant des compétences en développement des athlètes, méthodologies d\'entraînement et gestion d\'équipe.', head: 'Dr. Paul Wright', email: 'sports@neu.edu' },
      { id: departmentIdCounter++, name: 'Physical Education and Sport Teaching', description: 'Prépare les éducateurs à enseigner l\'éducation physique et le sport dans les écoles et autres environnements éducatifs, en mettant l\'accent sur les compétences pédagogiques et le développement de programmes.', head: 'Dr. Paul Wright', email: 'sports@neu.edu' },
      { id: departmentIdCounter++, name: 'Recreation', description: 'Explore la planification, l\'organisation et la gestion d\'activités et de programmes récréatifs pour diverses populations, favorisant des modes de vie sains et actifs.', head: 'Dr. Paul Wright', email: 'sports@neu.edu' },
      { id: departmentIdCounter++, name: 'Sports Management', description: 'Fournit des compétences commerciales et de gestion adaptées à l\'industrie du sport, y compris le marketing, la finance, la gestion d\'événements et les opérations d\'installations.', head: 'Dr. Paul Wright', email: 'sports@neu.edu' }
    ]
  },
  { id: 16, name: 'Faculty of Medicine', icon: 'health', type: 'health', dean: 'Dr. Karen Hill', email: 'medicine@neu.edu', description: 'Forme les futurs médecins et contribue à la recherche médicale et aux soins des patients.',
    departments: [
      { id: departmentIdCounter++, name: 'Department of Medicine', description: 'Formation médicale complète couvrant diverses spécialités, la pratique clinique et la recherche en santé humaine.', head: 'Dr. Karen Hill', email: 'medicine@neu.edu' }
    ]
  },
  { id: 17, name: 'Faculty of Tourism', icon: 'business', type: 'business', dean: 'Dr. Mark Scott', email: 'tourism@neu.edu', description: 'Prépare des professionnels pour l\'industrie touristique dynamique et mondiale.',
    departments: [
      { id: departmentIdCounter++, name: 'Tourism and Hotel Management Two Years Program', description: 'Un programme complet de deux ans axé sur les compétences opérationnelles et de gestion dans les secteurs du tourisme et de l\'hôtellerie.', head: 'Dr. Mark Scott', email: 'tourism@neu.edu' },
      { id: departmentIdCounter++, name: 'Tourism and Hotel Management Undergraduate Programme', description: 'Un programme de licence complet couvrant tous les aspects de la gestion touristique et hôtelière, préparant les étudiants à des rôles de leadership dans l\'industrie.', head: 'Dr. Mark Scott', email: 'tourism@neu.edu' },
      { id: departmentIdCounter++, name: 'Postgraduate Study (MSc) on Tourism Management', description: 'Un programme de niveau master conçu pour une étude avancée en gestion touristique, axé sur la recherche, la planification stratégique et le développement du tourisme durable.', head: 'Dr. Mark Scott', email: 'tourism@neu.edu' }
    ]
  },
  { id: 18, name: 'Faculty of Veterinary Medicine', icon: 'health', type: 'health', dean: 'Dr. Linda Green', email: 'vet_med@neu.edu', description: 'Forme des vétérinaires et fait progresser la santé et le bien-être des animaux.',
    departments: [
      { id: departmentIdCounter++, name: 'Basic Veterinary Sciences', description: 'Couvre les sciences fondamentales essentielles à la médecine vétérinaire, y compris l\'anatomie, la physiologie, la biochimie et la génétique des animaux.', head: 'Dr. Linda Green', email: 'vet_med@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Preclinical Sciences', description: 'Se concentre sur l\'étude de la pharmacologie vétérinaire, de la toxicologie, de la pathologie et de la microbiologie, fournissant les connaissances de base pour la pratique clinique.', head: 'Dr. Linda Green', email: 'vet_med@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Clinical Sciences', description: 'Implique le diagnostic, le traitement et la prévention des maladies chez diverses espèces animales grâce à une formation clinique pratique et des techniques médicales avancées.', head: 'Dr. Linda Green', email: 'vet_med@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Zootechnics and Animal Nutrition', description: 'Étudie l\'élevage, la génétique et les pratiques nutritionnelles optimales pour le bétail et les animaux de compagnie afin d\'améliorer la santé et la productivité.', head: 'Dr. Linda Green', email: 'vet_med@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Food Hygiene and Technology', description: 'Assure la sécurité et la qualité des produits alimentaires d\'origine animale, couvrant la transformation des aliments, les normes d\'hygiène et les réglementations de santé publique.', head: 'Dr. Linda Green', email: 'vet_med@neu.edu' },
      { id: departmentIdCounter++, name: 'Department for Teaching the Mentally Disadvantaged', description: 'Se concentre sur les approches pédagogiques et les stratégies inclusives pour enseigner aux élèves présentant des handicaps mentaux, assurant leur intégration et leur apprentissage efficaces dans le système éducatif.', head: 'Dr. Linda Green', email: 'vet_med@neu.edu' }
    ]
  },
  { id: 19, name: 'Faculty of Artificial Intelligence and Informatics', icon: 'computer', type: 'technology', dean: 'Dr. Steven Adams', email: 'ai_informatics@neu.edu', description: 'Pionnier de la recherche et de l\'éducation en intelligence artificielle et technologies de l\'information.',
    departments: [
      { id: departmentIdCounter++, name: 'Department of Software Engineering', description: 'Se concentre sur l\'approche systématique de la conception, du développement, du déploiement et de la maintenance des systèmes logiciels.', head: 'Dr. Steven Adams', email: 'ai_informatics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Computer Information Systems', description: 'Combine les connaissances commerciales aux technologies de l\'information pour concevoir, mettre en œuvre et gérer des systèmes d\'information efficaces.', head: 'Dr. Steven Adams', email: 'ai_informatics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Artificial Intelligence Engineering', description: 'Se spécialise dans le développement et l\'application de systèmes intelligents, d\'apprentissage automatique et de science des données pour divers problèmes d\'ingénierie.', head: 'Dr. Steven Adams', email: 'ai_informatics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Information Systems Engineering', description: 'Intègre les principes d\'ingénierie aux technologies de l\'information pour concevoir et gérer des systèmes d\'information complexes.', head: 'Dr. Steven Adams', email: 'ai_informatics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Computer Engineering', description: 'Couvre la conception, la construction et l\'exploitation de systèmes informatiques, y compris le développement matériel et logiciel.', head: 'Dr. Steven Adams', email: 'ai_informatics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Data Analytics Engineering', description: 'Se concentre sur la collecte, le traitement et l\'analyse de grands ensembles de données pour extraire des informations et soutenir la prise de décision fondée sur les données.', head: 'Dr. Steven Adams', email: 'ai_informatics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Cybersecurity Engineering', description: 'Se spécialise dans la protection des systèmes informatiques, des réseaux et des données contre les menaces cybernétiques, en se concentrant sur la conception de la sécurité, l\'analyse et la réponse aux incidents.', head: 'Dr. Steven Adams', email: 'ai_informatics@neu.edu' },
      { id: departmentIdCounter++, name: 'Department of Management Information Systems', description: 'Combine les connaissances commerciales aux technologies de l\'information pour concevoir, mettre en œuvre et gérer des systèmes d\'information efficaces.', head: 'Dr. Steven Adams', email: 'ai_informatics@neu.edu' }
    ]
  },
  { id: 20, name: 'Faculty of Agriculture', icon: 'environment', type: 'sciences', dean: 'Dr. Betty Baker', email: 'agriculture@neu.edu', description: 'Fait progresser les pratiques agricoles durables et la sécurité alimentaire.',
    departments: [
      { id: departmentIdCounter++, name: 'Food Engineering Turkish Program', description: 'Programme complet de génie alimentaire avec un enseignement en turc, couvrant la transformation, la sécurité et le contrôle qualité des aliments.', head: 'Dr. Betty Baker', email: 'agriculture@neu.edu' },
      { id: departmentIdCounter++, name: 'Food Engineering English Program', description: 'Programme international de génie alimentaire avec un enseignement en anglais, axé sur les défis et solutions de la production alimentaire mondiale.', head: 'Dr. Betty Baker', email: 'agriculture@neu.edu' },
      { id: departmentIdCounter++, name: 'Landscape Architecture English Program', description: 'Programme en anglais d\'architecture du paysage, axé sur la conception et la gestion des espaces extérieurs, la planification environnementale et les pratiques d\'aménagement durables.', head: 'Dr. Betty Baker', email: 'agriculture@neu.edu' },
      { id: departmentIdCounter++, name: 'Animal Science', description: 'Étudie la biologie, l\'élevage, la nutrition et la gestion du bétail et des animaux de compagnie pour la production, la santé et le bien-être.', head: 'Dr. Betty Baker', email: 'agriculture@neu.edu' }
    ]
  }
];

export const facultyTypes = [
  { value: 'all' },
  { value: 'sciences' },
  { value: 'technology' },
  { value: 'business' },
  { value: 'humanities' },
  { value: 'social' },
  { value: 'arts' },
  { value: 'health' },
];

interface FacultyModalProps {
  faculty: typeof faculties[0];
  onClose: () => void;
}

const FacultyModal = ({ faculty, onClose }: FacultyModalProps) => {
  const navigate = useNavigate(); // Add this line
  const { t } = useTranslation();
  const IconComponent = facultyIcons[faculty.icon] || HiAcademicCap;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primary/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-card rounded-2xl shadow-xl max-w-lg w-full overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-primary p-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-primary-foreground/10 flex items-center justify-center">
              <IconComponent className="w-8 h-8 text-primary-foreground" />
            </div>
            <div>
              <h2 className="text-xl font-heading font-bold text-primary-foreground">{faculty.name}</h2>
              <span className="text-congo-yellow text-sm font-medium capitalize">
                  {t(`faculties.filters.${faculty.type}`)}
                </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-primary-foreground/10 flex items-center justify-center hover:bg-primary-foreground/20 transition-colors"
          >
            <HiX className="w-5 h-5 text-primary-foreground" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="mb-6">
            <h3 className="font-heading font-bold text-foreground mb-2">{t('faculties.modal.description')}</h3>
            <p className="text-muted-foreground leading-relaxed">{faculty.description}</p>
          </div>

          <div className="mb-6">
            <h3 className="font-heading font-bold text-foreground mb-3">{t('faculties.modal.direction')}</h3>
            <div className="bg-secondary/50 rounded-xl p-4">
              <p className="font-medium text-foreground mb-2">{faculty.dean}</p>
              <div className="space-y-2">
                <a
                  href={`mailto:${faculty.email}`}
                  className="flex items-center gap-2 text-muted-foreground hover:text-congo-blue transition-colors text-sm"
                >
                  <HiMail className="w-4 h-4" />
                  {faculty.email}
                </a>
                <a
                  href="tel:+1234567890"
                  className="flex items-center gap-2 text-muted-foreground hover:text-congo-blue transition-colors text-sm"
                >
                  <HiPhone className="w-4 h-4" />
                  +1 (234) 567-890
                </a>
              </div>
            </div>
          </div>

          <Button variant="hero" className="w-full" onClick={() => { navigate('/about'); onClose(); }}>
            Learn More
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
};



export const FacultiesPage = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedFaculty, setSelectedFaculty] = useState(null);

  const filteredFaculties = faculties.filter((faculty) => {
    const matchesSearch = faculty.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      faculty.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = selectedType === 'all' || faculty.type === selectedType;
    return matchesSearch && matchesType;
  });

  return (
    <div className="min-h-screen bg-background">
        {/* Hero Section */}
        <section className="bg-hero py-20 lg:py-28">
          <div className="section-container text-center">
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                      >
                        <div className="congo-stripe w-24 mx-auto mb-6 rounded-full" />
                          <h1 className="text-4xl lg:text-5xl font-heading font-bold text-primary-foreground mb-4">
                            {t('faculties.hero.title')}
                          </h1>            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              {t('faculties.hero.description')}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Filters */}
      <section className="py-6 bg-secondary/30 border-b border-border sticky top-20 z-30">
        <div className="section-container">
          <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
            <div className="relative w-full lg:w-80">
              <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder={t('faculties.search')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <div className="flex gap-2 flex-wrap justify-center">
              {facultyTypes.map((type) => (
                <Button
                  key={type.value}
                  variant={selectedType === type.value ? 'hero' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedType(type.value)}
                >
                  {t(`faculties.filters.${type.value}`)}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Faculties Grid */}
      <section className="py-16 lg:py-24">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            <AnimatePresence mode="popLayout">
              {filteredFaculties.map((faculty) => {
                const IconComponent = facultyIcons[faculty.icon] || HiAcademicCap;
                return (
                  <motion.div
                    key={faculty.id}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="bg-card rounded-xl shadow-card border border-border p-6 cursor-pointer card-hover group text-center"
                    onClick={() => {
                      if (faculty.departments && faculty.departments.length > 0) {
                        navigate(`/faculties/${faculty.id}/departments`);
                      } else {
                        setSelectedFaculty(faculty);
                      }
                    }}
                  >
                    <div className="w-16 h-16 rounded-2xl bg-congo-blue/10 flex items-center justify-center mx-auto mb-4 group-hover:bg-congo-blue group-hover:text-primary-foreground transition-all duration-300">
                      <IconComponent className="w-8 h-8 text-congo-blue group-hover:text-primary-foreground transition-colors" />
                    </div>
                    <h3 className="font-heading font-bold text-foreground mb-2 group-hover:text-congo-blue transition-colors">
                      {faculty.name}
                    </h3>
                    <p className="text-muted-foreground text-sm line-clamp-2">
                      {faculty.description}
                    </p>
                    <span className="inline-block mt-3 px-3 py-1 bg-secondary rounded-full text-xs font-medium text-muted-foreground capitalize">
                      {t(`faculties.filters.${faculty.type}`)}
                    </span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>

          {filteredFaculties.length === 0 && (
            <div className="text-center py-16">
              <HiAcademicCap className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground text-lg">
                {t('faculties.empty')}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Faculty Modal */}
      <AnimatePresence>
        {selectedFaculty && (
          <FacultyModal
            faculty={selectedFaculty}
            onClose={() => setSelectedFaculty(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
