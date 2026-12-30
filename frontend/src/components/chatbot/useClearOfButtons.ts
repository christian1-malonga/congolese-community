import { useEffect, useState, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';

const CONTROLS = 'button, input, textarea, select, a, [role="button"]';
const TALLEST_CONTROL = 96; // Pixels: a whole card can be a link, and only its corner is hidden.

/** True when the round button of the chat sits on something that people need to touch, on a small screen. */
export const useClearOfButtons = (launcher: RefObject<HTMLElement>, active: boolean) => {
  const [covers, setCovers] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    if (!active) { setCovers(false); return undefined; }
    let timer = 0;
    const look = () => {
      const button = launcher.current;
      if (!button || !window.matchMedia('(max-width: 1023px)').matches) { setCovers(false); return; }
      const size = button.offsetWidth;
      const right = window.innerWidth - parseFloat(getComputedStyle(button).right);
      const bottom = window.innerHeight - parseFloat(getComputedStyle(button).bottom);
      const spots = [[0.5, 0.5], [0.1, 0.5], [0.9, 0.5], [0.5, 0.1], [0.5, 0.9], [0.2, 0.2], [0.8, 0.8], [0.2, 0.8], [0.8, 0.2]];
      setCovers(spots.some(([x, y]) => document
        .elementsFromPoint(right - size * x, bottom - size * y)
        .some((element) => {
          const control = button.contains(element) ? null : element.closest(CONTROLS);
          return Boolean(control && !button.contains(control) && control.getBoundingClientRect().height < TALLEST_CONTROL);
        })));
    };
    const lookIn = (delay: number) => { window.clearTimeout(timer); timer = window.setTimeout(look, delay); };
    const lookSoon = () => lookIn(160);
    // A tap can open or close a menu over the page: look once it has finished moving.
    const lookAfterTap = () => lookIn(450);
    lookSoon();
    // The content of a page can arrive or move after the page itself.
    const page = new ResizeObserver(lookSoon);
    page.observe(document.body);
    window.addEventListener('scroll', lookSoon, { passive: true });
    window.addEventListener('resize', lookSoon);
    window.addEventListener('click', lookAfterTap);
    return () => {
      window.clearTimeout(timer);
      page.disconnect();
      window.removeEventListener('scroll', lookSoon);
      window.removeEventListener('resize', lookSoon);
      window.removeEventListener('click', lookAfterTap);
    };
  }, [active, launcher, pathname]);

  return covers;
};
