import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HiArrowRight, HiCalendar } from 'react-icons/hi';
import type { IconType } from 'react-icons';
import { getMediaUrl } from '@/api/api';
import { plainSummary } from '@/lib/utils';

interface PostCardProps {
  to: string;
  title: string;
  text: string;
  image?: string | null;
  icon: IconType;
  date: string;
  badge?: string;
  details?: { icon: IconType; text: string }[];
  action: string;
}

/** Card of the events and news pages. Every picture has the same size. */
export const PostCard = ({ to, title, text, image, icon: Icon, date, badge, details = [], action }: PostCardProps) => {
  const [broken, setBroken] = useState(false);
  return (
    <Link to={to} className="group block h-full min-w-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue focus-visible:ring-offset-4">
      <article className="card-hover flex h-full min-w-0 flex-col overflow-hidden rounded-2xl bg-card shadow-[var(--shadow-card)]">
        <div className="relative aspect-[16/10] shrink-0 overflow-hidden bg-hero">
          {image && !broken
            ? <img src={getMediaUrl(image)} alt="" loading="lazy" onError={() => setBroken(true)} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            : <span className="flex h-full items-center justify-center text-white/60"><Icon className="h-14 w-14" /></span>}
          {badge && <span className="absolute left-4 top-4 rounded-full bg-card px-3 py-1 text-xs font-bold text-primary shadow">{badge}</span>}
        </div>
        <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-6">
          <p className="flex items-center gap-2 text-sm font-semibold text-amber-700"><HiCalendar className="h-4 w-4 shrink-0" />{date}</p>
          <h3 className="mt-2 line-clamp-3 break-words font-heading text-xl font-bold leading-snug text-foreground transition-colors group-hover:text-congo-blue">{title}</h3>
          <p className="mt-2 line-clamp-3 break-words text-sm leading-relaxed text-muted-foreground">{plainSummary(text)}</p>
          {details.length > 0 && (
            <ul className="mt-4 space-y-1.5 text-sm text-muted-foreground">
              {details.map(({ icon: DetailIcon, text: detail }) => <li key={detail} className="flex min-w-0 items-start gap-2"><DetailIcon className="mt-0.5 h-4 w-4 shrink-0 text-congo-blue" /><span className="min-w-0 break-words">{detail}</span></li>)}
            </ul>
          )}
          <span className="mt-auto flex items-center gap-2 pt-5 text-sm font-bold text-congo-blue">{action}<HiArrowRight className="transition-transform group-hover:translate-x-1" /></span>
        </div>
      </article>
    </Link>
  );
};

export const PageHero = ({ title, description }: { title: string; description: string }) => (
  <section className="bg-hero py-16 text-center text-primary-foreground md:py-24">
    <div className="section-container">
      <div className="congo-stripe mx-auto mb-6 w-24 rounded-full" />
      <h1 className="break-words font-heading text-4xl font-bold lg:text-5xl">{title}</h1>
      <p className="mx-auto mt-4 max-w-2xl break-words text-base leading-relaxed text-primary-foreground/85 md:text-lg">{description}</p>
    </div>
  </section>
);

export const PostSkeletons = () => (
  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">{[1, 2, 3].map((item) => <div key={item} className="h-96 animate-pulse rounded-2xl bg-muted" />)}</div>
);
