import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HiArrowLeft, HiPlay } from 'react-icons/hi';
import { getMediaUrl, type PageMedia } from '@/api/api';
import { MediaViewer } from '@/components/content/MediaGallery';
import { GalleryHighlight } from '@/types';
import api from '@/api/api';
import { usePageTitle } from '@/hooks/usePageTitle';

const HighlightDetailPage = () => {
    const { t } = useTranslation();
    const { id } = useParams<{ id: string }>();
    const [highlight, setHighlight] = useState<GalleryHighlight | null>(null);
    usePageTitle(highlight?.title);
    const [loading, setLoading] = useState(true);
    const [viewer, setViewer] = useState<number | null>(null);
    // Same full-screen viewer as the news and event pages.
    const media = useMemo<PageMedia[]>(() => (highlight?.images ?? []).map((img) => ({
        id: img.id,
        url: img.image_url,
        poster_url: img.poster_url ?? null,
        type: img.media_type === 'video' ? 'video' : 'image',
    })), [highlight]);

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

    const videos = highlight.images.filter((img) => img.media_type === 'video').length;
    const photos = highlight.images.length - videos;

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
                        <h1 className="text-balance text-4xl lg:text-6xl font-heading font-bold text-primary-foreground mb-4">
                            {highlight.title}
                        </h1>
                        {highlight.description && (
                            <p className="mx-auto max-w-2xl text-lg italic text-primary-foreground/80">{highlight.description}</p>
                        )}
                        <p className="mt-5 text-sm font-semibold uppercase tracking-[0.18em] text-primary-foreground/70">
                            {[photos > 0 && t('highlight.photos', { count: photos }), videos > 0 && t('highlight.videos', { count: videos })].filter(Boolean).join(' · ')}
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

            <section className="py-12 md:py-16">
                <div className="section-container">
                    <div className="columns-1 gap-6 sm:columns-2 lg:columns-3">
                        {highlight.images.map((img, index) => {
                            const video = img.media_type === 'video';
                            return (
                                <button
                                    key={img.id}
                                    type="button"
                                    onClick={() => setViewer(index)}
                                    aria-label={`${video ? t('content_detail.play_video') : t('content_detail.open_photo')} ${index + 1}`}
                                    className="group relative mb-6 block w-full break-inside-avoid overflow-hidden rounded-xl bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue focus-visible:ring-offset-2"
                                >
                                    {video && !img.poster_url ? (
                                        <video muted playsInline preload="metadata" src={getMediaUrl(img.image_url)} className="pointer-events-none block h-auto w-full bg-black" />
                                    ) : (
                                        <img
                                            src={getMediaUrl(video ? img.poster_url! : img.image_url)}
                                            alt={video ? '' : highlight.title}
                                            loading="lazy"
                                            className="block h-auto w-full transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
                                        />
                                    )}
                                    {video && (
                                        <span className="absolute inset-0 flex items-center justify-center bg-black/10">
                                            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-primary shadow-lg transition-transform group-hover:scale-110"><HiPlay className="ml-1 h-9 w-9" /></span>
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </section>

            <MediaViewer items={media} title={highlight.title} index={viewer} onChange={setViewer} />
        </div>
    );
};

export default HighlightDetailPage;
