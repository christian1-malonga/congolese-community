import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HiArrowLeft, HiShare } from 'react-icons/hi';
import { FaWhatsapp, FaFacebook, FaInstagram, FaEnvelope } from 'react-icons/fa';
import { getMediaUrl } from '@/api/api';
import { GalleryHighlight } from '@/types';
import api from '@/api/api';
import { Button } from "@/components/ui/button";
import { useToast } from '@/hooks/use-toast';

const HighlightDetailPage = () => {
    const { id } = useParams<{ id: string }>();
    const [highlight, setHighlight] = useState<GalleryHighlight | null>(null);
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();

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

    const handleShare = (platform: string, imageUrl: string) => {
        const shareUrl = window.location.href;
        const text = "Check out this memory from the Congolese Community!";
        let url = "";
        switch (platform) {
            case 'whatsapp': url = `https://wa.me/?text=${encodeURIComponent(text + " " + shareUrl)}`; break;
            case 'facebook': url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`; break;
            case 'instagram': toast({ title: "Instagram", description: "Link copied to clipboard!" }); navigator.clipboard.writeText(shareUrl); return;
            case 'email': url = `mailto:?subject=${encodeURIComponent(text)}&body=${encodeURIComponent(shareUrl)}`; break;
        }
        if (url) window.open(url, '_blank');
    };

    if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
    if (!highlight) return <div className="min-h-screen flex items-center justify-center">Not found.</div>;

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
                    </motion.div>
                </div>
            </section>

            {/* Navigation Bar */}
            <section className="py-6 bg-secondary/30 border-b border-border sticky top-20 z-30 backdrop-blur-md">
                <div className="section-container">
                    <Link to="/gallery" className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2 text-sm font-medium">
                        <HiArrowLeft className="w-5 h-5" /> Back to Gallery
                    </Link>
                </div>
            </section>

            <section className="py-24">
                <div className="section-container">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
                        {highlight.images.map((img) => (
                            <motion.div key={img.id} whileHover={{ y: -8 }} className="group relative aspect-square rounded-sm overflow-hidden bg-muted">
                                <img src={getMediaUrl(img.image_url)} alt={img.caption || 'Highlight photo'} className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                                    <button onClick={() => handleShare('whatsapp', img.image_url)} className="p-3 bg-white/20 rounded-full text-white hover:bg-congo-green"><FaWhatsapp /></button>
                                    <button onClick={() => handleShare('facebook', img.image_url)} className="p-3 bg-white/20 rounded-full text-white hover:bg-blue-500"><FaFacebook /></button>
                                    <button onClick={() => handleShare('instagram', img.image_url)} className="p-3 bg-white/20 rounded-full text-white hover:bg-pink-500"><FaInstagram /></button>
                                    <button onClick={() => handleShare('email', img.image_url)} className="p-3 bg-white/20 rounded-full text-white hover:bg-congo-yellow"><FaEnvelope /></button>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
};

export default HighlightDetailPage;
