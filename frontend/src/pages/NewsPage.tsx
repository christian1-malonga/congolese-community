import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { HiNewspaper } from 'react-icons/hi';
import { getNews, type NewsArticle } from '@/api/api';
import { ShowMore } from '@/components/ShowMore';
import { useShowMore } from '@/hooks/useShowMore';
import { PageHero, PostCard, PostSkeletons } from '@/components/PostCard';
import { postDate } from '@/lib/utils';

export function NewsPage() {
  const { t, i18n } = useTranslation();
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    getNews().then((items) => setArticles(items.filter((item) => item.is_active !== false))).catch(() => setError(true)).finally(() => setLoading(false));
  }, []);

  const { shown, left, more } = useShowMore(articles, 9, 'news');

  return (
    <div className="min-h-screen bg-background">
      <PageHero title={t('news.hero.title')} description={t('news.hero.description')} />
      <section className="section-container py-12 md:py-20">
        {loading ? <PostSkeletons /> : error ? <p className="py-16 text-center text-muted-foreground">{t('news.error')}</p> : articles.length === 0 ? (
          <div className="rounded-2xl bg-card px-6 py-12 text-center shadow-[var(--shadow-card)]">
            <HiNewspaper className="mx-auto h-12 w-12 text-congo-blue/50" />
            <h2 className="mt-4 text-xl">{t('news.no_news')}</h2>
            <p className="mt-2 text-muted-foreground">{t('news.check_back')}</p>
          </div>
        ) : (
          <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {shown.map((article) => (
              <PostCard key={article.id} to={`/news/${article.id}`} title={article.title} text={article.excerpt || article.content} image={article.image_url || article.image} icon={HiNewspaper} date={postDate(article.date || article.created_at, i18n.language)} action={t('news.read')} />
            ))}
          </div>
          <ShowMore left={left} onMore={more} />
          </>
        )}
      </section>
    </div>
  );
}

export default NewsPage;
