import { useEffect, useState } from 'react';

/**
 * The part of the screen left free by the keyboard of a phone, or null when no keyboard is open.
 * Phones do not make the page smaller: without this, the top of the chat would slide out of the screen.
 */
export const useKeyboardFrame = (active: boolean) => {
  const [frame, setFrame] = useState<{ top: number; height: number } | null>(null);

  useEffect(() => {
    const view = window.visualViewport;
    if (!active || !view) return undefined;
    const measure = () => {
      const hidden = window.innerHeight - view.height * view.scale;
      const typing = document.activeElement instanceof HTMLTextAreaElement;
      setFrame(typing && hidden > 120 && window.matchMedia('(pointer: coarse)').matches ? { top: view.offsetTop, height: view.height } : null);
    };
    measure();
    view.addEventListener('resize', measure);
    view.addEventListener('scroll', measure);
    return () => {
      view.removeEventListener('resize', measure);
      view.removeEventListener('scroll', measure);
      setFrame(null);
    };
  }, [active]);

  return frame;
};
