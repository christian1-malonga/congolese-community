import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../components/ui/select';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { User, Home, BookOpen, Heart, CheckCircle2, ArrowRight, ArrowLeft, ShieldCheck, MapPin, Briefcase, Clock, FileDown, ClipboardList } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { KeepNames } from '@/components/KeepNames';
import { Card } from '../components/ui/card';
import { isAxiosError } from 'axios';
import { createCensus, fetchCurrentUser } from '../api/api';
import { CensusDetails } from '../components/portal/CensusDetails';
import { CensusPdfButtons } from '../components/portal/CensusPdfButtons';
import { censusSections, STUDY_LEVELS } from '../components/portal/censusFields';
import { PassportCountdown } from '../components/portal/PassportCountdown';
import { formatDate } from '../components/portal/labels';
import { FacultyPicker } from '../components/census/FacultyPicker';
import { PassportInput } from '../components/census/PassportFile';
import type { CensusData, User as Account } from '../types';

const MONTHS_FR = [
  { value: '01', label: 'Janvier' },
  { value: '02', label: 'Février' },
  { value: '03', label: 'Mars' },
  { value: '04', label: 'Avril' },
  { value: '05', label: 'Mai' },
  { value: '06', label: 'Juin' },
  { value: '07', label: 'Juillet' },
  { value: '08', label: 'Août' },
  { value: '09', label: 'Septembre' },
  { value: '10', label: 'Octobre' },
  { value: '11', label: 'Novembre' },
  { value: '12', label: 'Décembre' },
];

const HERO_POINTS = [
  { icon: Clock, label: 'Environ 5 minutes' },
  { icon: ShieldCheck, label: 'Données protégées' },
  { icon: FileDown, label: 'Votre fiche en PDF' },
];

const CITIES_CYPRUS = ['Lefkoşa', 'Girne', 'Lefke', 'Mağusa', 'Güzelyurt'];

/** What is still missing in a step: the field it belongs to, its name, and what is wrong when it is not simply empty. */
interface MissingField { id: string; label: string; hint?: string }

const YOUNGEST = 15;
const PASSPORT_NUMBER = /^[A-Z]{0,3}\d{5,10}$/;
const cleanPassport = (value: string) => value.toUpperCase().replace(/[\s-]/g, '');

