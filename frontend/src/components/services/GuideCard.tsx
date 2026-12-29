import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Check, FileCheck2, Info, Lightbulb, Printer, RotateCcw } from 'lucide-react';
import { GUIDE_ICONS } from './guideIcons';
import type { ServiceGuide } from '@/api/api';
import { Button } from '@/components/ui/button';
import { frenchSpaces } from '@/lib/typography';
import { cn } from '@/lib/utils';

const IMPORTANT = /^(attention|important|conseil important)\b/i;

/** Links typed in the text become clickable; a final « . » or « , » stays outside the link. */
const withLinks = (text: string) => frenchSpaces(text).split(/(https?:\/\/[^\s]+)/g).map((part, index) => {
  if (!/^https?:\/\//.test(part)) return part;
  const [, url, tail] = part.match(/^(.*?)([.,;:)]*)$/) ?? [part, part, ''];
  return <span key={index}><a href={url} target="_blank" rel="noopener noreferrer" className="font-semibold text-congo-blue underline underline-offset-2 [overflow-wrap:anywhere]">{url.replace(/^https?:\/\/|\/$/g, '')}</a>{tail}</span>;
});

/** What the visitor ticked stays on their device, so they can follow a procedure over several days. */
const useTicks = (key: string) => {
  const [ticks, setTicks] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(key) ?? '[]'); } catch { return []; }
  });
  useEffect(() => { localStorage.setItem(key, JSON.stringify(ticks)); }, [key, ticks]);
  const toggle = (id: string) => setTicks((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  return { ticks, toggle, reset: () => setTicks([]) };
};

const Points = ({ points }: { points: string[] }) => (
  <ul className="mt-3 space-y-2">
    {points.map((point, index) => (
      IMPORTANT.test(point) ? (
        <li key={index} className="flex gap-2.5 rounded-xl border border-congo-yellow/40 bg-congo-yellow/15 p-3 text-sm font-medium leading-relaxed text-foreground">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" /><span className="min-w-0">{withLinks(point)}</span>
        </li>
      ) : (
        <li key={index} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-congo-blue/50" aria-hidden="true" /><span className="min-w-0">{withLinks(point)}</span>
        </li>
      )
    ))}
  </ul>
);

/** One guide: numbered steps to tick, and pieces of information between them that are only read. */
export const GuideCard = ({ guide }: { guide: ServiceGuide }) => {
  const { t, i18n } = useTranslation();
  const { ticks, toggle, reset } = useTicks(`neuca-guide-${guide.id}`);
  const Icon = GUIDE_ICONS[guide.icon] ?? Info;
  const steps = guide.steps.filter((step) => step.kind === 'step');
  const done = steps.filter((step) => ticks.includes(`s${step.id}`)).length;
  const progress = steps.length ? Math.round((done / steps.length) * 100) : 0;
  const updated = new Date(guide.updated_at).toLocaleDateString(i18n.language.startsWith('en') ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <article className="overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-card)]">
      <header className="bg-hero p-6 text-primary-foreground sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-congo-yellow ring-1 ring-white/15"><Icon className="h-7 w-7" aria-hidden="true" /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-balance text-2xl leading-tight text-primary-foreground md:text-3xl">{frenchSpaces(guide.title)}</h2>
            <p className="mt-2 max-w-2xl leading-relaxed text-primary-foreground/80">{frenchSpaces(guide.summary)}</p>
            <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-primary-foreground/60">{t('services_page.updated', { date: updated })}</p>
          </div>
        </div>
        {steps.length > 0 && (
          <div className="mt-6">
            <div className="flex items-center justify-between text-sm font-semibold">
              <span>{t('services_page.progress', { count: done, total: steps.length })}</span>
              {done > 0 && <button type="button" onClick={reset} className="inline-flex min-h-11 items-center gap-1.5 text-primary-foreground/70 hover:text-primary-foreground"><RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />{t('services_page.restart')}</button>}
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={t('services_page.progress_label')}>
              <div className="h-full rounded-full bg-congo-yellow transition-all duration-500 motion-reduce:transition-none" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}
      </header>

      <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <ol className="relative min-w-0 space-y-5">
          {guide.steps.map((step) => {
            if (step.kind === 'info') {
              return (
                <li key={step.id} className="rounded-2xl border border-congo-blue/20 bg-congo-blue/5 p-5">
                  <h3 className="flex items-start gap-2.5 text-base leading-snug"><Info className="mt-0.5 h-5 w-5 shrink-0 text-congo-blue" aria-hidden="true" />{frenchSpaces(step.title)}</h3>
                  <Points points={step.points} />
                </li>
              );
            }
            const checked = ticks.includes(`s${step.id}`);
            return (
              <li key={step.id} className={cn('relative rounded-2xl border p-5 transition-colors', checked ? 'border-emerald-300 bg-emerald-50/60' : 'border-border bg-background')}>
                <div className="flex items-start gap-4">
                  <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-heading text-sm font-bold', checked ? 'bg-emerald-600 text-white' : 'bg-congo-blue text-white')} aria-hidden="true">
                    {checked ? <Check className="h-5 w-5" /> : steps.indexOf(step) + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className={cn('pt-1.5 text-lg leading-snug', checked && 'text-muted-foreground line-through decoration-emerald-600/50')}>{frenchSpaces(step.title)}</h3>
                    <Points points={step.points} />
                    <button type="button" onClick={() => toggle(`s${step.id}`)} aria-pressed={checked}
                      className={cn('mt-4 inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue focus-visible:ring-offset-2',
                        checked ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-border bg-card hover:border-congo-blue/50')}>
                      <Check className="h-4 w-4" aria-hidden="true" /><span>{checked ? t('services_page.done') : t('services_page.mark_done')}</span>
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        <aside className="space-y-5 lg:sticky lg:top-28 lg:self-start">
          {guide.documents.length > 0 && (
            <div className="rounded-2xl border border-border bg-background p-5">
              <h3 className="flex items-center gap-2 text-base"><FileCheck2 className="h-5 w-5 text-congo-blue" aria-hidden="true" />{t('services_page.documents')}</h3>
              <ul className="mt-4 space-y-2.5">
                {guide.documents.map((document, index) => {
                  const id = `d${index}`;
                  const checked = ticks.includes(id);
                  return (
                    <li key={id}>
                      <label className="flex cursor-pointer items-start gap-3 text-sm leading-snug">
                        <input type="checkbox" checked={checked} onChange={() => toggle(id)} className="mt-0.5 h-4 w-4 shrink-0 accent-congo-blue" />
                        <span className={cn(checked && 'text-muted-foreground line-through')}>{frenchSpaces(document)}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          {guide.notes.length > 0 && (
            <div className="rounded-2xl border border-congo-yellow/40 bg-congo-yellow/10 p-5">
              <h3 className="flex items-center gap-2 text-base"><Lightbulb className="h-5 w-5 text-amber-600" aria-hidden="true" />{t('services_page.notes')}</h3>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-foreground/80">{guide.notes.map((note, index) => <li key={index}>{withLinks(note)}</li>)}</ul>
            </div>
          )}
          <Button variant="outline" className="w-full print:hidden" onClick={() => window.print()}><Printer className="h-4 w-4" /> {t('services_page.print')}</Button>
        </aside>
      </div>
    </article>
  );
};
