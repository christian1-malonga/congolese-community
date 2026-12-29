import { useEffect, useRef, useState, type RefObject } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ArrowUp, CornerDownLeft, FileText, LoaderCircle, Mic, Plus, Square, X } from 'lucide-react';
import type { ChatDocument } from '@/api/api';
import { cn } from '@/lib/utils';
import { Quill } from './ChatMarks';
import { useDictation } from './useDictation';
import { dayNumber, useRotation } from './useRotation';

interface ChatComposerProps {
  field: RefObject<HTMLTextAreaElement>;
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  busy: boolean;
  started: boolean;
  file: { name: string; document: ChatDocument | null } | null;
  onPickFile: (file: File) => void;
  onRemoveFile: () => void;
  error: string;
  onError: (message: string) => void;
  maxLength: number;
}

const tool = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--n-brand)]';

/** The writing bar: files on the left, voice and sending on the right. */
export const ChatComposer = ({ field, value, onChange, onSend, onStop, busy, started, file, onPickFile, onRemoveFile, error, onError, maxLength }: ChatComposerProps) => {
  const { t, i18n } = useTranslation();
  const picker = useRef<HTMLInputElement>(null);
  const [moving, setMoving] = useState(false);
  const dictation = useDictation(i18n.language.startsWith('en') ? 'en-US' : 'fr-FR', (text) => onChange(text.slice(0, maxLength)), () => onError(t('chatbot.voice_error')));
  const reading = Boolean(file && !file.document);
  const hints = t(started ? 'chatbot.hints_reply' : 'chatbot.hints', { returnObjects: true }) as string[];
  // Another first sentence each day, then the next one every few seconds while the bar is empty.
  const turn = useRotation(4500, !value);
  const hint = dictation.listening ? t('chatbot.voice_listening') : hints[(dayNumber() + turn) % hints.length];
  const ready = Boolean(value.trim() || file?.document) && !reading;

  useEffect(() => {
    const area = field.current;
    if (!area) return;
    area.style.height = 'auto';
    area.style.height = `${Math.min(area.scrollHeight, 160)}px`;
  }, [value, field]);

  // The feather moves while letters arrive, then rests.
  useEffect(() => {
    if (!value) return undefined;
    setMoving(true);
    const timer = window.setTimeout(() => setMoving(false), 700);
    return () => window.clearTimeout(timer);
  }, [value]);

  const send = () => {
    if (!ready || busy) return;
    dictation.stop();
    onSend();
  };

  return (
    <form
      onSubmit={(event) => { event.preventDefault(); send(); }}
      className="relative rounded-2xl border border-[var(--n-line)] bg-[var(--n-panel)] shadow-[var(--n-shadow)] transition-colors focus-within:border-[var(--n-line-strong)]"
    >
      {file && (
        <div className="px-3 pt-3">
          <span className="inline-flex max-w-full items-center gap-2.5 rounded-xl border border-[var(--n-line)] bg-[var(--n-bg)] py-1.5 pl-2.5 pr-1 text-sm">
            {reading ? <LoaderCircle className="h-5 w-5 shrink-0 animate-spin text-[var(--n-brand)]" /> : <FileText className="h-5 w-5 shrink-0 text-[var(--n-brand)]" />}
            <span className="min-w-0">
              <span className="block truncate font-medium">{file.name}</span>
              <span className="block text-xs text-[var(--n-muted)]">{t(reading ? 'chatbot.file_reading' : file.document?.truncated ? 'chatbot.file_cut' : 'chatbot.file_ready')}</span>
            </span>
            <button type="button" onClick={onRemoveFile} aria-label={t('chatbot.file_remove')} className={cn(tool, 'text-[var(--n-muted)] hover:bg-[var(--n-hover)]')}><X className="h-4 w-4" /></button>
          </span>
        </div>
      )}
      {error && <p role="alert" className="px-4 pt-3 text-sm">{error}</p>}

      <div className="relative">
        <textarea
          ref={field}
          value={value}
          rows={1}
          maxLength={maxLength}
          aria-label={t('chatbot.placeholder')}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              send();
            }
          }}
          className="nika-field block max-h-[min(10rem,var(--n-field-max,10rem))] min-h-[3.25rem] w-full resize-none border-0 bg-transparent px-4 pb-1 pt-4 text-base leading-6 text-[var(--n-text)] outline-none sm:text-[15px]"
        />
        {!value && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-4 top-4 h-6 overflow-hidden text-base leading-6 text-[var(--n-faint)] sm:text-[15px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={hint} className="block truncate" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.25 }}>{hint}</motion.span>
            </AnimatePresence>
          </span>
        )}
      </div>

      <div className="flex items-center gap-1 px-2 pb-2">
        <input ref={picker} type="file" accept="image/*,.pdf,.docx,.txt,.md,.csv" className="hidden" tabIndex={-1} onChange={(event) => { const picked = event.target.files?.[0]; event.target.value = ''; if (picked) onPickFile(picked); }} />
        <button type="button" onClick={() => picker.current?.click()} disabled={busy} aria-label={t('chatbot.file_add')} title={t('chatbot.file_add')} className={cn(tool, 'text-[var(--n-muted)] hover:bg-[var(--n-hover)] hover:text-[var(--n-text)] disabled:opacity-40')}><Plus className="h-5 w-5" /></button>

        <span className="flex min-w-0 flex-1 items-center pl-1" aria-hidden="true">
          {dictation.listening
            ? <span className="nika-voice">{[0, 1, 2, 3, 4].map((bar) => <i key={bar} style={{ animationDelay: `${bar * -0.17}s` }} />)}</span>
            : <Quill writing={moving} className={cn('h-5 w-6 transition-all duration-300', value ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0')} />}
        </span>

        {dictation.supported && !busy && (
          <button type="button" onClick={() => { onError(''); if (dictation.listening) dictation.stop(); else dictation.start(value); }} aria-label={t(dictation.listening ? 'chatbot.voice_stop' : 'chatbot.voice_start')} title={t(dictation.listening ? 'chatbot.voice_stop' : 'chatbot.voice_start')} aria-pressed={dictation.listening} className={cn(tool, dictation.listening ? 'bg-[var(--n-send)] text-[var(--n-on-send)]' : 'text-[var(--n-muted)] hover:bg-[var(--n-hover)] hover:text-[var(--n-text)]')}>{dictation.listening ? <Square className="h-3.5 w-3.5 fill-current" /> : <Mic className="h-[18px] w-[18px]" />}</button>
        )}
        {busy ? (
          <button type="button" onClick={onStop} aria-label={t('chatbot.stop')} title={t('chatbot.stop')} className={cn(tool, 'bg-[var(--n-text)] text-[var(--n-bg)]')}><Square className="h-3.5 w-3.5 fill-current" /></button>
        ) : (
          <button type="submit" disabled={!ready} aria-label={t('chatbot.send')} title={t('chatbot.send')} className={cn(tool, 'relative overflow-hidden active:scale-95', ready ? 'bg-[var(--n-send)] text-[var(--n-on-send)] hover:brightness-105' : 'bg-[var(--n-hover)] text-[var(--n-faint)]')}>
            {/* The arrow drops out, and comes back as the « Enter » arrow that turns to the left. */}
            <AnimatePresence initial={false}>
              {ready ? (
                <motion.span key="enter" className="absolute" initial={{ y: -24, x: 5, opacity: 0 }} animate={{ y: [-24, 0, 0], x: [5, 5, 0], opacity: [0, 1, 1] }} exit={{ y: -24, opacity: 0 }} transition={{ duration: 0.36, ease: 'easeOut' }}><CornerDownLeft className="h-[18px] w-[18px]" strokeWidth={2.4} /></motion.span>
              ) : (
                <motion.span key="up" className="absolute" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }} transition={{ duration: 0.2 }}><ArrowUp className="h-5 w-5" /></motion.span>
              )}
            </AnimatePresence>
          </button>
        )}
      </div>
    </form>
  );
};
