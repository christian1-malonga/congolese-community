import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LayoutGrid, MessageCircle, Search, ShoppingBag, Store, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BusinessCard } from '@/components/ui/BusinessCard';
import { PostSkeletons } from '@/components/PostCard';
import { BRAND_CATEGORIES, picture } from '@/components/marketplace/shared';
import { getBrands } from '@/api/api';
import type { Brand, BrandCategory } from '@/types';
import { cn } from '@/lib/utils';

const STEPS = [
  { icon: Store, key: 'step1' },
  { icon: ShoppingBag, key: 'step2' },
  { icon: MessageCircle, key: 'step3' },
] as const;

const MarketplacePage = () => {
  const { t } = useTranslation();
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState<BrandCategory | 'all'>('all');

  useEffect(() => {
    getBrands().then(setBrands).catch(() => setError(true)).finally(() => setLoading(false));
  }, []);

  const articleCount = brands.reduce((total, brand) => total + (brand.articles?.length ?? 0), 0);
  // Only the categories that have at least one business become filters.
  const categories = BRAND_CATEGORIES
    .map((item) => ({ ...item, count: brands.filter((brand) => (brand.category ?? 'other') === item.key).length }))
    .filter((item) => item.count > 0);
  // A few real pictures of the businesses give the top of the page a face.
  const collage = useMemo(() => [...brands.map(picture), ...brands.flatMap((brand) => (brand.articles ?? []).map(picture))].filter(Boolean).slice(0, 4), [brands]);

  const search = searchTerm.trim().toLowerCase();
  const filtered = brands.filter((brand) =>
    (category === 'all' || (brand.category ?? 'other') === category)
    && [brand.name, brand.short_tagline, brand.owner_name, ...(brand.articles ?? []).map((article) => article.name)].some((value) => value?.toLowerCase().includes(search)));
  const filtering = category !== 'all' || search !== '';

  return (
    <div className="min-h-screen bg-background">
      <section className="relative overflow-hidden bg-hero text-primary-foreground">
        <div className="section-container grid items-center gap-10 py-16 md:py-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:py-24">
          <div className="min-w-0 text-center lg:text-left">
            <div className="congo-stripe mx-auto mb-6 w-24 rounded-full lg:mx-0" />
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary-foreground/70">{t('marketplace.page.eyebrow')}</p>
            <h1 className="mt-3 text-balance font-heading text-4xl font-bold leading-tight lg:text-5xl">{t('marketplace.page.title')}</h1>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-primary-foreground/85 md:text-lg lg:mx-0">{t('marketplace.page.intro')}</p>
            {!loading && !error && brands.length > 0 && (
              <p className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-semibold text-primary-foreground/90 lg:justify-start">
                <span>{t('marketplace.page.stats_brands', { count: brands.length })}</span>
                {articleCount > 0 && <span>{t('marketplace.article_count', { count: articleCount })}</span>}
                {categories.length > 0 && <span>{t('marketplace.page.stats_categories', { count: categories.length })}</span>}
              </p>
            )}
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <Button asChild size="lg" variant="secondary"><a href="#business">{t('marketplace.page.browse')}</a></Button>
              <Button asChild size="lg" variant="outline" className="border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"><Link to="/contact">{t('marketplace.page.join')}</Link></Button>
            </div>
          </div>

          {collage.length >= 2 && (
            <div className="hidden grid-cols-2 gap-4 lg:grid" aria-hidden="true">
              {collage.map((src, index) => (
                <img key={`${src}-${index}`} src={src} alt="" className={cn('aspect-square w-full rounded-3xl object-cover shadow-2xl ring-4 ring-white/10', index % 2 === 1 && 'translate-y-8')} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="border-b border-border bg-secondary/30 py-12 md:py-16">
        <div className="section-container">
          <h2 className="text-center text-2xl md:text-3xl">{t('marketplace.page.how_title')}</h2>
          <ol className="mt-8 grid gap-5 md:grid-cols-3">
            {STEPS.map(({ icon: Icon, key }, index) => (
              <li key={key} className="relative rounded-2xl bg-card p-6 shadow-[var(--shadow-card)]">
                <span className="absolute right-5 top-4 font-heading text-4xl font-bold text-congo-blue/10" aria-hidden="true">{index + 1}</span>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-congo-blue/10 text-congo-blue"><Icon className="h-6 w-6" aria-hidden="true" /></span>
                <h3 className="mt-4 text-lg">{t(`marketplace.page.${key}_title`)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(`marketplace.page.${key}_text`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="business" className="section-container scroll-mt-28 py-12 md:py-20">
        {loading ? <PostSkeletons /> : error ? (
          <div className="py-16 text-center">
            <p className="mb-6 text-muted-foreground">{t('marketplace.error_loading_brands')}</p>
            <Button onClick={() => window.location.reload()}>{t('marketplace.retry')}</Button>
          </div>
        ) : brands.length === 0 ? (
          <div className="rounded-3xl bg-card px-6 py-14 text-center shadow-[var(--shadow-card)]">
            <Store className="mx-auto h-12 w-12 text-congo-blue/50" aria-hidden="true" />
            <h2 className="mt-4 text-2xl">{t('marketplace.page.none_title')}</h2>
            <p className="mx-auto mt-2 max-w-md text-muted-foreground">{t('marketplace.page.none_text')}</p>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="text-2xl md:text-3xl">{t('marketplace.page.list_title')}</h2>
                <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">{t('marketplace.page.results', { count: filtered.length })}</p>
              </div>
              <div className="relative w-full md:max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input type="search" aria-label={t('marketplace.page.search')} placeholder={t('marketplace.page.search')} value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} className="h-11 rounded-full bg-card pl-9" />
              </div>
            </div>

            {categories.length > 1 && (
              <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0" role="group" aria-label={t('marketplace.page.filter_label')}>
                {[{ key: 'all' as const, icon: LayoutGrid, count: brands.length }, ...categories].map(({ key, icon: Icon, count }) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={category === key}
                    onClick={() => setCategory(key)}
                    className={cn(
                      'inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue focus-visible:ring-offset-2',
                      category === key ? 'border-congo-blue bg-congo-blue text-white' : 'border-border bg-card text-foreground hover:border-congo-blue/50',
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {key === 'all' ? t('marketplace.page.all') : t(`marketplace.categories.${key}`)}
                    <span className={cn('rounded-full px-1.5 text-xs', category === key ? 'bg-white/20' : 'bg-muted text-muted-foreground')}>{count}</span>
                  </button>
                ))}
              </div>
            )}

            {filtered.length > 0 ? (
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">{filtered.map((brand) => <BusinessCard key={brand.id} business={brand} />)}</div>
            ) : (
              <div className="mt-8 rounded-3xl bg-card px-6 py-12 text-center shadow-[var(--shadow-card)]">
                <Search className="mx-auto h-10 w-10 text-congo-blue/50" aria-hidden="true" />
                <p className="mt-4 text-lg font-semibold">{t('marketplace.page.no_match')}</p>
                {filtering && <Button variant="outline" className="mt-5" onClick={() => { setSearchTerm(''); setCategory('all'); }}><X className="h-4 w-4" /> {t('marketplace.page.clear')}</Button>}
              </div>
            )}
          </>
        )}
      </section>

      <section className="section-container pb-20">
        <div className="flex flex-col items-center gap-6 rounded-3xl border border-congo-blue/20 bg-congo-blue/5 px-6 py-10 text-center md:flex-row md:px-12 md:text-left">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-congo-blue text-white"><Store className="h-8 w-8" aria-hidden="true" /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl md:text-3xl">{t('marketplace.page.cta_title')}</h2>
            <p className="mt-2 max-w-2xl leading-relaxed text-muted-foreground">{t('marketplace.page.cta_text')}</p>
          </div>
          <Button asChild size="lg" variant="hero" className="shrink-0"><Link to="/contact">{t('marketplace.page.cta_button')}</Link></Button>
        </div>
      </section>
    </div>
  );
};

export default MarketplacePage;
