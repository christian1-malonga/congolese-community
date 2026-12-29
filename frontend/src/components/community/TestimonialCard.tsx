import { Quote } from 'lucide-react';
import { getMediaUrl } from '@/api/api';
import type { Testimonial } from '@/api/community';
import { CutText } from '@/components/CutText';
import { initials } from '@/components/marketplace/shared';

const TONES = ['from-congo-blue to-sky-500', 'from-congo-red to-orange-500', 'from-emerald-600 to-teal-400', 'from-amber-500 to-congo-yellow'];

/** Three lines of a testimonial with the name right below, so that long and short ones look the same. */
export const TestimonialCard = ({ item, index }: { item: Testimonial; index: number }) => {
  const portrait = item.photo
    ? <img src={getMediaUrl(item.photo)} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-congo-blue/20" />
    : <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${TONES[index % TONES.length]} font-heading text-lg font-bold text-white`} aria-hidden="true">{initials(item.name)}</span>;
  return (
    <figure className="relative flex min-w-0 flex-col rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-xl)] sm:p-8">
      <Quote className="h-8 w-8 text-congo-yellow" aria-hidden="true" />
      <blockquote className="mt-4"><CutText lines={3} name={item.name} text={item.quote} subtitle={item.role} lead={portrait} className="text-lg leading-relaxed text-foreground/90" /></blockquote>
      <figcaption className="mt-auto flex items-center gap-4 pt-6">
        {portrait}
        <span className="min-w-0">
          <span className="block truncate font-heading font-bold">{item.name}</span>
          {item.role && <span className="block truncate text-sm text-muted-foreground">{item.role}</span>}
        </span>
      </figcaption>
    </figure>
  );
};
