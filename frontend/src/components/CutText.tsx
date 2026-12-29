import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { frenchSpaces } from '@/lib/typography';
import { cn } from '@/lib/utils';

const CLAMP = { 2: 'line-clamp-2', 3: 'line-clamp-3', 4: 'line-clamp-4' };

/**
 * What people wrote, held to a few lines on a card: the cards of a row stay the same, whatever the length.
 * `heading` counts in these lines, so a long title leaves less room to the text instead of making the card taller.
 * A click anywhere on the card opens the whole text. The card must be `relative`, and its own buttons `relative z-10`.
 */
export const CutText = ({ name, text, preview = text, lines, heading, className, always = false, subtitle, lead, top, children }: {
  /** Title of the window, and what a screen reader says for the card. */
  name: string;
  text: string;
  /** What the card shows, when it is not the beginning of the text. */
  preview?: string;
  lines: keyof typeof CLAMP;
  heading?: ReactNode;
  className?: string;
  /** Opens even when nothing is cut, because the window shows more than the text. */
  always?: boolean;
  subtitle?: string;
  lead?: ReactNode;
  top?: ReactNode;
  children?: ReactNode;
}) => {
  const box = useRef<HTMLDivElement>(null);
  const [cut, setCut] = useState(false);
  const [open, setOpen] = useState(false);

  // The number of words that fit depends on the screen: the page itself says whether some are hidden.
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const measure = () => setCut(element.scrollHeight > element.clientHeight + 2);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [preview, name]);

  return (
    <>
      <div className={cn('grid', className)}>
        <div ref={box} className={cn('col-start-1 row-start-1 min-w-0 break-words [overflow-wrap:anywhere]', CLAMP[lines])}>
          {heading}
          <p>{frenchSpaces(preview)}</p>
        </div>
        {cut && <span className="col-start-1 row-start-1 self-end justify-self-end bg-gradient-to-l from-card from-75% to-transparent pl-12 font-semibold text-congo-blue" aria-hidden="true">Lire la suite</span>}
      </div>
      {(cut || always) && (
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={`${cut ? 'Lire la suite' : 'Ouvrir'} : ${name}`}
          onClick={() => setOpen(true)}
          className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        />
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[85dvh] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden rounded-3xl p-0 sm:max-w-2xl sm:rounded-3xl">
          <div className="flex shrink-0 items-center gap-4 border-b border-border p-6 pr-14">
            {lead}
            <div className="min-w-0">
              <DialogTitle className="break-words font-heading text-xl leading-snug">{name}</DialogTitle>
              <DialogDescription className={cn('break-words', !subtitle && 'sr-only')}>{subtitle || 'Texte complet'}</DialogDescription>
            </div>
          </div>
          <div tabIndex={0} className="min-h-0 space-y-5 overflow-y-auto p-6 focus-visible:outline-none">
            {top}
            <p className="whitespace-pre-line break-words text-lg leading-relaxed text-foreground/90 [overflow-wrap:anywhere]">{frenchSpaces(text)}</p>
            {children}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
