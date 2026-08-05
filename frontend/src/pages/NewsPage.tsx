import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { HiArrowRight, HiNewspaper } from 'react-icons/hi';
import { Button } from '@/components/ui/button';
import { getMediaUrl, getNews, NewsArticle } from '@/api/api';

const NewsCard = ({ article }: { article: NewsArticle }) => {
  const imageUrl = article.image_url || (article.image ? getMediaUrl(article.image) : null);

  return (
    <motion.article
      initial={{ opacity: 0, scale: 0.95 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true }}
      className="bg-card rounded-2xl border border-border overflow-hidden hover:shadow-xl transition-all flex flex-col"
    >
      <div className="aspect-video bg-muted relative">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={article.title}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-congo-blue/10">
            <HiNewspaper className="w-16 h-16 text-congo-blue/20" />
          </div>
        )}
      </div>
      <div className="p-6 flex flex-col flex-grow">
        <div className="text-xs font-bold text-congo-blue uppercase tracking-wider mb-2">
          {new Date(article.date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </div>
        <h3 className="text-xl font-bold font-heading mb-3 line-clamp-2">{article.title}</h3>
        <p className="text-muted-foreground text-sm mb-6 line-clamp-3 flex-grow">
          {article.excerpt}
        </p>
        {article.content && (
          <Button variant="outline" className="w-full group">
            Read More{' '}
            <HiArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" />
          </Button>
        )}
      </div>
    </motion.article>
  );
};

export const NewsPage = () => {
  const { t } = useTranslation();
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchNews = async () => {
      try {
        const items = await getNews();
        setArticles(items.filter((a: NewsArticle) => a.is_active));
      } catch (err) {
        console.error(err);
        setError('Unable to load news at the moment.');
      } finally {
        setLoading(false);
      }
    };
    fetchNews();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <section className="bg-hero py-20 lg:py-28">
        <div className="section-container text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="congo-stripe w-24 mx-auto mb-6 rounded-full" />
            <h1 className="text-4xl lg:text-5xl font-heading font-bold text-primary-foreground mb-4">
              {t('news.hero.title', 'News')}
            </h1>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              {t('news.hero.description', 'Stay informed with the latest news and updates from the Congolese Community at NEU.')}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Content */}
      <section className="py-16 lg:py-24">
        <div className="section-container">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-card rounded-2xl h-80 animate-pulse border border-border" />
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-20">
              <p className="text-red-500 mb-4">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="px-6 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium"
              >
                Try Again
              </button>
            </div>
          ) : articles.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {articles.map((article) => (
                <NewsCard key={article.id} article={article} />
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-card rounded-2xl border border-border">
              <HiNewspaper className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
              <p className="text-muted-foreground text-lg font-medium mb-2">
                {t('news.no_news', 'No news articles yet')}
              </p>
              <p className="text-muted-foreground/60 text-sm">
                Check back soon for the latest updates.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
