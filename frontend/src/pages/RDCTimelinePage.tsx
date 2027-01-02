import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, Star, Users } from 'lucide-react';
import { PageHero } from '@/components/PostCard';
import { cn } from '@/lib/utils';

/** The texts are in locales/fr.json, under rdc_timeline.people. Nika reads them too. */
const PRESIDENTS = [
  { key: 'felix_tshisekedi', image: '/figures/fatshi.jpeg', width: 377, height: 530 },
  { key: 'joseph_kabila', image: '/figures/kabila.jpeg', width: 479, height: 640 },
  { key: 'laurent_desire_kabila', image: '/figures/laurent.jpeg', width: 1377, height: 2048 },
  { key: 'mobutu_sese_seko', image: '/figures/mobutu.jpeg', width: 387, height: 516 },
  { key: 'joseph_kasavubu', image: '/figures/joseph.jpeg', width: 355, height: 521 },
];
const FIGURES = [
  { key: 'therese_kayikwamba', image: '/figures/wagner.jpeg', width: 682, height: 1024 },
  { key: 'denis_mukwege', image: '/figures/denis.jpeg', width: 534, height: 800 },
  { key: 'patrice_lumumba', image: '/figures/patrice.jpeg', width: 371, height: 539 },
];

/**
 * On a phone or a tablet the photo is always shown whole, never cropped: only the story starts folded.
 * No card keeps an empty space: on a tablet the folded story fills the height of the photo, on a computer the photo follows the text.
 */
const Person = ({ id, image, width, height }: { id: string; image: string; width: number; height: number }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const name = t(`rdc_timeline.people.${id}.name`);
  return (
    <li className="grid overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)] md:grid-cols-3">
      <div className="relative">
        <img src={image} alt={name} width={width} height={height} loading="lazy" decoding="async" className="h-auto w-full lg:absolute lg:inset-0 lg:h-full lg:object-cover lg:object-top" />
      </div>
      <div className="relative md:col-span-2">
        <div className={cn('p-6 md:px-8 lg:p-8', !open && 'md:max-lg:absolute md:max-lg:inset-0 md:max-lg:flex md:max-lg:flex-col md:max-lg:items-start')}>
          <h3 className="text-2xl lg:text-3xl">{name}</h3>
          <p className="mt-1 font-semibold text-amber-700">{t(`rdc_timeline.people.${id}.title`)}</p>
          <div
            id={`${id}-story`}
            className={cn('mt-4 space-y-4 leading-relaxed text-muted-foreground', !open && 'max-h-40 overflow-hidden md:max-h-none md:max-lg:min-h-0 md:max-lg:flex-1 lg:overflow-visible max-lg:[mask-image:linear-gradient(#000_55%,transparent)]')}
            dangerouslySetInnerHTML={{ __html: t(`rdc_timeline.people.${id}.description`) }}
          />
          <button type="button" aria-expanded={open} aria-controls={`${id}-story`} onClick={() => setOpen(!open)} className="mt-2 inline-flex min-h-11 items-center gap-1.5 font-bold text-congo-blue lg:hidden">
            {open ? 'Réduire' : 'Lire la suite'}<span className="sr-only"> : {name}</span>
            <ChevronDown className={cn('h-5 w-5 transition-transform', open && 'rotate-180')} aria-hidden="true" />
          </button>
        </div>
      </div>
    </li>
  );
};

export const RDCTimelinePage = () => {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen bg-background">
      <PageHero title={t('rdc_timeline.hero.title')} description={t('rdc_timeline.hero.description')} />
      {[
        { title: 'presidents_title', text: 'presidents_desc', icon: <Users className="h-8 w-8 text-congo-blue" aria-hidden="true" />, people: PRESIDENTS },
        { title: 'figures_title', text: 'figures_desc', icon: <Star className="h-8 w-8 text-amber-500" aria-hidden="true" />, people: FIGURES },
      ].map(({ title, text, icon, people }, index) => (
        <section key={title} className={cn('py-12 lg:py-20', index % 2 === 1 && 'bg-secondary/30')}>
          <div className="section-container">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="flex flex-col items-center justify-center gap-2 sm:flex-row sm:gap-3 text-3xl lg:text-4xl">{icon}{t(`rdc_timeline.${title}`)}</h2>
              <p className="mt-4 text-muted-foreground">{t(`rdc_timeline.${text}`)}</p>
            </div>
            <ul className="mt-10 space-y-8 lg:space-y-12">
              {people.map(({ key, ...photo }) => <Person key={key} id={key} {...photo} />)}
            </ul>
          </div>
        </section>
      ))}
    </div>
  );
};

export default RDCTimelinePage;
