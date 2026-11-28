import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { HiX, HiChevronLeft, HiChevronRight, HiDownload, HiHeart, HiBookmark, HiShare } from 'react-icons/hi';
import { FaWhatsapp, FaFacebook, FaInstagram, FaEnvelope } from 'react-icons/fa';
import api, { getMediaUrl, getGalleryHighlights } from '../api/api';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { GalleryHighlight, GalleryImage } from '@/types';
import { useToast } from '@/hooks/use-toast';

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
      <section className="py-24">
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
          ) : (
            <div className="grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {highlights.map((highlight, index) => (
                <motion.div
                  key={highlight.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                  className="group flex h-full cursor-pointer flex-col"
                >
                  <Link to={`/gallery/${highlight.id}`}>
                    <div className="relative mb-5 flex aspect-[4/3] w-full items-center justify-center overflow-hidden transition-all duration-300 group-hover:-translate-y-1">
                      <img
                        src={getMediaUrl(highlight.cover_image_url || highlight.cover_image)}
                        alt={highlight.title}
                        className="block h-full w-full object-contain"
                      />
                    </div>
                    <span className="block min-h-7 line-clamp-2 font-heading text-xl font-bold leading-7 tracking-tight text-foreground transition-colors group-hover:text-congo-blue">
                      {highlight.title}
                    </span>
                  </Link>
                </motion.div>
                ))}
              </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default GalleryPage;
