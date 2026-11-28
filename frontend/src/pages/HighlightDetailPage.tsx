import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HiArrowLeft } from 'react-icons/hi';
import { getMediaUrl } from '@/api/api';
import { GalleryHighlight } from '@/types';
import api from '@/api/api';

const HighlightDetailPage = () => {
    const { t } = useTranslation();
    const { id } = useParams<{ id: string }>();
    const [highlight, setHighlight] = useState<GalleryHighlight | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchHighlight = async () => {
            try {
                setLoading(true);
                const response = await api.get<GalleryHighlight>(`/api/gallery/highlights/${id}/`);
                setHighlight(response.data);
            } catch (err) {
                console.error("Failed to fetch highlight details:", err);
            } finally {
                setLoading(false);
            }
        };
        if (id) fetchHighlight();
    }, [id]);

    if (loading) return <div className="min-h-screen flex items-center justify-center">{t('highlight.loading')}</div>;
    if (!highlight) return <div className="min-h-screen flex items-center justify-center">{t('highlight.not_found')}</div>;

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
                        <h1 className="text-4xl lg:text-6xl font-heading font-bold text-primary-foreground mb-4">
                            {highlight.title}
                        </h1>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg italic">
                                {highlight.description}
                            </p>
                            <p className="mt-5 text-sm font-semibold uppercase tracking-[0.18em] text-primary-foreground/60">
                                {highlight.images.length} photo{highlight.images.length === 1 ? '' : 's'} dans cet album
                            </p>
                    </motion.div>
                </div>
            </section>

            {/* Navigation Bar */}
            <section className="py-6 bg-secondary/30 border-b border-border sticky top-20 z-30 backdrop-blur-md">
                <div className="section-container">
                    <Link to="/gallery" className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2 text-sm font-medium">
                        <HiArrowLeft className="w-5 h-5" /> {t('highlight.back')}
                    </Link>
                </div>
            </section>

            <section className="py-24">
                <div className="section-container">
                    <div className="columns-1 gap-6 sm:columns-2 lg:columns-3">
                        {highlight.images.map((img) => (
                            <figure key={img.id} className="mb-6 break-inside-avoid">
                                {img.media_type === 'video' ? (
                                    <video controls preload="metadata" className="block h-auto w-full" aria-label={t('highlight.video_alt', 'Vidéo de l’album')}>
                                        <source src={getMediaUrl(img.image_url)} />
                                    </video>
                                ) : (
                                    <img
                                        src={getMediaUrl(img.image_url)}
                                        alt={t('highlight.photo_alt')}
                                        className="block h-auto w-full"
                                    />
                                )}
                            </figure>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
};

export default HighlightDetailPage;
