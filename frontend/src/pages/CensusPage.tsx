import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../components/ui/select';
import { cn } from '@/lib/utils';
import { User, Home, BookOpen, Heart, CheckCircle2, ArrowRight, ArrowLeft, ShieldCheck, MapPin, Briefcase } from 'lucide-react';
import api from '../api/api';
import { useToast } from '@/hooks/use-toast';
import { Card } from '../components/ui/card';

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

const CITIES_CYPRUS = ['Lefkoşa', 'Girne', 'Lefke', 'Mağusa', 'Güzelyurt'];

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
  const [isSuccess, setIsSuccess] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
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
    apartment_number: '',
    door_number: '',
    city_of_residence: '',
    latitude: '',
    longitude: '',
    email: '',
    phone_number: '',
    whatsapp_number: '',
    field_of_study: '',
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

  const validateStep = (step: number): boolean => {
    const hasValue = (value: string) => value.trim().length > 0;
    const isCompleteDate = (value: string) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
      const [year, month, day] = value.split('-').map(Number);
      const parsed = new Date(year, month - 1, day);
      return parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day;
    };
    switch (step) {
      case 1:
        return [formData.firstName, formData.lastName, formData.postName, formData.gender, formData.status, formData.place_of_birth].every(hasValue)
          && isCompleteDate(formData.date_of_birth)
          && (formData.status !== 'student' || hasValue(formData.student_number));
      case 2:
        return [formData.home_country_residence, formData.street_name, formData.building_name, formData.apartment_number, formData.door_number, formData.city_of_residence, formData.phone_number, formData.whatsapp_number, formData.latitude, formData.longitude].every(hasValue)
          && hasValue(formData.email)
          && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email);
      case 3:
        if (formData.status === 'student') {
          return [formData.faculty, formData.department, formData.level_of_study, formData.year_of_arrival, formData.passport_number, formData.passport_expiration_date].every(hasValue);
        }
        return [formData.profession, formData.year_of_arrival, formData.passport_number, formData.passport_expiration_date].every(hasValue)
          && isCompleteDate(formData.year_of_arrival);
      case 4:
        if (!hasValue(formData.is_ill) || ![formData.father_name, formData.father_phone, formData.mother_name, formData.mother_phone].every(hasValue)) return false;
        if (formData.is_ill === 'yes' && !hasValue(formData.illness_type)) return false;
        return formData.illness_type !== 'other' || hasValue(formData.other_illness);
      default:
        return true;
    }
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      toast({
        title: 'Étape complétée',
        description: 'Les informations de cette étape ont été validées.',
      });
      setCurrentStep(prev => Math.min(prev + 1, steps.length));
    } else {
      toast({
        title: 'Formulaire incomplet',
        description: 'Veuillez vérifier et compléter tous les champs obligatoires de cette étape.',
        variant: 'destructive',
      });
    }
  };

  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateStep(currentStep)) {
      toast({
        title: 'Formulaire incomplet',
        description: 'Veuillez vérifier les informations renseignées.',
        variant: 'destructive',
      });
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
      apartment_number: formData.apartment_number || null,
      door_number: formData.door_number || null,
      city_of_residence: formData.city_of_residence,
      latitude: formData.latitude ? parseFloat(formData.latitude) : null,
      longitude: formData.longitude ? parseFloat(formData.longitude) : null,
      field_of_study: formData.field_of_study || (formData.status === 'student' ? formData.faculty : formData.profession) || 'Non spécifié',
      level_of_study: formData.level_of_study || null,
      year_of_arrival: formData.year_of_arrival || null,
      email: formData.email,
      phone_number: formData.phone_number || null,
      whatsapp_number: formData.whatsapp_number || null,
      passport_number: formData.passport_number || null,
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
      await api.post('/api/censusdata/', dataToSend);
      setIsSuccess(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error: unknown) {
      console.error('Error submitting census data:', error);
      toast({
        title: 'Échec de l\'enregistrement',
        description: 'Une erreur s\'est produite lors de l\'enregistrement de vos données. Veuillez réessayer.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="max-w-md w-full text-center">
          <div className="bg-card p-10 rounded-3xl shadow-xl border border-border">
            <div className="w-20 h-20 bg-congo-green/10 text-congo-green rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-12 h-12" />
            </div>
            <h2 className="text-3xl font-heading font-bold mb-4">Recensement Effectué !</h2>
            <p className="text-muted-foreground mb-8">
              Vos informations ont été enregistrées dans la base officielle de la Communauté Congolaise NEUCA. Vous pouvez dès à présent créer votre compte pour accéder au portail.
            </p>
            <Button className="w-full h-12 text-lg" onClick={() => (window.location.href = '/')}>
              Retour à l'Accueil
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Hero Section */}
      <section className="bg-hero py-20 lg:py-28">
        <div className="section-container text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="congo-stripe w-24 mx-auto mb-6 rounded-full" />
            <h1 className="text-4xl lg:text-5xl font-heading font-bold text-primary-foreground mb-4">
              Recensement Communautaire
            </h1>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              Enregistrez-vous dans la base officielle des Congolais de Near East University et Chypre du Nord.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Form Section */}
      <section className="py-16 lg:py-24 relative z-10 px-4">
        <div className="max-w-5xl mx-auto">
          {/* Stepper */}
          <div className="bg-card/50 backdrop-blur-xl rounded-2xl p-6 mb-8 border border-border/50 shadow-lg overflow-x-auto no-scrollbar">
            <div className="flex justify-between items-center min-w-[600px] px-4">
              {steps.map((step, index) => (
                <React.Fragment key={step.number}>
                  <div className="flex items-center gap-4">
                    <div
                      className={cn(
                        'w-10 h-10 rounded-full flex items-center justify-center font-bold transition-all duration-300',
                        currentStep === step.number
                          ? 'bg-primary text-primary-foreground ring-4 ring-primary/20 scale-110'
                          : currentStep > step.number
                          ? 'bg-congo-green text-white'
                          : 'bg-muted text-muted-foreground'
                      )}
                    >
                      {currentStep > step.number ? <CheckCircle2 className="w-6 h-6" /> : step.number}
                    </div>
                    <div className="text-left">
                      <p
                        className={cn(
                          'text-sm font-bold leading-none mb-1',
                          currentStep >= step.number ? 'text-foreground' : 'text-muted-foreground'
                        )}
                      >
                        {step.title}
                      </p>
                      <p className="text-xs text-muted-foreground hidden md:block">{step.description}</p>
                    </div>
                  </div>
                  {index < steps.length - 1 && (
                    <div className="flex-1 h-px bg-border mx-6 relative overflow-hidden">
                      <motion.div
                        className="absolute inset-0 bg-congo-green origin-left"
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: currentStep > step.number ? 1 : 0 }}
                        transition={{ duration: 0.5 }}
                      />
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          <Card className="shadow-card border-border/60 overflow-hidden bg-card/80 backdrop-blur-sm">
            <form onSubmit={handleSubmit}>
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
                        <h3 className="text-2xl font-heading font-bold mb-1">Informations Personnelles</h3>
                        <p className="text-muted-foreground text-sm">Veuillez renseigner votre identité et votre statut.</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-2">
                          <Label htmlFor="lastName">Nom <span className="text-congo-red">*</span></Label>
                          <Input
                            className="h-11"
                            id="lastName"
                            value={formData.lastName}
                            onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                            placeholder="Nom de famille"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="postName">Post-Nom <span className="text-congo-red">*</span></Label>
                            <Input
                              className="h-11"
                              id="postName"
                              value={formData.postName}
                              onChange={(e) => setFormData({ ...formData, postName: e.target.value })}
                              placeholder="Post-nom"
                            />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="firstName">Prénom <span className="text-congo-red">*</span></Label>
                          <Input
                            className="h-11"
                            id="firstName"
                            value={formData.firstName}
                            onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                            placeholder="Prénom"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="place_of_birth">Lieu de naissance <span className="text-congo-red">*</span></Label>
                          <Input
                            className="h-11"
                            id="place_of_birth"
                            value={formData.place_of_birth}
                            onChange={(e) => setFormData({ ...formData, place_of_birth: e.target.value })}
                            placeholder="Ex: Kinshasa, Lubumbashi..."
                          />
                        </div>

                        {/* Date of birth selector */}
                        <div className="space-y-2 md:col-span-2">
                          <Label htmlFor="date_of_birth">Date de naissance <span className="text-congo-red">*</span></Label>
                          <DateSelector
                            id="date_of_birth"
                            value={formData.date_of_birth}
                            onChange={(val) => setFormData({ ...formData, date_of_birth: val })}
                            startYear={1950}
                            endYear={new Date().getFullYear()}
                          />
                        </div>

                        {/* Gender */}
                        <div className="space-y-4 pt-4 border-t border-border/50">
                          <Label className="text-base font-bold">Genre <span className="text-congo-red">*</span></Label>
                          <RadioGroup
                            value={formData.gender}
                            onValueChange={(val) => setFormData({ ...formData, gender: val })}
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
                          <div className="grid grid-cols-2 gap-4" role="radiogroup" aria-label="Statut à Chypre du Nord">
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
                            <Label htmlFor="student_number">Numéro Étu. (Student Number)</Label>
                            <Input
                              className="h-11 mt-2"
                              id="student_number"
                              placeholder="Ex: 20234567"
                              value={formData.student_number}
                              onChange={(e) => setFormData({ ...formData, student_number: e.target.value })}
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
                        <h3 className="text-2xl font-heading font-bold mb-1">Adresse & Coordonnées</h3>
                        <p className="text-muted-foreground text-sm">Veuillez spécifier votre domicile à Chypre et en RDC.</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="md:col-span-2 space-y-2">
                          <Label htmlFor="home_country_residence">Adresse en RDC (Ville, Commune, Quartier) <span className="text-congo-red">*</span></Label>
                          <Input
                            className="h-11"
                            id="home_country_residence"
                            placeholder="Ex: Kinshasa, Gombe, Av. de la Justice N°12"
                            value={formData.home_country_residence}
                            onChange={(e) => setFormData({ ...formData, home_country_residence: e.target.value })}
                          />
                        </div>

                        <div className="md:col-span-2 pt-4 border-t border-border/50">
                          <h4 className="font-bold mb-4 text-lg">Résidence à Chypre du Nord</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                              <Label htmlFor="street_name">Nom de l’avenue</Label>
                              <Input
                                className="h-11"
                                id="street_name"
                                placeholder="Nom de l'avenue"
                                value={formData.street_name}
                                onChange={(e) => setFormData({ ...formData, street_name: e.target.value })}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="city_of_residence">Ville <span className="text-congo-red">*</span></Label>
                              <Select
                                value={formData.city_of_residence}
                                onValueChange={(val) => setFormData({ ...formData, city_of_residence: val })}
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
                              <Label htmlFor="building_name">Nom du bâtiment</Label>
                              <Input
                                className="h-11"
                                id="building_name"
                                placeholder="Nom de la résidence / bâtiment"
                                value={formData.building_name}
                                onChange={(e) => setFormData({ ...formData, building_name: e.target.value })}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="apartment_number">Numéro d’appartement <span className="text-congo-red">*</span></Label>
                              <Input
                                className="h-11"
                                id="apartment_number"
                                placeholder="N° d’appartement"
                                value={formData.apartment_number}
                                onChange={(e) => setFormData({ ...formData, apartment_number: e.target.value })}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="door_number">Numéro de porte <span className="text-congo-red">*</span></Label>
                              <Input
                                className="h-11"
                                id="door_number"
                                placeholder="N° Appartement / Porte"
                                value={formData.door_number}
                                onChange={(e) => setFormData({ ...formData, door_number: e.target.value })}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Optional Geolocation */}
                        <div className="md:col-span-2 p-4 bg-muted/40 rounded-xl border border-border/60 space-y-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-bold flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-congo-red" />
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
                          <h4 className="font-bold mb-4 text-lg">Contact Direct</h4>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="space-y-2">
                              <Label htmlFor="email">Email <span className="text-congo-red">*</span></Label>
                              <Input
                                className="h-11"
                                id="email"
                                type="email"
                                placeholder="exemple@gmail.com"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="phone_number">Téléphone (Chypre)</Label>
                              <Input
                                className="h-11"
                                id="phone_number"
                                type="tel"
                                placeholder="+90 533 ..."
                                value={formData.phone_number}
                                onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="whatsapp_number">Numéro WhatsApp</Label>
                              <Input
                                className="h-11"
                                id="whatsapp_number"
                                type="tel"
                                placeholder="+243 ..."
                                value={formData.whatsapp_number}
                                onChange={(e) => setFormData({ ...formData, whatsapp_number: e.target.value })}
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
                        <h3 className="text-2xl font-heading font-bold mb-1">
                          {formData.status === 'student' ? 'Faculté, Département & Passeport' : 'Profession & Passeport'}
                        </h3>
                        <p className="text-muted-foreground text-sm">
                          Renseignez vos informations professionnelles ou académiques et les détails de votre passeport.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {formData.status === 'student' ? (
                          <>
                            <div className="space-y-2">
                              <Label htmlFor="faculty">Faculté <span className="text-congo-red">*</span></Label>
                              <Input
                                className="h-11"
                                id="faculty"
                                placeholder="Ex: Faculté d'Ingénierie, Faculté de Médecine..."
                                value={formData.faculty}
                                onChange={(e) => setFormData({ ...formData, faculty: e.target.value })}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="department">Département <span className="text-congo-red">*</span></Label>
                              <Input
                                className="h-11"
                                id="department"
                                placeholder="Ex: Genie Informatique, Pharmacie..."
                                value={formData.department}
                                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                              />
                            </div>
                            <div className="space-y-2 md:col-span-2">
                              <Label htmlFor="level_of_study">Niveau d’études <span className="text-congo-red">*</span></Label>
                              <Input
                                className="h-11"
                                id="level_of_study"
                                placeholder="Ex: Licence (Bachelor) 2ème année, Master, Doctorat"
                                value={formData.level_of_study}
                                onChange={(e) => setFormData({ ...formData, level_of_study: e.target.value })}
                              />
                            </div>
                          </>
                        ) : (
                          <div className="md:col-span-2 space-y-2">
                            <Label htmlFor="profession">Profession <span className="text-congo-red">*</span></Label>
                            <Input
                              className="h-11"
                              id="profession"
                              placeholder="Ex: Enseignant, Indépendant, Consultant, Employé..."
                              value={formData.profession}
                              onChange={(e) => setFormData({ ...formData, profession: e.target.value })}
                            />
                          </div>
                        )}

                        {/* Date of Arrival */}
                        <div className="space-y-2 md:col-span-2 pt-4 border-t border-border/50">
                          <Label htmlFor="year_of_arrival">Date d’arrivée à Chypre du Nord <span className="text-congo-red">*</span></Label>
                          <DateSelector
                            id="year_of_arrival"
                            value={formData.year_of_arrival}
                            onChange={(val) => setFormData({ ...formData, year_of_arrival: val })}
                            startYear={1990}
                            endYear={new Date().getFullYear()}
                          />
                        </div>

                        {/* Passport */}
                        <div className="md:col-span-2 pt-4 border-t border-border/50 space-y-4">
                          <h4 className="font-bold text-lg">Information du Passeport</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                              <Label htmlFor="passport_number">Numéro du passeport</Label>
                              <Input
                                className="h-11"
                                id="passport_number"
                                placeholder="Ex: OB1234567"
                                value={formData.passport_number}
                                onChange={(e) => setFormData({ ...formData, passport_number: e.target.value })}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="passport_expiration_date">Date d’expiration du passeport</Label>
                              <DateSelector
                                id="passport_expiration_date"
                                value={formData.passport_expiration_date}
                                onChange={(val) => setFormData({ ...formData, passport_expiration_date: val })}
                                startYear={new Date().getFullYear()}
                                endYear={new Date().getFullYear() + 15}
                              />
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
                        <h3 className="text-2xl font-heading font-bold mb-1">Contacts d'Urgence & Santé</h3>
                        <p className="text-muted-foreground text-sm">Informations en cas d'urgence médicale ou administrative.</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="md:col-span-2 space-y-4">
                          <Label className="text-base font-bold">Suivi de Santé</Label>
                          <p className="text-sm text-muted-foreground">Avez-vous une condition médicale ou un traitement régulier ?</p>
                          <RadioGroup
                            value={formData.is_ill}
                            onValueChange={(val) => setFormData({ ...formData, is_ill: val })}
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
                                <Label htmlFor="illness_type">Catégorie</Label>
                                <Select
                                  value={formData.illness_type}
                                  onValueChange={(val) => setFormData({ ...formData, illness_type: val })}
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
                                  <Label htmlFor="other_illness">Précisez</Label>
                                  <Input
                                    className="h-11 bg-card"
                                    id="other_illness"
                                    value={formData.other_illness}
                                    onChange={(e) => setFormData({ ...formData, other_illness: e.target.value })}
                                  />
                                </div>
                              )}
                            </motion.div>
                          )}
                        </div>

                        {/* Emergency contact */}
                        <div className="md:col-span-2 pt-4 border-t border-border/50 space-y-6">
                          <h4 className="font-bold text-lg">Contacts des Parents / Tuteurs</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                            <div className="space-y-4">
                              <div className="space-y-2">
                                <Label htmlFor="father_name">Nom du Père</Label>
                                <Input
                                  className="h-11"
                                  id="father_name"
                                  value={formData.father_name}
                                  onChange={(e) => setFormData({ ...formData, father_name: e.target.value })}
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="father_phone">Téléphone du Père</Label>
                                <Input
                                  className="h-11"
                                  id="father_phone"
                                  type="tel"
                                  placeholder="+243 ..."
                                  value={formData.father_phone}
                                  onChange={(e) => setFormData({ ...formData, father_phone: e.target.value })}
                                />
                              </div>
                            </div>
                            <div className="space-y-4">
                              <div className="space-y-2">
                                <Label htmlFor="mother_name">Nom de la Mère</Label>
                                <Input
                                  className="h-11"
                                  id="mother_name"
                                  value={formData.mother_name}
                                  onChange={(e) => setFormData({ ...formData, mother_name: e.target.value })}
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="mother_phone">Téléphone de la Mère</Label>
                                <Input
                                  className="h-11"
                                  id="mother_phone"
                                  type="tel"
                                  placeholder="+243 ..."
                                  value={formData.mother_phone}
                                  onChange={(e) => setFormData({ ...formData, mother_phone: e.target.value })}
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
              <div className="flex items-center justify-between p-6 md:p-10 pt-0 border-t border-border/10 bg-muted/5">
                {currentStep > 1 ? (
                  <Button type="button" variant="outline" size="lg" className="h-12 px-8" onClick={prevStep}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Précédent
                  </Button>
                ) : (
                  <div />
                )}

                <Button
                  type={currentStep === steps.length ? 'submit' : 'button'}
                  size="lg"
                  className={cn(
                    'h-12 px-10 text-lg transition-all duration-300',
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

          <div className="mt-12 flex flex-col items-center gap-4">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <ShieldCheck className="w-4 h-4" />
              Données protégées et réservées à l'usage officiel de la communauté.
            </div>
            <div className="congo-stripe w-20 h-1.5 rounded-full" />
          </div>
        </div>
      </section>
    </div>
  );
};

export default CensusPage;
