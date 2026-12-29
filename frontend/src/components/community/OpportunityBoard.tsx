import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import { CalendarClock, ExternalLink, LayoutGrid, MapPin, Sparkles } from 'lucide-react';
import { OPPORTUNITY_KINDS } from './opportunityKinds';
import { getMediaUrl, type Opportunity } from '@/api/api';
import { CutText } from '@/components/CutText';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Kind = Opportunity['opportunity_type'];

const kindIcon = (key: Kind) => OPPORTUNITY_KINDS.find((kind) => kind.key === key)?.icon ?? Sparkles;

/** The opportunities themselves: only shown inside the member space. */
export const OpportunityBoard = ({ opportunities }: { opportunities: Opportunity[] }) => {
  const { t, i18n } = useTranslation();
  const [kind, setKind] = useState<Kind | 'all'>('all');

  const kinds = OPPORTUNITY_KINDS.filter(({ key }) => opportunities.some((item) => item.opportunity_type === key));
  const shown = opportunities.filter((item) => kind === 'all' || item.opportunity_type === kind);
  const locale = i18n.language.startsWith('en') ? enUS : fr;
  const today = new Date(new Date().toDateString());

  return (
    <div>
      {kinds.length > 1 && (
        <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label={t('community_pages.opportunities.filter_label')}>
          {[{ key: 'all' as const, icon: LayoutGrid }, ...kinds].map(({ key, icon: Icon }) => (
            <button key={key} type="button" aria-pressed={kind === key} onClick={() => setKind(key)}
              className={cn('inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue focus-visible:ring-offset-2',
                kind === key ? 'border-congo-blue bg-congo-blue text-white' : 'border-border bg-card hover:border-congo-blue/50')}>
              <Icon className="h-4 w-4" aria-hidden="true" />{key === 'all' ? t('community_pages.opportunities.all') : t(`community_pages.opportunities.kinds.${key}`)}
            </button>
          ))}
        </div>
      )}
      <ul className="grid gap-5 lg:grid-cols-2">
        {shown.map((item) => {
          const Icon = kindIcon(item.opportunity_type);
          const late = item.deadline ? new Date(item.deadline) < today : false;
          const kindLabel = t(`community_pages.opportunities.kinds.${item.opportunity_type}`);
          const place = [item.company, item.location].filter(Boolean).join(' · ') || t('community_pages.opportunities.no_place');
          const deadline = item.deadline ? t(late ? 'community_pages.opportunities.closed' : 'community_pages.opportunities.deadline', { date: format(new Date(item.deadline), 'PPP', { locale }) }) : t('community_pages.opportunities.check_dates');
          const apply = item.link && <Button asChild variant="hero" className="relative z-10 w-fit"><a href={item.link} target="_blank" rel="noopener noreferrer">{t('community_pages.opportunities.apply')} <ExternalLink className="h-4 w-4" /></a></Button>;
          return (
            <li key={item.id} className="relative flex min-w-0 flex-col rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-card)] transition-shadow hover:shadow-xl sm:p-6">
              <div className="flex items-center gap-4">
                {item.image
                  ? <img src={getMediaUrl(item.image)} alt="" loading="lazy" className="h-20 w-20 shrink-0 rounded-2xl object-cover" />
                  : <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-congo-blue/10 text-congo-blue"><Icon className="h-9 w-9" aria-hidden="true" /></span>}
                <div className="min-w-0">
                  <span className="text-xs font-bold uppercase tracking-wider text-congo-blue">{kindLabel}</span>
                  <h3 className="mt-1 line-clamp-2 break-words font-heading text-lg font-bold leading-snug">{item.title}</h3>
                </div>
              </div>
              <div className="mt-4 space-y-1.5 text-sm text-muted-foreground">
                <p className="flex items-center gap-1.5"><MapPin className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="min-w-0 truncate font-semibold text-foreground">{place}</span></p>
                <p className={cn('flex items-center gap-1.5', late && 'text-congo-red')}><CalendarClock className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="min-w-0 truncate">{deadline}</span></p>
              </div>
              <div className="mt-4">
                <CutText always lines={2} name={item.title} text={item.description} subtitle={kindLabel} className="text-sm leading-relaxed text-muted-foreground sm:text-base"
                  top={item.image && <img src={getMediaUrl(item.image)} alt="" className="mx-auto max-h-96 rounded-xl object-contain" />}>
                  <div className="rounded-xl bg-muted/60 p-4 text-sm"><p className="font-semibold">{place}</p><p className={cn('mt-1', late ? 'text-congo-red' : 'text-muted-foreground')}>{deadline}</p></div>
                  {apply}
                </CutText>
              </div>
              <div className="mt-auto pt-5">{apply || <span className="flex h-11 items-center text-sm font-bold text-congo-blue" aria-hidden="true">{t('community_pages.opportunities.details')}</span>}</div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
