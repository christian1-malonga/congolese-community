import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { HiExternalLink } from 'react-icons/hi';
import { Button } from '@/components/ui/button';
import { getPartners, getMediaUrl, Partner } from '@/api/api';

const PartnerCard = ({ partner }: { partner: Partner }) => {
  const { t } = useTranslation();
  const logoUrl = getMediaUrl(partner.logo_url || partner.logo);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="bg-card rounded-2xl p-8 border border-border flex flex-col items-center text-center hover:shadow-lg transition-all"
    >
      <div className="w-32 h-32 rounded-full bg-muted flex items-center justify-center mb-6 overflow-hidden">
        {logoUrl ? (
          <img src={logoUrl} alt={partner.name} className="w-full h-full object-contain p-4" />
        ) : (
          <div className="text-4xl font-bold text-muted-foreground/20">{partner.name[0]}</div>
        )}
      </div>
      <h3 className="text-xl font-bold font-heading mb-3">{partner.name}</h3>
      <p className="text-sm text-congo-blue font-medium mb-4">{partner.partner_type}</p>
      <p className="text-muted-foreground text-sm mb-6 flex-grow">
        {partner.description}
      </p>
      {partner.website && (
        <Button variant="ghost" className="text-congo-blue hover:text-congo-blue hover:bg-congo-blue/5">
          <a href={partner.website} target="_blank" rel="noopener noreferrer" className="flex items-center">
            {t('partners.visit_website')} <HiExternalLink className="ml-2" />
          </a>
        </Button>
      )}
    </motion.div>
  );
};

export const PartnersPage = () => {
  const { t } = useTranslation();
  const [partners, setPartners] = useState<Partner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPartners = async () => {
      try {
        const data = await getPartners();
        setPartners(data);
      } catch (err) {
        console.error(err);
        setError(t('partners.error'));
      } finally {
        setLoading(false);
      }
    };
    fetchPartners();
  }, [t]);

  return (
    <div className="min-h-screen bg-background">
      <section className="bg-hero py-20 lg:py-28">
        <div className="section-container text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="congo-stripe w-24 mx-auto mb-6 rounded-full" />
            <h1 className="text-4xl lg:text-5xl font-heading font-bold text-primary-foreground mb-4">
              {t('partners.hero.title')}
            </h1>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              {t('partners.hero.description')}
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-16 lg:py-24">
        <div className="section-container">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="bg-card rounded-2xl h-72 animate-pulse border border-border/50" />
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-20">
              <p className="text-red-500 mb-4">{error}</p>
              <Button onClick={() => window.location.reload()}>{t('common.try_again')}</Button>
            </div>
          ) : partners.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {partners.map((partner) => (
                <PartnerCard key={partner.id} partner={partner} />
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <p className="text-muted-foreground">{t('partners.no_partners')}</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
