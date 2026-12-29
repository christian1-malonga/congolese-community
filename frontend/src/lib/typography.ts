const HARD_SPACE = '\u00a0';

/** French signs stay with their word: « ? », « : », « % » and « » » never start a line alone. */
export const frenchSpaces = (text: string) => text
  .replace(/[ \u202f]+([?!:;%»])(?=$|[\s.,;:!?)\u00a0])/g, `${HARD_SPACE}$1`)
  .replace(/«[ \u202f]+/g, `«${HARD_SPACE}`)
  .replace(/(\d) (?=(?:TL|USD|\$|€|h|min|jours|mois|Mo|Ko)(?![\p{L}\d]))/gu, `$1${HARD_SPACE}`);
