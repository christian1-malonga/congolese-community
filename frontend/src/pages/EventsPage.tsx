import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { HiArrowRight, HiCalendar, HiClock, HiLocationMarker } from "react-icons/hi";
import { getEvents, getMediaUrl, type Event } from "@/api/api";

const dateLabel = (value?: string) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(date);
};

const EventCard = ({ event }: { event: Event }) => {
  const imageUrl = getMediaUrl(event.image_url || event.image);
  return (
    <Link to={`/events/${event.id}`} className="group block h-full">
      <article className="flex h-full min-h-[30rem] flex-col overflow-hidden rounded-[1.75rem] border border-[#e1ded6] bg-white shadow-sm transition-shadow duration-300 hover:shadow-xl">
        <div className="relative h-56 shrink-0 overflow-hidden bg-[#e8e4da]">
          {imageUrl ? <img src={imageUrl} alt={event.title} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-[#182338]/30"><HiCalendar className="text-6xl" /></div>}
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/45 to-transparent" />
        </div>
        <div className="flex flex-1 flex-col p-7">
          <div className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#b5792b]"><HiCalendar className="text-base" />{dateLabel(event.date)}</div>
          <h2 className="font-heading text-2xl font-bold leading-tight text-[#182338]">{event.title}</h2>
          <p className="mt-4 line-clamp-4 text-base leading-7 text-[#5d6573]">{event.description || event.category}</p>
          <div className="mt-auto space-y-2 pt-6 text-sm text-[#5d6573]">{event.time && <p className="flex items-center gap-2"><HiClock className="text-[#315ca8]" />{event.time}</p>}{event.location && <p className="flex items-center gap-2"><HiLocationMarker className="text-[#315ca8]" />{event.location}</p>}</div>
          <span className="mt-5 flex items-center gap-2 text-sm font-bold text-[#315ca8]">Voir l’événement <HiArrowRight className="transition-transform group-hover:translate-x-1" /></span>
        </div>
      </article>
    </Link>
  );
};

export function EventsPage() {
  const { t } = useTranslation();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  useEffect(() => { getEvents().then(items => setEvents(items.filter(item => item.is_active !== false))).catch(() => setError(true)).finally(() => setLoading(false)); }, []);
  return (
    <main className="min-h-screen bg-[#f7f9fc] text-[#182338]">
      <section className="bg-[#1b2d50] text-white">
        <div className="mx-auto max-w-5xl px-5 py-24 text-center sm:px-8 lg:py-28">
          <div className="mx-auto mb-7 flex h-1 w-24 overflow-hidden rounded-full"><span className="w-1/3 bg-[#5374bd]" /><span className="w-1/3 bg-[#f2c51d]" /><span className="w-1/3 bg-[#e5262e]" /></div>
          <h1 className="font-heading text-5xl font-bold tracking-tight md:text-6xl">{t("events.hero.title", "Events")}</h1>
          <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-white/80 md:text-xl">{t("events.hero.description", "Discover the meetings and activities that bring our community together.")}</p>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        {loading ? <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">{[1,2,3].map(item => <div key={item} className="h-[30rem] animate-pulse rounded-[1.75rem] bg-white" />)}</div> : error ? <p className="py-16 text-center text-[#5d6573]">Impossible de charger les événements.</p> : events.length === 0 ? <p className="py-16 text-center text-[#5d6573]">Aucun événement disponible pour le moment.</p> : <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">{events.map(event => <EventCard key={event.id} event={event} />)}</div>}
      </section>
    </main>
  );
}

export default EventsPage;
