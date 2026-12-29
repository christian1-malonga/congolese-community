import { useEffect } from 'react';

const SITE_NAME = 'NEUCA';
const HOME_TITLE = 'Communauté Congolaise NEUCA | Ensemble, plus forts';

/** The name of each part of the site, as shown in the browser tab. */
const SECTION_TITLES: [RegExp, string][] = [
  [/^\/committee/, 'Notre comité'],
  [/^\/gallery\/./, 'Album photo'],
  [/^\/gallery/, 'Galerie'],
  [/^\/services/, 'Services aux étudiants'],
  [/^\/rdc-timeline/, 'Chronologie de la RDC'],
  [/^\/rdc/, 'La RDC'],
  [/^\/(faculties|departments)\/./, 'Faculté'],
  [/^\/faculties/, 'Les facultés de NEU'],
  [/^\/about/, 'À propos'],
  [/^\/contact/, 'Contact'],
  [/^\/events\/./, 'Événement'],
  [/^\/events/, 'Événements'],
  [/^\/news\/./, 'Actualité'],
  [/^\/news/, 'Actualités'],
  [/^\/documents/, 'Documents'],
  [/^\/alumni/, 'Diplômés'],
  [/^\/partners/, 'Nos partenaires'],
  [/^\/census/, 'Recensement'],
  [/^\/guide/, 'Guide du nouvel arrivant'],
  [/^\/urgences/, 'Numéros d’urgence'],
  [/^\/calendrier/, 'Calendrier universitaire'],
  [/^\/temoignages/, 'Témoignages'],
  [/^\/soutenir/, 'Soutenir la NEUCA'],
  [/^\/opportunities/, 'Opportunités'],
  [/^\/faq/, 'Questions fréquentes'],
  [/^\/confidentialite/, 'Politique de confidentialité'],
  [/^\/marketplace\/./, 'Business'],
  [/^\/marketplace/, 'Les business de la communauté'],
  [/^\/login/, 'Connexion'],
  [/^\/mot-de-passe-oublie/, 'Mot de passe oublié'],
  [/^\/reinitialiser-mot-de-passe/, 'Nouveau mot de passe'],
  [/^\/portal/, 'Mon espace'],
  [/^\/president/, 'Espace président'],
];

export const pageTitleFor = (pathname: string): string | null => {
  if (pathname === '/') return null;
  return SECTION_TITLES.find(([pattern]) => pattern.test(pathname))?.[1] ?? 'Page introuvable';
};

/** Tells Google the one address of this page, without the part after « ? » or « # ». */
export const setPageAddress = (pathname: string) => {
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.head.appendChild(document.createElement('link'));
    link.rel = 'canonical';
  }
  link.href = `${window.location.origin}${pathname}`;
};

export const setPageTitle = (title: string | null | undefined) => {
  document.title = title ? `${title} | ${SITE_NAME}` : HOME_TITLE;
};

/** For a detail page: shows its own name (an event, an album…) once it is loaded. */
export const usePageTitle = (title: string | null | undefined) => {
  useEffect(() => { if (title) setPageTitle(title); }, [title]);
};
