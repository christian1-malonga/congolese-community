import { useEffect, useRef, useState } from 'react';

/** The small part of the browser's speech recognition used here; TypeScript does not describe it yet. */
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

/** Voice to text with the browser's own service. Nothing is recorded by the site. */
export const useDictation = (language: string, onText: (text: string) => void, onError: () => void) => {
  const Engine = (window as SpeechWindow).SpeechRecognition ?? (window as SpeechWindow).webkitSpeechRecognition;
  const current = useRef<Recognition | null>(null);
  const handlers = useRef({ onText, onError });
  const [listening, setListening] = useState(false);
  handlers.current = { onText, onError };

  const finish = (recognition: Recognition) => {
    if (current.current !== recognition) return;
    current.current = null;
    setListening(false);
  };

  const start = (before: string) => {
    if (!Engine || current.current) return;
    const recognition = new Engine();
    recognition.lang = language;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = ({ results }) => {
      if (current.current !== recognition) return;
      const heard = Array.from(results, (result) => result[0].transcript.trim()).filter(Boolean).join(' ');
      handlers.current.onText([before.trim(), heard].filter(Boolean).join(' '));
    };
    recognition.onerror = ({ error }) => {
      if (error !== 'no-speech' && error !== 'aborted' && current.current === recognition) handlers.current.onError();
    };
    recognition.onend = () => finish(recognition);
    current.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch (error) {
      console.error(error);
      finish(recognition);
      handlers.current.onError();
    }
  };

  const stop = () => {
    const recognition = current.current;
    if (!recognition) return;
    finish(recognition);
    recognition.stop();
  };

  useEffect(() => () => {
    const recognition = current.current;
    current.current = null;
    recognition?.abort();
  }, []);

  return { supported: Boolean(Engine), listening, start, stop };
};
