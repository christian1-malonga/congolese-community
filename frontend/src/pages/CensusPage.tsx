import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { Checkbox } from '../components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover';
import { Calendar } from '../components/ui/calendar';
import { Calendar as CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import api from '../api/api'; // Import the API client
import { useToast } from '@/hooks/use-toast'; // Import useToast

const CensusPage = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    surname: '',
    dateOfBirth: undefined,
    placeOfBirth: '',
    provinceOfResidence: '',
    department: '',
    semester: '',
    degree: '',
    status: '',
    otherStatus: '',
    studentNumber: '',
    passportNumber: '',
    passportExpirationDate: undefined,
    diseases: {
      malaria: false,
      diabetes: false,
      hypertension: false,
      asthma: false,
      epilepsy: false,
      sickleCell: false,
      none: false,
      other: false,
    },
    otherDisease: '',
    fatherName: '',
    motherName: '',
    fatherPhoneNumber: '',
    motherPhoneNumber: '',
    phoneNumber: '',
    whatsappNumber: '', // New field
  });

  const [otherStatusSelected, setOtherStatusSelected] = useState(false);
  const [otherDiseaseSelected, setOtherDiseaseSelected] = useState(false);
    const [isStudent, setIsStudent] = useState(false);


    const handleStatusChange = (value: string) => {
    setFormData((prev) => ({ ...prev, status: value }));
    setOtherStatusSelected(value === 'Other');
    setIsStudent(value === 'Student');
  };

  const handleDiseasesChange = (disease: string) => {
    setFormData((prev) => {
      const newDiseases = { ...prev.diseases };
      const isCurrentlyChecked = newDiseases[disease as keyof typeof newDiseases];

      if (disease === 'none') {
        if (!isCurrentlyChecked) { // If "None" is being selected
          // Uncheck all other diseases and set "none" to true
          Object.keys(newDiseases).forEach((key) => {
            newDiseases[key as keyof typeof newDiseases] = false;
          });
          newDiseases.none = true;
          setOtherDiseaseSelected(false);
          // Clear otherDisease field if "other" was previously selected and now "none" is selected
          return { ...prev, diseases: newDiseases, otherDisease: '' };
        } else { // If "None" is being unselected
          newDiseases.none = false;
        }
      } else { // If any other disease is toggled
        newDiseases[disease as keyof typeof newDiseases] = !isCurrentlyChecked;

        if (newDiseases[disease as keyof typeof newDiseases]) {
          // If a disease other than "none" is selected, uncheck "none"
          newDiseases.none = false;
        }

        if (disease === 'other') {
          setOtherDiseaseSelected(newDiseases.other);
          // If "other" is unchecked, clear the text field
          if (!newDiseases.other) {
            return { ...prev, diseases: newDiseases, otherDisease: '' };
          }
        }
      }

      return { ...prev, diseases: newDiseases };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Validate personal information
    if (!formData.firstName.trim()) { alert('First Name is required.'); setIsSubmitting(false); return; }
    if (!formData.lastName.trim()) { alert('Last Name is required.'); setIsSubmitting(false); return; }
    if (!formData.surname.trim()) { alert('Surname is required.'); setIsSubmitting(false); return; }
    if (!formData.dateOfBirth) { alert('Date of Birth is required.'); setIsSubmitting(false); return; }
    if (!formData.placeOfBirth.trim()) { alert('Place of Birth is required.'); setIsSubmitting(false); return; }
    if (!formData.provinceOfResidence.trim()) { alert('Province of Residence is required.'); setIsSubmitting(false); return; }

    // Validate academic/professional information
    if (!formData.department.trim()) { alert('Department is required.'); setIsSubmitting(false); return; }
    if (!formData.semester.trim()) { alert('Semester is required.'); setIsSubmitting(false); return; }
    if (!formData.degree.trim()) { alert('Degree is required.'); setIsSubmitting(false); return; }
    if (!formData.status.trim()) { alert('Status is required.'); setIsSubmitting(false); return; }
    if (otherStatusSelected && !formData.otherStatus.trim()) { alert('Please specify your status (Other).'); setIsSubmitting(false); return; }

    // Validate documents
    if (!formData.passportNumber.trim()) { alert('Passport Number is required.'); setIsSubmitting(false); return; }
    if (!formData.passportExpirationDate) { alert('Passport Expiration Date is required.'); setIsSubmitting(false); return; }

    // Validate health information (diseases)
    const selectedDiseases = Object.keys(formData.diseases).filter(
      (m) => formData.diseases[m as keyof typeof formData.diseases]
    );

    if (selectedDiseases.length === 0) {
      alert('Please select at least one option in the diseases section.');
      setIsSubmitting(false);
      return;
    }
    if (otherDiseaseSelected && !formData.otherDisease.trim()) { alert('Please specify the disease (Other).'); setIsSubmitting(false); return; }

    // Validate parents information
    if (!formData.fatherName.trim()) { alert('Father\'s Name is required.'); setIsSubmitting(false); return; }
    if (!formData.motherName.trim()) { alert('Mother\'s Name is required.'); setIsSubmitting(false); return; }
    if (!formData.fatherPhoneNumber.trim()) { alert('Father\'s Phone Number is required.'); setIsSubmitting(false); return; }
    if (!formData.motherPhoneNumber.trim()) { alert('Mother\'s Phone Number is required.'); setIsSubmitting(false); return; }

    // Prepare data for API
    const dataToSend = {
        first_name: formData.firstName,
        last_name: formData.lastName,
        surname: formData.surname,
        date_of_birth: formData.dateOfBirth ? format(formData.dateOfBirth, 'yyyy-MM-dd') : null,
        place_of_birth: formData.placeOfBirth,
        province_of_residence: formData.provinceOfResidence,
        department: formData.department,
        semester: formData.semester,
        degree: formData.degree,
        status: otherStatusSelected ? `${formData.status}: ${formData.otherStatus}` : formData.status,
        student_number: formData.studentNumber,
        passport_number: formData.passportNumber,
        passport_expiration_date: formData.passportExpirationDate ? format(formData.passportExpirationDate, 'yyyy-MM-dd') : null,
        diseases: selectedDiseases.includes('other') ?
                    `${selectedDiseases.filter(m => m !== 'other').join(', ')}, Other: ${formData.otherDisease}` :
                    selectedDiseases.join(', '),
        father_name: formData.fatherName,
        mother_name: formData.motherName,
        father_phone_number: formData.fatherPhoneNumber,
        mother_phone_number: formData.motherPhoneNumber,
        phone_number: formData.phoneNumber,
        whatsapp_number: formData.whatsappNumber,
    };

    try {
      await api.post('/api/censusdata/', dataToSend);
      toast({
        title: 'Census submitted successfully!',
        description: 'Thank you for filling out the census form.',
      });
      // Optionally reset form
      setFormData({
        firstName: '', lastName: '', surname: '', dateOfBirth: undefined,
        placeOfBirth: '', provinceOfResidence: '', department: '',
        semester: '', degree: '', status: '', otherStatus: '', studentNumber: '',
        passportNumber: '', passportExpirationDate: undefined,
        diseases: {
          malaria: false, diabetes: false, hypertension: false, asthma: false,
          epilepsy: false, sickleCell: false, none: false, other: false,
        },
        otherDisease: '', fatherName: '', motherName: '',
        fatherPhoneNumber: '', motherPhoneNumber: '', phoneNumber: '', whatsappNumber: '',
      });
      setOtherStatusSelected(false);
      setOtherDiseaseSelected(false);
      setIsStudent(false);
    } catch (error: any) {
      console.error('Error submitting census data:', error);
      toast({
        title: 'Error submitting',
        description: 'An error occurred while sending your census data. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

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
            <h1 className="text-4xl lg:text-5xl font-heading font-bold text-primary-foreground mb-4">
              Census
            </h1>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              Please fill out this form for the census.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Form Section */}
      <section className="py-16 lg:py-24">
        <div className="container mx-auto p-4">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Personal Information */}
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Personal Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">First Name</Label>
                  <Input id="firstName" required value={formData.firstName} onChange={(e) => setFormData({ ...formData, firstName: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input id="lastName" required value={formData.lastName} onChange={(e) => setFormData({ ...formData, lastName: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="surname">Surname</Label>
                  <Input id="surname" required value={formData.surname} onChange={(e) => setFormData({ ...formData, surname: e.target.value })} />
                </div>
                <div>
                  <Label>Date of Birth</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant={'outline'} className="w-full justify-start text-left font-normal">
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {formData.dateOfBirth ? format(formData.dateOfBirth, 'PPP') : <span>Pick a date</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar mode="single" selected={formData.dateOfBirth} onSelect={(date) => date && setFormData({ ...formData, dateOfBirth: date })} initialFocus />
                    </PopoverContent>
                  </Popover>
                </div>
                <div>
                  <Label htmlFor="placeOfBirth">Place of Birth</Label>
                  <Input id="placeOfBirth" required value={formData.placeOfBirth} onChange={(e) => setFormData({ ...formData, placeOfBirth: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="provinceOfResidence">Current Province of Residence (family in the country)</Label>
                  <Input id="provinceOfResidence" required value={formData.provinceOfResidence} onChange={(e) => setFormData({ ...formData, provinceOfResidence: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="phoneNumber">Phone Number</Label>
                  <Input
                    id="phoneNumber"
                    type="tel"
                    value={formData.phoneNumber}
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                    placeholder="Your phone number"
                  />
                </div>
                <div>
                  <Label htmlFor="whatsappNumber">WhatsApp Number</Label>
                  <Input
                    id="whatsappNumber"
                    type="tel"
                    value={formData.whatsappNumber}
                    onChange={(e) => setFormData({ ...formData, whatsappNumber: e.target.value })}
                    placeholder="Your WhatsApp number"
                  />
                </div>
              </div>
            </div>

            {/* Academic / Professional Information */}
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Academic / Professional Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="department">Department</Label>
                  <Input id="department" required value={formData.department} onChange={(e) => setFormData({ ...formData, department: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="semester">Semester</Label>
                  <Input id="semester" required value={formData.semester} onChange={(e) => setFormData({ ...formData, semester: e.target.value })} />
                </div>
                <div>
                  <Label>Degree</Label>
                  <RadioGroup value={formData.degree} onValueChange={(value) => setFormData({ ...formData, degree: value }) }>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="Bachelor" id="bachelor" />
                      <Label htmlFor="bachelor">Bachelor</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="Master" id="master" />
                      <Label htmlFor="master">Master</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="PhD" id="phd" />
                      <Label htmlFor="phd">PhD</Label>
                    </div>
                  </RadioGroup>
                </div>
                <div>
                  <Label>Status</Label>
                  <RadioGroup value={formData.status} onValueChange={handleStatusChange}>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="Student" id="student" />
                      <Label htmlFor="student">Student</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="Worker" id="worker" />
                      <Label htmlFor="worker">Worker</Label>
                    </div>
                     <div className="flex items-center space-x-2">
                      <RadioGroupItem value="Parents" id="parents" />
                      <Label htmlFor="parents">Parents</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="Other" id="other-status" />
                      <Label htmlFor="other-status">Other</Label>
                    </div>
                  </RadioGroup>
                  {otherStatusSelected && (
                    <div className="mt-2">
                      <Input placeholder="Specify" required value={formData.otherStatus} onChange={(e) => setFormData({ ...formData, otherStatus: e.target.value })} />
                    </div>
                  )}
                   {isStudent && (
                    <div className="mt-2">
                        <Label htmlFor="studentNumber">Student Number</Label>
                      <Input id="studentNumber" placeholder="Student Number" required value={formData.studentNumber} onChange={(e) => setFormData({ ...formData, studentNumber: e.target.value })} />
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            {/* Documents */}
            <div className="space-y-4">
                <h2 className="text-xl font-semibold">Documents</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <Label htmlFor="passportNumber">Passport Number</Label>
                        <Input id="passportNumber" required value={formData.passportNumber} onChange={(e) => setFormData({ ...formData, passportNumber: e.target.value })} />
                    </div>
                    <div>
                        <Label>Passport Expiration Date</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                            <Button variant={'outline'} className="w-full justify-start text-left font-normal">
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {formData.passportExpirationDate ? format(formData.passportExpirationDate, 'PPP') : <span>Pick a date</span>}
                            </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                            <Calendar mode="single" selected={formData.passportExpirationDate} onSelect={(date) => date && setFormData({ ...formData, passportExpirationDate: date })} initialFocus />
                            </PopoverContent>
                        </Popover>
                    </div>
                </div>
            </div>

            {/* Health */}
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Health</h2>
              <Label>Diseases section (at least one choice)</Label>
              <div className="space-y-2">
                {Object.keys(formData.diseases).map((disease) => (
                  <div className="flex items-center space-x-2" key={disease}>
                    <Checkbox
                      id={disease}
                      checked={formData.diseases[disease as keyof typeof formData.diseases]}
                      onCheckedChange={() => handleDiseasesChange(disease)}
                    />
                    <Label htmlFor={disease} className="capitalize">{disease === 'other' ? 'Other' : disease}</Label>
                  </div>
                ))}
              </div>
              {otherDiseaseSelected && (
                <div className="mt-2">
                  <Input placeholder="Specify the disease" required value={formData.otherDisease} onChange={(e) => setFormData({ ...formData, otherDisease: e.target.value })} />
                </div>
              )}
            </div>

            {/* Parents */}
            <div className="space-y-4">
                <h2 className="text-xl font-semibold">Parents</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <Label htmlFor="fatherName">Father's Name</Label>
                        <Input id="fatherName" required value={formData.fatherName} onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })} />
                    </div>
                    <div>
                        <Label htmlFor="motherName">Mother's Name</Label>
                        <Input id="motherName" required value={formData.motherName} onChange={(e) => setFormData({ ...formData, motherName: e.target.value })} />
                    </div>
                    <div>
                        <Label htmlFor="fatherPhoneNumber">Father's Phone Number</Label>
                        <Input id="fatherPhoneNumber" type="tel" required value={formData.fatherPhoneNumber} onChange={(e) => setFormData({ ...formData, fatherPhoneNumber: e.target.value })} />
                    </div>
                    <div>
                        <Label htmlFor="motherPhoneNumber">Mother's Phone Number</Label>
                        <Input id="motherPhoneNumber" type="tel" required value={formData.motherPhoneNumber} onChange={(e) => setFormData({ ...formData, motherPhoneNumber: e.target.value })} />
                    </div>
                </div>
            </div>

            <Button type="submit">Submit</Button>
          </form>
        </div>
      </section>
    </div>
  );
};

export default CensusPage;
