import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiPhotograph } from 'react-icons/hi'; // Only icon needed for empty state
import api from '../api/api'; // Import the axios instance

// Define a simplified Photo type based on the Django model
interface GalleryPhoto {
  id: number;
  title: string;
  description: string;
  image: string; // This will be the URL from Django's ImageField
  uploaded_at: string;
}

// PhotoModal and related interactive features (likes, comments) are removed
// as they are not supported by the current Django GalleryImage model.
// If these features are desired, they would need to be added to the Django backend.

export const GalleryPage = () => {
  const [galleryImages, setGalleryImages] = useState<GalleryPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchGalleryImages = async () => {
      try {
        setLoading(true);
        const response = await api.get('/gallery/');
        const images = (Array.isArray(response.data) && response.data) || (response.data && Array.isArray(response.data.results) && response.data.results) || [];
        setGalleryImages(images);
      } catch (err) {
        console.error("Failed to fetch gallery images:", err);
        setError("Unable to load gallery images. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchGalleryImages();
  }, []); // Empty dependency array means this runs once on mount

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-lg text-muted-foreground">Loading images...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-lg text-red-500">{error}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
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
              Our Gallery
            </h1>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              Relive the highlights of our community through these photographic memories
            </p>
          </motion.div>
        </div>
      </section>

      {/* Gallery Grid */}
      <section className="py-16 lg:py-24">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 space-y-4"
          >
            <AnimatePresence>
              {galleryImages.map((photo, index) => (
                <motion.div
                  key={photo.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: index * 0.05 }}
                  className="break-inside-avoid group cursor-pointer"
                  // Removed onClick to open PhotoModal as it's not supported
                >
                  <div className="relative overflow-hidden rounded-xl bg-muted">
                    <img
                      src={photo.image} // Using Django's image URL
                      alt={photo.title}
                      className="w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      loading="lazy"
                    />
                    {/* Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-primary/90 via-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <div className="absolute bottom-0 left-0 right-0 p-4">
                        <h3 className="font-heading font-bold text-primary-foreground text-lg mb-1">
                          {photo.title}
                        </h3>
                        <p className="text-primary-foreground/70 text-sm">{photo.description}</p> {/* Using description field */}
                        <p className="text-primary-foreground/70 text-xs mt-1">
                          Uploaded on: {new Date(photo.uploaded_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>

          {galleryImages.length === 0 && (
            <div className="text-center py-16">
              <HiPhotograph className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground text-lg">
                No photos found.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Photo Modal removed */}
    </div>
  );
};

