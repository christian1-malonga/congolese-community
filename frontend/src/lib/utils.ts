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

/** « 11 août 2026 », or the same date in the visitor's language. */
export const postDate = (value: string | undefined, language: string) => {
  if (!value) return '';
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(language.startsWith('en') ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
};
