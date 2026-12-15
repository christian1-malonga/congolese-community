import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Bus, LifeBuoy } from 'lucide-react';
import { getServiceGuides, getShuttleLines, type ServiceGuide, type ShuttleLine } from '@/api/api';
import { Button } from '@/components/ui/button';
import { ContactBand, PageIntro } from '@/components/community/PageIntro';
import { GuideCard } from '@/components/services/GuideCard';
import { GUIDE_ICONS } from '@/components/services/guideIcons';
import { ShuttleBoard } from '@/components/services/ShuttleBoard';

const anchor = (guide: ServiceGuide) => `guide-${guide.id}`;

/** Practical guides and shuttle timetables, all edited in the admin. */
export const AssistanceOrientationServicesPage = () => {
  const { t } = useTranslation();
  const [guides, setGuides] = useState<ServiceGuide[] | null>(null);
  const [lines, setLines] = useState<ShuttleLine[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    Promise.all([getServiceGuides(), getShuttleLines()])
      .then(([guideList, lineList]) => { setGuides(guideList); setLines(lineList); })
      .catch(() => setFailed(true));
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <PageIntro
        eyebrow={t('services_page.eyebrow')}
        title={t('services_page.title')}
        description={t('services_page.description')}
        stats={guides ? [
          { value: guides.length, label: t('services_page.stat_guides') },
          { value: lines.length, label: t('services_page.stat_lines') },
        ] : undefined}
      />

      <section className="section-container py-12 md:py-16">
        {guides === null ? (
          failed ? <p className="py-16 text-center text-muted-foreground">{t('community_pages.load_error')}</p> : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">{[1, 2, 3, 4].map((item) => <div key={item} className="h-44 animate-pulse rounded-3xl bg-muted" />)}</div>
          )
        ) : (
          <>
            <h2 className="text-center text-2xl md:text-3xl">{t('services_page.pick_title')}</h2>
            <ul className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {guides.map((guide) => {
                const Icon = GUIDE_ICONS[guide.icon];
                return (
                  <li key={guide.id}>
                    <a href={`#${anchor(guide)}`} className="group flex h-full flex-col rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)] transition hover:-translate-y-1 hover:border-congo-blue/40 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-congo-blue/10 text-congo-blue transition-colors group-hover:bg-congo-blue group-hover:text-white"><Icon className="h-6 w-6" aria-hidden="true" /></span>
                      <span className="mt-4 font-heading text-lg font-bold leading-snug">{guide.title}</span>
                      <span className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{guide.summary}</span>
                      <span className="mt-4 flex items-center justify-between text-sm font-bold text-congo-blue">{t('services_page.steps_count', { count: guide.steps.length })}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
                    </a>
                  </li>
                );
              })}
              {lines.length > 0 && (
                <li>
                  <a href="#navettes" className="group flex h-full flex-col rounded-3xl bg-hero p-6 text-primary-foreground shadow-[var(--shadow-card)] transition hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-congo-yellow"><Bus className="h-6 w-6" aria-hidden="true" /></span>
                    <span className="mt-4 font-heading text-lg font-bold leading-snug">{t('services_page.shuttle_title')}</span>
                    <span className="mt-2 flex-1 text-sm leading-relaxed text-primary-foreground/80">{t('services_page.shuttle_card')}</span>
                    <span className="mt-4 flex items-center justify-between text-sm font-bold text-congo-yellow">{t('services_page.lines_count', { count: lines.length })}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
                  </a>
                </li>
              )}
            </ul>

            <div className="mt-14 space-y-10">{guides.map((guide) => <GuideCard key={guide.id} guide={guide} anchor={anchor(guide)} />)}</div>

            {lines.length > 0 && (
              <div id="navettes" className="mt-16 scroll-mt-28">
                <h2 className="text-2xl md:text-3xl">{t('services_page.shuttle_title')}</h2>
                <p className="mt-2 max-w-2xl text-muted-foreground">{t('services_page.shuttle_intro')}</p>
                <div className="mt-6"><ShuttleBoard lines={lines} /></div>
              </div>
            )}
          </>
        )}
      </section>

      <ContactBand
        icon={<LifeBuoy className="h-8 w-8" />}
        title={t('services_page.cta_title')}
        text={t('services_page.cta_text')}
        action={<Button asChild variant="hero" size="lg"><Link to="/contact">{t('community_pages.contact_committee')}</Link></Button>}
      />
    </div>
  );
};

export default AssistanceOrientationServicesPage;
