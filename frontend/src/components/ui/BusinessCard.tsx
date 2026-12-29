import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { HiArrowRight } from 'react-icons/hi';
import type { Brand } from '@/types';
import { cleanText } from '@/lib/utils';
import { categoryIcon, initials, picture } from '@/components/marketplace/shared';

/** One business of the community: its picture, what it sells and who runs it. */
export const BusinessCard = ({ business }: { business: Brand }) => {
  const { t } = useTranslation();
  const articles = business.articles ?? [];
  const Icon = categoryIcon(business.category);

  return (
    <Link to={`/marketplace/${business.id}`} className="group block h-full min-w-0 rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue focus-visible:ring-offset-4">
      <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-card)] transition duration-300 group-hover:-translate-y-1 group-hover:shadow-xl motion-reduce:transition-none motion-reduce:group-hover:translate-y-0">
        <div className="relative aspect-[4/3] shrink-0 overflow-hidden bg-muted">
          <img src={picture(business)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />
          <span className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/75 via-black/30 to-transparent" aria-hidden="true" />
          <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-foreground shadow">
            <Icon className="h-3.5 w-3.5 text-congo-blue" aria-hidden="true" />
            {t(`marketplace.categories.${business.category ?? 'other'}`)}
          </span>
          <h3 className="absolute inset-x-5 bottom-4 line-clamp-2 break-words font-heading text-2xl font-bold leading-tight text-white drop-shadow">{business.name}</h3>
        </div>

        <div className="flex min-w-0 flex-1 flex-col p-5">
          {business.short_tagline && <p className="line-clamp-2 break-words text-sm leading-relaxed text-muted-foreground">{cleanText(business.short_tagline, 24)}</p>}

          {articles.length === 0 ? <p className="mt-4 flex h-12 items-center text-sm text-muted-foreground">{t('marketplace.no_article_yet')}</p> : (
            <div className="mt-4 flex items-center gap-2" aria-label={t('marketplace.article_count', { count: articles.length })}>
              {articles.slice(0, 4).map((article) => (
                <img key={article.id} src={picture(article)} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-border" />
              ))}
              {articles.length > 4 && <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-muted text-xs font-bold text-muted-foreground">+{articles.length - 4}</span>}
            </div>
          )}

          <div className="mt-auto pt-5">
            <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
              {business.owner_name ? (
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-congo-blue/10 text-xs font-bold text-congo-blue" aria-hidden="true">{initials(business.owner_name)}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{business.owner_name}</span>
                    {business.owner_position && <span className="block truncate text-xs text-muted-foreground">{business.owner_position}</span>}
                  </span>
                </span>
              ) : <span />}
              <span className="flex shrink-0 items-center gap-1.5 text-sm font-bold text-congo-blue">
                {t('marketplace.page.visit')}
                <HiArrowRight className="transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
              </span>
            </div>
          </div>
        </div>
      </article>
    </Link>
  );
};
