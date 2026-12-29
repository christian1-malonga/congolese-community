import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { useTranslation } from 'react-i18next';
import { HiArrowLeft, HiArrowRight } from 'react-icons/hi';
import { FaInstagram, FaTiktok, FaWhatsapp } from 'react-icons/fa';
import { Info, ShoppingBag } from 'lucide-react';
import api, { getBrands } from '@/api/api';
import type { Article, Brand } from '@/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { BusinessCard } from '@/components/ui/BusinessCard';
import { categoryIcon, initials, picture, whatsappLink } from '@/components/marketplace/shared';
import { cleanText, cn } from '@/lib/utils';
import { usePageTitle } from '@/hooks/usePageTitle';
import { formatMoney } from '@/lib/currency';

/** Long presentations are folded so the articles stay close to the top. */
const FOLD_AT = 700;

const prose = 'prose prose-slate max-w-none leading-relaxed [overflow-wrap:anywhere] prose-headings:font-heading prose-li:marker:text-congo-blue prose-a:text-congo-blue';

const BusinessDetailPage = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const [brand, setBrand] = useState<Brand | null>(null);
  usePageTitle(brand?.name);
  const [others, setOthers] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Article | null>(null);
  const [unfolded, setUnfolded] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setUnfolded(false);
    window.scrollTo(0, 0);
    api.get<Brand>(`/api/marketplace/brands/${id}/`)
      .then(({ data }) => active && setBrand(data))
      .catch(() => active && setBrand(null))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (!brand) return;
    let active = true;
    // Businesses of the same kind first, then the others.
    getBrands().then((all) => active && setOthers(all
      .filter((item) => item.id !== brand.id)
      .sort((a, b) => Number(b.category === brand.category) - Number(a.category === brand.category))
      .slice(0, 3))).catch(() => undefined);
    return () => { active = false; };
  }, [brand]);

  if (loading) return <div role="status" aria-label={t('marketplace.loading_brands')} className="flex min-h-[60vh] items-center justify-center"><span className="h-12 w-12 animate-spin rounded-full border-4 border-congo-blue border-t-transparent" /></div>;

  if (!brand) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-4 text-center">
        <h1 className="mb-6 text-2xl">{t('marketplace.brand_not_found')}</h1>
        <Button asChild variant="outline"><Link to="/marketplace"><HiArrowLeft /> {t('marketplace.back_to_marketplace')}</Link></Button>
      </div>
    );
  }

  const Icon = categoryIcon(brand.category);
  const articles = brand.articles ?? [];
  const description = brand.full_description.trim();
  const folded = description.length > FOLD_AT && !unfolded;
  const socials = [
    { href: brand.instagram_link, icon: FaInstagram, label: t('marketplace.instagram_profile') },
    { href: brand.tiktok_link, icon: FaTiktok, label: t('marketplace.tiktok_profile') },
  ].filter((link) => link.href);

  return (
    <div className="min-h-screen bg-background pb-20">
      <section className="border-b border-border bg-secondary/30">
        <div className="section-container py-6 md:py-10">
          <Link to="/marketplace" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-congo-blue hover:underline"><HiArrowLeft className="h-5 w-5" /> {t('marketplace.back_to_marketplace')}</Link>

          <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:gap-12">
            <img src={picture(brand)} alt={brand.name} className="aspect-[4/3] w-full rounded-3xl object-cover shadow-xl" />

            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-congo-blue/10 px-3 py-1 text-xs font-bold text-congo-blue">
                <Icon className="h-3.5 w-3.5" aria-hidden="true" /> {t(`marketplace.categories.${brand.category ?? 'other'}`)}
              </span>
              <h1 className="mt-4 text-balance break-words font-heading text-4xl font-bold leading-tight lg:text-5xl">{brand.name}</h1>
              {brand.short_tagline && <p className="mt-4 break-words text-lg leading-relaxed text-muted-foreground">{cleanText(brand.short_tagline, 40)}</p>}

              {brand.owner_name && (
                <div className="mt-6 flex items-center gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-congo-blue text-sm font-bold text-white" aria-hidden="true">{initials(brand.owner_name)}</span>
                  <span className="min-w-0">
                    <span className="block break-words font-semibold">{brand.owner_name}</span>
                    {brand.owner_position && <span className="block break-words text-sm text-muted-foreground">{brand.owner_position}</span>}
                  </span>
                </div>
              )}

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                {brand.whatsapp_number && (
                  <Button asChild variant="hero" size="lg">
                    <a href={whatsappLink(brand.whatsapp_number, t('marketplace.detail.message', { name: brand.name }))} target="_blank" rel="noopener noreferrer"><FaWhatsapp /> {t('marketplace.contact_via_whatsapp')}</a>
                  </Button>
                )}
                {socials.map(({ href, icon: SocialIcon, label }) => (
                  <Button key={label} asChild variant="outline" size="lg"><a href={href} target="_blank" rel="noopener noreferrer"><SocialIcon /> {label}</a></Button>
                ))}
              </div>
              <p className="mt-5 flex gap-2 text-sm leading-relaxed text-muted-foreground"><Info className="mt-0.5 h-4 w-4 shrink-0 text-congo-blue" aria-hidden="true" /> {t('marketplace.detail.direct_note')}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section-container py-12 md:py-16">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl md:text-3xl">{t('marketplace.our_articles')}</h2>
          {articles.length > 0 && <span className="text-sm font-semibold text-muted-foreground">{t('marketplace.article_count', { count: articles.length })}</span>}
        </div>
        {articles.length > 0 ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
            {articles.map((article) => (
              <button key={article.id} type="button" onClick={() => setSelected(article)} className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card text-left shadow-[var(--shadow-card)] transition duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                <span className="relative block aspect-square w-full overflow-hidden bg-muted">
                  <img src={picture(article)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />
                  {article.price && <span className="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] truncate rounded-full bg-white/95 px-3 py-1 text-sm font-bold text-congo-blue shadow">{formatMoney(article.price, article.currency)}</span>}
                </span>
                <span className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
                  <span className="line-clamp-2 break-words font-heading text-base font-bold leading-snug sm:text-lg">{article.name}</span>
                  <span className="mt-auto block pt-1 text-xs font-semibold text-muted-foreground">{t('marketplace.detail.see_article')}</span>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-6 flex flex-col items-center rounded-3xl bg-card px-6 py-10 text-center shadow-[var(--shadow-card)]">
            <ShoppingBag className="h-10 w-10 text-congo-blue/50" aria-hidden="true" />
            <p className="mt-3 max-w-md text-muted-foreground">{t('marketplace.detail.no_articles')}</p>
          </div>
        )}
      </section>

      {description && (
        <section className="section-container">
          <div className="mx-auto max-w-3xl rounded-3xl bg-card p-6 shadow-[var(--shadow-card)] sm:p-10">
            <h2 className="text-2xl md:text-3xl">{t('marketplace.our_story')}</h2>
            <div className={cn('relative mt-5', folded && 'max-h-72 overflow-hidden')}>
              <div className={prose}><ReactMarkdown>{description}</ReactMarkdown></div>
              {folded && <span className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-card to-transparent" aria-hidden="true" />}
            </div>
            {description.length > FOLD_AT && (
              <Button variant="outline" className="mt-5" onClick={() => setUnfolded((value) => !value)} aria-expanded={!folded}>
                {folded ? t('marketplace.detail.read_more') : t('marketplace.detail.read_less')}
              </Button>
            )}
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section className="section-container pt-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-2xl md:text-3xl">{t('marketplace.detail.others')}</h2>
            <Link to="/marketplace" className="inline-flex items-center gap-2 text-sm font-bold text-congo-blue hover:underline">{t('marketplace.detail.see_all')} <HiArrowRight /></Link>
          </div>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">{others.map((item) => <BusinessCard key={item.id} business={item} />)}</div>
        </section>
      )}

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        {selected && (
          <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] gap-0 overflow-y-auto rounded-3xl p-0 sm:max-w-3xl">
            <div className="grid grid-cols-1 md:grid-cols-2">
              <img src={picture(selected)} alt={selected.name} className="aspect-square w-full object-cover md:sticky md:top-0 md:self-start" />
              <div className="flex min-w-0 flex-col p-5 sm:p-8">
                <p className="pr-8 text-sm font-semibold text-muted-foreground">{brand.name}</p>
                <DialogTitle className="mt-1 break-words text-2xl leading-tight">{selected.name}</DialogTitle>
                {selected.price && <p className="mt-3 w-fit rounded-full bg-congo-blue/10 px-4 py-1 text-lg font-bold text-congo-blue">{formatMoney(selected.price, selected.currency)}</p>}
                <DialogDescription asChild>
                  <div className="mb-6 mt-5 whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground">{selected.short_description || t('marketplace.detail.no_description')}</div>
                </DialogDescription>
                {brand.whatsapp_number && (
                  <Button asChild variant="hero" size="lg" className="mt-auto w-full">
                    <a href={whatsappLink(brand.whatsapp_number, t('marketplace.detail.article_message', { article: selected.name, price: formatMoney(selected.price, selected.currency) }))} target="_blank" rel="noopener noreferrer"><FaWhatsapp /> {t('marketplace.detail.order')}</a>
                  </Button>
                )}
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
};

export default BusinessDetailPage;
