import { motion } from 'framer-motion';
import { HiDocumentText, HiClipboardCheck, HiExclamation, HiCheckCircle, HiHome, HiIdentification, HiAcademicCap, HiDeviceMobile } from 'react-icons/hi';
import { FaBus } from 'react-icons/fa';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import ShuttleService from '@/components/ShuttleService';
import { cn } from '@/lib/utils';

const services = [
  {
    id: 'adakart',
    icon: HiDeviceMobile, // Changed icon
    title: 'Adakart Registration', // Changed title
    description: 'Adakart Registration Procedure (Student Account – Near East University)', // New description
    steps: [
      {
        title: 'Step 1: Download the application',
        points: [
          'Go to Play Store or App Store.',
          'Search for Adakart and install the application.',
        ],
      },
      {
        title: 'Step 2: Create a standard Adakart account',
        points: [
          'Open the application.',
          'Click on “Agree and Start”.',
          'Read the instructions or click on “Skip”.',
          'Enter a phone number or an e-mail address.',
          'Receive a 4-digit verification code (SMS or e-mail).',
          'Enter the received code.',
          'Create a PIN code.',
        ],
      },
      {
        title: 'Step 3: Student status verification',
        points: [
          'Go to the Menu.',
          'Click on “Verify Student Registration”.',
          'Select Near East University.',
          'Enter the Student Number.',
          'Confirm.',
          'Choose the code reception method (e-mail or phone).',
          'Enter the received 6-digit verification code.',
        ],
      },
      {
        title: 'Step 4: Activation of the Student Adakart card',
        points: [
          'After confirmation, the Student Adakart card is automatically activated.',
        ],
      },
      {
        title: 'Step 5: Using the application',
        points: [
          'To display the QR Code, click on the central button.',
          'To consult bus routes and positions, click on “Routes”.',
        ],
      },
      {
        title: 'Step 6: Possible issues',
        points: [
          'If registration fails :',
          'check the student number,',
          'or go to the International Office if the university system is locked.',
        ],
      },
    ],
    documents: [], // No documents listed in the provided procedure
    notes: [], // No notes listed in the provided procedure
  },
  {
    id: 'residence-permit', // Changed ID to reflect new service
    icon: HiIdentification, // Keeping the same icon for now
    title: 'RESIDENCE PERMIT PROCEDURE (İKAMET) – NEU STUDENTS',
    description: 'Practical guides and procedures to facilitate your academic journey',
    steps: [
      {
        title: '1️ Registration at Near East University',
        points: [
          'Finalize your academic registration at Near East University',
          'Submit all your documents to the International Office',
          'Obtain your official student status',
          '⚠️ Without valid university registration, no permit application is possible.',
        ],
      },
      {
        title: '2️ Period granted by immigration',
        points: [
          'The immigration service grants between 30 and 90 days to new students',
          'In general: 60 to 90 days',
          'Some receive 30 days, others 60 or 90, it depends on the case',
          '⚠️ During this period, you must absolutely initiate and finalize the residence permit procedure.',
        ],
      },
      {
        title: '3️ Online residence permit application',
        points: [
          'Click on the official residence permit link: https://permissions.gov.ct.tr/login',
          'Choose Sign Up',
          'Fill in all requested information (passport, address, university, etc.)',
          'Create your account and log in',
          'Once logged in: Select “Student Residence Permit” (Student Permit)',
          'At this stage, your application will be approximately 40%.',
        ],
      },
      {
        title: '4️ Payment for medical examinations',
        points: [
          'You must pay the medical test fees',
          'The amount varies depending on the immigration service',
          'After payment: The system will indicate the hospital where to take the examinations',
          'Generally, it is Near East University Hospital',
        ],
      },
      {
        title: '5️ Mandatory medical examinations',
        points: [
          'At the hospital, you must mandatory undergo the following two examinations: Blood Test and X-Ray',
          '⚠️ If you only do one test, your results will not be validated. Both are mandatory.',
        ],
      },
      {
        title: '6️ Waiting for medical results',
        points: [
          'After the examinations, you must wait',
          'Once the results are available and validated: Your file goes from 40% to 60%',
        ],
      },
      {
        title: '7️ Residence permit tax payment',
        points: [
          'You must then pay the final permit tax',
          'The amount varies depending again on the immigration service',
          '💳 After payment of this tax: Your file automatically goes to 100% and Your permit application is complete',
        ],
      },
      {
        title: '8️ In case of problems (60%, 80%, blockage…)',
        points: [
          'It may happen that: The file remains at 60% or 80% or The system is blocked or A document is missing or not validated',
          'In this case: Go directly to the International Office of Near East University',
          'They will check your file and They will explain exactly what is missing or correct the problem',
        ],
      },
      {
        title: 'QUICK SUMMARY OF PERCENTAGES',
        points: [
          '40% : Online application completed',
          '60% : Medical examinations performed and validated',
          '100% : Permit tax paid → file completed',
        ],
      },
    ],
    documents: [], // No specific documents listed in the new procedure as separate items, rather embedded in steps
    notes: [
      '📌 Important advice: Never delay. Start the procedure as soon as you register at the university to avoid any problems with immigration.',
    ],
  },
  {
    id: 'campus-shuttle',
    icon: FaBus,
    title: 'NEU Campus Shuttle Bus Services',
    description: 'Scheduled transportation for students and staff between the NEU Campus and major residential and city areas including Lefkoşa (Nicosia), Gönyeli, Yenikent, Kyrenia (Girne), Güzelyurt, and Famagusta (Gazimağusa).',
    steps: [
      {
        title: 'NICOSIA (LEFKOŞA) REGION SHUTTLE',
        points: [
          '**Route Type:** Circular',
          '**Stops:** NEU Campus Main Station (8th Dormitory) -> Near East Bank -> Honda Stop -> Çangar Stop -> Kaymaklı Old Cemetery Stop -> Terminal Stop -> Girne Kapısı Stop -> Kumsal Park Stop -> Ministry of Health Stop -> Tepehome Stop -> Lefkoşa Hospital -> Fuar Stop -> NEU Faculty of Law Stop -> NEU Campus Main Station',
          '**Timetable:**',
          '- **Weekdays:** 06:45, 07:15, 08:15, 09:15, 10:15, 11:15, 12:15, 13:15, 14:15, 15:15, 16:15, 17:15, 18:15, 19:15',
          '- **Saturday:** 06:45, 07:15, 08:15, 10:15, 12:15, 14:15, 17:15, 18:15, 19:15, 20:15, 22:15',
          '- **Sunday:** 10:00, 12:00, 14:00, 16:00, 18:00',
        ],
      },
      {
        title: 'KIZILBAŞ REGION SHUTTLE',
        points: [
          '**Route Type:** Circular',
          '**Stops:** NEU Campus Main Station -> Near East Bank -> Hamitköy Primary School -> Aydem Market -> Cadde Mutfak -> Ayşe Muhtar -> Atatürk Teachers Academy -> Municipality Market -> Campaign Market -> Domuzcular Burnu -> Devpa -> NEU Faculty of Law Stop -> NEU Campus Main Station',
          '**Timetable:**',
          '- **Weekdays:** 07:15, 08:15, 09:15, 10:15, 11:15, 12:15, 13:15, 14:15, 15:15, 16:15, 17:15, 18:15, 19:15',
          '- **Saturday:** 07:15, 08:15, 10:15, 12:15, 14:15, 17:15, 18:15',
        ],
      },
      {
        title: 'LEFKOŞA – GÖNYELİ',
        points: [
          '**Stops:** NEU Campus Main Station -> Near East Bank -> Gönyeli Stadium Front -> Livera -> Yalçın Park -> Asker -> Büyük Kiler -> Deniz Stationery -> Little Kiler -> NEU Faculty of Law Stop -> NEU Campus Main Station',
          '**Timetable:**',
          '- **Weekdays:** 06:45, 07:15, 08:15, 09:15, 10:15, 11:15, 12:15, 13:15, 14:15, 15:15, 16:15, 17:15, 18:15, 19:15',
          '- **Saturday:** 07:15, 08:15, 10:15, 12:15, 14:15, 17:15, 18:15, 19:15, 20:15, 22:15',
          '- **Sunday:** 10:00, 12:00, 14:00, 16:00, 18:00',
        ],
      },
      {
        title: 'LEFKOŞA – YENİKENT / GÖNYELİ',
        points: [
          '**Stops:** NEU Campus Main Station -> Near East Bank -> Overpass Stop -> Arda Market -> Sarı Taşlar -> İr-Mar Market -> Talihsiz Market -> Ersoy Apartments -> NEU Faculty of Law Stop -> NEU Campus Main Station',
          '**Timetable:**',
          '- **Weekdays:** 07:15, 08:15, 09:15, 10:15, 11:15, 12:15, 13:15, 14:15, 15:15, 16:15, 17:15, 18:15, 19:15',
          '- **Saturday:** 07:15, 08:15, 10:15, 12:15, 14:15, 17:15, 18:15, 19:15, 20:15, 22:15',
          '- **Sunday:** 10:00, 12:00, 14:00, 16:00, 18:00',
        ],
      },
      {
        title: 'LEFKOŞA – YENİKENT',
        points: [
          '**Stops:** NEU Campus Main Station -> Near East Bank -> Demir Market -> Yeniyüzyıl School -> Metehan Roundabout -> Belça -> Little Kiler -> Arçelik -> Gönyeli Municipality -> Skylap -> NEU Faculty of Law Stop -> NEU Campus Main Station',
          '**Timetable:**',
          '- **Weekdays:** 07:15, 08:15, 09:15, 10:15, 11:15, 12:15, 13:15, 14:15, 15:15, 16:15, 17:15, 18:15, 19:15, 20:15, 22:15',
          '- **Saturday:** 07:15, 08:15, 10:15, 12:15, 14:15, 17:15, 18:15',
          '- **Sunday:** 10:00, 12:00, 14:00, 16:00, 18:00',
        ],
      },
      {
        title: 'NEU CAMPUS – KYRENIA (GİRNE)',
        points: [
          '**Stops:** NEU Campus Main Station -> Yılsay Lastikçi / Boğaz -> Girne Oto Galeri -> Göçmen Börekçi -> Dr. Suat Günsel University of Kyrenia -> Grand Pasha Hotel -> Kar Market -> Barış Parkı',
          '**Timetable:**',
          '- **Campus -> Kyrenia:** 07:00, 08:00, 10:00, 13:30, 15:30, 18:00',
          '- **Kyrenia -> Campus:** 07:30, 11:00, 13:00, 14:30, 17:00, 19:00',
        ],
      },
      {
        title: 'NEU CAMPUS – GÜZELYURT',
        points: [
          '**Stops:** NEU Campus Main Station <-> Güzelyurt Terminal',
          '**Timetable:**',
          '- **Campus -> Güzelyurt:** 08:00, 14:00, 18:00',
          '- **Güzelyurt -> Campus:** 07:00',
        ],
      },
      {
        title: 'NEU CAMPUS – FAMAGUSTA (GAZİMAĞUSA)',
        points: [
          '**Stops:** NEU Campus Main Station <-> Famagusta Terminal',
          '**Timetable:**',
          '- **Campus -> Famagusta:** 14:00, 18:00',
          '- **Famagusta -> Campus:** 07:00, 11:00',
        ],
      },
    ],
    documents: [],
    notes: [
      'Shuttle schedules may be subject to change due to operational or traffic conditions.',
      'Passengers should arrive at shuttle stops at least 5 minutes before the scheduled departure time.'
    ]
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

export const AssistanceOrientationServicesPage = () => {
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
              Student Assistance and Orientation Services
            </h1>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              Practical guides and procedures to facilitate your academic journey
            </p>
          </motion.div>
        </div>
      </section>

      {/* Services Overview */}
      <section className="py-16 lg:py-24">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-4">
              Our Assistance and Orientation Services
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Select a service to see the details and steps to follow
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid md:grid-cols-3 gap-6 mb-16"
          >
            {services.map((service) => (
              <motion.a
                key={service.id}
                href={`#${service.id}`}
                variants={itemVariants}
                className="p-6 bg-card rounded-xl shadow-card border border-border card-hover text-center group"
              >
                <div className="w-16 h-16 rounded-2xl bg-congo-blue/10 flex items-center justify-center mx-auto mb-4 group-hover:bg-congo-blue group-hover:text-primary-foreground transition-colors">
                  <service.icon className="w-8 h-8 text-congo-blue group-hover:text-primary-foreground transition-colors" />
                </div>
                <h3 className="text-xl font-heading font-bold text-foreground mb-2">
                  {service.title}
                </h3>
                <p className="text-muted-foreground text-sm">
                  {service.description}
                </p>
              </motion.a>
            ))}
          </motion.div>

          {/* Detailed Services */}
          <div className="space-y-16">
            {services.map((service, serviceIndex) => (
              <motion.div
                key={service.id}
                id={service.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="scroll-mt-32"
              >
                <div className="bg-card rounded-2xl shadow-card border border-border overflow-hidden">
                  {/* Header */}
                  <div className="bg-primary p-6 lg:p-8">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-xl bg-primary-foreground/10 flex items-center justify-center">
                        <service.icon className="w-7 h-7 text-primary-foreground" />
                      </div>
                      <div>
                        <h3 className="text-2xl font-heading font-bold text-primary-foreground">
                          {service.title}
                        </h3>
                        <p className="text-primary-foreground/70">{service.description}</p>
                      </div>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-6 lg:p-8">
                    {service.id === 'campus-shuttle' ? (
                      <ShuttleService service={service} />
                    ) : (
                      <div className="grid lg:grid-cols-2 gap-8">
                        {/* Steps */}
                        <div className="lg:border-r lg:border-border lg:pr-8">
                          <h4 className="flex items-center gap-2 text-xl font-heading font-bold text-foreground mb-8">
                            <HiClipboardCheck className="w-6 h-6 text-congo-blue" />
                            Step-by-Step Procedure
                          </h4>
                          
                          <div className="space-y-0 relative">
                            {/* Vertical Line */}
                            <div className="absolute left-[19px] top-2 bottom-2 w-0.5 bg-gradient-to-b from-congo-blue via-congo-yellow to-congo-red opacity-20" />
                            
                            {service.steps.map((majorStep, majorIndex) => (
                              <div key={majorIndex} className="relative pl-12 pb-10 last:pb-0">
                                {/* Dot */}
                                <div className="absolute left-0 top-0 w-10 h-10 rounded-full bg-background border-2 border-primary flex items-center justify-center z-10 shadow-sm">
                                  <span className="text-sm font-bold text-primary">{majorIndex + 1}</span>
                                </div>
                                
                                <div className="pt-1">
                                  <h5 className="text-lg font-heading font-bold text-foreground mb-3 leading-tight">
                                    {majorStep.title}
                                  </h5>
                                  <div className="bg-muted/30 rounded-xl p-4 border border-border/50">
                                    <ul className="space-y-2.5">
                                      {majorStep.points.map((point, pointIndex) => (
                                        <li key={pointIndex} className="text-muted-foreground text-sm flex items-start gap-2.5">
                                          <div className="w-1.5 h-1.5 rounded-full bg-congo-blue/40 mt-1.5 flex-shrink-0" />
                                          <span className="leading-relaxed">
                                            {point.startsWith('https') ? (
                                              <a href={point} target="_blank" rel="noopener noreferrer" className="text-congo-blue hover:underline break-all font-medium">
                                                {point}
                                              </a>
                                            ) : point}
                                          </span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Documents */}
                        <div className="lg:pl-4">
                          <div className="sticky top-32">
                            <h4 className="flex items-center gap-2 text-xl font-heading font-bold text-foreground mb-8">
                              <HiDocumentText className="w-6 h-6 text-congo-yellow" />
                              Checklist & Files
                            </h4>
                            
                            <div className="bg-muted/20 rounded-2xl p-6 border border-border">
                              {service.documents.length > 0 ? (
                                <ul className="space-y-4">
                                  {service.documents.map((doc, index) => (
                                    <li key={index} className="flex items-start gap-4 p-3 rounded-xl hover:bg-background transition-colors border border-transparent hover:border-border/50 group">
                                      <div className={cn(
                                        "w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors",
                                        doc.required ? "bg-congo-blue/10 text-congo-blue" : "bg-muted text-muted-foreground"
                                      )}>
                                        {doc.required ? <HiCheckCircle className="w-4 h-4" /> : <div className="w-2 h-2 rounded-full bg-current opacity-30" />}
                                      </div>
                                      <div>
                                        <p className={cn(
                                          "text-sm font-medium leading-tight",
                                          doc.required ? "text-foreground" : "text-muted-foreground"
                                        )}>
                                          {doc.name}
                                          {doc.required && <span className="text-congo-red ml-1">*</span>}
                                        </p>
                                        {doc.required && <p className="text-[10px] uppercase tracking-wider text-congo-red/60 font-bold mt-1">Required</p>}
                                      </div>
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <div className="text-center py-6">
                                  <HiClipboardCheck className="w-12 h-12 text-muted-foreground/20 mx-auto mb-3" />
                                  <p className="text-sm text-muted-foreground italic">Refer to the steps for embedded document links.</p>
                                </div>
                              )}
                              
                              <div className="mt-8 pt-6 border-t border-border/50">
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                  <span className="text-congo-red font-bold mr-1">*</span> 
                                  Indicates mandatory items. Ensure you have originals and copies where applicable.
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    {/* Notes */}
                    {service.notes.length > 0 && (
                      <div className="mt-6 p-4 bg-congo-yellow/10 rounded-xl border border-congo-yellow/20">
                        <h4 className="flex items-center gap-2 text-sm font-heading font-bold text-foreground mb-2">
                          <HiExclamation className="w-5 h-5 text-congo-yellow" />
                          Important Notes
                        </h4>
                        <ul className="space-y-1">
                          {service.notes.map((note, index) => (
                            <li key={index} className="text-sm text-muted-foreground flex items-start gap-2">
                              <span className="text-congo-yellow">•</span>
                              {note}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Print Button */}
                    <div className="mt-6 flex justify-end">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.print()}
                      >
                        Print this page
                      </Button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="py-16 lg:py-24 bg-secondary/30">
        <div className="section-container text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-6">
              Need Help?
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto mb-8 text-lg">
              Our team is available to answer your questions and assist you in your procedures.
            </p>
            <Link to="/contact">
              <Button variant="hero" size="xl">
                Contact Us
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default AssistanceOrientationServicesPage;
