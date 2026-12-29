import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { HiCalendar, HiClock, HiLocationMarker } from 'react-icons/hi';
import { FaInstagram } from 'react-icons/fa';
import { getEvents, type Event } from '@/api/api';
import { ShowMore } from '@/components/ShowMore';
import { useShowMore } from '@/hooks/useShowMore';
import { PageHero, PostCard, PostSkeletons } from '@/components/PostCard';
import { postDate } from '@/lib/utils';
import { todayKey } from '@/components/portal/labels';

export function EventsPage() {
  const { t, i18n } = useTranslation();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    getEvents().then((items) => setEvents(items.filter((item) => item.is_active !== false))).catch(() => setError(true)).finally(() => setLoading(false));
  }, []);

  const today = todayKey();
  const upcoming = events.filter((event) => event.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const past = events.filter((event) => event.date < today).sort((a, b) => b.date.localeCompare(a.date));

  const { shown: pastShown, left, more } = useShowMore(past, 6, 'events');

  const grid = (items: Event[]) => (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
      {items.map((event) => (
        <PostCard
          key={event.id}
          to={`/events/${event.id}`}
          title={event.title}
          text={event.description}
          image={event.image_url || event.image}
          icon={HiCalendar}
          date={postDate(event.date, i18n.language)}
          badge={t(`events.categories.${event.category}`, event.category)}
          detail={{ icon: event.location ? HiLocationMarker : HiClock, text: [event.time, event.location].filter(Boolean).join(' · ') }}
          action={t('events.see')}
        />
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <PageHero title={t('events.hero.title')} description={t('events.hero.description')} />
      <div className="section-container space-y-14 py-12 md:py-20">
        {loading ? <PostSkeletons /> : error ? <p className="py-16 text-center text-muted-foreground">{t('events.error')}</p> : (
          <>
            <section>
              <h2 className="mb-6 text-2xl md:text-3xl">{t('events.upcoming')}</h2>
              {upcoming.length > 0 ? grid(upcoming) : (
                <div className="flex flex-col items-start gap-5 rounded-2xl border border-dashed border-congo-blue/30 bg-card p-6 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:p-8">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-congo-blue/10 text-congo-blue"><HiCalendar className="h-7 w-7" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-heading text-xl font-bold">{t('events.no_events')}</p>
                    <p className="mt-1.5 leading-relaxed text-muted-foreground">{t('events.check_back')}</p>
                  </div>
                  <a href="https://www.instagram.com/neucongoleseassociation1" target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"><FaInstagram className="h-4 w-4" /> {t('events.follow_instagram')}</a>
                </div>
              )}
            </section>
            {past.length > 0 && <section><h2 className="mb-6 text-2xl md:text-3xl">{t('events.past')}</h2>{grid(pastShown)}<ShowMore left={left} onMore={more} /></section>}
          </>
        )}
      </div>
    </div>
  );
}

export default EventsPage;
