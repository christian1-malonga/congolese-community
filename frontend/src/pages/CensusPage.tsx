import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../components/ui/select';
import { Popover, PopoverTrigger, PopoverContent } from '../components/ui/popover';
import { Calendar } from '../components/ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { CalendarIcon, User, Home, BookOpen, Heart, CheckCircle2, ArrowRight, ArrowLeft, ShieldCheck } from 'lucide-react';
import api from '../api/api';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { CensusData } from '../types';

const CensusPage = () => {
    const [currentStep, setCurrentStep] = useState(1);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const { toast } = useToast();
    
    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        gender: '',
        status: '',
        other_status: '',
        student_number: '',
        street_name: '',
        building_name: '',
        apartment_number: '',
        city_of_residence: '',
        field_of_study: '',
        level_of_study: '',
        year_of_arrival: '',
        email: '',
        phone_number: '',
        whatsapp_number: '',
        passport_number: '',
        passport_expiration_date: '',
        date_of_birth: '',
        place_of_birth: '',
        home_country_residence: '',
        is_ill: 'no',
        illness_type: '',
        other_illness: '',
        father_name: '',
        father_phone: '',
        mother_name: '',
        mother_phone: '',
    });

    const steps = [
        { number: 1, title: 'Personal', description: 'Identity details', icon: User },
        { number: 2, title: 'Residence', description: 'Contact & location', icon: Home },
        { number: 3, title: 'Occupation', description: 'Profession & Passport', icon: BookOpen },
        { number: 4, title: 'Health', description: 'Emergency & Health', icon: Heart },
    ];

    const formatDateForBackend = (date: Date | undefined): string => {
        if (!date) return '';
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const validateStep = (step: number) => {
        switch (step) {
            case 1:
                return !!(formData.firstName && formData.lastName && formData.gender && formData.status && formData.date_of_birth && formData.place_of_birth);
            case 2:
                return !!(formData.home_country_residence && formData.city_of_residence && formData.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email));
            case 3:
                return !!(formData.field_of_study);
            case 4:
                return !!(formData.father_name && formData.father_phone && formData.mother_name && formData.mother_phone);
            default:
                return true;
        }
    };

    const nextStep = () => {
        if (validateStep(currentStep)) {
            setCurrentStep(prev => Math.min(prev + 1, steps.length));
        } else {
            toast({ title: "Incomplete Details", description: "Please complete all required fields for this step before continuing.", variant: "destructive" });
        }
    };
    const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!validateStep(currentStep)) {
            toast({ title: "Incomplete Details", description: "Please complete all required fields.", variant: "destructive" });
            return;
        }

        setIsSubmitting(true);

        const dataToSend: any = {
            first_name: formData.firstName,
            last_name: formData.lastName,
            gender: formData.gender,
            status: formData.status,
            other_status: formData.other_status || null,
            student_number: formData.student_number || null,
            street_name: formData.street_name || null,
            building_name: formData.building_name || null,
            apartment_number: formData.apartment_number || null,
            city_of_residence: formData.city_of_residence,
            field_of_study: formData.field_of_study,
            level_of_study: formData.level_of_study || null,
            year_of_arrival: formData.year_of_arrival || null,
            email: formData.email,
            phone_number: formData.phone_number || null,
            whatsapp_number: formData.whatsapp_number || null,
            passport_number: formData.passport_number || null,
            passport_expiration_date: formData.passport_expiration_date || null,
            date_of_birth: formData.date_of_birth || null,
            place_of_birth: formData.place_of_birth,
            home_country_residence: formData.home_country_residence,
            is_ill: formData.is_ill === 'yes',
            illness_type: formData.illness_type || null,
            other_illness: formData.other_illness || null,
            father_name: formData.father_name,
            father_phone: formData.father_phone,
            mother_name: formData.mother_name,
            mother_phone: formData.mother_phone,
        };

        try {
            await api.post('/api/censusdata/', dataToSend);
            setIsSuccess(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (error: any) {
            console.error('Error submitting census data:', error);
            toast({
                title: 'Submission Failed',
                description: 'Please review your information and try again.',
                variant: 'destructive',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isSuccess) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center p-4">
                <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }} 
                    animate={{ opacity: 1, scale: 1 }}
                    className="max-w-md w-full text-center"
                >
                    <div className="bg-card p-10 rounded-3xl shadow-xl border border-border">
                        <div className="w-20 h-20 bg-congo-green/10 text-congo-green rounded-full flex items-center justify-center mx-auto mb-6">
                            <CheckCircle2 className="w-12 h-12" />
                        </div>
                        <h2 className="text-3xl font-heading font-bold mb-4">Registration Complete!</h2>
                        <p className="text-muted-foreground mb-8">
                            Thank you for contributing to the official Congolese Community Database. Your information has been securely recorded.
                        </p>
                        <Button 
                            className="w-full h-12 text-lg" 
                            onClick={() => window.location.href = '/'}
                        >
                            Return Home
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
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }} 
                        animate={{ opacity: 1, y: 0 }} 
                        transition={{ duration: 0.5 }}
                    >
                        <div className="congo-stripe w-24 mx-auto mb-6 rounded-full" />
                        <h1 className="text-4xl lg:text-5xl font-heading font-bold text-primary-foreground mb-4">
                            Community Census Portal
                        </h1>
                        <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
                            Helping us build a secure, comprehensive database to better serve and represent the Congolese community abroad.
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
                                        <div className={cn(
                                            "w-10 h-10 rounded-full flex items-center justify-center font-bold transition-all duration-300",
                                            currentStep === step.number ? "bg-primary text-primary-foreground ring-4 ring-primary/20 scale-110" : 
                                            currentStep > step.number ? "bg-congo-green text-white" : "bg-muted text-muted-foreground"
                                        )}>
                                            {currentStep > step.number ? <CheckCircle2 className="w-6 h-6" /> : step.number}
                                        </div>
                                        <div className="text-left">
                                            <p className={cn(
                                                "text-sm font-bold leading-none mb-1",
                                                currentStep >= step.number ? "text-foreground" : "text-muted-foreground"
                                            )}>{step.title}</p>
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
                                    {currentStep === 1 && (
                                        <div className="space-y-8">
                                            <div>
                                                <h3 className="text-2xl font-heading font-bold mb-1">Personal Identity</h3>
                                                <p className="text-muted-foreground text-sm">Please provide your legal names and basic status.</p>
                                            </div>
                                            
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                                <div className="space-y-2">
                                                    <Label htmlFor="firstName">First Name</Label>
                                                    <Input className="h-11" id="firstName" required value={formData.firstName} onChange={(e) => setFormData({ ...formData, firstName: e.target.value })} />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="lastName">Last Name</Label>
                                                    <Input className="h-11" id="lastName" required value={formData.lastName} onChange={(e) => setFormData({ ...formData, lastName: e.target.value })} />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="place_of_birth">Place of Birth</Label>
                                                    <Input className="h-11" id="place_of_birth" value={formData.place_of_birth} onChange={(e) => setFormData({ ...formData, place_of_birth: e.target.value })} />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="date_of_birth">Date of Birth</Label>
                                                    <Popover>
                                                        <PopoverTrigger asChild>
                                                            <Button variant="outline" className={cn("w-full h-11 justify-start text-left font-normal", !formData.date_of_birth && "text-muted-foreground")}>
                                                                <CalendarIcon className="mr-2 h-4 w-4" />
                                                                {formData.date_of_birth ? format(new Date(formData.date_of_birth), "PPP") : "Select date"}
                                                            </Button>
                                                        </PopoverTrigger>
                                                        <PopoverContent className="w-auto p-0">
                                                            <Calendar mode="single" selected={formData.date_of_birth ? new Date(formData.date_of_birth) : undefined} onSelect={(date) => setFormData({ ...formData, date_of_birth: formatDateForBackend(date) })} initialFocus />
                                                        </PopoverContent>
                                                    </Popover>
                                                </div>
                                                
                                                <div className="md:col-span-2 space-y-4 pt-4 border-t border-border/50">
                                                    <Label className="text-base font-bold">Gender</Label>
                                                    <RadioGroup value={formData.gender} onValueChange={(value) => setFormData({ ...formData, gender: value })} className="flex gap-8">
                                                        <div className="flex items-center space-x-2">
                                                            <RadioGroupItem value="Male" id="male" className="text-primary" />
                                                            <Label htmlFor="male" className="font-normal">Male</Label>
                                                        </div>
                                                        <div className="flex items-center space-x-2">
                                                            <RadioGroupItem value="Female" id="female" className="text-primary" />
                                                            <Label htmlFor="female" className="font-normal">Female</Label>
                                                        </div>
                                                    </RadioGroup>
                                                </div>

                                                <div className="md:col-span-2 space-y-4 pt-4 border-t border-border/50">
                                                    <Label className="text-base font-bold">Current Status</Label>
                                                    <RadioGroup 
                                                        value={formData.status} 
                                                        onValueChange={(value) => setFormData({ ...formData, status: value })}
                                                        className="grid grid-cols-2 md:grid-cols-3 gap-4"
                                                    >
                                                        {['student', 'worker', 'pupil', 'parent', 'child', 'other'].map(s => (
                                                            <div key={s} className={cn(
                                                                "flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer",
                                                                formData.status === s ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:bg-muted/50"
                                                            )} onClick={() => setFormData({ ...formData, status: s })}>
                                                                <RadioGroupItem value={s} id={s} />
                                                                <Label htmlFor={s} className="font-medium cursor-pointer">{s.charAt(0).toUpperCase() + s.slice(1)}</Label>
                                                            </div>
                                                        ))}
                                                    </RadioGroup>
                                                </div>
                                                
                                                {formData.status === 'other' && <div className="md:col-span-2"><Label htmlFor="other_status">Please specify status</Label><Input className="h-11 mt-2" id="other_status" value={formData.other_status} onChange={(e) => setFormData({ ...formData, other_status: e.target.value })} /></div>}
                                                {formData.status === 'student' && <div className="md:col-span-2"><Label htmlFor="student_number">Student Number</Label><Input className="h-11 mt-2" id="student_number" placeholder="e.g. 20241234" value={formData.student_number} onChange={(e) => setFormData({ ...formData, student_number: e.target.value })} /></div>}
                                            </div>
                                        </div>
                                    )}

                                    {currentStep === 2 && (
                                        <div className="space-y-8">
                                            <div>
                                                <h3 className="text-2xl font-heading font-bold mb-1">Residence & Contact</h3>
                                                <p className="text-muted-foreground text-sm">How we can reach you and where you're staying.</p>
                                            </div>
                                            
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                                <div className="md:col-span-2 space-y-2">
                                                    <Label htmlFor="home_country_residence">Address in DRC (Home Country)</Label>
                                                    <Input className="h-11" id="home_country_residence" placeholder="Commune, Quartier, Avenue..." value={formData.home_country_residence} onChange={(e) => setFormData({ ...formData, home_country_residence: e.target.value })} />
                                                </div>
                                                
                                                <div className="md:col-span-2 pt-4 border-t border-border/50">
                                                    <h4 className="font-bold mb-4">Current Residence (Abroad)</h4>
                                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                                        <div className="md:col-span-2 space-y-2">
                                                            <Label htmlFor="street_name">Street Name</Label>
                                                            <Input className="h-11" id="street_name" value={formData.street_name} onChange={(e) => setFormData({ ...formData, street_name: e.target.value })} />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <Label htmlFor="city_of_residence">City</Label>
                                                            <Input className="h-11" id="city_of_residence" required value={formData.city_of_residence} onChange={(e) => setFormData({ ...formData, city_of_residence: e.target.value })} />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <Label htmlFor="building_name">Building Name/No.</Label>
                                                            <Input className="h-11" id="building_name" value={formData.building_name} onChange={(e) => setFormData({ ...formData, building_name: e.target.value })} />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <Label htmlFor="apartment_number">Apartment/Door No.</Label>
                                                            <Input className="h-11" id="apartment_number" value={formData.apartment_number} onChange={(e) => setFormData({ ...formData, apartment_number: e.target.value })} />
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="md:col-span-2 pt-4 border-t border-border/50">
                                                    <h4 className="font-bold mb-4">Direct Contact</h4>
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                        <div className="space-y-2">
                                                            <Label htmlFor="email">Email Address</Label>
                                                            <Input className="h-11" id="email" type="email" required value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <Label htmlFor="phone_number">Phone Number</Label>
                                                            <Input className="h-11" id="phone_number" type="tel" placeholder="+90 ..." value={formData.phone_number} onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })} />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <Label htmlFor="whatsapp_number">WhatsApp Number</Label>
                                                            <Input className="h-11" id="whatsapp_number" type="tel" placeholder="+243 ..." value={formData.whatsapp_number} onChange={(e) => setFormData({ ...formData, whatsapp_number: e.target.value })} />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {currentStep === 3 && (
                                        <div className="space-y-8">
                                            <div>
                                                <h3 className="text-2xl font-heading font-bold mb-1">Occupation & Travel</h3>
                                                <p className="text-muted-foreground text-sm">Professional or academic details and documentation.</p>
                                            </div>
                                            
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                                <div className="md:col-span-2 space-y-4">
                                                    <h4 className="font-bold">Current Activity</h4>
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                        {formData.status === 'student' ? (
                                                            <>
                                                                <div className="space-y-2">
                                                                    <Label htmlFor="field_of_study">Field of Study</Label>
                                                                    <Input className="h-11" id="field_of_study" required placeholder="e.g. Civil Engineering" value={formData.field_of_study} onChange={(e) => setFormData({ ...formData, field_of_study: e.target.value })} />
                                                                </div>
                                                                <div className="space-y-2">
                                                                    <Label htmlFor="level_of_study">Level of Study</Label>
                                                                    <Input className="h-11" id="level_of_study" required placeholder="e.g. Bachelor's (Year 2)" value={formData.level_of_study} onChange={(e) => setFormData({ ...formData, level_of_study: e.target.value })} />
                                                                </div>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <div className="space-y-2">
                                                                    <Label htmlFor="field_of_study">Profession / Occupation</Label>
                                                                    <Input className="h-11" id="field_of_study" required placeholder="e.g. Software Engineer, Business Owner..." value={formData.field_of_study} onChange={(e) => setFormData({ ...formData, field_of_study: e.target.value })} />
                                                                </div>
                                                                <div className="space-y-2">
                                                                    <Label htmlFor="level_of_study">Company / Organization</Label>
                                                                    <Input className="h-11" id="level_of_study" placeholder="Optional" value={formData.level_of_study} onChange={(e) => setFormData({ ...formData, level_of_study: e.target.value })} />
                                                                </div>
                                                            </>
                                                        )}
                                                        <div className="md:col-span-2 space-y-2">
                                                            <Label htmlFor="year_of_arrival">Date of Arrival in Host Country</Label>
                                                            <Popover>
                                                                <PopoverTrigger asChild>
                                                                    <Button variant="outline" className={cn("w-full h-11 justify-start text-left font-normal", !formData.year_of_arrival && "text-muted-foreground")}>
                                                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                                                        {formData.year_of_arrival ? format(new Date(formData.year_of_arrival), "PPP") : "Select date"}
                                                                    </Button>
                                                                </PopoverTrigger>
                                                                <PopoverContent className="w-auto p-0">
                                                                    <Calendar mode="single" selected={formData.year_of_arrival ? new Date(formData.year_of_arrival) : undefined} onSelect={(date) => setFormData({ ...formData, year_of_arrival: formatDateForBackend(date) })} initialFocus />
                                                                </PopoverContent>
                                                            </Popover>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="md:col-span-2 pt-4 border-t border-border/50 space-y-4">
                                                    <h4 className="font-bold">Passport Identification</h4>
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                        <div className="space-y-2">
                                                            <Label htmlFor="passport_number">Passport Number</Label>
                                                            <Input className="h-11" id="passport_number" placeholder="e.g. OP001234" value={formData.passport_number} onChange={(e) => setFormData({ ...formData, passport_number: e.target.value })} />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <Label htmlFor="passport_expiration_date">Passport Expiration Date</Label>
                                                            <Popover>
                                                                <PopoverTrigger asChild>
                                                                    <Button variant="outline" className={cn("w-full h-11 justify-start text-left font-normal", !formData.passport_expiration_date && "text-muted-foreground")}>
                                                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                                                        {formData.passport_expiration_date ? format(new Date(formData.passport_expiration_date), "PPP") : "Select date"}
                                                                    </Button>
                                                                </PopoverTrigger>
                                                                <PopoverContent className="w-auto p-0">
                                                                    <Calendar mode="single" selected={formData.passport_expiration_date ? new Date(formData.passport_expiration_date) : undefined} onSelect={(date) => setFormData({ ...formData, passport_expiration_date: formatDateForBackend(date) })} initialFocus />
                                                                </PopoverContent>
                                                            </Popover>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {currentStep === 4 && (
                                        <div className="space-y-8">
                                            <div>
                                                <h3 className="text-2xl font-heading font-bold mb-1">Health & Emergency</h3>
                                                <p className="text-muted-foreground text-sm">Critical information for your safety and support.</p>
                                            </div>
                                            
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                                <div className="md:col-span-2 space-y-4">
                                                    <Label className="text-base font-bold">Health Condition Monitoring</Label>
                                                    <p className="text-sm text-muted-foreground">Are you currently ill or managing a chronic condition? This helps us provide better community support.</p>
                                                    <RadioGroup value={formData.is_ill} onValueChange={(value) => setFormData({ ...formData, is_ill: value })} className="flex gap-8">
                                                        <div className="flex items-center space-x-2">
                                                            <RadioGroupItem value="yes" id="is_ill_yes" />
                                                            <Label htmlFor="is_ill_yes" className="font-normal cursor-pointer">Yes, I am managing a condition</Label>
                                                        </div>
                                                        <div className="flex items-center space-x-2">
                                                            <RadioGroupItem value="no" id="is_ill_no" />
                                                            <Label htmlFor="is_ill_no" className="font-normal cursor-pointer">No</Label>
                                                        </div>
                                                    </RadioGroup>
                                                    
                                                    {formData.is_ill === 'yes' && (
                                                        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 bg-muted/30 p-4 rounded-xl">
                                                            <div className="space-y-2">
                                                                <Label htmlFor="illness_type">Condition Category</Label>
                                                                <Select value={formData.illness_type} onValueChange={(value) => setFormData({ ...formData, illness_type: value })}>
                                                                    <SelectTrigger className="h-11 bg-card">
                                                                        <SelectValue placeholder="Select type" />
                                                                    </SelectTrigger>
                                                                    <SelectContent>
                                                                        <SelectItem value="diabete">Diabetes</SelectItem>
                                                                        <SelectItem value="asthme">Asthma</SelectItem>
                                                                        <SelectItem value="hypertension">Hypertension</SelectItem>
                                                                        <SelectItem value="drepanocytose">Sickle Cell Anemia</SelectItem>
                                                                        <SelectItem value="other">Other</SelectItem>
                                                                    </SelectContent>
                                                                </Select>
                                                            </div>
                                                            {formData.illness_type === 'other' && (
                                                                <div className="space-y-2">
                                                                    <Label htmlFor="other_illness">Please specify</Label>
                                                                    <Input className="h-11 bg-card" id="other_illness" value={formData.other_illness} onChange={(e) => setFormData({ ...formData, other_illness: e.target.value })} />
                                                                </div>
                                                            )}
                                                        </motion.div>
                                                    )}
                                                </div>

                                                <div className="md:col-span-2 pt-4 border-t border-border/50 space-y-6">
                                                    <h4 className="font-bold">Parental Contact (Emergency)</h4>
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                                                        <div className="space-y-4">
                                                            <div className="space-y-2">
                                                                <Label htmlFor="father_name">Father's Full Name</Label>
                                                                <Input className="h-11" id="father_name" required value={formData.father_name} onChange={(e) => setFormData({ ...formData, father_name: e.target.value })} />
                                                            </div>
                                                            <div className="space-y-2">
                                                                <Label htmlFor="father_phone">Father's Phone Number</Label>
                                                                <Input className="h-11" id="father_phone" type="tel" required placeholder="+243 ..." value={formData.father_phone} onChange={(e) => setFormData({ ...formData, father_phone: e.target.value })} />
                                                            </div>
                                                        </div>
                                                        <div className="space-y-4">
                                                            <div className="space-y-2">
                                                                <Label htmlFor="mother_name">Mother's Full Name</Label>
                                                                <Input className="h-11" id="mother_name" required value={formData.mother_name} onChange={(e) => setFormData({ ...formData, mother_name: e.target.value })} />
                                                            </div>
                                                            <div className="space-y-2">
                                                                <Label htmlFor="mother_phone">Mother's Phone Number</Label>
                                                                <Input className="h-11" id="mother_phone" type="tel" required placeholder="+243 ..." value={formData.mother_phone} onChange={(e) => setFormData({ ...formData, mother_phone: e.target.value })} />
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </motion.div>
                            </AnimatePresence>

                            {/* Footer / Actions */}
                            <div className="flex items-center justify-between p-6 md:p-10 pt-0 border-t border-border/10 bg-muted/5">
                                {currentStep > 1 ? (
                                    <Button type="button" variant="outline" size="lg" className="h-12 px-8" onClick={prevStep}>
                                        <ArrowLeft className="mr-2 h-4 w-4" />
                                        Previous
                                    </Button>
                                ) : (
                                    <div /> 
                                )}
                                
                                <Button 
                                    type={currentStep === steps.length ? "submit" : "button"} 
                                    size="lg" 
                                    className={cn(
                                        "h-12 px-10 text-lg transition-all duration-300",
                                        currentStep === steps.length ? "bg-congo-green hover:bg-congo-green/90" : ""
                                    )}
                                    onClick={currentStep < steps.length ? nextStep : undefined}
                                    disabled={isSubmitting}
                                >
                                    {isSubmitting ? (
                                        "Submitting..."
                                    ) : currentStep === steps.length ? (
                                        "Complete Registration"
                                    ) : (
                                        <>
                                            Next Step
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
                            Your data is protected by industry-standard encryption and will remain confidential.
                        </div>
                        <div className="congo-stripe w-20 h-1.5 rounded-full" />
                    </div>
                </div>
            </section>
        </div>
    );
};

export default CensusPage;
