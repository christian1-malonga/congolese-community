import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { HiCalendar, HiLocationMarker, HiClock } from 'react-icons/hi';
import { getMediaUrl, getEvents, Event } from '@/api/api';

const categoryColors: Record<string, string> = {
  cultural: 'bg-yellow-500',
  academic: 'bg-blue-500',
  social: 'bg-green-500',
  sports: 'bg-red-500',
  other: 'bg-slate-500',
};

const EventCard = ({ event }: { event: Event }) => {
  const imageUrl = event.image_url || (event.image ? getMediaUrl(event.image) : null);
  const colorClass = categoryColors[event.category] || 'bg-slate-500';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="bg-card rounded-2xl shadow-md border border-border/50 overflow-hidden hover:shadow-lg transition-all"
    >
      <div className="aspect-video bg-muted relative">
        <div className={`absolute top-4 left-4 ${colorClass} text-white px-3 py-1 rounded-full text-sm font-bold capitalize z-10`}>
          {event.category}
        </div>
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={event.title}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground/20">
            <HiCalendar className="w-20 h-20" />
          </div>
        )}
      </div>
      <div className="p-6">
        <div className="flex flex-wrap gap-4 mb-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <HiCalendar className="text-congo-blue" />
            <span>{new Date(event.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
          </div>
          {event.time && (
            <div className="flex items-center gap-1">
              <HiClock className="text-congo-blue" />
              <span>{event.time}</span>
            </div>
          )}
        </div>
        <h3 className="text-xl font-bold font-heading mb-2">{event.title}</h3>
        {event.location && (
          <div className="flex items-center gap-1 text-sm text-muted-foreground mb-4">
            <HiLocationMarker className="text-congo-red" />
            <span>{event.location}</span>
          </div>
        )}
        <p className="text-muted-foreground text-sm line-clamp-3 leading-relaxed">
          {event.description}
        </p>
      </div>
    </motion.div>
  );
};

export const EventsPage = () => {
  const { t } = useTranslation();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const items = await getEvents();
        setEvents(items.filter((e: Event) => e.is_active));
      } catch (err) {
        console.error(err);
        setError('Unable to load events at the moment.');
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <section className="bg-hero py-20 lg:py-28">
        <div className="section-container text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="congo-stripe w-24 mx-auto mb-6 rounded-full" />
            <h1 className="text-4xl lg:text-5xl font-heading font-bold text-primary-foreground mb-4">
              {t('events.hero.title', 'Events')}
            </h1>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              {t('events.hero.description', 'Stay updated with the latest events from the Congolese Community at NEU.')}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Content */}
      <section className="py-16 lg:py-24">
        <div className="section-container">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="bg-card rounded-2xl h-80 animate-pulse border border-border/50" />
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-20">
              <p className="text-red-500 mb-4">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="px-6 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium"
              >
                Try Again
              </button>
            </div>
          ) : events.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-card rounded-2xl border border-border/50">
              <HiCalendar className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
              <p className="text-muted-foreground text-lg font-medium mb-2">
                {t('events.no_events', 'No upcoming events')}
              </p>
              <p className="text-muted-foreground/60 text-sm">
                Check back soon for new events from the community.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
