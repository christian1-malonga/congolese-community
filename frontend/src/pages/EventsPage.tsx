import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { HiCalendar, HiClock, HiLocationMarker } from 'react-icons/hi';
import { getEvents, type Event } from '@/api/api';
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
          details={[...(event.time ? [{ icon: HiClock, text: event.time }] : []), ...(event.location ? [{ icon: HiLocationMarker, text: event.location }] : [])]}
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
                <div className="rounded-2xl bg-card px-6 py-12 text-center shadow-[var(--shadow-card)]">
                  <HiCalendar className="mx-auto h-12 w-12 text-congo-blue/50" />
                  <p className="mt-4 font-heading text-xl font-bold">{t('events.no_events')}</p>
                  <p className="mt-2 text-muted-foreground">{t('events.check_back')}</p>
                </div>
              )}
            </section>
            {past.length > 0 && <section><h2 className="mb-6 text-2xl md:text-3xl">{t('events.past')}</h2>{grid(past)}</section>}
          </>
        )}
      </div>
    </div>
  );
}

export default EventsPage;
