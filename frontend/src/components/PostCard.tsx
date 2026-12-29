import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HiArrowRight, HiCalendar } from 'react-icons/hi';
import type { IconType } from 'react-icons';
import { getMediaUrl } from '@/api/api';
import { frenchSpaces } from '@/lib/typography';
import { cn, plainSummary } from '@/lib/utils';
import { KeepNames } from '@/components/KeepNames';

interface PostCardProps {
  to: string;
  title: string;
  text: string;
  image?: string | null;
  icon: IconType;
  date: string;
  badge?: string;
  /** Time and place, on one line. */
  detail?: { icon: IconType; text: string };
  action: string;
}

/**
 * Card of the events and news pages. On a phone the picture is shown whole, with its own shape.
 * From two cards in a row, every picture has the same size.
 */
export const PostCard = ({ to, title, text, image, icon: Icon, date, badge, detail, action }: PostCardProps) => {
  const [broken, setBroken] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const picture = image && !broken ? getMediaUrl(image) : null;
  return (
    <Link to={to} className="group block h-full min-w-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue focus-visible:ring-offset-4">
      <article className="card-hover flex h-full min-w-0 flex-col overflow-hidden rounded-2xl bg-card shadow-[var(--shadow-card)]">
        {/* Most pictures are posters in 4:5: this place is kept until the picture arrives, so that the page does not jump. */}
        <div className={cn('relative shrink-0 overflow-hidden bg-hero sm:aspect-[16/10]', !picture ? 'aspect-[16/10]' : !loaded && 'aspect-[4/5]')}>
          {picture
            ? <img src={picture} alt="" loading="lazy" onLoad={() => setLoaded(true)} onError={() => setBroken(true)} className="h-auto w-full object-cover sm:h-full sm:transition-transform sm:duration-500 sm:group-hover:scale-105" />
            : <span className="flex h-full items-center justify-center text-white/60"><Icon className="h-14 w-14" /></span>}
          {badge && <span className="absolute left-4 top-4 rounded-full bg-card px-3 py-1 text-xs font-bold text-primary shadow">{badge}</span>}
        </div>
        <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-6">
          <p className="flex items-center gap-2 text-sm font-semibold text-amber-700"><HiCalendar className="h-4 w-4 shrink-0" />{date}</p>
          {/* The title and the text share the same lines: a long title does not make the card taller. */}
          <div className="mt-2 line-clamp-4 break-words">
            <h3 className="mb-2 font-heading text-xl font-bold leading-snug text-foreground transition-colors group-hover:text-congo-blue">{frenchSpaces(title)}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">{frenchSpaces(plainSummary(text))}</p>
          </div>
          {detail?.text && <p className="mt-4 flex min-w-0 items-center gap-2 text-sm text-muted-foreground"><detail.icon className="h-4 w-4 shrink-0 text-congo-blue" /><span className="min-w-0 truncate">{detail.text}</span></p>}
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
      <h1 className="break-words font-heading text-4xl font-bold lg:text-5xl"><KeepNames>{title}</KeepNames></h1>
      <p className="mx-auto mt-4 max-w-2xl break-words text-base leading-relaxed text-primary-foreground/85 md:text-lg"><KeepNames>{description}</KeepNames></p>
    </div>
  </section>
);

export const PostSkeletons = () => (
  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">{[1, 2, 3].map((item) => <div key={item} className="h-96 animate-pulse rounded-2xl bg-muted" />)}</div>
);
