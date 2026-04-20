import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { HiBriefcase, HiAcademicCap, HiLightBulb, HiUserGroup, HiLocationMarker, HiCalendar, HiExternalLink } from 'react-icons/hi';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { getOpportunities, Opportunity, getMediaUrl } from '../api/api';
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
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchOpps = async () => {
      try {
        const data = await getOpportunities();
        setOpportunities(data.filter(o => o.is_active));
      } catch (err) {
        console.error("Error fetching opportunities:", err);
        setError("Unable to load opportunities.");
      } finally {
        setLoading(false);
      }
    };

    fetchOpps();
  }, []);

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
                            Opportunities
                          </h1>            
                          <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
                            Discover job offers, internships, and projects to boost your career.
                          </p>
                      </motion.div>
          </div>
      </section>

      {/* Main Content */}
      <section className="py-16 lg:py-24 relative z-20 -mt-10">
        <div className="section-container">
          {loading ? (
            <div className="text-center py-20 text-muted-foreground">Loading opportunities...</div>
          ) : error ? (
            <div className="text-center py-20 text-red-500">{error}</div>
          ) : opportunities.length === 0 ? (
            <div className="bg-card p-12 rounded-2xl border border-border text-center shadow-sm">
                <HiLightBulb className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
                <p className="text-muted-foreground">No opportunities available at the moment.</p>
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
                    <Card className="h-full flex flex-col hover:shadow-xl transition-all duration-300 border-border group overflow-hidden bg-card">
                      {opp.image && (
                        <div className="h-48 overflow-hidden relative">
                          <img 
                            src={getMediaUrl(opp.image)} 
                            alt={opp.title} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                          />
                          <div className="absolute top-4 right-4">
                            <Badge className="bg-white/90 text-primary hover:bg-white backdrop-blur-sm border-none font-bold">
                              {typeLabels[opp.opportunity_type]}
                            </Badge>
                          </div>
                        </div>
                      )}
                      
                      <CardHeader className={`${!opp.image ? 'pt-8' : 'pt-6'} pb-4`}>
                        {!opp.image && (
                          <div className="flex items-center gap-2 mb-3">
                            <Badge variant="outline" className="border-primary text-primary font-bold">
                                {typeLabels[opp.opportunity_type]}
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
                                Deadline: {format(new Date(opp.deadline), 'PP')}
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
                            <a href={opp.link} target="_blank" rel="noopener noreferrer">
                              Apply / Learn More <HiExternalLink className="ml-2 h-4 w-4" />
                            </a>
                          </Button>
                        ) : (
                          <Link to="/contact" className="w-full">
                            <Button variant="outline" className="w-full border-primary text-primary hover:bg-primary/5">
                              Contact Us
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

      {/* Share CTA */}
      <section className="py-16 lg:py-24 bg-secondary/30">
        <div className="section-container text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-6">
              Have an opportunity to share?
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto mb-8 text-lg">
              Help community members by sharing your job offers or projects.
            </p>
            <Link to="/contact">
              <Button variant="hero" size="xl">
                Share an Offer
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default OpportunitiesPage;
