import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

/** The three stars of the round button, drawn apart so that each can move. */
const STARS = [
  'M7.657 6.247c.11-.33.576-.33.686 0l.645 1.937a2.89 2.89 0 0 0 1.829 1.828l1.936.645c.33.11.33.576 0 .686l-1.937.645a2.89 2.89 0 0 0-1.828 1.829l-.645 1.936a.361.361 0 0 1-.686 0l-.645-1.937a2.89 2.89 0 0 0-1.828-1.828l-1.937-.645a.361.361 0 0 1 0-.686l1.937-.645a2.89 2.89 0 0 0 1.828-1.828z',
  'M3.794 1.148a.217.217 0 0 1 .412 0l.387 1.162c.173.518.579.924 1.097 1.097l1.162.387a.217.217 0 0 1 0 .412l-1.162.387A1.73 1.73 0 0 0 4.593 5.69l-.387 1.162a.217.217 0 0 1-.412 0L3.407 5.69A1.73 1.73 0 0 0 2.31 4.593l-1.162-.387a.217.217 0 0 1 0-.412l1.162-.387A1.73 1.73 0 0 0 3.407 2.31z',
  'M10.863.099a.145.145 0 0 1 .274 0l.258.774c.115.346.386.617.732.732l.774.258a.145.145 0 0 1 0 .274l-.774.258a1.16 1.16 0 0 0-.732.732l-.258.774a.145.145 0 0 1-.274 0l-.258-.774a1.16 1.16 0 0 0-.732-.732L9.1 2.137a.145.145 0 0 1 0-.274l.774-.258c.346-.115.617-.386.732-.732z',
];

/** Nika's sign: the orange stars. They turn one after the other while she is thinking. */
export const Stars = ({ className, thinking }: { className?: string; thinking?: boolean }) => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className={cn('nika-stars shrink-0 text-[var(--n-brand)]', thinking && 'is-thinking', className)}>
    {STARS.map((star) => <path key={star} d={star} />)}
  </svg>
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
      <Stars thinking className="h-6 w-6" />
      <span key={step} className="nika-shimmer text-[15px]">{words[step]}</span>
      {seconds > 2 && <span className="text-xs tabular-nums text-[var(--n-faint)]">{seconds} s</span>}
    </div>
  );
};
