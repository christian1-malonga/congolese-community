const fs = require('fs');
const langs = ['en', 'fr', 'es', 'de', 'pt'];

// ---- English source strings (authoritative) ----
const EN = {
  adakart: {
    title: "Adakart Registration",
    description: "Adakart Registration Procedure (Student Account – Near East University)",
    steps: {
      "1": { title: "Step 1: Download the application", points: ["Go to Play Store or App Store.", "Search for Adakart and install the application."] },
      "2": { title: "Step 2: Create a standard Adakart account", points: [
        "Open the application.",
        "Click on “Agree and Start”.",
        "Read the instructions or click on “Skip”.",
        "Enter a phone number or an e-mail address.",
        "Receive a 4-digit verification code (SMS or e-mail).",
        "Enter the received code.",
        "Create a PIN code."
      ] },
      "3": { title: "Step 3: Student status verification", points: [
        "Go to the Menu.",
        "Click on “Verify Student Registration”.",
        "Select Near East University.",
        "Enter the Student Number.",
        "Confirm.",
        "Choose the code reception method (e-mail or phone).",
        "Enter the received 6-digit verification code."
      ] },
      "4": { title: "Step 4: Activation of the Student Adakart card", points: ["After confirmation, the Student Adakart card is automatically activated."] },
      "5": { title: "Step 5: Using the application", points: [
        "To display the QR Code, click on the central button.",
        "To consult bus routes and positions, click on “Routes”."
      ] },
      "6": { title: "Step 6: Possible issues", points: [
        "If registration fails :",
        "check the student number,",
        "or go to the International Office if the university system is locked."
      ] }
    }
  },
  residence: {
    title: "RESIDENCE PERMIT PROCEDURE (İKAMET) – NEU STUDENTS",
    description: "Practical guides and procedures to facilitate your academic journey",
    steps: {
      "1": { title: "Step 1: Registration at Near East University", points: [
        "Finalize your academic registration at Near East University",
        "Submit all your documents to the International Office",
        "Obtain your official student status",
        "IMPORTANT: Without valid university registration, no permit application is possible."
      ] },
      "2": { title: "Step 2: Period granted by immigration", points: [
        "The immigration service grants between 30 and 90 days to new students",
        "In general: 60 to 90 days",
        "Some receive 30 days, others 60 or 90, it depends on the case",
        "IMPORTANT: During this period, you must absolutely initiate and finalize the residence permit procedure."
      ] },
      "3": { title: "Step 3: Online residence permit application", points: [
        "Click on the official residence permit link: https://permissions.gov.ct.tr/login",
        "Choose Sign Up",
        "Fill in all requested information (passport, address, university, etc.)",
        "Create your account and log in",
        "Once logged in: Select “Student Residence Permit” (Student Permit)",
        "At this stage, your application will be approximately 40%."
      ] },
      "4": { title: "Step 4: Payment for medical examinations", points: [
        "You must pay the medical test fees",
        "The amount varies depending on the immigration service",
        "After payment: The system will indicate the hospital where to take the examinations",
        "Generally, it is Near East University Hospital"
      ] },
      "5": { title: "Step 5: Mandatory medical examinations", points: [
        "At the hospital, you must mandatory undergo the following two examinations: Blood Test and X-Ray",
        "IMPORTANT: If you only do one test, your results will not be validated. Both are mandatory."
      ] },
      "6": { title: "Step 6: Waiting for medical results", points: [
        "After the examinations, you must wait",
        "Once the results are available and validated: Your file goes from 40% to 60%"
      ] },
      "7": { title: "Step 7: Residence permit tax payment", points: [
        "You must then pay the final permit tax",
        "The amount varies depending again on the immigration service",
        "After payment of this tax: Your file automatically goes to 100% and your permit application is complete"
      ] },
      "8": { title: "Step 8: In case of problems (60%, 80%, blockage…)", points: [
        "It may happen that: The file remains at 60% or 80% or The system is blocked or A document is missing or not validated",
        "In this case: Go directly to the International Office of Near East University",
        "They will check your file and They will explain exactly what is missing or correct the problem"
      ] },
      "9": { title: "QUICK SUMMARY OF PERCENTAGES", points: [
        "40% : Online application completed",
        "60% : Medical examinations performed and validated",
        "100% : Permit tax paid → file completed"
      ] }
    },
    notes: ["Important advice: Never delay. Start the procedure as soon as you register at the university to avoid any problems with immigration."]
  }
};

