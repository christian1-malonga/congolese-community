/** Turns the addresses, the numbers and the accounts written in an answer into Markdown links that a finger can touch. */

const COMMUNITY_NUMBER = '905338628497';
// A link already written, an e-mail, an Instagram account, or a phone number with its country code.
const CONTACTS = /\[[^\]]*\]\([^)]*\)|<https?:[^>]*>|`[^`]*`|https?:\/\/\S+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+|(?<![\w/.])@[a-zA-Z0-9_](?:[\w.]{1,28}\w)|(?<![\w+])\+\d(?:[\s().-]?\d){8,13}(?!\d)/g;

export const linkify = (text: string) => text.replace(CONTACTS, (found) => {
  if (/^[[<`]|^https?:/.test(found)) return found;
  if (found.startsWith('@')) return `[${found}](https://www.instagram.com/${found.slice(1)})`;
  if (found.startsWith('+')) {
    const digits = found.replace(/\D/g, '');
    return `[${found}](${digits === COMMUNITY_NUMBER ? `https://wa.me/${digits}` : `tel:+${digits}`})`;
  }
  return `[${found}](mailto:${found})`;
});
