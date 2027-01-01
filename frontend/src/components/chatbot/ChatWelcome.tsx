import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { NikaSign } from './ChatMarks';
import { dayNumber, useRotation } from './useRotation';

/** A few ideas picked at random, so that the first screen is not the same at each visit. */
const somethingNew = (ideas: string[], count: number) =>
  ideas.map((idea) => ({ idea, rank: Math.random() })).sort((a, b) => a.rank - b.rank).slice(0, count).map(({ idea }) => idea);

const greetingKey = () => {
  const hour = new Date().getHours();
  if (hour < 5 || hour >= 18) return 'chatbot.greeting_evening';
  return hour < 12 ? 'chatbot.greeting_morning' : 'chatbot.greeting_afternoon';
};

/** The stars beside a greeting, which takes turns with the sentence of the day. */
export const ChatWelcome = ({ firstName, onAsk }: { firstName: string; onAsk: (question: string) => void }) => {
  const { t } = useTranslation();
  const showsDay = useRotation(6000) % 2 === 1;
  const sentences = t('chatbot.daily', { returnObjects: true }) as string[];
  const [suggestions] = useState(() => [
    ...somethingNew(t('chatbot.suggestions', { returnObjects: true }) as string[], 3),
    ...somethingNew(t('chatbot.suggestions_life', { returnObjects: true }) as string[], 1),
  ]);
  const title = showsDay ? sentences[dayNumber() % sentences.length] : `${t(greetingKey())}${firstName && `, ${firstName}`}`;

  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col justify-center py-4">
      {/* The height is kept, so that the shortcuts do not move when the sentence changes. */}
      <div className="flex min-h-[6.5rem] items-center [@media(max-height:560px)]:min-h-0 justify-center gap-3.5">
        <motion.span layout="position" transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className="shrink-0"><NikaSign className="nika-arrive h-20 w-20 sm:h-24 sm:w-24" /></motion.span>
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={title}
            role="heading"
            aria-level={2}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className={cn('min-w-0 break-words font-heading leading-tight tracking-tight', showsDay ? 'text-[1.45rem] sm:text-[1.6rem]' : 'text-[1.9rem] sm:text-[2.2rem]')}
          >
            {title}
          </motion.p>
        </AnimatePresence>
      </div>
      <motion.ul initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }} className="mt-5 flex flex-wrap justify-center gap-2">
        {suggestions.map((suggestion) => (
          <li key={suggestion}><button type="button" onClick={() => onAsk(suggestion)} className="min-h-11 rounded-xl border border-[var(--n-line)] bg-[var(--n-panel)] px-3.5 py-2 text-left text-sm text-[var(--n-text)] transition-colors hover:border-[var(--n-brand)] hover:bg-[var(--n-hover)]">{suggestion}</button></li>
        ))}
      </motion.ul>
    </div>
  );
};
