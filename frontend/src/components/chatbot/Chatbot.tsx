import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { BsStars } from 'react-icons/bs';
import { isAxiosError } from 'axios';
import { Check, Copy, FileText, Info, Maximize2, Minimize2, Moon, RotateCcw, SquarePen, Sun, X } from 'lucide-react';
import ReactMarkdown, { defaultUrlTransform } from 'react-markdown';
import { Link } from 'react-router-dom';
import { askChatbot, fetchCurrentUser, prepareChatbot, readChatDocument, type ChatDocument } from '@/api/api';
import { cn } from '@/lib/utils';
import { ChatComposer } from './ChatComposer';
import { NikaSign, Quill, ThinkingLine } from './ChatMarks';
import { ChatWelcome } from './ChatWelcome';
import { linkify } from './linkify';
import { shrinkPhoto } from './shrinkPhoto';
import { useClearOfButtons } from './useClearOfButtons';
import { useKeyboardFrame } from './useKeyboardFrame';

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  document?: ChatDocument;
  failed?: boolean;
}

const MAX_LENGTH = 2000;
const NOTICE_KEY = 'nika-notice-read';
const THEME_KEY = 'nika-theme';
// Pixels left above the keyboard of a phone held sideways: only the writing bar fits.
const SHORT_FRAME = 220;

/** The start of an answer, without the raw code of a link or of bold words that are only half there. */
const beingWritten = (text: string, length: number) => {
  const start = text.slice(0, length).replace(/\[[^\]]*(\]\(?[^)]*)?$/, '').replace(/\*+$/, '');
  return start.split('**').length % 2 ? start : `${start.trimEnd()}**`;
};

const iconButton = 'flex h-11 w-11 items-center justify-center rounded-lg text-[var(--n-muted)] transition-colors hover:bg-[var(--n-hover)] hover:text-[var(--n-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--n-brand)]';

// Private browsing can refuse storage: the choice then lasts until the page is closed.
const recall = (key: string) => { try { return window.localStorage.getItem(key); } catch { return null; } };
const remember = (key: string, value: string) => { try { window.localStorage.setItem(key, value); } catch { /* See above. */ } };

const firstTheme = () => recall(THEME_KEY) === 'dark' || (recall(THEME_KEY) === null && window.matchMedia('(prefers-color-scheme: dark)').matches);

