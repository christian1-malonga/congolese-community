import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import nika from '@/assets/nika.webp';

/** Nika's sign: his picture. He hops while he is thinking. */
export const NikaSign = ({ className, thinking }: { className?: string; thinking?: boolean }) => (
  <img src={nika} alt="" width={320} height={320} draggable={false} className={cn('nika-sign shrink-0 select-none object-contain', thinking && 'is-thinking', className)} />
);

/** A fine feather pen. `writing` makes it draw its line again and again. */
export const Quill = ({ className, writing }: { className?: string; writing?: boolean }) => (
  <svg viewBox="0 0 40 32" fill="none" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" className={cn('nika-quill shrink-0', writing && 'is-writing', className)}>
    <path className="nika-ink stroke-[var(--n-brand)]" pathLength="1" d="M3 28c3-3 5-3 6 0s3 3 6 0 5-3 6 0 3 2 5 0" />
    <g className="nika-pen stroke-[var(--n-brand)]">
      <path d="M8 21C9.500 11 16.500 4 28 2.500c-.5 8-7 15.500-18 17.500" />
      <path d="M4.500 27C8 18.500 13.500 12 20.500 8" />
    </g>
  </svg>
);

/** What Nika is doing between a question and its answer. */
export const ThinkingLine = ({ reading }: { reading: boolean }) => {
  const { t } = useTranslation();
  const words = t(reading ? 'chatbot.thinking_file' : 'chatbot.thinking', { returnObjects: true }) as string[];
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setSeconds((current) => current + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const step = Math.floor(seconds / 3) % words.length;
  return (
    <div className="flex items-center gap-3 py-1">
      <NikaSign thinking className="h-12 w-12" />
      <span key={step} className="nika-shimmer text-[15px]">{words[step]}</span>
      {seconds > 2 && <span className="text-xs tabular-nums text-[var(--n-faint)]">{seconds} s</span>}
    </div>
  );
};
