import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { HiLocationMarker, HiMail, HiPhone, HiClock } from 'react-icons/hi';
import { FaInstagram, FaWhatsapp } from 'react-icons/fa';
import { isAxiosError } from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import api from '@/api/api';
import { RespectNotice } from '@/components/portal/RespectNotice';

const socialLinks = [
  { icon: FaInstagram, href: 'https://www.instagram.com/neucongoleseassociation1', label: 'Instagram', color: 'hover:bg-[#E4405F]' },
  { icon: FaWhatsapp, href: 'https://wa.me/905338628497', label: 'WhatsApp', color: 'hover:bg-[#25D366]' },
];

export const ContactPage = () => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const contactInfo = [
    {
      icon: HiLocationMarker,
      title: t('contact.info.address'),
      content: t('contact.info.address_value'),
    },

    {
      icon: HiMail,
      title: t('contact.info.email'),
      content: t('contact.info.email_value'),
      href: 'mailto:neucongoleseassociation@gmail.com',
    },
    {
      icon: HiPhone,
      title: t('contact.info.phone'),
      content: t('contact.info.phone_value'),
      href: 'tel:+905338628497',
    },
    {
      icon: HiClock,
      title: t('contact.info.availability'),
      content: t('contact.info.availability_value'),
    },
  ];
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone_number: '',
    whatsapp_number: '',
    subject: '',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await api.post('/api/messages/', {
        sender_name: formData.name.trim(),
        sender_email: formData.email.trim(),
        phone_number: formData.phone_number.trim() || null,
        whatsapp_number: formData.whatsapp_number.trim() || null,
        subject: formData.subject.trim(),
        message_body: formData.message.trim(),
      });

      // The message is saved as soon as the server answers: the committee
      // reads it in the administration, even if the email copy did not leave.
      toast({
        title: t('contact.form.success_title'),
        description: t('contact.form.success_desc'),
      });

      setFormData({ name: '', email: '', phone_number: '', whatsapp_number: '', subject: '', message: '' });
    } catch (error) {
      let description = t('contact.form.error_desc');
      if (isAxiosError(error) && error.response?.status === 429) {
        description = t('contact.form.error_too_many');
      } else if (isAxiosError(error) && error.response?.status === 400 && error.response.data && typeof error.response.data === 'object') {
        description = Object.values(error.response.data as Record<string, unknown>)
          .map((value) => (Array.isArray(value) ? value.join(' ') : String(value)))
          .join(' ');
      }
      toast({
        title: t('contact.form.error_title'),
        description,
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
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
            <div className="congo-stripe w-24 mx-auto mb-6 rounded-full" />
            <h1 className="text-4xl lg:text-5xl font-heading font-bold text-primary-foreground mb-4">
              {t('contact.hero.title')}
            </h1>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              {t('contact.hero.description')}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-16 lg:py-24">
        <div className="section-container">
          <div className="grid lg:grid-cols-2 gap-12">
            {/* Contact Form */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="bg-card rounded-2xl shadow-card border border-border p-6 lg:p-8">
                <h2 className="text-2xl font-heading font-bold text-foreground mb-6">
                  {t('contact.form.title')}
                </h2>
                <RespectNotice complaint className="mb-5" />
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="name" className="block text-sm font-medium text-foreground mb-2">
                        {t('contact.form.full_name')}
                      </label>
                      <Input id="name" name="name" maxLength={200} value={formData.name} onChange={handleChange} placeholder={t('contact.form.name_placeholder')} required />
                    </div>
                    <div>
                      <label htmlFor="email" className="block text-sm font-medium text-foreground mb-2">
                        {t('contact.form.email')}
                      </label>
                      <Input id="email" name="email" maxLength={254} type="email" value={formData.email} onChange={handleChange} placeholder={t('contact.form.email_placeholder')} required />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="phone_number" className="block text-sm font-medium text-foreground mb-2">
                      {t('contact.form.phone')}
                    </label>
                    <Input id="phone_number" name="phone_number" type="tel" maxLength={20} value={formData.phone_number} onChange={handleChange} placeholder={t('contact.form.phone_placeholder')} />
                  </div>
                  <div>
                    <label htmlFor="whatsapp_number" className="block text-sm font-medium text-foreground mb-2">
                      {t('contact.form.whatsapp')}
                    </label>
                    <Input id="whatsapp_number" name="whatsapp_number" type="tel" maxLength={20} value={formData.whatsapp_number} onChange={handleChange} placeholder={t('contact.form.whatsapp_placeholder')} />
                  </div>
                  <div>
                    <label htmlFor="subject" className="block text-sm font-medium text-foreground mb-2">
                      {t('contact.form.subject')}
                    </label>
                    <Input id="subject" name="subject" maxLength={255} value={formData.subject} onChange={handleChange} placeholder={t('contact.form.subject_placeholder')} required />
                  </div>
                  <div>
                    <label htmlFor="message" className="block text-sm font-medium text-foreground mb-2">
                      {t('contact.form.message')}
                    </label>
                    <Textarea id="message" name="message" maxLength={5000} value={formData.message} onChange={handleChange} placeholder={t('contact.form.message_placeholder')} rows={5} required />
                  </div>
                  <Button type="submit" variant="hero" size="lg" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? t('contact.form.sending') : t('contact.form.send')}
                  </Button>
                </form>
              </div>
            </motion.div>

            {/* Contact Info & Map */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="space-y-6"
            >
              <div className="grid sm:grid-cols-2 gap-4">
                {contactInfo.map((info, index) => (
                  <div key={index} className="bg-card rounded-xl shadow-card border border-border p-5 hover:shadow-lg transition-shadow">
                    <div className="w-12 h-12 rounded-xl bg-congo-green/10 flex items-center justify-center mb-3">
                      <info.icon className="w-6 h-6 text-congo-green" />
                    </div>
                    <h3 className="font-heading font-bold text-foreground mb-1">{info.title}</h3>
                    {info.href ? (
                      <a href={info.href} className="text-muted-foreground text-sm hover:text-congo-green transition-colors whitespace-pre-line">
                        {info.content}
                      </a>
                    ) : (
                      <p className="text-muted-foreground text-sm whitespace-pre-line">{info.content}</p>
                    )}
                  </div>
                ))}
              </div>

              {/* Map */}
              <div className="bg-card rounded-xl shadow-card border border-border overflow-hidden h-64 lg:h-80">
                <iframe
                  src="https://www.google.com/maps?q=Near+East+University,+Nicosia&z=15&output=embed"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title={t('contact.map_title')}
                />
              </div>

              {/* Social Links */}
              <div className="bg-card rounded-xl shadow-card border border-border p-5">
                <h3 className="font-heading font-bold text-foreground mb-4">{t('contact.social_title')}</h3>
                <div className="flex gap-3">
                  {socialLinks.map((social, index) => (
                    <a
                      key={index}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.label}
                      className={`w-12 h-12 rounded-xl bg-secondary flex items-center justify-center transition-all duration-300 hover:text-primary-foreground hover:scale-110 ${social.color}`}
                    >
                      <social.icon className="w-5 h-5" />
                    </a>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
};