// French translations of all PROSE strings (proper nouns like stop names / NEU / titles kept identical)
const FR = JSON.parse(JSON.stringify(EN));
FR.adakart.title = "Inscription Adakart";
FR.adakart.description = "Procédure d'inscription Adakart (Compte étudiant – Near East University)";
FR.adakart.steps["1"].title = "Étape 1 : Télécharger l'application";
FR.adakart.steps["1"].points = ["Rendez-vous sur Play Store ou App Store.", "Recherchez Adakart et installez l'application."];
FR.adakart.steps["2"].title = "Étape 2 : Créer un compte Adakart standard";
FR.adakart.steps["2"].points = [
  "Ouvrez l'application.",
  "Cliquez sur “Agree and Start”.",
  "Lisez les instructions ou cliquez sur “Skip”.",
  "Saisissez un numéro de téléphone ou une adresse e-mail.",
  "Recevez le code de vérification à 4 chiffres (SMS ou e-mail).",
  "Saisissez le code reçu.",
  "Créez un code PIN."
];
FR.adakart.steps["3"].title = "Étape 3 : Vérification du statut étudiant";
FR.adakart.steps["3"].points = [
  "Rendez-vous dans le Menu.",
  "Cliquez sur “Verify Student Registration”.",
  "Sélectionnez Near East University.",
  "Saisissez le numéro étudiant.",
  "Confirmez.",
  "Choisissez le mode de réception du code (e-mail ou téléphone).",
  "Saisissez le code à 6 chiffres reçu."
];
FR.adakart.steps["4"].title = "Étape 4 : Activation de la carte Adakart étudiante";
FR.adakart.steps["4"].points = ["Après confirmation, la carte Adakart étudiante est automatiquement activée."];
FR.adakart.steps["5"].title = "Étape 5 : Utilisation de l'application";
FR.adakart.steps["5"].points = [
  "Pour afficher le QR Code, cliquez sur le bouton central.",
  "Pour consulter les itinéraires et positions des bus, cliquez sur “Routes”."
];
FR.adakart.steps["6"].title = "Étape 6 : Problèmes possibles";
FR.adakart.steps["6"].points = [
  "Si l'inscription échoue :",
  "vérifiez le numéro étudiant,",
  "ou rendez-vous au Bureau International si le système universitaire est verrouillé."
];

FR.residence.title = "PROCÉDURE DE PERMIS DE SÉJOUR (İKAMET) – ÉTUDIANTS NEU";
FR.residence.description = "Guides et procédures pratiques pour faciliter votre parcours académique";
FR.residence.steps["1"].title = "Étape 1 : Inscription à Near East University";
FR.residence.steps["1"].points = [
  "Finalisez votre inscription académique à Near East University",
  "Déposez tous vos documents au Bureau International",
  "Obtenez votre statut étudiant officiel",
  "IMPORTANT : Sans inscription universitaire valide, aucune demande de permis n'est possible."
];
FR.residence.steps["2"].title = "Étape 2 : Période accordée par l'immigration";
FR.residence.steps["2"].points = [
  "Le service de l'immigration accorde entre 30 et 90 jours aux nouveaux étudiants",
  "En général : 60 à 90 jours",
  "Certains reçoivent 30 jours, d'autres 60 ou 90, cela dépend du cas",
  "IMPORTANT : Durant cette période, vous devez absolument initier et finaliser la procédure de permis de séjour."
];
FR.residence.steps["3"].title = "Étape 3 : Demande en ligne de permis de séjour";
FR.residence.steps["3"].points = [
  "Cliquez sur le lien officiel du permis de séjour : https://permissions.gov.ct.tr/login",
  "Choisissez Sign Up",
  "Remplissez toutes les informations demandées (passeport, adresse, université, etc.)",
  "Créez votre compte et connectez-vous",
  "Une fois connecté : sélectionnez “Student Residence Permit” (Permis de séjour étudiant)",
  "À cette étape, votre demande sera d'environ 40 %."
];
FR.residence.steps["4"].title = "Étape 4 : Paiement des examens médicaux";
FR.residence.steps["4"].points = [
  "Vous devez payer les frais des examens médicaux",
  "Le montant varie selon le service de l'immigration",
  "Après paiement : le système indique l'hôpital où passer les examens",
  "En général, c'est l'hôpital de Near East University"
];
FR.residence.steps["5"].title = "Étape 5 : Examens médicaux obligatoires";
FR.residence.steps["5"].points = [
  "À l'hôpital, vous devez obligatoirement passer deux examens : le bilan sanguin et la radiographie",
  "IMPORTANT : Si vous ne faites qu'un seul examen, vos résultats ne seront pas validés. Les deux sont obligatoires."
];
FR.residence.steps["6"].title = "Étape 6 : Attente des résultats médicaux";
FR.residence.steps["6"].points = [
  "Après les examens, vous devez attendre",
  "Une fois les résultats disponibles et validés : votre dossier passe de 40 % à 60 %"
];
FR.residence.steps["7"].title = "Étape 7 : Paiement de la taxe du permis de séjour";
FR.residence.steps["7"].points = [
  "Vous devez ensuite payer la taxe finale du permis",
  "Le montant varie à nouveau selon le service de l'immigration",
  "Après paiement de cette taxe : votre dossier passe automatiquement à 100 % et votre demande de permis est complète"
];
FR.residence.steps["8"].title = "Étape 8 : En cas de problèmes (60 %, 80 %, blocage…)";
FR.residence.steps["8"].points = [
  "Il peut arriver que : le dossier reste à 60 % ou 80 % ou que le système soit bloqué ou qu'un document manque ou ne soit pas validé",
  "Dans ce cas : rendez-vous directement au Bureau International de Near East University",
  "Ils vérifieront votre dossier et vous expliqueront exactement ce qui manque ou corrigera le problème"
];
FR.residence.steps["9"].title = "RÉSUMÉ RAPIDE DES POURCENTAGES";
FR.residence.steps["9"].points = [
  "40 % : Demande en ligne complétée",
  "60 % : Examens médicaux effectués et validés",
  "100 % : Taxe du permis payée → dossier complété"
];
FR.residence.notes = ["Conseil important : Ne tardez pas. Commencez la procédure dès votre inscription à l'université pour éviter tout problème avec l'immigration."];

