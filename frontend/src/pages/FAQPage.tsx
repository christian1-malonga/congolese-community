import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { getFAQs, FAQ } from '@/api/api';

const FAQPage = () => {
  const { t } = useTranslation();
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchFaqs = async () => {
      try {
        const data = await getFAQs();
        setFaqs(data);
      } catch (err) {
        console.error(err);
        setError(t('faq.error'));
      } finally {
        setLoading(false);
      }
    };
    fetchFaqs();
  }, [t]);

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
                          {t('faq.hero.title')}
                        </h1>            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              {t('faq.hero.description')}
            </p>
          </motion.div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 lg:py-24">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="max-w-3xl mx-auto"
          >
            {loading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="bg-card rounded-xl h-16 animate-pulse border border-border/50" />
                ))}
              </div>
            ) : error ? (
              <div className="text-center py-20">
                <p className="text-red-500 mb-4">{error}</p>
                <button onClick={() => window.location.reload()} className="px-6 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium">
                  {t('common.try_again')}
                </button>
              </div>
            ) : faqs.length > 0 ? (
              <Accordion type="single" collapsible className="w-full">
                {faqs.map((faq) => (
                  <AccordionItem key={faq.id} value={`item-${faq.id}`}>
                    <AccordionTrigger>{faq.question}</AccordionTrigger>
                    <AccordionContent>{faq.answer}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            ) : (
              <div className="text-center py-20">
                <p className="text-muted-foreground">{t('faq.empty')}</p>
              </div>
            )}
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default FAQPage;
