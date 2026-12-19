import { Quote } from 'lucide-react';
import { getMediaUrl } from '@/api/api';
import type { Testimonial } from '@/api/community';
import { initials } from '@/components/marketplace/shared';

const TONES = ['from-congo-blue to-sky-500', 'from-congo-red to-orange-500', 'from-emerald-600 to-teal-400', 'from-amber-500 to-congo-yellow'];

export const TestimonialCard = ({ item, index }: { item: Testimonial; index: number }) => (
  <figure className="flex h-full flex-col rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)] sm:p-8">
    <Quote className="h-8 w-8 text-congo-yellow" aria-hidden="true" />
    <blockquote className="mt-4 flex-1 whitespace-pre-line text-lg leading-relaxed text-foreground/90">{item.quote}</blockquote>
    <figcaption className="mt-6 flex items-center gap-4">
      {item.photo
        ? <img src={getMediaUrl(item.photo)} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-congo-blue/20" />
        : <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${TONES[index % TONES.length]} font-heading text-lg font-bold text-white`} aria-hidden="true">{initials(item.name)}</span>}
      <span className="min-w-0">
        <span className="block font-heading font-bold">{item.name}</span>
        {item.role && <span className="block text-sm text-muted-foreground">{item.role}</span>}
      </span>
    </figcaption>
  </figure>
);
