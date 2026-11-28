import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { HiBriefcase, HiAcademicCap, HiLightBulb, HiUserGroup, HiLocationMarker, HiCalendar, HiExternalLink } from 'react-icons/hi';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { fetchCurrentUser, getOpportunities, Opportunity, getMediaUrl } from '../api/api';
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from '../components/ui/card';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';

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

const typeIcons = {
  job: HiBriefcase,
  internship: HiUserGroup,
  scholarship: HiAcademicCap,
  project: HiLightBulb,
  other: HiLightBulb,
};

const typeLabels = {
  job: 'Job',
  internship: 'Internship',
  scholarship: 'Scholarship',
  project: 'Project',
  other: 'Other',
};

const OpportunitiesPage = () => {
  const { t } = useTranslation();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [accessDenied, setAccessDenied] = useState(false);
  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null);

  useEffect(() => {
    const fetchOpps = async () => {
      try {
        const session = await fetchCurrentUser();
        if (!session.authenticated || session.user?.approval_status !== 'approved') {
          setAccessDenied(true);
          return;
        }
        const data = await getOpportunities();
        setOpportunities(data.filter(o => o.is_active));
      } catch (err) {
        console.error("Error fetching opportunities:", err);
        setError(t('opportunities.error'));
      } finally {
        setLoading(false);
      }
    };

    fetchOpps();
  }, [t]);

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
                            {t('opportunities.hero.title')}
                          </h1>            
                          <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
                            {t('opportunities.hero.description')}
                          </p>
                      </motion.div>
          </div>
      </section>

      {/* Main Content */}
      <section className="py-16 lg:py-24 relative z-20 -mt-10">
        <div className="section-container">
          {loading ? (
            <div className="text-center py-20 text-muted-foreground">{t('opportunities.loading')}</div>
          ) : accessDenied ? (
            <div className="bg-card p-12 rounded-2xl border border-border text-center shadow-sm max-w-xl mx-auto">
              <HiUserGroup className="w-16 h-16 text-congo-blue/40 mx-auto mb-4" />
              <h2 className="text-2xl font-heading font-bold mb-3">Espace réservé aux membres</h2>
              <p className="text-muted-foreground mb-6">Effectuez d’abord votre recensement, créez votre compte puis attendez l’approbation du président pour accéder aux opportunités.</p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link to="/login"><Button variant="hero">Se connecter</Button></Link>
                <Link to="/census"><Button variant="outline">Faire le recensement</Button></Link>
              </div>
            </div>
          ) : error ? (
            <div className="text-center py-20 text-red-500">{error}</div>
          ) : opportunities.length === 0 ? (
            <div className="bg-card p-12 rounded-2xl border border-border text-center shadow-sm">
                <HiLightBulb className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
                <p className="text-muted-foreground">{t('opportunities.empty')}</p>
            </div>
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
            >
              {opportunities.map((opp) => {
                const Icon = typeIcons[opp.opportunity_type] || HiBriefcase;
                return (
                  <motion.div key={opp.id} variants={itemVariants}>
                    <Card className="h-full flex flex-col hover:shadow-xl transition-all duration-300 border-border group overflow-hidden bg-card cursor-pointer" onClick={() => setSelectedOpportunity(opp)}>
                      {opp.image && (
                        <div className="h-48 overflow-hidden relative">
                          <img 
                            src={getMediaUrl(opp.image)} 
                            alt={opp.title} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                          />
                          <div className="absolute top-4 right-4">
                            <Badge className="bg-white/90 text-primary hover:bg-white backdrop-blur-sm border-none font-bold">
                              {t(`opportunities.types.${opp.opportunity_type}`, { defaultValue: typeLabels[opp.opportunity_type] })}
                            </Badge>
                          </div>
                        </div>
                      )}
                      
                      <CardHeader className={`${!opp.image ? 'pt-8' : 'pt-6'} pb-4`}>
                        {!opp.image && (
                          <div className="flex items-center gap-2 mb-3">
                            <Badge variant="outline" className="border-primary text-primary font-bold">
                                {t(`opportunities.types.${opp.opportunity_type}`, { defaultValue: typeLabels[opp.opportunity_type] })}
                            </Badge>
                          </div>
                        )}
                        <CardTitle className="text-xl font-heading font-bold text-foreground leading-snug group-hover:text-primary transition-colors">
                          {opp.title}
                        </CardTitle>
                        {opp.company && (
                          <CardDescription className="flex items-center gap-1.5 font-medium text-muted-foreground/80 mt-1">
                            <HiBriefcase className="w-4 h-4" />
                            {opp.company}
                          </CardDescription>
                        )}
                      </CardHeader>
                      
                      <CardContent className="px-6 py-2 flex-grow">
                        <div className="space-y-4">
                          <p className="text-muted-foreground text-sm line-clamp-3 leading-relaxed">
                            {opp.description}
                          </p>
                          
                          <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                            {opp.location && (
                              <div className="flex items-center gap-1">
                                <HiLocationMarker className="w-4 h-4 text-congo-blue" />
                                {opp.location}
                              </div>
                            )}
                            {opp.deadline && (
                              <div className="flex items-center gap-1">
                                <HiCalendar className="w-4 h-4 text-red-500" />
                                {t('opportunities.deadline', { date: format(new Date(opp.deadline), 'PP') })}
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                      
                      <CardFooter className="p-6 border-t bg-secondary/5">
                        {opp.link ? (
                          <Button 
                            asChild
                            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-lg"
                          >
                            <a href={opp.link} target="_blank" rel="noopener noreferrer" onClick={(event) => event.stopPropagation()}>
                              {t('opportunities.apply')} <HiExternalLink className="ml-2 h-4 w-4" />
                            </a>
                          </Button>
                        ) : (
                          <Link to="/contact" className="w-full">
                              <Button variant="outline" className="w-full border-primary text-primary hover:bg-primary/5" onClick={(event) => event.stopPropagation()}>
                              {t('opportunities.contact_us')}
                            </Button>
                          </Link>
                        )}
                      </CardFooter>
                    </Card>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </div>
      </section>

      {selectedOpportunity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setSelectedOpportunity(null)}>
          <Card className="max-h-[85vh] w-full max-w-2xl overflow-y-auto p-6 space-y-5" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-4"><div><Badge className="capitalize mb-3">{selectedOpportunity.opportunity_type}</Badge><h2 className="text-2xl font-heading font-bold">{selectedOpportunity.title}</h2></div><Button variant="ghost" size="sm" onClick={() => setSelectedOpportunity(null)}>✕</Button></div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm"><div><span className="text-muted-foreground block">Organisation</span><strong>{selectedOpportunity.company || 'Communauté NEUCA'}</strong></div><div><span className="text-muted-foreground block">Lieu</span><strong>{selectedOpportunity.location || 'Non précisé'}</strong></div><div><span className="text-muted-foreground block">Date limite</span><strong>{selectedOpportunity.deadline || 'Non précisée'}</strong></div></div>
            <div className="whitespace-pre-line text-sm leading-7 text-muted-foreground"><h3 className="mb-2 font-bold text-foreground">Description et conditions</h3>{selectedOpportunity.description}</div>
            {selectedOpportunity.link && <Button asChild className="w-full"><a href={selectedOpportunity.link} target="_blank" rel="noopener noreferrer">Accéder au lien de candidature <HiExternalLink className="ml-2 h-4 w-4" /></a></Button>}
          </Card>
        </div>
      )}

      {/* Share CTA */}
      <section className="py-16 lg:py-24 bg-secondary/30">
        <div className="section-container text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-6">
              {t('opportunities.cta.title')}
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto mb-8 text-lg">
              {t('opportunities.cta.description')}
            </p>
            <Link to="/contact">
              <Button variant="hero" size="xl">
                {t('opportunities.cta.share')}
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default OpportunitiesPage;
