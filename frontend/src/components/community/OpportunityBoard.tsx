import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import { CalendarClock, ExternalLink, LayoutGrid, MapPin, Sparkles } from 'lucide-react';
import { OPPORTUNITY_KINDS } from './opportunityKinds';
import { getMediaUrl, type Opportunity } from '@/api/api';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Kind = Opportunity['opportunity_type'];

const kindIcon = (key: Kind) => OPPORTUNITY_KINDS.find((kind) => kind.key === key)?.icon ?? Sparkles;

/** The opportunities themselves: only shown inside the member space. */
export const OpportunityBoard = ({ opportunities }: { opportunities: Opportunity[] }) => {
  const { t, i18n } = useTranslation();
  const [kind, setKind] = useState<Kind | 'all'>('all');
  const [open, setOpen] = useState<number | null>(null);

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
          const expanded = open === item.id;
          const late = item.deadline ? new Date(item.deadline) < today : false;
          return (
            <li key={item.id} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)] transition-shadow hover:shadow-xl">
              {item.image && <img src={getMediaUrl(item.image)} alt="" loading="lazy" className="aspect-[16/7] w-full object-cover" />}
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <div className="flex items-start gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-congo-blue/10 text-congo-blue"><Icon className="h-6 w-6" aria-hidden="true" /></span>
                  <div className="min-w-0">
                    <span className="text-xs font-bold uppercase tracking-wider text-congo-blue">{t(`community_pages.opportunities.kinds.${item.opportunity_type}`)}</span>
                    <h3 className="mt-1 break-words font-heading text-lg font-bold leading-snug sm:text-xl">{item.title}</h3>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                  {item.company && <span className="font-semibold text-foreground">{item.company}</span>}
                  {item.location && <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" aria-hidden="true" />{item.location}</span>}
                  <span className={cn('flex items-center gap-1.5', late && 'text-congo-red')}>
                    <CalendarClock className="h-4 w-4" aria-hidden="true" />
                    {item.deadline ? t(late ? 'community_pages.opportunities.closed' : 'community_pages.opportunities.deadline', { date: format(new Date(item.deadline), 'PPP', { locale }) }) : t('community_pages.opportunities.check_dates')}
                  </span>
                </div>
                <p className={cn('mt-4 whitespace-pre-line text-sm leading-relaxed text-muted-foreground sm:text-base', !expanded && 'line-clamp-3')}>{item.description}</p>
                <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
                  {item.link && <Button asChild variant="hero"><a href={item.link} target="_blank" rel="noopener noreferrer">{t('community_pages.opportunities.apply')} <ExternalLink className="h-4 w-4" /></a></Button>}
                  <Button variant="ghost" onClick={() => setOpen(expanded ? null : item.id)} aria-expanded={expanded}>{expanded ? t('community_pages.opportunities.less') : t('community_pages.opportunities.more')}</Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
