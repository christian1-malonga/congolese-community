import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { HiUsers, HiGlobeAlt, HiHeart, HiLightBulb, HiAcademicCap, HiCalendar } from 'react-icons/hi';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import aboutUsImage from '../../about_picture/photo about.jpeg'; // Import the new about image
import presidentPhoto from '@/assets/president-photo.jpeg';
import { getMembers, getMediaUrl, Member as ApiMember } from '@/api/api';

// Imported into the Vite bundle so the fallback also works on static hosts such as Netlify.
const PRESIDENT_PHOTO_FALLBACK = presidentPhoto;
// Motion variants used by framer-motion sections
const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45 } },
};

export const AboutPage = () => {
  const { t } = useTranslation();
  const [presidentMember, setPresidentMember] = useState<ApiMember | null>(null);

  useEffect(() => {
    getMembers()
      .then((members) => {
        const president = members.find((member) =>
          member.position?.toLowerCase() === 'presidency',
        ) ?? members.find((member) =>
          member.name.toLowerCase().includes('christian malonga'),
        );
        if (president) setPresidentMember(president);
      })
      .catch(() => undefined);
  }, []);

  const stats = [
    { icon: HiUsers, value: '200+', label: t('about_page.stats_section.active_members') },
    { icon: HiCalendar, value: '10+', label: t('about_page.stats_section.events_per_year') },
    { icon: HiAcademicCap, value: '20+', label: t('about_page.stats_section.faculties_represented') },
    { icon: HiGlobeAlt, value: '7+', label: t('about_page.stats_section.years_of_existence') },
  ];

  const values = [
    {
      icon: HiHeart,
      title: t('about_page.values_section.solidarity_title'),
      description: t('about_page.values_section.solidarity_description'),
    },
    {
      icon: HiLightBulb,
      title: t('about_page.values_section.excellence_title'),
      description: t('about_page.values_section.excellence_description'),
    },
    {
      icon: HiUsers,
      title: t('about_page.values_section.unity_title'),
      description: t('about_page.values_section.unity_description'),
    },
    {
      icon: HiGlobeAlt,
      title: t('about_page.values_section.openness_title'),
      description: t('about_page.values_section.openness_description'),
    },
  ];

  const timeline = [
    { year: '2019', title: t('about_page.history_section.foundation_year_title'), description: t('about_page.history_section.foundation_year_description') },
    { year: '2019–2022', title: t('about_page.history_section.instability_period_title'), description: t('about_page.history_section.instability_period_description') },
    { year: '2023', title: t('about_page.history_section.revival_title'), description: t('about_page.history_section.revival_description') },
    { year: '2025 – Present', title: t('about_page.history_section.growth_title'), description: t('about_page.history_section.growth_description') },
  ];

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
              {t('about_page.hero.title_fallback')}
            </h1>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              {t('about_page.hero.description')}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-16 lg:py-24">
        <div className="section-container">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <div className="relative">
                <img
                  src={aboutUsImage}
                   alt={t('about_page.mission_section.image_alt')}
                  className="rounded-2xl shadow-xl w-full"
                />
                <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-congo-green/20 rounded-2xl -z-10" />
                <div className="absolute -top-6 -left-6 w-24 h-24 bg-congo-yellow/20 rounded-2xl -z-10" />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-6">
                <span className="text-gradient">{t('about_page.mission_section.title')}</span>
              </h2>
              <div dangerouslySetInnerHTML={{ __html: t('about_page.mission_section.fallback_content') }} className="text-muted-foreground text-left" />
              <Link to="/contact" className="inline-block mt-12 pt-3">
                <Button variant="hero" size="lg">
                  {t('about_page.mission_section.join_us_button')}
                </Button>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* President Section */}
      <section className="bg-secondary/30 py-16 lg:py-24">
        <div className="section-container">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="relative mx-auto w-full max-w-sm"
            >
              <div className="relative overflow-hidden rounded-[1.75rem] shadow-xl">
                <img
                  src={getMediaUrl(presidentMember?.image_url || presidentMember?.image || PRESIDENT_PHOTO_FALLBACK)}
                  alt="Christian Malonga"
                  onError={(event) => {
                    if (!event.currentTarget.src.endsWith(PRESIDENT_PHOTO_FALLBACK)) {
                      event.currentTarget.src = PRESIDENT_PHOTO_FALLBACK;
                    }
                  }}
                  className="aspect-[4/5] w-full object-cover object-top"
                />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-congo-blue">
                {t('about_page.president_section.eyebrow')}
              </p>
              <h2 className="mb-5 text-3xl font-heading font-bold text-foreground lg:text-4xl">
                {t('about_page.president_section.title')}
              </h2>
              <p className="mb-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
                {t('about_page.president_section.description')}
              </p>
              <blockquote className="mb-7 border-l-4 border-congo-yellow pl-5 text-xl font-heading font-semibold leading-relaxed text-foreground">
                {t('about_page.president_section.quote')}
              </blockquote>
              <div className="mb-7">
                <p className="font-bold text-foreground">Christian Malonga</p>
                <p className="text-sm text-muted-foreground">{t('about_page.president_section.role')}</p>
              </div>
              <Link to="/committee">
                <Button variant="hero" size="lg" className="h-auto min-h-11 whitespace-normal py-2">{t('about_page.president_section.button')}</Button>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Stats Section (Hardcoded for now, assuming dynamic stats are complex) */}
      <section className="py-16 lg:py-20 bg-secondary/30">
        <div className="section-container">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {stats.map((stat, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                className="text-center p-6 bg-card rounded-xl shadow-card border border-border"
              >
                <div className="w-14 h-14 rounded-xl bg-congo-green/10 flex items-center justify-center mx-auto mb-4">
                  <stat.icon className="w-7 h-7 text-congo-green" />
                </div>
                <p className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-1">
                  {stat.value}
                </p>
                <p className="text-muted-foreground text-sm">{stat.label}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-16 lg:py-24">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-4">
              {t('about_page.values_section.title')}
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {t('about_page.values_section.description')}
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {values.map((value, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                className="p-6 bg-card rounded-xl shadow-card border border-border card-hover text-center"
              >
                <div className="w-16 h-16 rounded-2xl bg-congo-green/10 flex items-center justify-center mx-auto mb-4">
                  <value.icon className="w-8 h-8 text-congo-green" />
                </div>
                <h3 className="text-xl font-heading font-bold text-foreground mb-2">
                  {value.title}
                </h3>
                <p className="text-muted-foreground text-sm">
                  {value.description}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Timeline Section */}
      <section className="py-16 lg:py-24 bg-hero">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl lg:text-4xl font-heading font-bold text-primary-foreground mb-4">
              {t('about_page.history_section.title')}
            </h2>
            <p className="text-primary-foreground/70 max-w-2xl mx-auto">
              {t('about_page.history_section.description')}
            </p>
          </motion.div>

          <div className="relative">
            {/* Timeline Line */}
            <div className="absolute left-4 lg:left-1/2 top-0 bottom-0 w-0.5 bg-primary-foreground/20 lg:-translate-x-1/2" />

            <div className="space-y-8">
              {timeline.map((item, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className={`relative flex items-center gap-6 ${
                    index % 2 === 0 ? 'lg:flex-row' : 'lg:flex-row-reverse'
                  }`}
                >
                  {/* Dot */}
                  <div className="absolute left-4 lg:left-1/2 w-4 h-4 bg-congo-yellow rounded-full border-4 border-primary lg:-translate-x-1/2 z-10" />

                  {/* Content */}
                  <div className={`ml-12 lg:ml-0 lg:w-1/2 ${index % 2 === 0 ? 'lg:pr-12 lg:text-right' : 'lg:pl-12'}`}>
                    <div className="bg-primary-foreground/10 backdrop-blur-sm rounded-xl p-6 inline-block">
                      <span className="text-congo-yellow font-bold text-lg">{item.year}</span>
                      <h3 className="text-xl font-heading font-bold text-primary-foreground mt-1">
                        {item.title}
                      </h3>
                      <p className="text-primary-foreground/70 text-sm mt-2">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  {/* Spacer for alternating layout */}
                  <div className="hidden lg:block lg:w-1/2" />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 lg:py-24">
        <div className="section-container text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-6">
              {t('about_page.cta_section.title')}
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto mb-8 text-lg">
              {t('about_page.cta_section.description')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/contact">
                   <Button variant="hero" size="xl">
                    {t('about_page.cta_section.contact_us_button')}
                  </Button>
              </Link>
              <Link to="/committee">
                <Button variant="congo-outline" size="xl">
                  {t('about_page.cta_section.see_committee_button')}
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
};
