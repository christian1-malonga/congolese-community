import { Children, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export const ShowMore = ({ left, onMore, light, className }: { left: number; onMore: () => void; light?: boolean; className?: string }) => left > 0 && (
  <div className={cn('mt-10 text-center', className)}>
    <button
      type="button"
      onClick={onMore}
      className={cn(
        'inline-flex min-h-12 items-center gap-2 rounded-full border px-6 text-base font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue focus-visible:ring-offset-2',
        light ? 'border-white/40 bg-white/10 text-white hover:bg-white/20' : 'border-congo-blue bg-card text-congo-blue hover:bg-congo-blue hover:text-white',
      )}
    >
      Voir plus <span className="font-semibold opacity-70">{`(${left})`}</span>
      <ChevronDown className="h-5 w-5" aria-hidden="true" />
    </button>
  </div>
);

/** A grid of cards: three on a phone and `first` on larger screens, then all of them on demand. */
export const MoreGrid = ({ className, first, light, children }: { className: string; first: number; light?: boolean; children: ReactNode }) => {
  const [open, setOpen] = useState(false);
  const cards = Children.toArray(children);
  const phone = cards.length > 4 ? 3 : cards.length;
  return (
    <>
      <div className={className}>
        {cards.map((card, index) => (
          <div key={index} className={cn('grid', !open && index >= phone && 'max-sm:hidden', !open && index >= first && 'sm:hidden')}>{card}</div>
        ))}
      </div>
      {!open && (
        <>
          <ShowMore light={light} left={cards.length - phone} onMore={() => setOpen(true)} className="mt-6 sm:hidden" />
          <ShowMore light={light} left={cards.length - first} onMore={() => setOpen(true)} className="mt-8 max-sm:hidden" />
        </>
      )}
    </>
  );
};