// ---- Shuttle routes (proper nouns kept identical across languages) ----
const ROUTES = {
  nicosia: { title: "NICOSIA (LEFKOŞA) REGION SHUTTLE", type: "Circular", stops: "NEU Campus Main Station (8th Dormitory)|Near East Bank|Honda Stop|Çangar Stop|Kaymaklı Old Cemetery Stop|Terminal Stop|Girne Kapısı Stop|Kumsal Park Stop|Ministry of Health Stop|Tepehome Stop|Lefkoşa Hospital|Fuar Stop|NEU Faculty of Law Stop|NEU Campus Main Station",
    weekday: "06:45, 07:15, 08:15, 09:15, 10:15, 11:15, 12:15, 13:15, 14:15, 15:15, 16:15, 17:15, 18:15, 19:15",
    sat: "06:45, 07:15, 08:15, 10:15, 12:15, 14:15, 17:15, 18:15, 19:15, 20:15, 22:15",
    sun: "10:00, 12:00, 14:00, 16:00, 18:00" },
  kizilbas: { title: "KIZILBAŞ REGION SHUTTLE", type: "Circular", stops: "NEU Campus Main Station|Near East Bank|Hamitköy Primary School|Aydem Market|Cadde Mutfak|Ayşe Muhtar|Atatürk Teachers Academy|Municipality Market|Campaign Market|Domuzcular Burnu|Devpa|NEU Faculty of Law Stop|NEU Campus Main Station",
    weekday: "07:15, 08:15, 09:15, 10:15, 11:15, 12:15, 13:15, 14:15, 15:15, 16:15, 17:15, 18:15, 19:15",
    sat: "07:15, 08:15, 10:15, 12:15, 14:15, 17:15, 18:15", sun: "" },
  lefkosa_gonyeli: { title: "LEFKOŞA – GÖNYELİ", type: null, stops: "NEU Campus Main Station|Near East Bank|Gönyeli Stadium Front|Livera|Yalçın Park|Asker|Büyük Kiler|Deniz Stationery|Little Kiler|NEU Faculty of Law Stop|NEU Campus Main Station",
    weekday: "06:45, 07:15, 08:15, 09:15, 10:15, 11:15, 12:15, 13:15, 14:15, 15:15, 16:15, 17:15, 18:15, 19:15",
    sat: "07:15, 08:15, 10:15, 12:15, 14:15, 17:15, 18:15, 19:15, 20:15, 22:15",
    sun: "10:00, 12:00, 14:00, 16:00, 18:00" },
  lefkosa_yenikent_gonyeli: { title: "LEFKOŞA – YENİKENT / GÖNYELİ", type: null, stops: "NEU Campus Main Station|Near East Bank|Overpass Stop|Arda Market|Sarı Taşlar|İr-Mar Market|Talihsiz Market|Ersoy Apartments|NEU Faculty of Law Stop|NEU Campus Main Station",
    weekday: "07:15, 08:15, 09:15, 10:15, 11:15, 12:15, 13:15, 14:15, 15:15, 16:15, 17:15, 18:15, 19:15, 20:15, 22:15",
    sat: "07:15, 08:15, 10:15, 12:15, 14:15, 17:15, 18:15, 19:15, 20:15, 22:15",
    sun: "10:00, 12:00, 14:00, 16:00, 18:00" },
  lefkosa_yenikent: { title: "LEFKOŞA – YENİKENT", type: null, stops: "NEU Campus Main Station|Near East Bank|Demir Market|Yeniyüzyıl School|Metehan Roundabout|Belça|Little Kiler|Arçelik|Gönyeli Municipality|Skylap|NEU Faculty of Law Stop|NEU Campus Main Station",
    weekday: "07:15, 08:15, 09:15, 10:15, 11:15, 12:15, 13:15, 14:15, 15:15, 16:15, 17:15, 18:15, 19:15, 20:15, 22:15",
    sat: "07:15, 08:15, 10:15, 12:15, 14:15, 17:15, 18:15",
    sun: "10:00, 12:00, 14:00, 16:00, 18:00" },
  kyrenia: { title: "NEU CAMPUS – KYRENIA (GİRNE)", type: null, stops: "NEU Campus Main Station|Yılsay Lastikçi / Boğaz|Girne Oto Galeri|Göçmen Börekçi|Dr. Suat Günsel University of Kyrenia|Grand Pasha Hotel|Kar Market|Barış Parkı",
    weekday: "07:00, 08:00, 10:00, 13:30, 15:30, 18:00",
    c_to_city: "07:30, 11:00, 13:00, 14:30, 17:00, 19:00", sat: "", sun: "" },
  guzelyurt: { title: "NEU CAMPUS – GÜZELYURT", type: null, stops: "NEU Campus Main Station|Güzelyurt Terminal",
    weekday: "08:00, 14:00, 18:00", city_to_campus: "07:00", sat: "", sun: "" },
  famagusta: { title: "NEU CAMPUS – FAMAGUSTA (GAZİMAĞUSA)", type: null, stops: "NEU Campus Main Station|Famagusta Terminal",
    weekday: "14:00, 18:00", city_to_campus: "07:00, 11:00", sat: "", sun: "" }
};

