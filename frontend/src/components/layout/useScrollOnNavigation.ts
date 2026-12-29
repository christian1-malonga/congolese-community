import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

const LONGEST_WAIT = 4000; // A list, or the part asked for (#navettes), can arrive with the data of the page.
const STORE = 'places';

const readPlaces = (): Record<string, number> => {
  try {
    const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    const kept = JSON.parse(sessionStorage.getItem(STORE) ?? '{}');
    // « default » is the first page of every visit: an address just typed opens at its top.
    if (entry?.type === 'navigate') delete kept.default;
    return kept;
  } catch {
    return {};
  }
};

// How far down each page of the history was left. The browser forgets it when a list is still loading.
const places = readPlaces();

/** Tries again until `reach` succeeds, the visitor moves the page, or the wait is too long. */
const keepTrying = (reach: () => boolean) => {
  const started = Date.now();
  let timer = 0;
  const stop = () => {
    window.clearTimeout(timer);
    ['wheel', 'touchstart', 'keydown'].forEach((move) => window.removeEventListener(move, stop));
  };
  const look = () => {
    if (reach() || Date.now() - started > LONGEST_WAIT) stop();
    else timer = window.setTimeout(look, 80);
  };
  ['wheel', 'touchstart', 'keydown'].forEach((move) => window.addEventListener(move, stop, { passive: true }));
  look();
  return stop;
};

/** A new page opens at its top, or at the part named in the address. « Back » finds the place that was left. */
export const useScrollOnNavigation = () => {
  const { pathname, hash, key } = useLocation();
  const kind = useNavigationType();

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    const save = () => {
      try {
        sessionStorage.setItem(STORE, JSON.stringify(places));
      } catch { /* Private window: the place is only kept until the page is refreshed. */ }
    };
    window.addEventListener('pagehide', save);
    return () => window.removeEventListener('pagehide', save);
  }, []);

  const page = useRef(pathname);
  useEffect(() => {
    // Another part of the same page (a guide, a tab) is not a new page.
    if (page.current !== pathname && kind !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' });
    page.current = pathname;
  }, [pathname, kind]);

  useEffect(() => {
    const id = decodeURIComponent(hash.slice(1));
    const place = kind === 'POP' ? places[key] : undefined;
    let stop: (() => void) | undefined;
    if (place !== undefined) {
      stop = keepTrying(() => {
        window.scrollTo({ top: place, behavior: 'instant' });
        return Math.abs(window.scrollY - place) < 2;
      });
    } else if (id) {
      stop = keepTrying(() => {
        const part = document.getElementById(id);
        part?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return Boolean(part);
      });
    }
    const remember = () => {
      // Leaving: the address has already changed, and the page jumps because its content goes away.
      if ((window.history.state?.key ?? 'default') === key) places[key] = Math.round(window.scrollY);
    };
    window.addEventListener('scroll', remember, { passive: true });
    return () => {
      stop?.();
      window.removeEventListener('scroll', remember);
    };
  }, [pathname, hash, key, kind]);
};
