import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import fr from './locales/fr.json';

// The site is in French only.  Every text lives in locales/fr.json.
const humanizeMissingKey = (key: string): string => {
  const lastSegment = key.split('.').pop() ?? key;
  return lastSegment
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^\w/, (character) => character.toUpperCase());
};

if (typeof window !== 'undefined') window.localStorage.removeItem('language');

i18n
  .use(initReactI18next)
  .init({
    resources: { fr: { translation: fr } },
    lng: 'fr',
    fallbackLng: 'fr',
    supportedLngs: ['fr'],
    load: 'languageOnly',
    ns: ['translation'],
    defaultNS: 'translation',
    returnNull: false,
    returnEmptyString: false,
    parseMissingKeyHandler: humanizeMissingKey,
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
  });

export default i18n;