// French route titles (translate the "REGION SHUTTLE" / "SHUTTLE" label, keep place names)
const FR_ROUTES = Object.assign({}, ROUTES, {
  nicosia: { ...ROUTES.nicosia, title: "NAVETTE DE LA RÉGION DE NICOSIA (LEFKOŞA)", type: "Circulaire" },
  kizilbas: { ...ROUTES.kizilbas, title: "NAVETTE DE LA RÉGION DE KIZILBAŞ", type: "Circulaire" }
  // others already contain place names only, kept identical
});

function set(obj, path, val) {
  const parts = path.split('.');
  let o = obj;
  for (let i = 0; i < parts.length - 1; i++) { o = o[parts[i]] = o[parts[i]] || {}; }
  o[parts[parts.length - 1]] = val;
}

function injectSteps(base, src, prefix) {
  Object.keys(src.steps).forEach(n => {
    set(base, prefix + '.steps.' + n + '.title', src === FR ? FR.steps[n].title : src.steps[n].title);
    set(base, prefix + '.steps.' + n + '.points', (src === FR ? FR.steps[n] : src).steps[n].points);
  });
  set(base, prefix + '.notes', src === FR ? FR.notes : src.notes);
}

// Build flat dot-path -> value for each locale, then merge into j.services as nested objects.
// Simpler: build nested objects directly.

// Helper to build nested from flat
function nest(paths) {
  const root = {};
  for (const [p, v] of Object.entries(paths)) {
    set(root, p, v);
  }
  return root;
}

const flatKeys = (o, p) => Object.entries(o).flatMap(([k, v]) => typeof v === 'object' && !(v && typeof v === 'object' && !Array.isArray(v)) ? flatKeys(v, p + k + '.') : [[p + k, Array.isArray(v) ? v : v]]);

// build nested services block
const FR_CAMPUS_TITLE = "Navette de l'UNEV et transports de campus";
const EN_CAMPUS_TITLE = "NEU Campus Shuttle Bus Services";
const FR_CAMPUS_DESC = "Transport planifié entre le campus de l'UNEV et les principales zones résidentielles et urbaines : Lefkoşa (Nicosia), Gönyeli, Yenikent, Kyrenia (Girne), Güzelyurt et Famagusta (Gazimağusa).";
const EN_CAMPUS_DESC = "Scheduled transportation for students and staff between the NEU Campus and major residential and city areas including Lefkoşa (Nicosia), Gönyeli, Yenikent, Kyrenia (Girne), Güzelyurt, and Famagusta (Gazimağusa).";

