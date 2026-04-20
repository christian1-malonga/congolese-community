import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { HiX, HiChevronLeft, HiChevronRight, HiDownload, HiHeart, HiBookmark, HiShare } from 'react-icons/hi';
import { FaWhatsapp, FaFacebook, FaInstagram, FaEnvelope } from 'react-icons/fa';
import api, { getMediaUrl } from '../api/api';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { GalleryHighlight, GalleryImage } from '@/types';
import { useToast } from '@/hooks/use-toast';

export const GalleryPage = () => {
  const [highlights, setHighlights] = useState<GalleryHighlight[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchHighlights = async () => {
      try {
        setLoading(true);
        const response = await api.get<GalleryHighlight[]>('/api/gallery/highlights/');
        setHighlights(response.data);
      } catch (err) {
        console.error("Failed to fetch gallery highlights:", err);
        setError("Unable to load gallery memories. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchHighlights();
  }, []);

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
              Community Gallery
            </h1>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              Capturing the soul of our community through timeless moments and shared celebrations.
            </p>
          </motion.div>
        </div>
      </section>



      {/* Highlights Grid */}
      <section className="py-24">
        <div className="section-container">
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-8">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="flex flex-col items-center gap-4">
                  <Skeleton className="w-24 h-24 md:w-32 md:h-32 rounded-full" />
                  <Skeleton className="h-4 w-20" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-x-8 gap-y-12">
              {highlights.map((highlight, index) => (
                <motion.div
                  key={highlight.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                  className="group cursor-pointer"
                >
                  <Link to={`/gallery/${highlight.id}`}>
                    <div className="relative aspect-[4/5] w-full max-w-[280px] overflow-hidden rounded-sm mb-6 bg-muted shadow-lg">
                      <img
                        src={getMediaUrl(highlight.cover_image_url || highlight.cover_image)}
                        alt={highlight.title}
                        className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
                      />
                    </div>
                    <span className="text-xl font-heading font-bold tracking-tight text-foreground group-hover:text-congo-blue transition-colors">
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
