import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { HiArrowRight, HiCalendar, HiNewspaper } from "react-icons/hi";
import { getMediaUrl, getNews, type NewsArticle } from "@/api/api";

const dateLabel = (value?: string) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(date);
};

const NewsCard = ({ article }: { article: NewsArticle }) => {
  const imageUrl = getMediaUrl(article.image_url || article.image);
  return (
    <Link to={`/news/${article.id}`} className="group block h-full">
      <article className="flex h-full min-h-[30rem] flex-col overflow-hidden rounded-[1.75rem] border border-[#e1ded6] bg-white shadow-sm transition-shadow duration-300 hover:shadow-xl">
        <div className="relative h-56 shrink-0 overflow-hidden bg-[#e8e4da]">
          {imageUrl ? <img src={imageUrl} alt={article.title} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-[#182338]/30"><HiNewspaper className="text-6xl" /></div>}
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/45 to-transparent" />
        </div>
        <div className="flex flex-1 flex-col p-7">
          <div className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#b5792b]"><HiCalendar className="text-base" />{dateLabel(article.date || article.created_at)}</div>
          <h2 className="font-heading text-2xl font-bold leading-tight text-[#182338]">{article.title}</h2>
          <p className="mt-4 line-clamp-4 text-base leading-7 text-[#5d6573]">{article.excerpt || article.content}</p>
          <span className="mt-auto flex items-center gap-2 pt-7 text-sm font-bold text-[#315ca8]">Lire l’actualité <HiArrowRight className="transition-transform group-hover:translate-x-1" /></span>
        </div>
      </article>
    </Link>
  );
};

export function NewsPage() {
  const { t } = useTranslation();
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  useEffect(() => { getNews().then(items => setArticles(items.filter(item => item.is_active !== false))).catch(() => setError(true)).finally(() => setLoading(false)); }, []);
  return (
    <main className="min-h-screen bg-[#f7f9fc] text-[#182338]">
      <section className="bg-[#1b2d50] text-white">
        <div className="mx-auto max-w-5xl px-5 py-24 text-center sm:px-8 lg:py-28">
          <div className="mx-auto mb-7 flex h-1 w-24 overflow-hidden rounded-full"><span className="w-1/3 bg-[#5374bd]" /><span className="w-1/3 bg-[#f2c51d]" /><span className="w-1/3 bg-[#e5262e]" /></div>
          <h1 className="font-heading text-5xl font-bold tracking-tight md:text-6xl">{t("news.hero.title", "News")}</h1>
          <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-white/80 md:text-xl">{t("news.hero.description", "Stay informed about the life and progress of our community.")}</p>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10 lg:py-24">
        {loading ? <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">{[1,2,3].map(item => <div key={item} className="h-[30rem] animate-pulse rounded-[1.75rem] bg-white" />)}</div> : error ? <p className="py-16 text-center text-[#5d6573]">Impossible de charger les actualités.</p> : articles.length === 0 ? <p className="py-16 text-center text-[#5d6573]">Aucune actualité disponible pour le moment.</p> : <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">{articles.map(article => <NewsCard key={article.id} article={article} />)}</div>}
      </section>
    </main>
  );
}

export default NewsPage;
