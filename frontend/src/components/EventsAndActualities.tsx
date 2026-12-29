import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { IconType } from 'react-icons';
import { HiArrowRight, HiCalendar, HiNewspaper } from 'react-icons/hi';
import { getEvents, getMediaUrl, getNews, type Event, type NewsArticle } from '@/api/api';
import { todayKey } from '@/components/portal/labels';
import { plainSummary, postDate } from '@/lib/utils';

const SHOWN = 3;

interface Entry {
  id: number;
  to: string;
  title: string;
  date: string;
  detail: string;
  image?: string | null;
  past?: boolean;
}

/** The next events first, then the latest ones that are over. */
const eventEntries = (events: Event[]): Entry[] => {
  const today = todayKey();
  const active = events.filter((event) => event.is_active !== false);
  return [
    ...active.filter((event) => event.date >= today).sort((a, b) => a.date.localeCompare(b.date)),
    ...active.filter((event) => event.date < today).sort((a, b) => b.date.localeCompare(a.date)),
  ].slice(0, SHOWN).map((event) => ({
    id: event.id,
    to: `/events/${event.id}`,
    title: event.title,
    date: event.date,
    detail: [event.time, event.location].filter(Boolean).join(' · ') || plainSummary(event.description),
    image: event.image_url || event.image,
    past: event.date < today,
  }));
};

const newsEntries = (articles: NewsArticle[]): Entry[] => articles
  .filter((article) => article.is_active !== false)
  .map((article) => ({
    id: article.id,
    to: `/news/${article.id}`,
    title: article.title,
    date: article.date || article.created_at,
    detail: plainSummary(article.excerpt || article.content),
    image: article.image_url || article.image,
  }))
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, SHOWN);

/** One line of a list. The picture sets the height, so every line is the same size. */
const EntryRow = ({ entry, icon: Icon }: { entry: Entry; icon: IconType }) => {
  const { t, i18n } = useTranslation();
  const [broken, setBroken] = useState(false);
  return (
    <Link to={entry.to} className="group flex items-center gap-4 rounded-xl p-2 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue sm:gap-5">
      <span className="h-[7.5rem] w-24 shrink-0 overflow-hidden rounded-lg border border-border/60 bg-hero sm:h-28 sm:w-36">
        {entry.image && !broken
          ? <img src={getMediaUrl(entry.image)} alt="" loading="lazy" onError={() => setBroken(true)} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
          : <span className="flex h-full items-center justify-center text-white/60"><Icon className="h-9 w-9" /></span>}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-semibold text-amber-700">
          <span>{postDate(entry.date, i18n.language)}</span>
          {entry.past && <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">{t('home.events_section.past')}</span>}
        </span>
        <span className="mt-1 line-clamp-2 font-heading text-base font-bold leading-snug text-foreground transition-colors [overflow-wrap:anywhere] group-hover:text-congo-blue sm:text-lg">{entry.title}</span>
        <span className="mt-1 block truncate text-sm text-muted-foreground">{entry.detail}</span>
      </span>
    </Link>
  );
};

interface PanelProps {
  title: string;
  icon: IconType;
  to: string;
  linkLabel: string;
  entries: Entry[] | null;
  failed: boolean;
  emptyText: string;
  errorText: string;
}

const Panel = ({ title, icon: Icon, to, linkLabel, entries, failed, emptyText, errorText }: PanelProps) => {
  const { t } = useTranslation();
  return (
    <section className="flex min-w-0 flex-col rounded-2xl border border-border/60 bg-card p-4 shadow-[var(--shadow-card)] sm:p-6">
      <header className="flex items-center justify-between gap-3 border-b border-border/60 px-2 pb-4">
        <h3 className="flex min-w-0 items-center gap-3 font-heading text-xl font-bold sm:text-2xl">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-congo-blue/10 text-congo-blue"><Icon className="h-5 w-5" /></span>
          <span className="truncate">{title}</span>
        </h3>
        <Link to={to} aria-label={linkLabel} className="group flex min-h-10 shrink-0 items-center gap-1.5 text-sm font-bold text-congo-blue hover:underline">
          {t('home.events_section.see_all')}<HiArrowRight className="transition-transform group-hover:translate-x-1" />
        </Link>
      </header>
      {entries === null && !failed ? (
        <div className="space-y-2 pt-3" aria-hidden="true">{[1, 2, 3].map((row) => <div key={row} className="m-2 h-28 animate-pulse rounded-lg bg-muted" />)}</div>
      ) : entries?.length ? (
        <ul className="space-y-2 pt-3">{entries.map((entry) => <li key={entry.id}><EntryRow entry={entry} icon={Icon} /></li>)}</ul>
      ) : (
        <div className="flex min-h-40 flex-1 flex-col items-center justify-center gap-3 px-4 py-8 text-center text-muted-foreground">
          <Icon className="h-10 w-10 text-congo-blue/40" />
          <p>{failed ? errorText : emptyText}</p>
        </div>
      )}
    </section>
  );
};

/** Home page: events on one side, news on the other, in two lists of the same shape. */
export const EventsAndActualities = () => {
  const { t } = useTranslation();
  const [events, setEvents] = useState<Entry[] | null>(null);
  const [news, setNews] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState({ events: false, news: false });

  useEffect(() => {
    getEvents().then((items) => setEvents(eventEntries(items))).catch(() => setFailed((current) => ({ ...current, events: true })));
    getNews().then((items) => setNews(newsEntries(items))).catch(() => setFailed((current) => ({ ...current, news: true })));
  }, []);

  return (
    <section className="border-y border-border/40 bg-secondary/20 py-16 lg:py-24">
      <div className="section-container">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-12 text-center">
          <h2 className="mb-4 font-heading text-3xl font-bold text-foreground lg:text-4xl">{t('home.events_section.title')}</h2>
          <p className="mx-auto max-w-2xl text-muted-foreground">{t('home.events_section.description')}</p>
        </motion.div>
        <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
          <Panel title={t('home.events_section.events')} icon={HiCalendar} to="/events" linkLabel={t('home.events_section.view_all_events')} entries={events} failed={failed.events} emptyText={t('home.events_section.empty_events')} errorText={t('events.error')} />
          <Panel title={t('home.events_section.news')} icon={HiNewspaper} to="/news" linkLabel={t('home.events_section.view_all_news')} entries={news} failed={failed.news} emptyText={t('home.events_section.empty_news')} errorText={t('news.error')} />
        </div>
      </div>
    </section>
  );
};
