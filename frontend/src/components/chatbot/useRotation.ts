import { useEffect, useState } from 'react';

/** Counts the days, so that a text can change every morning. */
export const dayNumber = (now = new Date()) => Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);

/** A number that goes up by one every `delay` milliseconds, while `active`. */
export const useRotation = (delay: number, active = true) => {
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    const timer = window.setInterval(() => setTurn((current) => current + 1), delay);
    return () => window.clearInterval(timer);
  }, [delay, active]);
  return turn;
};
