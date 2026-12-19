import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function truncateWords(text: string, wordLimit: number) {
  if (!text) return '';
  const words = text.trim().split(/\s+/);
  if (words.length <= wordLimit) {
    return text;
  }
  return words.slice(0, wordLimit).join(' ') + '...';
}

export function cleanText(text: string, wordLimit: number) {
  if (!text) return '';
  // Remove all types of quotation marks and trim
  const cleaned = text.trim()
    .replace(/^["'""'«»„“‟❝❞]+|["'""'«»„“‟❝❞]+$/g, '')
    .replace(/\s+/g, ' ');
  return truncateWords(cleaned, wordLimit);
}

/**
 * A long text written with list dashes or Markdown, turned into one plain line
 * for a summary: "Au programme : - Jeux - Musique" becomes "Au programme : Jeux · Musique".
 */
export function plainSummary(text: string | null | undefined) {
  if (!text) return '';
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`#>]+/g, '')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .reduce<string[]>((parts, line) => {
      const item = line.match(/^(?:[-•–]|\d+[.)])\s+(.*)$/);
      const previous = parts[parts.length - 1];
      // A sentence or a new list item after a line with no final punctuation gets its own mark.
      if (previous && !/[.:!?…]$/.test(previous)) parts[parts.length - 1] = `${previous}${item ? ' ·' : '.'}`;
      parts.push(item ? item[1] : line);
      return parts;
    }, [])
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** « 11 août 2026 », or the same date in the visitor's language. */
export const postDate = (value: string | undefined, language: string) => {
  if (!value) return '';
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(language.startsWith('en') ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
};
