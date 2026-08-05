import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  HiCalendar,
  HiClock,
  HiLocationMarker,
  HiNewspaper,
  HiArrowRight,
  HiSparkles,
  HiChevronRight,
  HiChevronLeft
} from 'react-icons/hi';
import { Button } from '@/components/ui/button';
import { getMediaUrl, getEvents, getNews, Event as EventType, NewsArticle } from '@/api/api';

import eventImg1 from '@/assets/gallery/image.png';
import eventImg2 from '@/assets/gallery/image copy.png';
import eventImg3 from '@/assets/gallery/image copy 2.png';
import eventImg4 from '@/assets/gallery/image copy 3.png';

export interface CombinedItem {
  id: string | number;
  type: 'event' | 'actuality';
  title: string;
  description: string;
  category: string;
  date: string;
  time?: string | null;
  location?: string;
  imageUrl?: string | null;
  link: string;
}

const categoryColors: Record<string, { bg: string; text: string; border: string }> = {
  cultural: { bg: 'bg-amber-500/10 dark:bg-amber-500/20', text: 'text-amber-600 dark:text-amber-400', border: 'border-amber-500/30' },
  academic: { bg: 'bg-congo-blue/10', text: 'text-congo-blue', border: 'border-congo-blue/30' },
  social: { bg: 'bg-emerald-500/10 dark:bg-emerald-500/20', text: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-500/30' },
  sports: { bg: 'bg-congo-red/10', text: 'text-congo-red', border: 'border-congo-red/30' },
  actuality: { bg: 'bg-purple-500/10 dark:bg-purple-500/20', text: 'text-purple-600 dark:text-purple-400', border: 'border-purple-500/30' },
  general: { bg: 'bg-slate-500/10', text: 'text-slate-600 dark:text-slate-400', border: 'border-slate-500/30' },
};

const fallbackItems: CombinedItem[] = [
  {
    id: 'sample-1',
    type: 'event',
    title: 'Grand Cultural Night & Welcoming Ceremony',
    description: 'Join us for an unforgettable evening celebrating Congolese culture, music, traditional dances, and welcoming new members to Near East University.',
    category: 'cultural',
    date: '2026-08-25',
    time: '18:00 - 22:00',
    location: 'NEU Grand Hall, Nicosia',
    imageUrl: eventImg1,
    link: '/events',
  },
  {
    id: 'sample-2',
    type: 'actuality',
    title: 'Academic Support & Student Orientation Program Launch',
    description: 'The community committee releases a new guidance kit for all incoming Congolese members across all academic faculties.',
    category: 'actuality',
    date: '2026-08-18',
    imageUrl: eventImg2,
    link: '/news',
  },
  {
    id: 'sample-3',
    type: 'event',
    title: 'Inter-Faculty Sports Tournament & BBQ',
    description: 'A day of friendly football matches, volleyball competitions, and community togetherness outdoor activities.',
    category: 'sports',
    date: '2026-09-02',
    time: '14:00 - 19:00',
    location: 'NEU Sports Complex',
    imageUrl: eventImg3,
    link: '/events',
  },
  {
    id: 'sample-4',
    type: 'actuality',
    title: 'Community Leadership Assembly & Strategic Meeting',
    description: 'Summary of key decisions and future projects discussed during the latest general member meeting.',
    category: 'actuality',
    date: '2026-08-10',
    imageUrl: eventImg4,
    link: '/news',
  },
];

export const EventsAndActualities = () => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'all' | 'events' | 'actualities'>('all');
  const [items, setItems] = useState<CombinedItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [eventsData, newsData] = await Promise.allSettled([getEvents(), getNews()]);

        const fetchedEvents: CombinedItem[] =
          eventsData.status === 'fulfilled' && Array.isArray(eventsData.value)
            ? eventsData.value
                .filter((e) => e.is_active)
                .map((e) => ({
                  id: `event-${e.id}`,
                  type: 'event',
                  title: e.title,
                  description: e.description,
                  category: e.category || 'general',
                  date: e.date,
                  time: e.time,
                  location: e.location,
                  imageUrl: e.image_url || (e.image ? getMediaUrl(e.image) : null),
                  link: '/events',
                }))
            : [];

        const fetchedNews: CombinedItem[] =
          newsData.status === 'fulfilled' && Array.isArray(newsData.value)
            ? newsData.value
                .filter((n) => n.is_active)
                .map((n) => ({
                  id: `news-${n.id}`,
                  type: 'actuality',
                  title: n.title,
                  description: n.excerpt || n.content,
                  category: 'actuality',
                  date: n.date,
                  imageUrl: n.image_url || (n.image ? getMediaUrl(n.image) : null),
                  link: '/news',
                }))
            : [];

        const combined = [...fetchedEvents, ...fetchedNews];
        combined.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        if (combined.length > 0) {
          setItems(combined);
        } else {
          setItems(fallbackItems);
        }
      } catch (err) {
        console.error('Error fetching events & news for home page:', err);
        setItems(fallbackItems);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredItems = items.filter((item) => {
    if (activeTab === 'events') return item.type === 'event';
    if (activeTab === 'actualities') return item.type === 'actuality';
    return true;
  });

  const featuredItem = filteredItems.length > 0 ? filteredItems[0] : null;
  const gridItems = filteredItems.length > 1 ? filteredItems.slice(1, 5) : [];

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return { day: '15', month: 'AUG', full: dateStr };
      const day = d.getDate().toString().padStart(2, '0');
      const month = d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
      const full = d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
      return { day, month, full };
    } catch {
      return { day: '15', month: 'AUG', full: dateStr };
    }
  };

  return (
    <section className="py-16 lg:py-24 bg-gradient-to-b from-background via-secondary/20 to-background border-y border-border/40 relative overflow-hidden">
      {/* Subtle Background Elements */}
      <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 bg-congo-yellow/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-96 h-96 bg-congo-blue/5 rounded-full blur-3xl pointer-events-none" />

      <div className="section-container relative z-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="space-y-3"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-congo-blue/10 text-congo-blue text-xs font-bold uppercase tracking-wider border border-congo-blue/20">
              <HiSparkles className="w-3.5 h-3.5" />
              <span>{t('home.events_section.badge', 'Stay Connected & Informed')}</span>
            </div>
            <h2 className="text-3xl lg:text-5xl font-heading font-bold text-foreground tracking-tight">
              {t('home.events_section.title', 'Events & Actualities')}
            </h2>
            <p className="text-muted-foreground max-w-xl text-base lg:text-lg">
              {t(
                'home.events_section.description',
                'Discover upcoming community gatherings, cultural celebrations, academic updates, and official announcements.'
              )}
            </p>
          </motion.div>

          {/* Navigation Controls / Filter Tabs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex flex-wrap items-center gap-2 bg-card p-1.5 rounded-2xl border border-border/60 shadow-sm"
          >
            <button
              onClick={() => setActiveTab('all')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
                activeTab === 'all'
                  ? 'bg-primary text-primary-foreground shadow-md'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
              }`}
            >
              {t('home.events_section.tab_all', 'All')}
            </button>
            <button
              onClick={() => setActiveTab('events')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
                activeTab === 'events'
                  ? 'bg-primary text-primary-foreground shadow-md'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
              }`}
            >
              {t('home.events_section.tab_events', 'Events')}
            </button>
            <button
              onClick={() => setActiveTab('actualities')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
                activeTab === 'actualities'
                  ? 'bg-primary text-primary-foreground shadow-md'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
              }`}
            >
              {t('home.events_section.tab_actualities', 'Actualities')}
            </button>
          </motion.div>
        </div>

        {/* Content Section */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-card rounded-3xl h-96 animate-pulse border border-border/50" />
            <div className="space-y-4">
              <div className="bg-card rounded-2xl h-44 animate-pulse border border-border/50" />
              <div className="bg-card rounded-2xl h-44 animate-pulse border border-border/50" />
            </div>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="text-center py-16 bg-card rounded-3xl border border-border/60 p-8 shadow-sm">
            <HiCalendar className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-foreground mb-2">
              {t('home.events_section.empty_title', 'No announcements yet')}
            </h3>
            <p className="text-muted-foreground max-w-md mx-auto text-sm">
              {t('home.events_section.empty_desc', 'Check back regularly for updates on upcoming events and community news.')}
            </p>
          </div>
        ) : (
          <div className="space-y-10">
            {/* Featured Item + Secondary Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              {/* Featured Main Card */}
              {featuredItem && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5 }}
                  className="lg:col-span-7 flex flex-col"
                >
                  <div className="group relative bg-card rounded-3xl border border-border/80 shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col h-full">
                    {/* Media Container */}
                    <div className="relative h-72 sm:h-80 md:h-96 w-full overflow-hidden bg-muted">
                      {featuredItem.imageUrl ? (
                        <img
                          src={featuredItem.imageUrl}
                          alt={featuredItem.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-congo-blue/10 text-congo-blue">
                          <HiNewspaper className="w-20 h-20 opacity-30" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

                      {/* Date Badge Overlay */}
                      <div className="absolute top-4 left-4 bg-background/90 backdrop-blur-md border border-border/80 rounded-2xl px-4 py-2 text-center shadow-lg">
                        <span className="block text-2xl font-extrabold text-foreground leading-none">
                          {formatDate(featuredItem.date).day}
                        </span>
                        <span className="block text-xs font-bold text-congo-blue uppercase tracking-wider">
                          {formatDate(featuredItem.date).month}
                        </span>
                      </div>

                      {/* Category Badge */}
                      <div className="absolute top-4 right-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold capitalize border backdrop-blur-md shadow-md ${
                            categoryColors[featuredItem.category]?.bg || categoryColors.general.bg
                          } ${categoryColors[featuredItem.category]?.text || categoryColors.general.text} ${
                            categoryColors[featuredItem.category]?.border || categoryColors.general.border
                          }`}
                        >
                          {featuredItem.type === 'actuality' ? 'Actualité' : featuredItem.category}
                        </span>
                      </div>

                      {/* Title & Metadata over Image bottom */}
                      <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 text-white space-y-2">
                        <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-white/80 font-medium">
                          <div className="flex items-center gap-1.5">
                            <HiCalendar className="text-congo-yellow w-4 h-4" />
                            <span>{formatDate(featuredItem.date).full}</span>
                          </div>
                          {featuredItem.time && (
                            <div className="flex items-center gap-1.5">
                              <HiClock className="text-congo-yellow w-4 h-4" />
                              <span>{featuredItem.time}</span>
                            </div>
                          )}
                          {featuredItem.location && (
                            <div className="flex items-center gap-1.5">
                              <HiLocationMarker className="text-congo-red w-4 h-4" />
                              <span className="truncate max-w-[200px]">{featuredItem.location}</span>
                            </div>
                          )}
                        </div>
                        <h3 className="text-xl sm:text-2xl lg:text-3xl font-heading font-bold leading-snug drop-shadow-sm group-hover:text-congo-yellow transition-colors">
                          {featuredItem.title}
                        </h3>
                      </div>
                    </div>

                    {/* Card Content & Action */}
                    <div className="p-6 sm:p-8 flex flex-col justify-between flex-grow bg-card">
                      <p className="text-muted-foreground text-sm sm:text-base leading-relaxed line-clamp-3 mb-6">
                        {featuredItem.description}
                      </p>

                      <div className="pt-4 border-t border-border/50 flex items-center justify-between">
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          {featuredItem.type === 'event' ? 'Featured Event' : 'Latest News'}
                        </span>
                        <Link to={featuredItem.link}>
                          <Button variant="default" size="sm" className="rounded-xl group/btn gap-2 font-semibold">
                            <span>{featuredItem.type === 'event' ? 'Event Details' : 'Read Article'}</span>
                            <HiArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Side List Grid (Up to 3 items) */}
              <div className="lg:col-span-5 flex flex-col gap-5 justify-between">
                {gridItems.length > 0 ? (
                  gridItems.map((item, idx) => {
                    const dateInfo = formatDate(item.date);
                    const colorStyle = categoryColors[item.category] || categoryColors.general;

                    return (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, x: 20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.4, delay: idx * 0.1 }}
                      >
                        <Link
                          to={item.link}
                          className="group block p-4 sm:p-5 bg-card rounded-2xl border border-border/70 shadow-sm hover:shadow-md hover:border-congo-blue/40 transition-all duration-300"
                        >
                          <div className="flex gap-4 items-start">
                            {/* Date Box */}
                            <div className="flex-shrink-0 w-14 h-16 rounded-xl bg-secondary/70 border border-border/60 flex flex-col items-center justify-center text-center group-hover:border-congo-blue/40 transition-colors">
                              <span className="text-lg font-extrabold text-foreground leading-tight">{dateInfo.day}</span>
                              <span className="text-[10px] font-bold text-congo-blue uppercase tracking-wider">{dateInfo.month}</span>
                            </div>

                            {/* Content */}
                            <div className="flex-grow min-w-0 space-y-1.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold capitalize border ${colorStyle.bg} ${colorStyle.text} ${colorStyle.border}`}
                                >
                                  {item.type === 'actuality' ? 'Actualité' : item.category}
                                </span>
                                {item.time && (
                                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                                    <HiClock className="w-3 h-3 text-muted-foreground" />
                                    {item.time}
                                  </span>
                                )}
                              </div>

                              <h4 className="text-base font-bold font-heading text-foreground group-hover:text-congo-blue transition-colors line-clamp-1">
                                {item.title}
                              </h4>

                              <p className="text-muted-foreground text-xs line-clamp-2 leading-relaxed">
                                {item.description}
                              </p>
                            </div>

                            {/* Arrow Indicator */}
                            <div className="flex-shrink-0 self-center text-muted-foreground/40 group-hover:text-congo-blue group-hover:translate-x-1 transition-all">
                              <HiChevronRight className="w-5 h-5" />
                            </div>
                          </div>
                        </Link>
                      </motion.div>
                    );
                  })
                ) : (
                  <div className="h-full flex items-center justify-center p-8 bg-card rounded-2xl border border-border/60 text-center">
                    <p className="text-muted-foreground text-sm">Explore more events on our full page.</p>
                  </div>
                )}

                {/* Bottom Bar: Quick Navigation Links */}
                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                  <Link to="/events" className="flex-1">
                    <Button variant="outline" className="w-full justify-between rounded-xl font-semibold text-xs sm:text-sm">
                      <span>{t('home.events_section.view_all_events', 'All Events')}</span>
                      <HiArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                  <Link to="/news" className="flex-1">
                    <Button variant="outline" className="w-full justify-between rounded-xl font-semibold text-xs sm:text-sm">
                      <span>{t('home.events_section.view_all_news', 'All Actualities')}</span>
                      <HiArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
