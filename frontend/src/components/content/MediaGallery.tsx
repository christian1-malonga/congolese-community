import { useCallback, useEffect, useRef } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useTranslation } from 'react-i18next';
import { HiChevronLeft, HiChevronRight, HiPlay, HiX } from 'react-icons/hi';
import { getMediaUrl, type PageMedia } from '@/api/api';
import { cn } from '@/lib/utils';

const TILES = 5;

/** Wall of photos: one large tile and four small ones, the rest opens in the viewer. */
export const MediaWall = ({ items, title, onOpen }: { items: PageMedia[]; title: string; onOpen: (index: number) => void }) => {
  const { t } = useTranslation();
  // One video alone is played in the page itself.
  if (items.length === 1 && items[0].type === 'video') {
    return <video controls playsInline preload="none" poster={items[0].poster_url ? getMediaUrl(items[0].poster_url) : undefined} src={getMediaUrl(items[0].url)} aria-label={title} className="mx-auto block max-h-[75vh] max-w-full rounded-2xl bg-black" />;
  }
  const mosaic = items.length >= TILES;
  const shown = mosaic ? items.slice(0, TILES) : items;
  const more = items.length - shown.length;
  const columns = mosaic ? 'grid-cols-2 sm:grid-cols-4' : items.length === 1 ? 'mx-auto max-w-md' : items.length === 3 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2';
  return (
    <div className={cn('grid gap-2 sm:gap-3', columns)}>
      {shown.map((item, index) => {
        const last = more > 0 && index === shown.length - 1;
        const source = item.type === 'video' ? item.poster_url : item.url;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onOpen(index)}
            aria-label={last ? t('content_detail.see_all_media', { count: items.length }) : `${item.type === 'video' ? t('content_detail.play_video') : t('content_detail.open_photo')} ${index + 1}`}
            className={cn('group relative overflow-hidden rounded-xl bg-hero focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue focus-visible:ring-offset-2', mosaic ? 'aspect-square' : 'aspect-[4/5]', mosaic && index === 0 && 'col-span-2 sm:row-span-2')}
          >
            {source && <img src={getMediaUrl(source)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />}
            {last
              ? <span className="absolute inset-0 flex items-center justify-center bg-black/60 font-heading text-3xl font-bold text-white">+{more + 1}</span>
              : item.type === 'video' && <span className="absolute inset-0 flex items-center justify-center"><span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-primary shadow-lg transition-transform group-hover:scale-110"><HiPlay className="ml-0.5 h-8 w-8" /></span></span>}
          </button>
        );
      })}
    </div>
  );
};

interface ViewerProps {
  items: PageMedia[];
  title: string;
  index: number | null;
  onChange: (index: number | null) => void;
}

/** Full-screen viewer, with the arrows, the keyboard or a swipe of the finger. */
export const MediaViewer = ({ items, title, index, onChange }: ViewerProps) => {
  const { t } = useTranslation();
  const touchStart = useRef<number | null>(null);
  const count = items.length;
  const move = useCallback((step: number) => {
    if (index !== null && count > 1) onChange((index + step + count) % count);
  }, [count, index, onChange]);

  useEffect(() => {
    if (index === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLVideoElement) return;
      if (event.key === 'ArrowRight') move(1);
      if (event.key === 'ArrowLeft') move(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, move]);

  const item = index === null ? null : items[index];
  const round = 'flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';
  return (
    <Dialog.Root open={item !== null} onOpenChange={(open) => { if (!open) onChange(null); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[1100] bg-black/95" />
        <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-[1101] flex flex-col outline-none">
          <header className="flex shrink-0 items-center justify-between gap-4 px-4 py-3 text-white sm:px-6">
            <Dialog.Title className="min-w-0 truncate font-heading text-base font-semibold text-white">{title}</Dialog.Title>
            <div className="flex shrink-0 items-center gap-4">
              {count > 1 && index !== null && <span className="text-sm tabular-nums text-white/75">{index + 1} / {count}</span>}
              <Dialog.Close aria-label={t('content_detail.close')} className={round}><HiX className="h-6 w-6" /></Dialog.Close>
            </div>
          </header>
          <div
            className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-4 sm:px-20"
            onClick={(event) => { if (event.target === event.currentTarget) onChange(null); }}
            onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }}
            onTouchEnd={(event) => {
              const distance = touchStart.current === null ? 0 : event.changedTouches[0].clientX - touchStart.current;
              touchStart.current = null;
              if (Math.abs(distance) > 60 && item?.type === 'image') move(distance < 0 ? 1 : -1);
            }}
          >
            {item?.type === 'video'
              ? <video key={item.id} controls autoPlay playsInline poster={item.poster_url ? getMediaUrl(item.poster_url) : undefined} src={getMediaUrl(item.url)} className="max-h-full max-w-full rounded-lg" />
              : item && <img key={item.id} src={getMediaUrl(item.url)} alt={title} className="max-h-full max-w-full rounded-lg object-contain" />}
            {count > 1 && (
              <>
                <button type="button" onClick={() => move(-1)} aria-label={t('content_detail.previous')} className={cn(round, 'absolute left-3 top-1/2 -translate-y-1/2 bg-black/50 sm:left-5')}><HiChevronLeft className="h-7 w-7" /></button>
                <button type="button" onClick={() => move(1)} aria-label={t('content_detail.next')} className={cn(round, 'absolute right-3 top-1/2 -translate-y-1/2 bg-black/50 sm:right-5')}><HiChevronRight className="h-7 w-7" /></button>
              </>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
