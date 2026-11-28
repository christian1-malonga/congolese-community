import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { HiArrowLeft, HiOutlineShoppingBag, HiOutlineIdentification } from 'react-icons/hi';
import { FaInstagram, FaWhatsapp, FaTiktok } from 'react-icons/fa';
import { getMediaUrl } from '@/api/api';
import { Brand, Article } from '@/types';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import api from '@/api/api';
import { cleanText } from '@/lib/utils';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const BusinessDetailPage = () => {
    const { t } = useTranslation();
    const { id } = useParams<{ id: string }>();
    const [brand, setBrand] = useState<Brand | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);

    useEffect(() => {
        const fetchBrand = async () => {
            try {
                setLoading(true);
                const response = await api.get<Brand>(`/api/marketplace/brands/${id}/`);
                setBrand(response.data);
            } catch (err) {
                console.error("Failed to fetch brand details:", err);
                setError(t('marketplace.error_loading_brand_details', { defaultValue: 'Unable to load brand details.' }));
            } finally {
                setLoading(false);
            }
        };

        if (id) fetchBrand();
    }, [id, t]);

    const formatDescription = (text: string, limit: number, isArticle: boolean = false) => {
        if (!text) return null;
        // Strip quotes and normalize whitespace
        const cleaned = text.trim().replace(/^["'""'«»„“‟❝❞]+|["'""'«»„“‟❝❞]+$/g, '').replace(/\s+/g, ' ');
        const words = cleaned.split(/\s+/);
        const isTruncated = words.length > limit;
        const displayWords = isTruncated ? words.slice(0, limit) : words;
        const displayText = displayWords.join(' ');
        
        // Split into paragraphs for natural reading
        // Handle both double newlines and single newlines as paragraph breaks
        const paragraphs = displayText.split(/\n+/).map(p => p.trim()).filter(p => p.length > 0);
        
        return (
            <div className="space-y-6">
                {paragraphs.map((p, i) => {
                    const isBullet = p.startsWith('•') || p.startsWith('-') || p.startsWith('*');
                    if (isBullet) {
                        const items = p.split(/\n/).map(line => line.trim().replace(/^[•\-*]\s*/, ''));
                        return (
                            <ul key={i} className="space-y-3">
                                {items.map((item, idx) => (
                                    <li key={idx} className="flex items-start gap-3 group/item">
                                        <span className="w-1.5 h-1.5 rounded-full bg-congo-blue mt-2.5 flex-shrink-0 group-hover/item:scale-125 transition-transform" />
                                        <span className="text-muted-foreground leading-relaxed">{item}</span>
                                    </li>
                                ))}
                            </ul>
                        );
                    }
                    return (
                        <p key={i} className={`leading-relaxed text-muted-foreground ${i === 0 && !isArticle ? 'text-lg font-medium text-foreground/90' : 'text-base'}`}>
                            {p}
                            {isTruncated && i === paragraphs.length - 1 && '...'}
                        </p>
                    );
                })}
            </div>
        );
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <motion.div 
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                    className="w-12 h-12 border-4 border-congo-blue border-t-transparent rounded-full"
                />
            </div>
        );
    }

    if (error || !brand) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center text-center p-4 bg-background">
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                >
                    <h1 className="text-2xl font-bold text-red-500 mb-4">{error || t('marketplace.brand_not_found', { defaultValue: 'Brand not found.' })}</h1>
                    <Link to="/marketplace">
                        <Button variant="outline" className="border-congo-blue text-congo-blue hover:bg-congo-blue/10">
                            <HiArrowLeft className="mr-2" /> {t('marketplace.back_to_marketplace', { defaultValue: 'Back to Marketplace' })}
                        </Button>
                    </Link>
                </motion.div>
            </div>
        );
    }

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
                            {brand.name}
                        </h1>
                        <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg italic">
                            {cleanText(brand.short_tagline, 20)}
                        </p>
                    </motion.div>
                </div>
            </section>

            {/* Navigation Bar */}
            <section className="py-6 bg-secondary/30 border-b border-border sticky top-20 z-30 backdrop-blur-md">
                <div className="section-container">
                    <div className="flex items-center justify-between gap-4">
                        <Link to="/marketplace" className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2 text-sm font-medium">
                            <HiArrowLeft className="w-5 h-5" /> {t('marketplace.back_to_marketplace', { defaultValue: 'Back to Marketplace' })}
                        </Link>
                        
                        <Button 
                            variant="hero"
                            size="sm"
                            className="hidden md:flex font-bold uppercase tracking-widest text-[10px]"
                            onClick={() => window.open(`https://wa.me/${brand.whatsapp_number}`, '_blank')}
                            >
                            {t('marketplace.connect_with_brand', { defaultValue: 'Connect with Brand' })}
                        </Button>
                    </div>
                </div>
            </section>

            {/* Main Showcase */}
            <section className="py-24">
                <div className="section-container">
                    <div className="grid lg:grid-cols-12 gap-24 items-start">
                        {/* High-Impact Visual */}
                        <div className="lg:col-span-12">
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="aspect-[21/9] overflow-hidden rounded-sm bg-muted"
                            >
                                <img 
                                    src={getMediaUrl(brand.image_url || brand.image)} 
                                    alt={brand.name} 
                                    className="w-full h-full object-cover"
                                />
                            </motion.div>
                        </div>

                        {/* Story Content */}
                        <div className="lg:col-span-7 space-y-16">
                            <div className="space-y-8">
                                <h2 className="text-xs font-bold tracking-[0.4em] uppercase text-muted-foreground/50">
                                    {t('marketplace.our_story', { defaultValue: 'Our Story' })}
                                </h2>
                                <div className="prose prose-2xl max-w-none text-foreground leading-[1.4] font-light">
                                    {formatDescription(brand.full_description, 200)}
                                </div>
                            </div>
                        </div>

                        {/* Sidebar Info */}
                        <div className="lg:col-span-5 space-y-12 lg:sticky lg:top-32">
                            <div className="space-y-12 border-l border-border/50 pl-12">
                                <div className="space-y-4">
                                    <h3 className="text-[10px] font-bold tracking-[0.4em] uppercase text-muted-foreground/50">{t('marketplace.leadership', { defaultValue: 'Leadership' })}</h3>
                                    <div className="space-y-1">
                                        <p className="text-2xl font-medium tracking-tight">{brand.owner_name}</p>
                                        <p className="text-sm text-muted-foreground font-light italic">{brand.owner_position}</p>
                                    </div>
                                </div>

                                <div className="space-y-6">
                                    <h3 className="text-[10px] font-bold tracking-[0.4em] uppercase text-muted-foreground/50">{t('marketplace.communication', { defaultValue: 'Communication' })}</h3>
                                    <div className="flex flex-col gap-4">
                                        <a href={`https://wa.me/${brand.whatsapp_number}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 text-foreground hover:text-congo-blue transition-colors group">
                                            <div className="w-10 h-10 border border-border/50 flex items-center justify-center group-hover:border-congo-blue transition-colors">
                                                <FaWhatsapp size={16} />
                                            </div>
                                            <span className="text-sm font-medium tracking-tight">{t('marketplace.whatsapp_business', { defaultValue: 'WhatsApp Business' })}</span>
                                        </a>
                                        {brand.instagram_link && (
                                            <a href={brand.instagram_link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 text-foreground hover:text-pink-600 transition-colors group">
                                                <div className="w-10 h-10 border border-border/50 flex items-center justify-center group-hover:border-pink-600 transition-colors">
                                                    <FaInstagram size={16} />
                                                </div>
                                                <span className="text-sm font-medium tracking-tight">{t('marketplace.instagram_profile', { defaultValue: 'Instagram Profile' })}</span>
                                            </a>
                                        )}
                                        {brand.tiktok_link && (
                                            <a href={brand.tiktok_link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 text-foreground hover:text-foreground transition-colors group">
                                                <div className="w-10 h-10 border border-border/50 flex items-center justify-center group-hover:border-foreground transition-colors">
                                                    <FaTiktok size={14} />
                                                </div>
                                                <span className="text-sm font-medium tracking-tight">{t('marketplace.tiktok_profile', { defaultValue: 'TikTok Profile' })}</span>
                                            </a>
                                        )}
                                    </div>
                                </div>

                                <div className="pt-8">
                                    <Button 
                                        variant="hero"
                                        className="w-full h-16 rounded-none text-xs font-bold uppercase tracking-[0.2em]"
                                        onClick={() => window.open(`https://wa.me/${brand.whatsapp_number}`, '_blank')}
                                    >
                                        {t('marketplace.contact_via_whatsapp', { defaultValue: 'Contact via WhatsApp' })}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Boutique Collection */}
            {brand.articles && brand.articles.length > 0 && (
                <section className="py-32 border-t border-border/50">
                    <div className="section-container">
                        <div className="mb-20">
                            <h2 className="text-xs font-bold tracking-[0.4em] uppercase text-muted-foreground/50 mb-4">{t('marketplace.the_collection', { defaultValue: 'The Collection' })}</h2>
                            <p className="text-4xl lg:text-6xl font-heading font-bold tracking-tighter">{t('marketplace.selected_articles', { defaultValue: 'Selected Articles' })}</p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-12">
                            {brand.articles.map((article) => (
                                <motion.div
                                    key={article.id}
                                    whileHover={{ y: -8 }}
                                    onClick={() => setSelectedArticle(article)}
                                    className="cursor-pointer group"
                                >
                                    <div className="aspect-[3/4] overflow-hidden rounded-sm mb-6 bg-muted relative">
                                        <img 
                                            src={getMediaUrl(article.image_url || article.image)} 
                                            alt={article.name} 
                                            className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105" 
                                        />
                                        <div className="absolute top-4 right-4 bg-white px-3 py-1 text-[10px] font-bold tracking-widest text-black shadow-sm">
                                            {article.price}
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <h3 className="text-lg font-medium tracking-tight group-hover:text-congo-blue transition-colors italic">{article.name}</h3>
                                        <p className="text-xs text-muted-foreground font-light line-clamp-1">{cleanText(article.short_description, 15)}</p>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* Minimalist Modal */}
            <Dialog open={!!selectedArticle} onOpenChange={(open) => !open && setSelectedArticle(null)}>
                <DialogContent className="max-w-5xl p-0 overflow-hidden bg-background border-none rounded-none">
                    <AnimatePresence>
                    {selectedArticle && (
                        <div className="grid md:grid-cols-2 min-h-[600px]">
                            <div className="relative bg-muted">
                                <img 
                                    src={getMediaUrl(selectedArticle.image_url || selectedArticle.image)} 
                                    alt={selectedArticle.name} 
                                    className="w-full h-full object-cover"
                                />
                                <div className="absolute bottom-8 left-8 bg-white px-6 py-2 text-sm font-bold tracking-widest text-black shadow-2xl">
                                    {selectedArticle.price}
                                </div>
                            </div>
                            <div className="p-6 sm:p-10 lg:p-16 flex flex-col justify-between">
                                <div className="space-y-12">
                                    <div>
                                        <span className="text-[10px] font-bold tracking-[0.4em] uppercase text-congo-blue mb-4 block">
                                            {brand.name}
                                        </span>
                                        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-heading font-bold tracking-tighter leading-tight">
                                            {selectedArticle.name}
                                        </h2>
                                    </div>
                                    
                                    <div className="space-y-6">
                                        <h4 className="text-[10px] font-bold uppercase tracking-[0.4em] text-muted-foreground/50">{t('marketplace.product_details', { defaultValue: 'Product Details' })}</h4>
                                        <div className="prose prose-lg text-foreground/80 font-light leading-relaxed">
                                            {formatDescription(selectedArticle.short_description, 80, true)}
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-12">
                                    <Button 
                                        variant="hero"
                                        className="w-full h-16 rounded-none text-xs font-bold uppercase tracking-[0.2em]"
                                        onClick={() => {
                                            const message = `${t('marketplace.interested_message', { defaultValue: 'Hello, I am interested in your article' })}: ${selectedArticle.name}`;
                                            window.open(`https://wa.me/${brand.whatsapp_number}?text=${encodeURIComponent(message)}`, '_blank');
                                        }}
                                    >
                                        {t('marketplace.inquire_whatsapp', { defaultValue: 'Inquire via WhatsApp' })}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}
                    </AnimatePresence>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default BusinessDetailPage;