const DateSelector = ({
  id,
  value,
  onChange,
  startYear = 1950,
  endYear = new Date().getFullYear() + 10,
}: {
  id: string;
  value: string;
  onChange: (val: string) => void;
  startYear?: number;
  endYear?: number;
}) => {
  const [parts, setParts] = useState({ year: '', month: '', day: '' });

  useEffect(() => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [year, month, day] = value.split('-');
      setParts({ year, month, day });
    } else if (!value) {
      setParts({ year: '', month: '', day: '' });
    }
  }, [value]);

  const days = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'));
  const years = Array.from({ length: endYear - startYear + 1 }, (_, i) => String(endYear - i));

  const updateDate = (key: 'year' | 'month' | 'day', nextValue: string) => {
    const nextParts = { ...parts, [key]: nextValue };
    setParts(nextParts);
    if (nextParts.year && nextParts.month && nextParts.day) {
      onChange(`${nextParts.year}-${nextParts.month}-${nextParts.day}`);
    } else {
      onChange('');
    }
  };

  return (
    <div className="grid grid-cols-3 gap-2" id={id}>
      <Select value={parts.day} onValueChange={(day) => updateDate('day', day)}>
        <SelectTrigger className="h-11 bg-background">
          <SelectValue placeholder="Jour" />
        </SelectTrigger>
        <SelectContent>
          {days.map((d) => (
            <SelectItem key={d} value={d}>{d}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={parts.month} onValueChange={(month) => updateDate('month', month)}>
        <SelectTrigger className="h-11 bg-background">
          <SelectValue placeholder="Mois" />
        </SelectTrigger>
        <SelectContent>
          {MONTHS_FR.map((m) => (
            <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={parts.year} onValueChange={(year) => updateDate('year', year)}>
        <SelectTrigger className="h-11 bg-background">
          <SelectValue placeholder="Année" />
        </SelectTrigger>
        <SelectContent>
          {years.map((y) => (
            <SelectItem key={y} value={y}>{y}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

const CensusPage = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [savedCensus, setSavedCensus] = useState<CensusData | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [passportFile, setPassportFile] = useState<File | null>(null);
  // The step whose missing answers are shown in red: only after the person tried to leave it.
  const [checkedStep, setCheckedStep] = useState<number | null>(null);
  const formTop = useRef<HTMLOListElement>(null);
  const { toast } = useToast();
  const { t } = useTranslation();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    postName: '',
    gender: '',
    status: '', // 'student' or 'worker'
    student_number: '',
    faculty: '',
    department: '',
    profession: '',
    home_country_residence: '',
    street_name: '', // Avenue name
    building_name: '',
    door_number: '',
    city_of_residence: '',
    latitude: '',
    longitude: '',
    email: '',
    phone_number: '',
    whatsapp_number: '',
    level_of_study: '',
    year_of_arrival: '',
    passport_number: '',
    passport_expiration_date: '',
    date_of_birth: '',
    place_of_birth: '',
    is_ill: '',
    illness_type: '',
    other_illness: '',
    father_name: '',
    father_phone: '',
    mother_name: '',
    mother_phone: '',
  });

  useEffect(() => {
    fetchCurrentUser().then(({ user }) => {
      setAccount(user);
      if (user?.email) setFormData((previous) => ({ ...previous, email: previous.email || user.email }));
    }).catch(() => undefined);
  }, []);

  // Merges into the latest state, so a phone filling several fields at once loses nothing.
  const updateForm = (values: Partial<typeof formData>) => setFormData((previous) => ({ ...previous, ...values }));

  const handleStatusChange = (status: 'student' | 'worker') => {
    setFormData((previous) => ({ ...previous, status }));
  };

  const steps = [
    { number: 1, title: 'Identité', description: 'Informations personnelles', icon: User },
    { number: 2, title: 'Résidence', description: 'Adresse & Contact', icon: Home },
    { number: 3, title: 'Études / Profession', description: 'Statut & Passeport', icon: BookOpen },
    { number: 4, title: 'Urgence & Santé', description: 'Contacts parents & Santé', icon: Heart },
  ];

  const handleGeolocation = () => {
    if (!navigator.geolocation) {
      toast({ title: 'Erreur', description: 'La géolocalisation n\'est pas supportée par votre navigateur.', variant: 'destructive' });
      return;
    }
    setIsGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFormData(prev => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(7),
          longitude: pos.coords.longitude.toFixed(7)
        }));
        setIsGettingLocation(false);
        toast({ title: 'Succès', description: 'Géolocalisation enregistrée avec succès.' });
      },
      (err) => {
        setIsGettingLocation(false);
        toast({ title: 'Erreur de géolocalisation', description: err.message, variant: 'destructive' });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  /** Lists, in plain words, what still blocks the given step. Empty when the step is complete. */
  const missingFields = (step: number): MissingField[] => {
    const hasValue = (value: string) => value.trim().length > 0;
    const isCompleteDate = (value: string) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
      const [year, month, day] = value.split('-').map(Number);
      const parsed = new Date(year, month - 1, day);
      return parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day;
    };
    const today = new Date().toISOString().slice(0, 10);
    const missing: MissingField[] = [];
    const need = (ok: boolean, id: string, label: string, hint?: string) => { if (!ok) missing.push({ id, label, hint }); };
    const text = (id: keyof typeof formData, label: string) => need(hasValue(formData[id]), id, label);
    const date = (id: keyof typeof formData, label: string) => need(isCompleteDate(formData[id]), id, label, 'Choisissez un jour, un mois et une année qui existent.');
    switch (step) {
      case 1:
        text('lastName', 'Nom');
        text('postName', 'Post-nom');
        text('firstName', 'Prénom');
        text('place_of_birth', 'Lieu de naissance');
        date('date_of_birth', 'Date de naissance');
        if (isCompleteDate(formData.date_of_birth)) need(formData.date_of_birth <= today, 'date_of_birth', 'Date de naissance', 'Cette date est dans le futur.');
        text('gender', 'Genre');
        text('status', 'Statut à Chypre du Nord');
        if (formData.status === 'student') text('student_number', 'Numéro étudiant');
        break;
      case 2:
        text('home_country_residence', 'Adresse en RDC');
        text('street_name', 'Nom de l’avenue');
        text('city_of_residence', 'Ville');
        text('building_name', 'Nom du bâtiment');
        text('door_number', 'Numéro de porte');
        need(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim()), 'email', 'Email', hasValue(formData.email) ? 'Cette adresse n’est pas complète. Exemple : nom@gmail.com' : undefined);
        text('phone_number', 'Téléphone (Chypre)');
        text('whatsapp_number', 'Numéro WhatsApp');
        break;
      case 3:
        if (formData.status === 'student') {
          text('faculty', 'Faculté');
          text('department', 'Département');
          text('level_of_study', 'Niveau d’études');
        } else {
          text('profession', 'Profession');
        }
        date('year_of_arrival', 'Date d’arrivée à Chypre du Nord');
        need(PASSPORT_NUMBER.test(cleanPassport(formData.passport_number)), 'passport_number', 'Numéro du passeport', hasValue(formData.passport_number) ? 'Ce numéro n’est pas complet. Exemple : OB1234567' : undefined);
        date('passport_expiration_date', 'Date d’expiration du passeport');
        need(Boolean(passportFile), 'passport_file', 'Copie du passeport');
        break;
      case 4:
        text('is_ill', 'Suivi de santé (Oui ou Non)');
        if (formData.is_ill === 'yes') {
          text('illness_type', 'Catégorie de santé');
          if (formData.illness_type === 'other') text('other_illness', 'Précision sur la santé');
        }
        text('father_name', 'Nom du père');
        text('father_phone', 'Téléphone du père');
        text('mother_name', 'Nom de la mère');
        text('mother_phone', 'Téléphone de la mère');
        break;
      default:
        break;
    }
    return missing;
  };

  const validateStep = (step: number): boolean => missingFields(step).length === 0;

  const warnMissing = (step: number) => {
    setCheckedStep(step);
    toast({
      title: 'Formulaire incomplet',
      description: `À compléter : ${missingFields(step).map(({ label }) => label).join(', ')}.`,
      variant: 'destructive',
    });
    // The page goes to the first answer to give, once it is shown in red.
    window.setTimeout(() => {
      const field = document.querySelector('[data-problem]')?.parentElement;
      field?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (window.matchMedia('(pointer: fine)').matches) field?.querySelector<HTMLElement>('input, button')?.focus({ preventScroll: true });
    }, currentStep === step ? 50 : 700);
  };

  /** Shows a step from its beginning, without the top of the page above it. */
  const openStep = (step: number) => {
    setCurrentStep(step);
    window.setTimeout(() => formTop.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const problems = checkedStep === currentStep ? missingFields(currentStep) : [];
  const problem = (id: string) => {
    const found = problems.find((item) => item.id === id);
    return found ? <p data-problem role="alert" className="text-sm font-semibold text-congo-red">{found.hint ?? 'À compléter'}</p> : null;
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      toast({
        title: 'Étape complétée',
        description: 'Les informations de cette étape ont été validées.',
      });
      openStep(Math.min(currentStep + 1, steps.length));
    } else {
      warnMissing(currentStep);
    }
  };

  const prevStep = () => openStep(Math.max(currentStep - 1, 1));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const incomplete = steps.map((step) => step.number).find((number) => !validateStep(number));
    if (incomplete || !passportFile) {
      setCurrentStep(incomplete ?? 3);
      warnMissing(incomplete ?? 3);
      return;
    }

    setIsSubmitting(true);

    const dataToSend = {
      first_name: formData.firstName,
      last_name: formData.lastName,
      post_name: formData.postName || null,
      gender: formData.gender,
      status: formData.status,
      student_number: formData.status === 'student' ? formData.student_number || null : null,
      faculty: formData.status === 'student' ? formData.faculty || null : null,
      department: formData.status === 'student' ? formData.department || null : null,
      profession: formData.status === 'worker' ? formData.profession || null : null,
      home_country_residence: formData.home_country_residence,
      street_name: formData.street_name || null,
      building_name: formData.building_name || null,
      door_number: formData.door_number || null,
      city_of_residence: formData.city_of_residence,
      latitude: formData.latitude ? parseFloat(formData.latitude) : null,
      longitude: formData.longitude ? parseFloat(formData.longitude) : null,
      level_of_study: formData.status === 'student' ? formData.level_of_study || null : null,
      year_of_arrival: formData.year_of_arrival || null,
      email: formData.email,
      phone_number: formData.phone_number || null,
      whatsapp_number: formData.whatsapp_number || null,
      passport_number: cleanPassport(formData.passport_number) || null,
      passport_expiration_date: formData.passport_expiration_date || null,
      date_of_birth: formData.date_of_birth,
      place_of_birth: formData.place_of_birth,
      is_ill: formData.is_ill === 'yes',
      illness_type: formData.illness_type || null,
      other_illness: formData.other_illness || null,
      father_name: formData.father_name || null,
      father_phone: formData.father_phone || null,
      mother_name: formData.mother_name || null,
      mother_phone: formData.mother_phone || null,
    };

    try {
      setSavedCensus(await createCensus(dataToSend, passportFile));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error: unknown) {
      console.error('Error submitting census data:', error);
      const data: unknown = isAxiosError(error) && error.response?.status === 400 ? error.response.data : null;
      const labels: Record<string, string> = { passport_file: 'Copie du passeport', ...Object.fromEntries(censusSections.flatMap((section) => section.fields.map(([field, label]) => [field, label]))) };
      const problems = data && typeof data === 'object'
        ? Object.entries(data).map(([field, message]) => `${labels[field] ?? field} : ${Array.isArray(message) ? message.join(' ') : message}`)
        : [];
      toast({
        title: 'Échec de l\'enregistrement',
        description: problems.length
          ? problems.join(' ')
          : isAxiosError(error) && error.response?.status === 429
            ? 'Trop d’essais en peu de temps. Vos réponses sont gardées sur cette page : réessayez dans une heure.'
            : !isAxiosError(error) || !error.response
              ? 'Le serveur ne répond pas. Vérifiez votre connexion internet puis réessayez : vos réponses sont gardées sur cette page.'
              : 'Une erreur s\'est produite lors de l\'enregistrement de vos données. Veuillez réessayer.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (savedCensus) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-background px-4 py-10 md:py-16">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-4xl space-y-6">
          <div className="rounded-3xl border border-emerald-200 bg-card p-6 text-center shadow-xl md:p-10">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-lg">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h1 className="text-2xl md:text-3xl">Merci, {savedCensus.first_name}. Votre recensement est enregistré.</h1>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">Téléchargez votre fiche maintenant pour la garder sur votre téléphone ou l’imprimer.</p>
            <CensusPdfButtons census={savedCensus} className="mt-6 justify-center" />
            {savedCensus.passport_expiration_date && (
              <div className="mx-auto mt-8 max-w-xl">
                <p className="mb-3 text-sm">Expiration du passeport : <strong>{formatDate(savedCensus.passport_expiration_date)}</strong></p>
                <PassportCountdown expiration={savedCensus.passport_expiration_date} />
              </div>
            )}
            <div className="mt-6 border-t border-border pt-6">
              <p className="text-sm text-muted-foreground">{account ? 'Votre fiche est aussi dans votre espace membre.' : `Créez votre compte avec ${savedCensus.email} pour retrouver cette fiche et suivre vos cotisations.`}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <Button onClick={() => (window.location.href = account ? '/portal#recensement' : '/login#inscription')}>{account ? 'Ouvrir mon espace' : 'Créer mon compte'}</Button>
                <Button variant="outline" onClick={() => (window.location.href = '/')}>Retour à l’accueil</Button>
              </div>
            </div>
          </div>
          <CensusDetails census={savedCensus} />
        </motion.div>
      </div>
    );
  }

  if (account?.census_record) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-gradient-to-b from-emerald-50 to-background p-4">
        <div className="w-full max-w-lg rounded-3xl border border-emerald-200 bg-card p-6 text-center shadow-xl md:p-10">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-lg"><CheckCircle2 className="h-9 w-9" /></span>
          <h1 className="mt-4 text-2xl">Votre recensement est déjà fait</h1>
          <p className="mt-2 text-muted-foreground">Consultez, modifiez ou téléchargez votre fiche depuis votre espace membre.</p>
          <Button className="mt-6" onClick={() => (window.location.href = '/portal#recensement')}>Voir ma fiche</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <section className="relative overflow-hidden bg-hero text-primary-foreground">
        <div className="section-container relative py-14 md:py-20">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="max-w-3xl">
            <div className="congo-stripe mb-6 w-24 rounded-full" />
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary-foreground/70"><KeepNames>Communauté congolaise de NEU</KeepNames></p>
            <h1 className="mt-3 font-heading text-4xl font-bold leading-tight lg:text-5xl">Recensement de la communauté</h1>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-primary-foreground/85">
              Faites-vous connaître : la communauté pourra vous accueillir, vous rappeler l’expiration de votre passeport et vous joindre en cas d’urgence.
            </p>
            <ul className="mt-6 flex flex-wrap gap-2 text-sm font-semibold">
              {HERO_POINTS.map(({ icon: Icon, label }) => (
                <li key={label} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5">
                  <Icon className="h-4 w-4 text-congo-yellow" aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </section>

      <section className="section-container py-10 md:py-14">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0">
          {/* Stepper */}
          <ol ref={formTop} className="mb-6 grid scroll-mt-28 grid-cols-4 gap-2" aria-label="Étapes du recensement">
            {steps.map((step) => {
              const done = currentStep > step.number;
              const active = currentStep === step.number;
              const Icon = step.icon;
              return (
                <li key={step.number}>
                  <button
                    type="button"
                    disabled={!done}
                    onClick={() => openStep(step.number)}
                    aria-current={active ? 'step' : undefined}
                    className={cn(
                      'flex w-full flex-col items-center gap-2 rounded-2xl border p-3 text-center transition-colors md:flex-row md:text-left',
                      active && 'border-congo-blue bg-congo-blue text-white shadow-lg',
                      done && 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
                      !active && !done && 'border-border bg-card text-muted-foreground',
                    )}
                  >
                    <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', active ? 'bg-white/20' : done ? 'bg-emerald-500 text-white' : 'bg-muted')}>
                      {done ? <CheckCircle2 className="h-5 w-5" aria-hidden="true" /> : <Icon className="h-5 w-5" aria-hidden="true" />}
                    </span>
                    <span className="min-w-0">
                      <span className={cn('block text-xs font-semibold uppercase tracking-wider', active ? 'text-white/70' : 'opacity-70')}>Étape {step.number}</span>
                      <span className="hidden text-sm font-bold leading-tight sm:block">{step.title}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <Card className="overflow-hidden rounded-3xl border-border/60 shadow-xl">
            <form onSubmit={handleSubmit} noValidate className="census-form">
              <div className="flex items-center gap-4 border-b border-border bg-muted/40 px-6 py-4 md:px-10">
                {(() => { const Icon = steps[currentStep - 1].icon; return <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-congo-blue/10 text-congo-blue"><Icon className="h-5 w-5" aria-hidden="true" /></span>; })()}
                <div className="min-w-0 flex-1">
                  <p className="font-heading text-base font-bold">{`Étape ${currentStep} sur ${steps.length}`}</p>
                  <p className="truncate text-sm text-muted-foreground">{currentStep < steps.length ? `Ensuite : ${steps[currentStep].title}` : 'Dernière étape'}</p>
                </div>
                <span className="hidden font-heading text-2xl font-bold text-congo-blue sm:block">{`${Math.round(((currentStep - 1) / steps.length) * 100)}\u00a0%`}</span>
              </div>
              <div className="h-1 bg-muted"><div className="h-full bg-gradient-to-r from-congo-blue via-congo-yellow to-congo-red transition-all duration-500" style={{ width: `${((currentStep - 1) / steps.length) * 100}%` }} /></div>
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStep}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.3 }}
                  className="p-6 md:p-10"
                >
                  {/* STEP 1 */}
                  {currentStep === 1 && (
                    <div className="space-y-8">
                      <div>
                        <h3 className="mb-1 font-heading text-2xl font-bold md:text-3xl">Informations Personnelles</h3>
                        <p className="text-muted-foreground text-sm">Veuillez renseigner votre identité et votre statut.</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-2">
                          <Label htmlFor="lastName">Nom <span className="text-congo-red">*</span></Label>
                          {problem('lastName')}
                          <Input
                            className="h-11"
                            id="lastName"
                            maxLength={100}
                            value={formData.lastName}
                            onChange={(e) => updateForm({ lastName: e.target.value })}
                            placeholder="Nom de famille"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="postName">Post-Nom <span className="text-congo-red">*</span></Label>
                          {problem('postName')}
                            <Input
                              className="h-11"
                              id="postName"
                              maxLength={100}
                              value={formData.postName}
                              onChange={(e) => updateForm({ postName: e.target.value })}
                              placeholder="Post-nom"
                            />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="firstName">Prénom <span className="text-congo-red">*</span></Label>
                          {problem('firstName')}
                          <Input
                            className="h-11"
                            id="firstName"
                            maxLength={100}
                            value={formData.firstName}
                            onChange={(e) => updateForm({ firstName: e.target.value })}
                            placeholder="Prénom"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="place_of_birth">Lieu de naissance <span className="text-congo-red">*</span></Label>
                          {problem('place_of_birth')}
                          <Input
                            className="h-11"
                            id="place_of_birth"
                            maxLength={200}
                            value={formData.place_of_birth}
                            onChange={(e) => updateForm({ place_of_birth: e.target.value })}
                            placeholder="Ex: Kinshasa, Lubumbashi..."
                          />
                        </div>

                        {/* Date of birth selector */}
                        <div className="space-y-2 md:col-span-2">
                          <Label htmlFor="date_of_birth">Date de naissance <span className="text-congo-red">*</span></Label>
                          {problem('date_of_birth')}
                          <DateSelector
                            id="date_of_birth"
                            value={formData.date_of_birth}
                            onChange={(val) => updateForm({ date_of_birth: val })}
                            startYear={1950}
                            endYear={new Date().getFullYear() - YOUNGEST}
                          />
                        </div>

                        {/* Gender */}
                        <div className="space-y-4 pt-4 border-t border-border/50">
                          <Label className="text-base font-bold">Genre <span className="text-congo-red">*</span></Label>
                          {problem('gender')}
                          <RadioGroup
                            value={formData.gender}
                            onValueChange={(val) => updateForm({ gender: val })}
                            className="flex gap-8"
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="Male" id="male" />
                              <Label htmlFor="male" className="font-normal cursor-pointer">Masculin</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="Female" id="female" />
                              <Label htmlFor="female" className="font-normal cursor-pointer">Féminin</Label>
                            </div>
                          </RadioGroup>
                        </div>

                        {/* Status (Student / Worker) */}
                        <div className="space-y-4 pt-4 border-t border-border/50">
                          <Label className="text-base font-bold">Statut à Chypre du Nord <span className="text-congo-red">*</span></Label>
                          {problem('status')}
                          <div className="grid grid-cols-1 gap-3 min-[430px]:grid-cols-2 md:grid-cols-1 xl:grid-cols-2" role="radiogroup" aria-label="Statut à Chypre du Nord">
                            <button
                              type="button"
                              role="radio"
                              aria-checked={formData.status === 'student'}
                              onClick={() => handleStatusChange('student')}
                              className={cn(
                                'flex items-center space-x-3 rounded-xl border p-4 text-left transition-all',
                                formData.status === 'student' ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-border hover:bg-muted/50'
                              )}
                            >
                              <span className={cn('flex h-4 w-4 items-center justify-center rounded-full border border-primary', formData.status === 'student' && 'bg-primary')}>
                                {formData.status === 'student' && <span className="h-2 w-2 rounded-full bg-primary-foreground" />}
                              </span>
                              <span className="flex items-center gap-2 font-medium">
                                <BookOpen className="w-4 h-4 text-congo-blue" />
                                Étudiant
                              </span>
                            </button>
                            <button
                              type="button"
                              role="radio"
                              aria-checked={formData.status === 'worker'}
                              onClick={() => handleStatusChange('worker')}
                              className={cn(
                                'flex items-center space-x-3 rounded-xl border p-4 text-left transition-all',
                                formData.status === 'worker' ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-border hover:bg-muted/50'
                              )}
                            >
                              <span className={cn('flex h-4 w-4 items-center justify-center rounded-full border border-primary', formData.status === 'worker' && 'bg-primary')}>
                                {formData.status === 'worker' && <span className="h-2 w-2 rounded-full bg-primary-foreground" />}
                              </span>
                              <span className="flex items-center gap-2 font-medium">
                                <Briefcase className="w-4 h-4 text-congo-green" />
                                Travailleur
                              </span>
                            </button>
                          </div>
                        </div>

                        {formData.status === 'student' && (
                          <div className="md:col-span-2">
                            <Label htmlFor="student_number">Numéro Étu. (Student Number) <span className="text-congo-red">*</span></Label>
                            {problem('student_number')}
                            <Input
                              className="h-11 mt-2"
                              id="student_number"
                              maxLength={50}
                              placeholder="Ex: 20234567"
                              value={formData.student_number}
                              onChange={(e) => updateForm({ student_number: e.target.value })}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* STEP 2 */}
                  {currentStep === 2 && (
                    <div className="space-y-8">
                      <div>
                        <h3 className="mb-1 font-heading text-2xl font-bold md:text-3xl">Adresse & Coordonnées</h3>
                        <p className="text-muted-foreground text-sm">Veuillez spécifier votre domicile à Chypre et en RDC.</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="md:col-span-2 space-y-2">
                          <Label htmlFor="home_country_residence">Adresse en RDC (Ville, Commune, Quartier) <span className="text-congo-red">*</span></Label>
                          {problem('home_country_residence')}
                          <Input
                            className="h-11"
                            id="home_country_residence"
                            maxLength={500}
                            placeholder="Ex: Kinshasa, Gombe, Av. de la Justice N°12"
                            value={formData.home_country_residence}
                            onChange={(e) => updateForm({ home_country_residence: e.target.value })}
                          />
                        </div>

                        <div className="md:col-span-2 pt-4 border-t border-border/50">
                          <h4 className="mb-4 flex items-center gap-2 font-heading text-lg font-bold before:h-5 before:w-1 before:rounded-full before:bg-congo-blue">Résidence à Chypre du Nord</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                              <Label htmlFor="street_name">Nom de l’avenue <span className="text-congo-red">*</span></Label>
                              {problem('street_name')}
                              <Input
                                className="h-11"
                                id="street_name"
                                maxLength={200}
                                placeholder="Nom de l'avenue"
                                value={formData.street_name}
                                onChange={(e) => updateForm({ street_name: e.target.value })}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="city_of_residence">Ville <span className="text-congo-red">*</span></Label>
                              {problem('city_of_residence')}
                              <Select
                                value={formData.city_of_residence}
                                onValueChange={(val) => updateForm({ city_of_residence: val })}
                              >
                                <SelectTrigger className="h-11 bg-background">
                                  <SelectValue placeholder="Sélectionnez la ville" />
                                </SelectTrigger>
                                <SelectContent>
                                  {CITIES_CYPRUS.map((city) => (
                                    <SelectItem key={city} value={city}>
                                      {city}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="building_name">Nom du bâtiment <span className="text-congo-red">*</span></Label>
                              {problem('building_name')}
                              <Input
                                className="h-11"
                                id="building_name"
                                maxLength={200}
                                placeholder="Nom de la résidence / bâtiment"
                                value={formData.building_name}
                                onChange={(e) => updateForm({ building_name: e.target.value })}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="door_number">Numéro de porte (appartement) <span className="text-congo-red">*</span></Label>
                              {problem('door_number')}
                              <Input
                                className="h-11"
                                id="door_number"
                                maxLength={50}
                                placeholder="Par exemple : 12"
                                value={formData.door_number}
                                onChange={(e) => updateForm({ door_number: e.target.value })}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Optional Geolocation */}
                        <div className="md:col-span-2 p-4 bg-muted/40 rounded-xl border border-border/60 space-y-3">
                          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0">
                              <p className="text-sm font-bold flex items-center gap-2">
                                <MapPin className="w-4 h-4 shrink-0 text-congo-red" />
                                Géolocalisation du domicile (Facultatif)
                              </p>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                Donnée sensible uniquement accessible aux administrateurs autorisés.
                              </p>
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={handleGeolocation}
                              disabled={isGettingLocation}
                            >
                              {isGettingLocation ? 'Localisation...' : 'Obtenir ma position'}
                            </Button>
                          </div>
                          {formData.latitude && formData.longitude && (
                            <div className="text-xs text-congo-green font-medium">
                              Position enregistrée : {formData.latitude}, {formData.longitude}
                            </div>
                          )}
                        </div>

                        {/* Contact info */}
                        <div className="md:col-span-2 pt-4 border-t border-border/50">
                          <h4 className="mb-4 flex items-center gap-2 font-heading text-lg font-bold before:h-5 before:w-1 before:rounded-full before:bg-congo-blue">Contact Direct</h4>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="space-y-2">
                              <Label htmlFor="email">Email <span className="text-congo-red">*</span></Label>
                              {problem('email')}
                              <Input
                                className="h-11"
                                id="email"
                                maxLength={254}
                                type="email"
                                placeholder="exemple@gmail.com"
                                value={formData.email}
                                onChange={(e) => updateForm({ email: e.target.value })}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="phone_number">Téléphone (Chypre) <span className="text-congo-red">*</span></Label>
                              {problem('phone_number')}
                              <Input
                                className="h-11"
                                id="phone_number"
                                maxLength={20}
                                type="tel"
                                placeholder="+90 533 ..."
                                value={formData.phone_number}
                                onChange={(e) => updateForm({ phone_number: e.target.value })}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="whatsapp_number">Numéro WhatsApp <span className="text-congo-red">*</span></Label>
                              {problem('whatsapp_number')}
                              <Input
                                className="h-11"
                                id="whatsapp_number"
                                maxLength={20}
                                type="tel"
                                placeholder="+243 ..."
                                value={formData.whatsapp_number}
                                onChange={(e) => updateForm({ whatsapp_number: e.target.value })}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 3 */}
                  {currentStep === 3 && (
                    <div className="space-y-8">
                      <div>
                        <h3 className="mb-1 font-heading text-2xl font-bold md:text-3xl">
                          {formData.status === 'student' ? 'Faculté, Département & Passeport' : 'Profession & Passeport'}
                        </h3>
                        <p className="text-muted-foreground text-sm">
                          Renseignez vos informations professionnelles ou académiques et les détails de votre passeport.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {formData.status === 'student' ? (
                          <>
                            <FacultyPicker faculty={formData.faculty} department={formData.department} onChange={updateForm} problem={problem} />
                            <div className="space-y-2 md:col-span-2">
                              <Label htmlFor="level_of_study">Niveau d’études <span className="text-congo-red">*</span></Label>
                              {problem('level_of_study')}
                              <Select value={formData.level_of_study} onValueChange={(value) => updateForm({ level_of_study: value })}>
                                <SelectTrigger id="level_of_study" className="h-11 bg-background"><SelectValue placeholder="Choisissez votre niveau" /></SelectTrigger>
                                <SelectContent>{STUDY_LEVELS.map((level) => <SelectItem key={level} value={level}>{level}</SelectItem>)}</SelectContent>
                              </Select>
                            </div>
                          </>
                        ) : (
                          <div className="md:col-span-2 space-y-2">
                            <Label htmlFor="profession">Profession <span className="text-congo-red">*</span></Label>
                            {problem('profession')}
                            <Input
                              className="h-11"
                              id="profession"
                              maxLength={200}
                              placeholder="Ex: Enseignant, Indépendant, Consultant, Employé..."
                              value={formData.profession}
                              onChange={(e) => updateForm({ profession: e.target.value })}
                            />
                          </div>
                        )}

                        {/* Date of Arrival */}
                        <div className="space-y-2 md:col-span-2 pt-4 border-t border-border/50">
                          <Label htmlFor="year_of_arrival">Date d’arrivée à Chypre du Nord <span className="text-congo-red">*</span></Label>
                          {problem('year_of_arrival')}
                          <DateSelector
                            id="year_of_arrival"
                            value={formData.year_of_arrival}
                            onChange={(val) => updateForm({ year_of_arrival: val })}
                            startYear={1990}
                            endYear={new Date().getFullYear()}
                          />
                        </div>

                        {/* Passport */}
                        <div className="md:col-span-2 pt-4 border-t border-border/50 space-y-4">
                          <h4 className="flex items-center gap-2 font-heading text-lg font-bold before:h-5 before:w-1 before:rounded-full before:bg-congo-blue">Information du Passeport</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                              <Label htmlFor="passport_number">Numéro du passeport <span className="text-congo-red">*</span></Label>
                              {problem('passport_number')}
                              <Input
                                className="h-11"
                                id="passport_number"
                                maxLength={50}
                                placeholder="Ex: OB1234567"
                                value={formData.passport_number}
                                onChange={(e) => updateForm({ passport_number: e.target.value })}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="passport_expiration_date">Date d’expiration du passeport <span className="text-congo-red">*</span></Label>
                              {problem('passport_expiration_date')}
                              <DateSelector
                                id="passport_expiration_date"
                                value={formData.passport_expiration_date}
                                onChange={(val) => updateForm({ passport_expiration_date: val })}
                                startYear={new Date().getFullYear()}
                                endYear={new Date().getFullYear() + 15}
                              />
                            </div>
                            <div className="space-y-2 md:col-span-2">
                              <Label htmlFor="passport_file">Copie du passeport <span className="text-congo-red">*</span></Label>
                              {problem('passport_file')}
                              <PassportInput id="passport_file" file={passportFile} onChange={setPassportFile} />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 4 */}
                  {currentStep === 4 && (
                    <div className="space-y-8">
                      <div>
                        <h3 className="mb-1 font-heading text-2xl font-bold md:text-3xl">Contacts d’urgence & Santé</h3>
                        <p className="text-muted-foreground text-sm">Informations en cas d’urgence médicale ou administrative.</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="md:col-span-2 space-y-4">
                          <Label className="text-base font-bold">Suivi de Santé <span className="text-congo-red">*</span></Label>
                          {problem('is_ill')}
                          <p className="text-sm text-muted-foreground">Avez-vous une condition médicale ou un traitement régulier ?</p>
                          <RadioGroup
                            value={formData.is_ill}
                            onValueChange={(val) => updateForm({ is_ill: val })}
                            className="flex gap-8"
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="yes" id="is_ill_yes" />
                              <Label htmlFor="is_ill_yes" className="font-normal cursor-pointer">Oui</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="no" id="is_ill_no" />
                              <Label htmlFor="is_ill_no" className="font-normal cursor-pointer">Non</Label>
                            </div>
                          </RadioGroup>

                          {formData.is_ill === 'yes' && (
                            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 bg-muted/30 p-4 rounded-xl">
                              <div className="space-y-2">
                                <Label htmlFor="illness_type">Catégorie <span className="text-congo-red">*</span></Label>
                                {problem('illness_type')}
                                <Select
                                  value={formData.illness_type}
                                  onValueChange={(val) => updateForm({ illness_type: val })}
                                >
                                  <SelectTrigger className="h-11 bg-card">
                                    <SelectValue placeholder="Sélectionnez la catégorie" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="diabete">Diabète</SelectItem>
                                    <SelectItem value="asthme">Asthme</SelectItem>
                                    <SelectItem value="hypertension">Hypertension</SelectItem>
                                    <SelectItem value="drepanocytose">Drépanocytose</SelectItem>
                                    <SelectItem value="other">Autre</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              {formData.illness_type === 'other' && (
                                <div className="space-y-2">
                                  <Label htmlFor="other_illness">Précisez <span className="text-congo-red">*</span></Label>
                                  {problem('other_illness')}
                                  <Input
                                    className="h-11 bg-card"
                                    id="other_illness"
                                    maxLength={200}
                                    value={formData.other_illness}
                                    onChange={(e) => updateForm({ other_illness: e.target.value })}
                                  />
                                </div>
                              )}
                            </motion.div>
                          )}
                        </div>

                        {/* Emergency contact */}
                        <div className="md:col-span-2 pt-4 border-t border-border/50 space-y-6">
                          <h4 className="flex items-center gap-2 font-heading text-lg font-bold before:h-5 before:w-1 before:rounded-full before:bg-congo-blue">Contacts des Parents / Tuteurs</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                            <div className="space-y-4">
                              <div className="space-y-2">
                                <Label htmlFor="father_name">Nom du Père <span className="text-congo-red">*</span></Label>
                                {problem('father_name')}
                                <Input
                                  className="h-11"
                                  id="father_name"
                                  maxLength={200}
                                  value={formData.father_name}
                                  onChange={(e) => updateForm({ father_name: e.target.value })}
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="father_phone">Téléphone du Père <span className="text-congo-red">*</span></Label>
                                {problem('father_phone')}
                                <Input
                                  className="h-11"
                                  id="father_phone"
                                  maxLength={20}
                                  type="tel"
                                  placeholder="+243 ..."
                                  value={formData.father_phone}
                                  onChange={(e) => updateForm({ father_phone: e.target.value })}
                                />
                              </div>
                            </div>
                            <div className="space-y-4">
                              <div className="space-y-2">
                                <Label htmlFor="mother_name">Nom de la Mère <span className="text-congo-red">*</span></Label>
                                {problem('mother_name')}
                                <Input
                                  className="h-11"
                                  id="mother_name"
                                  maxLength={200}
                                  value={formData.mother_name}
                                  onChange={(e) => updateForm({ mother_name: e.target.value })}
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="mother_phone">Téléphone de la Mère <span className="text-congo-red">*</span></Label>
                                {problem('mother_phone')}
                                <Input
                                  className="h-11"
                                  id="mother_phone"
                                  maxLength={20}
                                  type="tel"
                                  placeholder="+243 ..."
                                  value={formData.mother_phone}
                                  onChange={(e) => updateForm({ mother_phone: e.target.value })}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              {/* Actions Footer */}
              <div className="flex flex-col-reverse gap-3 border-t border-border/10 bg-muted/5 p-6 sm:flex-row sm:items-center sm:justify-between md:p-10">
                {currentStep > 1 ? (
                  <Button type="button" variant="outline" size="lg" className="h-12 w-full px-8 sm:w-auto" onClick={prevStep}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Précédent
                  </Button>
                ) : (
                  <div className="hidden sm:block" />
                )}

                <Button
                  type={currentStep === steps.length ? 'submit' : 'button'}
                  size="lg"
                  className={cn(
                    'h-auto min-h-12 w-full whitespace-normal px-6 py-2 text-base transition-all duration-300 sm:w-auto sm:px-10 sm:text-lg',
                    currentStep === steps.length ? 'bg-congo-green hover:bg-congo-green/90' : ''
                  )}
                  onClick={currentStep < steps.length ? nextStep : undefined}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    'Enregistrement...'
                  ) : currentStep === steps.length ? (
                    'Finaliser le Recensement'
                  ) : (
                    <>
                      Étape Suivante
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Card>

        </div>

        <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg"><ClipboardList className="h-5 w-5 text-congo-blue" aria-hidden="true" />À préparer</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {['Votre passeport (numéro et date d’expiration)', 'Une photo ou un scan de votre passeport', 'Votre numéro d’étudiant', 'Votre adresse à Chypre du Nord', 'Le numéro de vos parents ou tuteurs'].map((item) => (
                <li key={item} className="flex gap-2.5"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />{item}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl border border-congo-blue/20 bg-congo-blue/5 p-6">
            <h2 className="flex items-center gap-2 text-lg"><Heart className="h-5 w-5 text-congo-red" aria-hidden="true" />À quoi ça sert ?</h2>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-muted-foreground">
              <li>Savoir qui est là pour accueillir et aider chacun.</li>
              <li>Vous prévenir avant l’expiration de votre passeport.</li>
              <li>Joindre votre famille en cas d’urgence.</li>
            </ul>
          </div>
          <div className="rounded-3xl border border-border bg-card p-6 text-sm">
            <p className="flex items-start gap-2.5 font-semibold text-foreground">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
              Vos données ne sont visibles que par le comité et ne sont jamais publiées.
            </p>
            <Link to="/confidentialite" className="mt-3 inline-block font-semibold text-congo-blue hover:underline">Notre politique de confidentialité</Link>
          </div>
        </aside>
        </div>
      </section>
    </div>
  );
};

export default CensusPage;
