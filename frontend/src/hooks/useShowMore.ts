import { useState } from 'react';

// Kept while the site is open: « back » from an article finds the list as long as it was left.
const opened = new Map<string, number>();

/** A long list shown part by part. */
export const useShowMore = <T,>(items: T[], step: number, name: string) => {
  const [count, setCount] = useState(() => opened.get(name) ?? step);
  const more = () => {
    opened.set(name, count + step);
    setCount(count + step);
  };
  return { shown: items.slice(0, count), left: Math.max(0, items.length - count), more };
};
