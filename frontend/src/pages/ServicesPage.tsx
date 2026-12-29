import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Bus, ChevronDown, Info, LifeBuoy } from 'lucide-react';
import { getServiceGuides, getShuttleLines, type ServiceGuide, type ShuttleLine } from '@/api/api';
import { Button } from '@/components/ui/button';
import { ContactBand, PageIntro } from '@/components/community/PageIntro';
import { GuideCard } from '@/components/services/GuideCard';
import { GUIDE_ICONS } from '@/components/services/guideIcons';
import { ShuttleBoard } from '@/components/services/ShuttleBoard';
import { cn } from '@/lib/utils';
import { frenchSpaces } from '@/lib/typography';

const SHUTTLES = 'navettes';
const anchor = (guide: ServiceGuide) => `guide-${guide.id}`;
/** Easy addresses for the guides that other pages point to: /services#passeport. */
const NAMED: Record<string, ServiceGuide['icon']> = { passeport: 'passport', 'permis-de-sejour': 'residence', adakart: 'card' };

const card = 'group flex h-full w-full items-center gap-4 rounded-3xl border p-4 text-left shadow-[var(--shadow-card)] transition hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue focus-visible:ring-offset-2 motion-reduce:transition-none md:flex-col md:items-start md:p-6 md:hover:-translate-y-1 motion-reduce:md:hover:translate-y-0';

/** Practical guides and shuttle timetables, all edited in the admin. One is open at a time, and has its own address. */
export const AssistanceOrientationServicesPage = () => {
  const { t } = useTranslation();
  const [guides, setGuides] = useState<ServiceGuide[] | null>(null);
  const [lines, setLines] = useState<ShuttleLine[]>([]);
  const [failed, setFailed] = useState(false);
  const open = decodeURIComponent(useLocation().hash.slice(1));
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    Promise.all([getServiceGuides(), getShuttleLines()])
      .then(([guideList, lineList]) => { setGuides(guideList); setLines(lineList); })
      .catch(() => setFailed(true));
  }, []);

  const guide = guides?.find((item) => anchor(item) === open || item.icon === NAMED[open]);
  const shuttles = open === SHUTTLES && lines.length > 0;
  const shown = guide ? anchor(guide) : shuttles ? SHUTTLES : '';

  useEffect(() => {
    if (shown) panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [shown]);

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
              {guides.map((item) => {
                const Icon = GUIDE_ICONS[item.icon] ?? Info;
                const active = shown === anchor(item);
                return (
                  <li key={item.id}>
                    <Link to={`#${anchor(item)}`} aria-current={active || undefined} className={cn(card, 'bg-card', active ? 'border-congo-blue ring-2 ring-congo-blue/30' : 'border-border hover:border-congo-blue/40')}>
                      <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-colors', active ? 'bg-congo-blue text-white' : 'bg-congo-blue/10 text-congo-blue group-hover:bg-congo-blue group-hover:text-white')}><Icon className="h-6 w-6" aria-hidden="true" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-heading text-lg font-bold leading-snug">{frenchSpaces(item.title)}</span>
                        <span className="mt-2 hidden text-sm leading-relaxed text-muted-foreground md:block">{frenchSpaces(item.summary)}</span>
                        <span className="mt-1 block text-sm font-bold text-congo-blue md:mt-4">{t('services_page.steps_count', { count: item.steps.filter(({ kind }) => kind === 'step').length })}</span>
                      </span>
                      <ArrowRight className={cn('h-5 w-5 shrink-0 text-congo-blue transition-transform md:hidden', active && 'rotate-90')} aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
              {lines.length > 0 && (
                <li>
                  <Link to={`#${SHUTTLES}`} aria-current={shuttles || undefined} className={cn(card, 'border-transparent bg-hero text-primary-foreground', shuttles && 'ring-2 ring-congo-yellow')}>
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-congo-yellow"><Bus className="h-6 w-6" aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-heading text-lg font-bold leading-snug">{t('services_page.shuttle_title')}</span>
                      <span className="mt-2 hidden text-sm leading-relaxed text-primary-foreground/80 md:block">{t('services_page.shuttle_card')}</span>
                      <span className="mt-1 block text-sm font-bold text-congo-yellow md:mt-4">{t('services_page.lines_count', { count: lines.length })}</span>
                    </span>
                    <ArrowRight className={cn('h-5 w-5 shrink-0 text-congo-yellow transition-transform md:hidden', shuttles && 'rotate-90')} aria-hidden="true" />
                  </Link>
                </li>
              )}
            </ul>

            <div ref={panel} className="scroll-mt-28">
              {!shown && <p className="mt-10 flex items-center justify-center gap-2 text-center text-muted-foreground"><ChevronDown className="h-5 w-5 shrink-0" aria-hidden="true" />{t('services_page.pick_hint')}</p>}
              {guide && <div className="pt-10"><GuideCard key={guide.id} guide={guide} /></div>}
              {shuttles && (
                <div className="pt-10">
                  <h2 className="text-2xl md:text-3xl">{t('services_page.shuttle_title')}</h2>
                  <p className="mt-2 max-w-2xl text-muted-foreground">{t('services_page.shuttle_intro')}</p>
                  <div className="mt-6"><ShuttleBoard lines={lines} /></div>
                </div>
              )}
            </div>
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
