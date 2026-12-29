import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MessageCircleQuestion, Search } from 'lucide-react';
import { FaInstagram, FaWhatsapp } from 'react-icons/fa';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageIntro } from '@/components/community/PageIntro';
import { getFAQs, type FAQ } from '@/api/api';

const FAQPage = () => {
  const { t } = useTranslation();
  const [faqs, setFaqs] = useState<FAQ[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    getFAQs().then(setFaqs).catch(() => setFailed(true));
  }, []);

  const query = search.trim().toLowerCase();
  const shown = (faqs ?? []).filter((faq) => `${faq.question} ${faq.answer}`.toLowerCase().includes(query));

  return (
    <div className="min-h-screen bg-background">
      <PageIntro eyebrow={t('community_pages.faq.eyebrow')} title={t('community_pages.faq.title')} description={t('community_pages.faq.description')}>
        <div className="relative mx-auto mt-8 max-w-xl">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('community_pages.faq.search')} aria-label={t('community_pages.faq.search')} className="h-14 rounded-full border-0 bg-white pl-12 text-base text-foreground shadow-xl" />
        </div>
      </PageIntro>

      <section className="section-container grid gap-8 py-12 md:py-16 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="min-w-0">
          {faqs === null ? (
            failed ? <p className="py-16 text-center text-muted-foreground">{t('community_pages.load_error')}</p> : (
              <div className="space-y-3">{[1, 2, 3, 4, 5].map((item) => <div key={item} className="h-16 animate-pulse rounded-2xl bg-muted" />)}</div>
            )
          ) : shown.length === 0 ? (
            <div className="rounded-3xl bg-card px-6 py-12 text-center shadow-[var(--shadow-card)]">
              <MessageCircleQuestion className="mx-auto h-10 w-10 text-congo-blue/50" aria-hidden="true" />
              <p className="mt-4 text-muted-foreground">{faqs.length ? t('community_pages.faq.no_match') : t('community_pages.faq.empty')}</p>
            </div>
          ) : (
            <Accordion type="single" collapsible className="space-y-3">
              {shown.map((faq, index) => (
                <AccordionItem key={faq.id} value={`faq-${faq.id}`} className="overflow-hidden rounded-2xl border border-border bg-card px-5 shadow-[var(--shadow-card)] data-[state=open]:border-congo-blue/40 sm:px-6">
                  <AccordionTrigger className="gap-4 py-5 text-left text-base font-semibold hover:no-underline sm:text-lg">
                    <span className="flex items-start gap-4">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-congo-blue/10 text-sm font-bold text-congo-blue" aria-hidden="true">{index + 1}</span>
                      <span className="pt-0.5">{faq.question}</span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="whitespace-pre-line pb-6 pl-12 text-base leading-relaxed text-muted-foreground">{faq.answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </div>

        <aside className="rounded-3xl bg-hero p-6 text-primary-foreground shadow-xl sm:p-8 lg:sticky lg:top-28">
          <MessageCircleQuestion className="h-10 w-10 text-congo-yellow" aria-hidden="true" />
          <h2 className="mt-4 text-2xl text-primary-foreground">{t('community_pages.faq.help_title')}</h2>
          <p className="mt-2 leading-relaxed text-primary-foreground/80">{t('community_pages.faq.help_text')}</p>
          <div className="mt-6 flex flex-col gap-3">
            <Button asChild variant="secondary" size="lg"><a href="https://wa.me/905338628497" target="_blank" rel="noopener noreferrer"><FaWhatsapp /> WhatsApp</a></Button>
            <Button asChild variant="outline" size="lg" className="border-white/30 bg-transparent text-primary-foreground hover:bg-white/10 hover:text-primary-foreground"><a href="https://www.instagram.com/neucongoleseassociation1" target="_blank" rel="noopener noreferrer"><FaInstagram /> Instagram</a></Button>
            <Link to="/contact" className="mt-1 py-2 text-center text-sm font-semibold text-primary-foreground/80 underline-offset-4 hover:underline">{t('community_pages.faq.contact_page')}</Link>
          </div>
        </aside>
      </section>
    </div>
  );
};

export default FAQPage;
