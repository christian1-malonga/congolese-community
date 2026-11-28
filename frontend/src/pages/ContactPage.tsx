import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { HiLocationMarker, HiMail, HiPhone, HiClock } from 'react-icons/hi';
import { FaFacebookF, FaInstagram, FaTwitter, FaWhatsapp } from 'react-icons/fa';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { API_BASE_URL } from '@/api/api';

const socialLinks = [
  { icon: FaFacebookF, href: '#', label: 'Facebook', color: 'hover:bg-[#1877F2]' },
  { icon: FaInstagram, href: '#', label: 'Instagram', color: 'hover:bg-[#E4405F]' },
  { icon: FaTwitter, href: '#', label: 'Twitter', color: 'hover:bg-[#1DA1F2]' },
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
      href: 'mailto: neucongoleseassociation@gmail.com',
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
      const res = await fetch(`${API_BASE_URL}/api/messages/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender_name: formData.name,
          sender_email: formData.email,
          phone_number: formData.phone_number,
          whatsapp_number: formData.whatsapp_number,
          subject: formData.subject,
          message_body: formData.message,
        }),
      });

      const result = await res.json().catch(() => ({}));
      if (!res.ok || result.email_sent === false) {
        throw new Error(result.message || 'Failed to send message');
      }

      toast({
        title: t('contact.form.success_title'),
        description: t('contact.form.success_desc'),
      });

      setFormData({ name: '', email: '', phone_number: '', whatsapp_number: '', subject: '', message: '' });
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: t('contact.form.error_title'),
        description: error instanceof Error && error.message ? error.message : t('contact.form.error_desc'),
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
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="name" className="block text-sm font-medium text-foreground mb-2">
                        {t('contact.form.full_name')}
                      </label>
                      <Input id="name" name="name" value={formData.name} onChange={handleChange} placeholder={t('contact.form.name_placeholder')} required />
                    </div>
                    <div>
                      <label htmlFor="email" className="block text-sm font-medium text-foreground mb-2">
                        {t('contact.form.email')}
                      </label>
                      <Input id="email" name="email" type="email" value={formData.email} onChange={handleChange} placeholder={t('contact.form.email_placeholder')} required />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="phone_number" className="block text-sm font-medium text-foreground mb-2">
                      {t('contact.form.phone')}
                    </label>
                    <Input id="phone_number" name="phone_number" value={formData.phone_number} onChange={handleChange} placeholder={t('contact.form.phone_placeholder')} />
                  </div>
                  <div>
                    <label htmlFor="whatsapp_number" className="block text-sm font-medium text-foreground mb-2">
                      {t('contact.form.whatsapp')}
                    </label>
                    <Input id="whatsapp_number" name="whatsapp_number" value={formData.whatsapp_number} onChange={handleChange} placeholder={t('contact.form.whatsapp_placeholder')} />
                  </div>
                  <div>
                    <label htmlFor="subject" className="block text-sm font-medium text-foreground mb-2">
                      {t('contact.form.subject')}
                    </label>
                    <Input id="subject" name="subject" value={formData.subject} onChange={handleChange} placeholder={t('contact.form.subject_placeholder')} required />
                  </div>
                  <div>
                    <label htmlFor="message" className="block text-sm font-medium text-foreground mb-2">
                      {t('contact.form.message')}
                    </label>
                    <Textarea id="message" name="message" value={formData.message} onChange={handleChange} placeholder={t('contact.form.message_placeholder')} rows={5} required />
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
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3259.444444444444!2d33.32500000000001!3d35.22500000000001!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x14de1766596d2807%3A0x1308051023600000!2sNear%20East%20University!5e0!3m2!1sen!2scy!4v1712694400000!5m2!1sen!2scy"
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
