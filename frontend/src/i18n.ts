import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import fr from './locales/fr.json';
import en from './locales/en.json';

const supportedLanguages = ['fr', 'en'] as const;
type SupportedLanguage = (typeof supportedLanguages)[number];

const getInitialLanguage = (): SupportedLanguage => {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem('language');
    if (saved === 'fr' || saved === 'en') return saved;
  }
  return 'fr';
};

const humanizeMissingKey = (key: string): string => {
  const lastSegment = key.split('.').pop() ?? key;
  return lastSegment
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^\w/, (character) => character.toUpperCase());
};

i18n
  .use(initReactI18next)
  .init({
    resources: {
      fr: { translation: fr },
      en: { translation: en },
    },
    lng: getInitialLanguage(),
    fallbackLng: 'fr',
    supportedLngs: [...supportedLanguages],
    nonExplicitSupportedLngs: false,
    load: 'languageOnly',
    ns: ['translation'],
    defaultNS: 'translation',
    returnNull: false,
    returnEmptyString: false,
    parseMissingKeyHandler: humanizeMissingKey,
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
  });

i18n.on('languageChanged', (lng) => {
  const normalized = lng.split('-')[0] as SupportedLanguage;
  if (typeof document !== 'undefined') {
    document.documentElement.lang = normalized;
  }
  if (typeof window !== 'undefined' && (normalized === 'fr' || normalized === 'en')) {
    window.localStorage.setItem('language', normalized);
  }
});

export default i18n;
