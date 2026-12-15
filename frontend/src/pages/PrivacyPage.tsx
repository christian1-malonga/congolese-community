import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ContactBand, PageIntro } from '@/components/community/PageIntro';

type Section = { title: string; text?: string; items?: string[] };

const slug = (index: number) => `section-${index + 1}`;

const PrivacyPage = () => {
  const { t } = useTranslation();
  const sections = t('privacy_page.sections', { returnObjects: true }) as Section[];
  const summary = t('privacy_page.summary', { returnObjects: true }) as string[];

  return (
    <div className="min-h-screen bg-background">
      <PageIntro eyebrow={t('privacy_page.eyebrow')} title={t('privacy_page.title')} description={t('privacy_page.description')} />

      <section className="section-container py-12 md:py-16">
        <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[15rem_minmax(0,1fr)]">
          <nav aria-label={t('privacy_page.title')} className="hidden lg:block">
            <ol className="sticky top-28 space-y-1 border-l border-border text-sm">
              {sections.map((section, index) => (
                <li key={section.title}><a href={`#${slug(index)}`} className="-ml-px block border-l-2 border-transparent py-1.5 pl-4 text-muted-foreground hover:border-congo-blue hover:text-foreground">{section.title}</a></li>
              ))}
            </ol>
          </nav>

          <div className="min-w-0">
            <div className="rounded-3xl bg-hero p-6 text-primary-foreground sm:p-8">
              <h2 className="flex items-center gap-3 text-xl text-primary-foreground"><ShieldCheck className="h-6 w-6 text-congo-yellow" aria-hidden="true" />{t('privacy_page.summary_title')}</h2>
              <ul className="mt-4 space-y-2.5">
                {summary.map((line) => <li key={line} className="flex gap-3 leading-relaxed"><Check className="mt-1 h-4 w-4 shrink-0 text-congo-yellow" aria-hidden="true" />{line}</li>)}
              </ul>
            </div>

            <div className="mt-10 space-y-10">
              {sections.map((section, index) => (
                <section key={section.title} id={slug(index)} className="scroll-mt-28">
                  <h2 className="flex items-baseline gap-3 text-xl md:text-2xl"><span className="font-heading text-base text-congo-blue">{String(index + 1).padStart(2, '0')}</span>{section.title}</h2>
                  {section.text && <p className="mt-3 leading-relaxed text-muted-foreground">{section.text}</p>}
                  {section.items && (
                    <ul className="mt-3 space-y-2.5">
                      {section.items.map((item) => <li key={item} className="flex gap-3 leading-relaxed text-muted-foreground"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-congo-blue" aria-hidden="true" />{item}</li>)}
                    </ul>
                  )}
                </section>
              ))}
            </div>
            <p className="mt-12 border-t border-border pt-6 text-sm text-muted-foreground">{t('privacy_page.updated')}</p>
          </div>
        </div>
      </section>

      <ContactBand
        icon={<ShieldCheck className="h-8 w-8" />}
        title={t('privacy_page.contact_title')}
        text={t('privacy_page.contact_text')}
        action={<Button asChild variant="hero" size="lg"><Link to="/contact">{t('community_pages.contact_committee')}</Link></Button>}
      />
    </div>
  );
};

export default PrivacyPage;