export function Chatbot() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [wide, setWide] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [phase, setPhase] = useState<'idle' | 'thinking' | 'writing'>('idle');
  const [shown, setShown] = useState(0);
  const [copied, setCopied] = useState<number | null>(null);
  const [noticeRead, setNoticeRead] = useState(() => recall(NOTICE_KEY) === '1');
  const [dark, setDark] = useState(firstTheme);
  const [file, setFile] = useState<{ name: string; document: ChatDocument | null } | null>(null);
  const [fileError, setFileError] = useState('');
  const reading = useRef<AbortController | null>(null);
  const request = useRef<AbortController | null>(null);
  const nextId = useRef(1);
  const list = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const field = useRef<HTMLTextAreaElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);

  const last = messages[messages.length - 1];
  const busy = phase !== 'idle';
  const keyboard = useKeyboardFrame(isOpen);
  const cramped = keyboard !== null && keyboard.height < SHORT_FRAME;
  const covering = useClearOfButtons(launcher, !isOpen);

  useEffect(() => {
    if (!isOpen) return;
    void prepareChatbot();
    fetchCurrentUser().then(({ user }) => setFirstName(user?.census_record?.first_name ?? '')).catch(() => setFirstName(''));
    // On a phone, focusing would open the keyboard over the greeting.
    if (window.matchMedia('(hover: hover) and (min-width: 640px)').matches) field.current?.focus();
  }, [isOpen]);

  useEffect(() => () => { request.current?.abort(); reading.current?.abort(); }, []);

  // The answer appears little by little, at a pace that never makes a long one slow.
  useEffect(() => {
    if (phase !== 'writing' || !last) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || shown >= last.text.length) {
      setPhase('idle');
      return undefined;
    }
    const step = Math.max(2, Math.ceil(last.text.length / 110));
    const timer = window.setTimeout(() => setShown((count) => count + step), 28);
    return () => window.clearTimeout(timer);
  }, [phase, shown, last]);

  useEffect(() => {
    const box = list.current;
    if (box && messages.length && follow.current) box.scrollTop = box.scrollHeight;
  }, [messages, phase, shown, isOpen]);

  const removeFile = () => {
    reading.current?.abort();
    setFile(null);
    setFileError('');
  };

  const pickFile = async (picked: File) => {
    reading.current?.abort();
    const controller = new AbortController();
    reading.current = controller;
    setFileError('');
    setFile({ name: picked.name, document: null });
    try {
      const document = await readChatDocument(await shrinkPhoto(picked), controller.signal);
      if (!controller.signal.aborted) setFile({ name: picked.name, document });
      field.current?.focus();
    } catch (error) {
      if (controller.signal.aborted) return;
      console.error(error);
      const answer = isAxiosError<{ error?: string }>(error) ? error.response : undefined;
      setFile(null);
      setFileError((answer?.status === 400 && answer.data.error) || t(answer?.status === 429 ? 'chatbot.error_busy' : 'chatbot.file_error'));
    }
  };

  const ask = async (text: string, previous: ChatMessage[], document?: ChatDocument) => {
    const question = text.trim() || (document ? t('chatbot.default_question') : '');
    if (!question || busy) return;
    const controller = new AbortController();
    request.current = controller;
    follow.current = true;
    setMessages([...previous, { id: nextId.current++, role: 'user', text: question, document }]);
    setInput('');
    removeFile();
    setPhase('thinking');
    const answer = (reply: string, failed = false) => {
      setMessages((current) => [...current, { id: nextId.current++, role: 'assistant', text: reply, failed }]);
      setShown(0);
      setPhase('writing');
    };
    try {
      const history = previous.filter((message) => !message.failed).slice(-12).map(({ role, text: content, document: joined }) => ({ role, content, document: joined }));
      const reply = await askChatbot({ message: question, document, history }, controller.signal);
      if (!controller.signal.aborted) answer(reply || t('chatbot.error_response'), !reply);
    } catch (error) {
      if (controller.signal.aborted) return;
      console.error('Chatbot error:', error);
      const status = isAxiosError(error) ? error.response?.status : undefined;
      answer(t(status === 429 ? 'chatbot.error_busy' : status ? 'chatbot.error_response' : 'chatbot.error_connection'), true);
    }
  };

  const stop = () => {
    if (phase === 'thinking') request.current?.abort();
    // Keep only what was already on screen, so a later answer does not refer to hidden text.
    else setMessages((current) => current.map((message, index) => index === current.length - 1 ? { ...message, text: message.text.slice(0, shown) || '…' } : message));
    setPhase('idle');
  };

  const restart = () => {
    request.current?.abort();
    setMessages([]);
    setInput('');
    removeFile();
    setPhase('idle');
    field.current?.focus();
  };

  const retry = () => {
    const index = messages.map(({ role }) => role).lastIndexOf('user');
    if (index >= 0) void ask(messages[index].text, messages.slice(0, index), messages[index].document);
  };

  const copy = async (message: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopied(message.id);
      window.setTimeout(() => setCopied(null), 1600);
    } catch (error) {
      console.error(error);
    }
  };

  const close = () => {
    setIsOpen(false);
    window.setTimeout(() => launcher.current?.focus(), 0);
  };

  const readTheNotice = () => {
    setNoticeRead(true);
    remember(NOTICE_KEY, '1');
  };

  const changeTheme = () => {
    setDark(!dark);
    remember(THEME_KEY, dark ? 'light' : 'dark');
  };

  return (
    <MotionConfig reducedMotion="user">
      <motion.button
        ref={launcher}
        type="button"
        onClick={() => (isOpen ? close() : setIsOpen(true))}
        aria-label={t(isOpen ? 'chatbot.close' : 'chatbot.open')}
        aria-expanded={isOpen}
        animate={{ rotate: isOpen ? 360 : 0 }}
        transition={{ duration: 0.5, ease: 'easeInOut' }}
        className={cn('fixed bottom-4 right-4 z-[1000] flex [body[data-scroll-locked]_&]:z-40 h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-congo-yellow to-congo-red shadow-lg transition-shadow hover:shadow-xl sm:bottom-6 sm:right-6', isOpen && 'hidden sm:flex [@media(max-height:560px)]:!hidden', isOpen && (wide || keyboard) && 'sm:hidden', covering && 'pointer-events-none invisible opacity-0')}
      >
        <BsStars className="h-7 w-7 text-white" />
      </motion.button>

      <AnimatePresence>
        {isOpen && !wide && (
          // On a phone the page stays visible above the chat; a tap on it closes the chat.
          <motion.div
            key="nika-backdrop"
            aria-hidden="true"
            onClick={close}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="nika-backdrop fixed inset-0 z-[998] bg-black/40 sm:hidden"
          />
        )}
        {isOpen && (
          <motion.section
            key="nika-panel"
            role="dialog"
            translate="no" // Nika already answers in the language of the person, and his answers are written little by little.
            data-theme={dark ? 'dark' : 'light'}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); const dropped = event.dataTransfer.files[0]; if (dropped && !busy) void pickFile(dropped); }}
            aria-label={t('chatbot.name')}
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98, transition: { duration: 0.15 } }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onKeyDown={(event) => event.key === 'Escape' && close()}
            style={keyboard ? { top: keyboard.top, height: keyboard.height, bottom: 'auto' } : undefined}
            className={cn(
              'nika fixed z-[999] flex flex-col overflow-hidden bg-[var(--n-bg)] pb-[env(safe-area-inset-bottom)] text-[var(--n-text)] sm:h-auto sm:rounded-2xl sm:border sm:border-[var(--n-line)] sm:shadow-[0_24px_70px_rgba(40,32,15,0.25)]',
              wide
                ? 'inset-0 h-[100dvh] sm:inset-6 lg:inset-x-[max(1.5rem,calc(50vw-30rem))]'
                // Phone: a sheet over the lower part of the screen. Computer: a window above the button.
                : 'inset-x-0 bottom-0 h-[min(85dvh,44rem)] rounded-t-3xl border-t border-[var(--n-line)] shadow-[0_-12px_40px_rgba(0,0,0,0.25)] sm:inset-auto sm:bottom-28 sm:right-6 sm:h-[min(680px,calc(100dvh-8.5rem))] sm:w-[min(440px,calc(100vw-3rem))]',
              // A phone held sideways is not high enough for a window: the chat takes the whole screen.
              // With a keyboard, the size measured above must win, or the writing bar stays behind the keys.
              keyboard ? '!rounded-none' : '[@media(max-height:560px)]:!inset-0 [@media(max-height:560px)]:!h-[100dvh] [@media(max-height:560px)]:!rounded-none',
              '[@media(max-height:560px)]:!inset-x-0 [@media(max-height:560px)]:!w-auto',
            )}
          >
            {!wide && !cramped && <span className="mx-auto mt-2 h-1.5 w-12 shrink-0 rounded-full bg-[var(--n-line)] sm:hidden [@media(max-height:560px)]:hidden" aria-hidden="true" />}
            <header className={cn('flex h-16 shrink-0 [@media(max-height:560px)]:h-12 items-center justify-between gap-2 pl-4 pr-2 sm:pl-5', cramped && 'hidden')}>
              <div className="flex min-w-0 items-center gap-2.5">
                <NikaSign className="h-12 w-12" />
                <span className="truncate font-heading text-xl">{t('chatbot.name')}</span>
              </div>
              <div className="flex shrink-0 items-center">
                {messages.length > 0 && <button type="button" onClick={restart} aria-label={t('chatbot.new_chat')} title={t('chatbot.new_chat')} className={iconButton}><SquarePen className="h-[18px] w-[18px]" /></button>}
                <button type="button" onClick={changeTheme} aria-label={t(dark ? 'chatbot.theme_light' : 'chatbot.theme_dark')} title={t(dark ? 'chatbot.theme_light' : 'chatbot.theme_dark')} className={iconButton}>{dark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}</button>
                <button type="button" onClick={() => setWide((current) => !current)} aria-label={t(wide ? 'chatbot.reduce' : 'chatbot.enlarge')} title={t(wide ? 'chatbot.reduce' : 'chatbot.enlarge')} className={iconButton}>{wide ? <Minimize2 className="h-[18px] w-[18px]" /> : <Maximize2 className="h-[18px] w-[18px]" />}</button>
                <button type="button" onClick={close} aria-label={t('chatbot.close')} title={t('chatbot.close')} className={iconButton}><X className="h-5 w-5" /></button>
              </div>
            </header>

            <div
              ref={list}
              onScroll={({ currentTarget: box }) => { follow.current = box.scrollHeight - box.scrollTop - box.clientHeight < 60; }}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-5"
            >
              {messages.length === 0 ? (
                <ChatWelcome firstName={firstName} onAsk={(question) => void ask(question, [])} />
              ) : (
                <ol className="mx-auto max-w-2xl space-y-6 pb-6 pt-2">
                  {messages.map((message, index) => {
                    const isLast = index === messages.length - 1;
                    const writing = isLast && phase === 'writing';
                    if (message.role === 'user') {
                      return <motion.li key={message.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-end gap-1.5">{message.document && <span className="inline-flex max-w-[85%] items-center gap-2 rounded-xl border border-[var(--n-line)] bg-[var(--n-panel)] px-3 py-2 text-sm"><FileText className="h-4 w-4 shrink-0 text-[var(--n-brand)]" /><span className="truncate">{message.document.name}</span></span>}<p className="max-w-[85%] whitespace-pre-wrap rounded-2xl bg-[var(--n-bubble)] px-4 py-2.5 text-[15px] leading-relaxed [overflow-wrap:anywhere]">{message.text}</p></motion.li>;
                    }
                    return (
                      <li key={message.id}>
                        <div className="nika-answer text-[16px] leading-[1.7] [overflow-wrap:anywhere]">
                          <ReactMarkdown urlTransform={(url) => (url.startsWith('tel:') ? url : defaultUrlTransform(url))} components={{
                            a: ({ href = '', children }) => href.startsWith('/') && !href.startsWith('//')
                              ? <Link to={href} onClick={() => !window.matchMedia('(min-width: 640px)').matches && setIsOpen(false)}>{children}</Link>
                              : <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>,
                          }}>{linkify(writing ? beingWritten(message.text, shown) : message.text)}</ReactMarkdown>
                        </div>
                        {writing ? (
                          <div className="mt-3 flex items-center gap-2 text-sm text-[var(--n-muted)]"><Quill writing className="h-6 w-8" />{t('chatbot.typing')}</div>
                        ) : (
                          <div className="-ml-2 mt-1 flex items-center">
                            {!message.failed && <button type="button" onClick={() => copy(message)} aria-label={t(copied === message.id ? 'chatbot.copied' : 'chatbot.copy')} title={t('chatbot.copy')} className={iconButton}>{copied === message.id ? <Check className="h-4 w-4 text-[var(--n-brand)]" /> : <Copy className="h-4 w-4" />}</button>}
                            {isLast && <button type="button" onClick={retry} aria-label={t('chatbot.retry')} title={t('chatbot.retry')} className={iconButton}><RotateCcw className="h-4 w-4" /></button>}
                          </div>
                        )}
                      </li>
                    );
                  })}
                  {phase === 'thinking' && <li><ThinkingLine reading={Boolean(last?.document)} /></li>}
                  {phase === 'idle' && last?.role === 'assistant' && <li><NikaSign className="h-12 w-12" /></li>}
                </ol>
              )}
            </div>

            <footer
              // A long text scrolls inside its field instead of pushing the send button behind the keyboard.
              style={keyboard ? { '--n-field-max': `${Math.max(52, keyboard.height - (cramped ? 76 : 144))}px` } as CSSProperties : undefined}
              className={cn('mx-auto w-full max-w-[43rem] shrink-0 px-3 pb-3 sm:px-4 [@media(max-height:560px)]:pb-2', cramped && 'min-h-0 shrink overflow-y-auto pt-2')}
            >
              {!noticeRead && messages.length === 0 && !keyboard && (
                <div className="mx-2 flex items-start gap-2.5 rounded-t-2xl border border-b-0 border-[var(--n-line)] bg-[var(--n-notice)] py-2.5 pl-3.5 pr-1.5 text-[13px] leading-snug text-[var(--n-muted)]">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--n-brand)]" />
                  <p className="min-w-0 flex-1 py-px">{t('chatbot.notice')}</p>
                  <button type="button" onClick={readTheNotice} aria-label={t('chatbot.notice_close')} className="-my-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-[var(--n-hover)]"><X className="h-4 w-4" /></button>
                </div>
              )}
              <ChatComposer field={field} value={input} onChange={setInput} onSend={() => void ask(input, messages, file?.document ?? undefined)} onStop={stop} busy={busy} started={messages.length > 0} file={file} onPickFile={(picked) => void pickFile(picked)} onRemoveFile={removeFile} error={fileError} onError={setFileError} maxLength={MAX_LENGTH} />
              <p className={cn('pt-2 text-center text-xs leading-snug text-[var(--n-faint)] [@media(max-height:560px)]:hidden', keyboard && 'hidden')}>{t('chatbot.disclaimer')}</p>
            </footer>
            <p className="sr-only" role="status">{phase === 'thinking' ? t('chatbot.typing') : phase === 'idle' && last?.role === 'assistant' ? last.text : ''}</p>
          </motion.section>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}

export default Chatbot;
