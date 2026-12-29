import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HiPhotograph, HiVideoCamera } from 'react-icons/hi';
import { getMediaUrl, getGalleryHighlights } from '../api/api';
import { Skeleton } from '@/components/ui/skeleton';
import { GalleryHighlight } from '@/types';

export const GalleryPage = () => {
  const { t } = useTranslation();
  const [highlights, setHighlights] = useState<GalleryHighlight[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchHighlights = async () => {
      try {
        setLoading(true);
        const data = await getGalleryHighlights();
        setHighlights(data);
      } catch (err) {
        console.error("Failed to fetch gallery highlights:", err);
        setError(t('gallery.error'));
      } finally {
        setLoading(false);
      }
    };

    fetchHighlights();
  }, [t]);

  return (
    <div className="min-h-screen bg-background pb-32">
      {/* Hero Section */}
      <section className="bg-hero py-20 lg:py-28">
        <div className="section-container text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="congo-stripe w-24 mx-auto mb-6 rounded-full" />
            <h1 className="text-4xl lg:text-5xl font-heading font-bold text-primary-foreground mb-4">
              {t('gallery.hero.title')}
            </h1>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              {t('gallery.hero.description')}
            </p>
          </motion.div>
        </div>
      </section>


      {/* Highlights Grid */}
      <section className="py-12 md:py-20">
        <div className="section-container">
          {loading ? (
            <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="space-y-4">
                  <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
                  <Skeleton className="h-5 w-2/3" />
                </div>
              ))}
            </div>
          ) : error ? (
            <p className="py-16 text-center text-muted-foreground">{error}</p>
          ) : (
            <div className="grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {highlights.map((highlight, index) => {
                const videos = highlight.images.filter((item) => item.media_type === 'video').length;
                const photos = highlight.images.length - videos;
                return (
                <motion.div
                  key={highlight.id}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: Math.min(index, 6) * 0.08 }}
                  className="group flex h-full cursor-pointer flex-col"
                >
                  <Link to={`/gallery/${highlight.id}`} className="rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue focus-visible:ring-offset-4">
                    {/* Every cover fills the same frame, whatever the shape of the photo. */}
                    <div className="relative mb-4 aspect-[4/3] w-full overflow-hidden rounded-2xl bg-muted shadow-[var(--shadow-card)] transition-shadow duration-300 group-hover:shadow-xl">
                      <img
                        src={getMediaUrl(highlight.cover_image_url || highlight.cover_image)}
                        alt={highlight.title}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute bottom-3 right-3 flex items-center gap-3 rounded-full bg-black/60 px-3 py-1.5 text-xs font-semibold text-white">
                        {photos > 0 && <span className="flex items-center gap-1.5"><HiPhotograph aria-hidden className="h-4 w-4" /><span aria-hidden>{photos}</span><span className="sr-only">{t('highlight.photos', { count: photos })}</span></span>}
                        {videos > 0 && <span className="flex items-center gap-1.5"><HiVideoCamera aria-hidden className="h-4 w-4" /><span aria-hidden>{videos}</span><span className="sr-only">{t('highlight.videos', { count: videos })}</span></span>}
                      </span>
                    </div>
                    <span className="block min-h-7 line-clamp-2 font-heading text-xl font-bold leading-7 tracking-tight text-foreground transition-colors group-hover:text-congo-blue">
                      {highlight.title}
                    </span>
                  </Link>
                </motion.div>
                );
              })}
              </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default GalleryPage;
