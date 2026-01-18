import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { HiUsers, HiPhotograph, HiAcademicCap, HiDocumentText, HiStar, HiInformationCircle } from 'react-icons/hi';
import { Button } from '@/components/ui/button';
import heroBg from '@/assets/congo_logo.jpg';
import congoFlag from '@/assets/congo_logo.jpg';
import { committeeData } from '../data/committeeMembers';
import { MemberCard } from '@/components/ui/MemberCard';

const galleryImages = [
  { src: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=400&h=300&fit=crop', alt: 'home.gallery_preview.event_alt' },
  { src: 'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=400&h=300&fit=crop', alt: 'home.gallery_preview.celebration_alt' },
  { src: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=400&h=300&fit=crop', alt: 'home.gallery_preview.student_meeting_alt' },
  { src: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=400&h=300&fit=crop', alt: 'home.gallery_preview.workshop_alt' },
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

export const HomePage = () => {
  const { t } = useTranslation();
  const quickAccessItems = [
    {
      icon: HiUsers,
      title: t('home.quick_access.committee.title'),
      description: t('home.quick_access.committee.description'),
      link: '/committee',
      color: 'congo-blue',
    },
    {
      icon: HiPhotograph,
      title: t('home.quick_access.gallery.title'),
      description: t('home.quick_access.gallery.description'),
      link: '/gallery',
      color: 'congo-yellow',
    },
    {
      icon: HiAcademicCap,
      title: t('home.quick_access.faculties.title'),
      description: t('home.quick_access.faculties.description'),
      link: '/faculties',
      color: 'congo-red',
    },
    {
      icon: HiDocumentText,
      title: t('home.quick_access.student_services.title'),
      description: t('home.quick_access.student_services.description'),
      link: '/services',
      color: 'congo-blue',
    },
    {
      icon: HiStar,
      title: t('home.quick_access.drc_timeline.title'),
      description: t('home.quick_access.drc_timeline.description'),
      link: '/rdc-timeline',
      color: 'congo-yellow',
    },
    {
      icon: HiInformationCircle,
      title: t('home.quick_access.about.title'),
      description: t('home.quick_access.about.description'),
      link: '/about',
      color: 'congo-red',
    },
  ];
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
        {/* Background Image */}
        <div className="absolute inset-0">
          <img
            src={heroBg}
            alt={t('home.hero.alt_text')}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-primary/80 via-primary/70 to-primary/90" />
        </div>

        {/* Content */}
        <div className="relative z-10 section-container text-center text-primary-foreground py-20">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="inline-block mb-6">
              <div className="congo-stripe w-32 mx-auto mb-4 rounded-full" />
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-7xl font-heading font-bold mb-6 leading-tight">
              <span className="text-gradient">
                {t('home.hero.title')}
              </span>
            </h1>
            <p className="text-lg md:text-xl lg:text-2xl text-primary-foreground/90 max-w-3xl mx-auto mb-8 leading-relaxed">
              {t('home.hero.description')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/census">
                <Button variant="hero" size="xl">
                  {t('home.hero.join_community')}
                </Button>
              </Link>
              <Link to="/about">
                <Button variant="hero-outline" size="xl">
                  {t('home.hero.learn_more')}
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>

        {/* Scroll Indicator */}
        <motion.div
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
          animate={{ y: [0, 10, 0] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
        >
          <div className="w-6 h-10 rounded-full border-2 border-primary-foreground/30 flex items-start justify-center p-2">
            <div className="w-1.5 h-3 bg-primary-foreground/50 rounded-full" />
          </div>
        </motion.div>
      </section>

      {/* Quick Access Section */}
      <section className="py-16 lg:py-24 bg-background">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-4">
              {t('home.quick_access.title')}
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {t('home.quick_access.description')}
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {quickAccessItems.map((item, index) => (
              <motion.div key={index} variants={itemVariants}>
                <Link
                  to={item.link}
                  className="block p-6 bg-card rounded-xl shadow-card card-hover border border-border group"
                >
                  <div className={`w-14 h-14 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 ${
                    item.color === 'congo-blue' ? 'bg-congo-blue/10' : item.color === 'congo-yellow' ? 'bg-congo-yellow/10' : 'bg-congo-red/10'
                  }`}>
                    <item.icon className={`${item.color === 'congo-blue' ? 'text-congo-blue' : item.color === 'congo-yellow' ? 'text-congo-yellow' : 'text-congo-red'} w-7 h-7`} />
                  </div>
                  <h3 className="text-xl font-heading font-bold text-foreground mb-2 group-hover:text-congo-blue transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-muted-foreground text-sm">
                    {item.description}
                  </p>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Flag Section */}
      <section className="py-16 lg:py-24 bg-secondary/30">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-4">
              {t('home.flag_section.title')}
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {t('home.flag_section.description')}
            </p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="relative max-w-4xl mx-auto"
          >
            <img
              src={congoFlag}
              alt={t('home.flag_section.alt_text')}
              className="rounded-xl shadow-xl border-4 border-border"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent rounded-xl" />
          </motion.div>
        </div>
      </section>

      {/* Featured Committee Members */}
      <section className="py-16 lg:py-24 bg-background">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex flex-col md:flex-row md:items-end md:justify-between mb-12"
          >
            <div>
              <h2 className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-4">
                {t('home.committee_members.title')}
              </h2>
              <p className="text-muted-foreground max-w-xl">
                {t('home.committee_members.description')}
              </p>
            </div>
            <Link to="/committee">
              <Button variant="congo-outline" className="mt-4 md:mt-0">
                {t('home.committee_members.view_all')}
              </Button>
            </Link>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12"
          >
            {committeeData.members
              .filter(member =>
                member.role.toLowerCase().includes('president') ||
                member.role.toLowerCase().includes('vice-president') ||
                member.role.toLowerCase().includes('secretary') ||
                member.role.toLowerCase().includes('treasurer')
              )
              .slice(0, 4)
              .map((member) => (
                <MemberCard key={member.id} member={member} />
              ))}
          </motion.div>
        </div>
      </section>

      {/* Gallery Preview */}
      <section className="py-16 lg:py-24 bg-secondary/30">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex flex-col md:flex-row md:items-end md:justify-between mb-12"
          >
            <div>
              <h2 className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-4">
                {t('home.gallery_preview.title')}
              </h2>
              <p className="text-muted-foreground max-w-xl">
                {t('home.gallery_preview.description')}
              </p>
            </div>
            <Link to="/gallery">
              <Button variant="congo-outline" className="mt-4 md:mt-0">
                {t('home.gallery_preview.view_full_gallery')}
              </Button>
            </Link>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {galleryImages.map((image, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                className="group relative overflow-hidden rounded-xl aspect-landscape cursor-pointer"
              >
                <img
                  src={image.src}
                  alt={t(image.alt)}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/40 transition-colors duration-300 flex items-center justify-center">
                  <HiPhotograph className="w-10 h-10 text-primary-foreground opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 lg:py-24 bg-hero">
        <div className="section-container text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-3xl lg:text-4xl font-heading font-bold text-primary-foreground mb-6">
              {t('home.cta.title')}
            </h2>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto mb-8 text-lg">
              {t('home.cta.description')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/census">
                <Button variant="hero" size="xl">
                  {t('home.cta.register_now')}
                </Button>
              </Link>
              <Link to="/contact">
                <Button variant="hero-outline" size="xl">
                  {t('home.cta.contact_us')}
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
};
