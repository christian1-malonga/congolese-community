import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { HiDocumentText, HiClipboardCheck, HiExclamation, HiCheckCircle, HiHome, HiIdentification, HiAcademicCap, HiDeviceMobile } from 'react-icons/hi';
import { FaBus } from 'react-icons/fa';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import ShuttleService from '@/components/ShuttleService';
import { cn } from '@/lib/utils';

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

const renderPoint = (point: string) => {
  const parts = point.split(/(https?:\/\/[^\s]+)/g);
  return parts.map((part, index) =>
    part.startsWith('http') ? (
      <a key={index} href={part} target="_blank" rel="noopener noreferrer" className="text-congo-blue hover:underline break-all font-medium">
        {part}
      </a>
    ) : part
  );
};

const serviceMeta = [
  { id: 'adakart', icon: HiDeviceMobile, key: 'adakart' },
  { id: 'residence-permit', icon: HiIdentification, key: 'residence' },
  { id: 'passport-application', icon: HiDocumentText, key: 'passport' },
  { id: 'campus-shuttle', icon: FaBus, key: 'campus_shuttle' },
];

export const AssistanceOrientationServicesPage = () => {
  const { t } = useTranslation();

  const services = serviceMeta.map(meta => {
    const key = meta.key;
    const title = t('services.' + key + '.title');
    const description = t('services.' + key + '.description');
    const stepsRaw = t('services.' + key + '.steps', { returnObjects: true });
    const hasSteps = typeof stepsRaw === 'object' && stepsRaw !== null;
    const stepKeys = hasSteps ? Object.keys(stepsRaw) : [];
    const steps = stepKeys.map(n => {
      const ptsRaw = t('services.' + key + '.steps.' + n + '.points', { returnObjects: true });
      const points = Array.isArray(ptsRaw) ? ptsRaw : [];
      return {
        title: t('services.' + key + '.steps.' + n + '.title'),
        points,
      };
    });
    const notesRaw = t('services.' + key + '.notes', { returnObjects: true });
    const notes = Array.isArray(notesRaw) ? notesRaw : [];
    const docsRaw = t('services.' + key + '.documents', { returnObjects: true });
    const documents = Array.isArray(docsRaw) ? docsRaw : [];
    return { id: meta.id, icon: meta.icon, title, description, steps, documents, notes, hasSteps };
  });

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
              {t('services.hero.title')}
            </h1>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              {t('services.hero.description')}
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
              {t('services.overview.title')}
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {t('services.overview.description')}
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16"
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
                      <ShuttleService />
                    ) : (
                      <div>
                        {/* Steps */}
                        <h4 className="flex items-center gap-2 text-xl font-heading font-bold text-foreground mb-8">
                          <HiClipboardCheck className="w-6 h-6 text-congo-blue" />
                          {t('services.steps_title')}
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
                                      <li key={pointIndex} className={cn(
                                        'text-sm flex items-start gap-2.5 rounded-lg px-2 py-1.5',
                                        /^(attention|important)\b/i.test(point.trim())
                                          ? 'bg-congo-yellow/15 text-foreground border border-congo-yellow/30 font-medium'
                                          : 'text-muted-foreground'
                                      )}>
                                        <div className={cn(
                                          'w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0',
                                          /^(attention|important)\b/i.test(point.trim()) ? 'bg-congo-yellow' : 'bg-congo-blue/40'
                                        )} />
                                        <span className="leading-relaxed">{renderPoint(point)}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                        {service.documents.length > 0 && (
                          <div className="mt-8 rounded-xl border border-border bg-background/70 p-5">
                            <h4 className="flex items-center gap-2 text-xl font-heading font-bold text-foreground mb-4">
                              <HiDocumentText className="w-6 h-6 text-congo-blue" />
                              {t('services.checklist_title')}
                            </h4>
                            <ul className="grid gap-3 sm:grid-cols-2">
                              {service.documents.map((document, index) => (
                                <li key={index} className="flex items-start gap-2 text-sm text-muted-foreground">
                                  <HiCheckCircle className="w-5 h-5 text-congo-blue flex-shrink-0 mt-0.5" />
                                  <span>{document}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                    {/* Notes */}
                    {service.notes.length > 0 && (
                      <div className="mt-6 p-4 bg-congo-yellow/10 rounded-xl border border-congo-yellow/20">
                        <h4 className="flex items-center gap-2 text-sm font-heading font-bold text-foreground mb-2">
                          <HiExclamation className="w-5 h-5 text-congo-yellow" />
                          {t('services.important_notes')}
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
                        {t('services.print')}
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
              {t('services.contact_cta.title')}
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto mb-8 text-lg">
              {t('services.contact_cta.description')}
            </p>
            <Link to="/contact">
              <Button variant="hero" size="xl">
                {t('services.contact_cta.contact_us')}
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default AssistanceOrientationServicesPage;
