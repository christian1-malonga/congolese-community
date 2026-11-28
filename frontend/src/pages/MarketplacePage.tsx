import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Store } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { BusinessCard } from '@/components/ui/BusinessCard';
import { Skeleton } from '@/components/ui/skeleton';
import { getBrands } from '@/api/api';
import { Brand } from '@/types';
import { useTranslation } from 'react-i18next';

const MarketplacePage = () => {
    const { t } = useTranslation();
    const [brands, setBrands] = useState<Brand[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const data = await getBrands();
                setBrands(data);
            } catch (err) {
                console.error("Failed to fetch marketplace data:", err);
                setError(t('marketplace.error_loading_brands', { defaultValue: 'Unable to load the marketplace. Please try again later.' }));
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [t]);

    const filteredBrands = brands.filter((brand) => {
        return brand.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
               brand.short_tagline.toLowerCase().includes(searchTerm.toLowerCase());
    });

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center text-center p-4">
                <div className="max-w-md">
                    <h2 className="text-2xl font-bold text-red-500 mb-4">{t('marketplace.error_title', { defaultValue: 'Error' })}</h2>
                    <p className="text-muted-foreground mb-6">{error}</p>
                    <Button onClick={() => window.location.reload()}>{t('marketplace.retry', { defaultValue: 'Retry' })}</Button>
                </div>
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
                        <h1 className="text-4xl lg:text-5xl font-heading font-bold text-primary-foreground mb-4">
                            {t('marketplace.section_title', { defaultValue: 'Our Congolese Brands' })}
                        </h1>
                            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
                                {t('marketplace.section_description', { defaultValue: 'A curated selection of authentic products and services from our community.' })}
                            </p>
                    </motion.div>
                </div>
            </section>

            {/* Minimalist Search Bar */}
            <section className="py-12 sticky top-20 z-30 bg-background/80 backdrop-blur-md border-b border-border/30">
                <div className="section-container">
                    <div className="flex flex-col lg:flex-row gap-8 items-start lg:items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-[1px] bg-congo-blue" />
                            <span className="text-xs font-bold tracking-[0.2em] uppercase text-foreground">
                                {t('marketplace.all_brands', { defaultValue: 'All Brands' })}
                            </span>
                        </div>

                        {/* Search Input */}
                        <div className="relative w-full lg:max-w-md group">
                            <Search className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-foreground transition-colors" />
                            <input
                                type="text"
                                placeholder={t('marketplace.search', { defaultValue: 'Search by name or description...' })}
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full h-10 bg-transparent border-b border-border/50 focus:border-foreground focus:outline-none text-sm transition-all pr-8 font-light"
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* Portfolio Grid */}
            <section className="py-24">
                <div className="section-container">
                    {loading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-20">
                            {[1, 2, 3, 4, 5, 6].map((i) => (
                                <div key={i} className="space-y-6">
                                    <Skeleton className="aspect-[4/5] w-full rounded-sm bg-muted" />
                                    <div className="space-y-2">
                                        <Skeleton className="h-6 w-3/4 bg-muted" />
                                        <Skeleton className="h-4 w-full bg-muted" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <AnimatePresence mode="wait">
                            <motion.div 
                                key="brands"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-24"
                            >
                                {filteredBrands.map((brand) => (
                                    <BusinessCard key={brand.id} business={brand} />
                                ))}
                                {filteredBrands.length === 0 && <EmptyState text={t('marketplace.no_brands_found', { defaultValue: 'No brands found' })} />}
                            </motion.div>
                        </AnimatePresence>
                    )}
                </div>
            </section>
        </div>
    );
};

const EmptyState = ({ text }: { text: string }) => {
    const { t } = useTranslation();
    return (
        <div className="col-span-full text-center py-20">
            <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                <Search className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-2xl font-bold mb-2">{text}</h3>
            <p className="text-muted-foreground">{t('marketplace.empty_description', { defaultValue: 'Try adjusting your filters or search terms.' })}</p>
        </div>
    );
};

export default MarketplacePage;