const shuttleLabelOverrides = {
  en: { weekdays: "Weekdays", saturday: "Saturday", sunday: "Sunday", timetable: "Timetable", campus_to_city: "Campus -> City", city_to_campus: "City -> Campus", no_timetable: "Refer to official NEU app for real-time updates." },
  fr: { weekdays: "Semaine", saturday: "Samedi", sunday: "Dimanche", timetable: "Horaires", campus_to_city: "Campus -> Ville", city_to_campus: "Ville -> Campus", no_timetable: "Reportez-vous à l'application officielle de l'UNEV pour les mises à jour en temps réel." },
  es: { weekdays: "Días laborables", saturday: "Sábado", sunday: "Domingo", timetable: "Horarios", campus_to_city: "Campus -> Ciudad", city_to_campus: "Ciudad -> Campus", no_timetable: "Consulte la aplicación oficial de la NEU para actualizaciones en tiempo real." },
  de: { weekdays: "Wochentage", saturday: "Samstag", sunday: "Sonntag", timetable: "Fahrpläne", campus_to_city: "Campus -> Stadt", city_to_campus: "Stadt -> Campus", no_timetable: "Weitere Fahrpläne finden Sie in der offiziellen NEU App." },
  pt: { weekdays: "Dias úteis", saturday: "Sábado", sunday: "Domingo", timetable: "Horários", campus_to_city: "Campus -> Cidade", city_to_campus: "Cidade -> Campus", no_timetable: "Consulte o aplicativo oficial da NEU para atualizações em tempo real." }
};

function buildServices(src, routes, lang) {
  const obj = {};
  obj.adakart = { title: src.adakart.title, description: src.adakart.description, steps: {}, notes: src.adakart.notes || [] };
  Object.keys(src.adakart.steps).forEach(n => {
    obj.adakart.steps[n] = { title: src.adakart.steps[n].title, points: src.adakart.steps[n].points };
  });
  obj.residence = { title: src.residence.title, description: src.residence.description, steps: {}, notes: src.residence.notes };
  Object.keys(src.residence.steps).forEach(n => {
    obj.residence.steps[n] = { title: src.residence.steps[n].title, points: src.residence.steps[n].points };
  });
  const isFR = lang === 'fr';
  obj.campus_shuttle = {
    title: isFR ? FR_CAMPUS_TITLE : EN_CAMPUS_TITLE,
    description: isFR ? FR_CAMPUS_DESC : EN_CAMPUS_DESC
  };
  // shuttle labels kept from existing file (merge), route data:
  obj.shuttle = Object.assign({}, src.shuttle || {});
  const labels = shuttleLabelOverrides[lang] || {};
  obj.shuttle.weekdays = labels.weekdays || "Weekdays";
  obj.shuttle.saturday = labels.saturday || "Saturday";
  obj.shuttle.sunday = labels.sunday || "Sunday";
  obj.shuttle.timetable = labels.timetable || "Timetable";
  obj.shuttle.campus_to_city = labels.campus_to_city || "Campus -> City";
  obj.shuttle.city_to_campus = labels.city_to_campus || "City -> Campus";
  obj.shuttle.no_timetable = labels.no_timetable || "Refer to official NEU app for real-time updates.";
  // route sub-objects
  Object.keys(routes).forEach(id => {
    const r = routes[id];
    obj.shuttle[id] = {
      title: r.title,
      type: r.type,
      stops: r.stops.split('|'),
      weekday: r.weekday,
      saturday: r.sat,
      sunday: r.sun
    };
    if (r.c_to_city) obj.shuttle[id].c_to_city = r.c_to_city;
    if (r.city_to_campus) obj.shuttle[id].city_to_campus = r.city_to_campus;
  });
  return obj;
}

// We need existing services.shuttle labels per language. Load them.
const out = {};
for (const lang of langs) {
  const p = 'public/locales/' + lang + '/translation.json';
  const j = JSON.parse(fs.readFileSync(p, 'utf8'));
  const existingShuttle = (j.services && j.services.shuttle) || {};
  const src = lang === 'fr' ? FR : EN;
  src.shuttle = existingShuttle;
  const routes = lang === 'fr' ? FR_ROUTES : ROUTES;
  const built = buildServices(src, routes, lang);
  if (!j.services) j.services = {};
  j.services = Object.assign({}, j.services, built);
  fs.writeFileSync(p, JSON.stringify(j, null, 2) + '\n');
  console.log(lang, 'services keys:', Object.keys(j.services).join(', '));
  console.log(lang, 'shuttle keys:', Object.keys(j.services.shuttle).join(', '));
}
