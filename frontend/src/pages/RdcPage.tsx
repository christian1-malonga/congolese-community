import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { ArrowRight, Building2, Compass, Crown, Drama, Lightbulb, MapPin, Fish, Flower2, Gem, History, Languages, Leaf, Mountain, PawPrint, Sprout, Trees, Waves, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MoreGrid } from '@/components/ShowMore';
import { RDC_PHOTOS, type PhotoKey } from '@/components/rdc/photos';
import { cn } from '@/lib/utils';

const SECTIONS = ['giant', 'modern', 'river', 'fish', 'forest', 'wildlife', 'volcanoes', 'energy', 'minerals', 'land', 'wonders', 'kingdoms', 'stories', 'people'] as const;

const WONDERS: PhotoKey[] = ['lofoi', 'idjwi', 'matadiBridge', 'kahuziTop', 'bukavu', 'dibongo', 'lola', 'kivuAganze'];

const FISH: { key: string; photo: PhotoKey }[] = [
  { key: 'goliath', photo: 'goliath' },
  { key: 'capitaine', photo: 'capitaine' },
  { key: 'cichlids', photo: 'cichlids' },
  { key: 'ndakala', photo: 'ndakala' },
  { key: 'elephantfish', photo: 'elephantfish' },
  { key: 'lungfish', photo: 'lungfish' },
];

const FLORA: { key: string; photo?: PhotoKey }[] = [
  { key: 'canopy', photo: 'kahuzi' },
  { key: 'wenge', photo: 'wenge' },
  { key: 'afrormosia', photo: 'afrormosia' },
  { key: 'lobelia', photo: 'lobelia' },
  { key: 'palm', photo: 'palm' },
  { key: 'papyrus', photo: 'papyrus' },
  { key: 'coffee', photo: 'coffee' },
  { key: 'kapok', photo: 'kapok' },
];

const WILDLIFE: { key: string; photo: PhotoKey; onlyHere?: boolean }[] = [
  { key: 'okapi', photo: 'okapi', onlyHere: true },
  { key: 'bonobo', photo: 'bonobo', onlyHere: true },
  { key: 'grauer', photo: 'grauer', onlyHere: true },
  { key: 'peacock', photo: 'peacock', onlyHere: true },
  { key: 'gorilla', photo: 'gorilla' },
  { key: 'chimpanzee', photo: 'chimpanzee' },
  { key: 'elephant', photo: 'elephant' },
  { key: 'hippo', photo: 'hippo' },
  { key: 'giraffe', photo: 'giraffe' },
  { key: 'leopard', photo: 'leopard' },
  { key: 'shoebill', photo: 'shoebill' },
  { key: 'parrot', photo: 'parrot' },
  { key: 'pangolin', photo: 'pangolin' },
  { key: 'crocodile', photo: 'crocodile' },
  { key: 'bongo', photo: 'bongo' },
];

/** Mineral cards, in the order of the texts, with a photo of the ore when there is one. */
const MINERAL_PHOTOS: (PhotoKey | undefined)[] = ['cobalt', 'malachite', 'coltan', 'diamond', 'gold', 'cassiterite', 'lithium', 'uranium', 'zinc', 'manganese', 'oil', 'gems'];

const KINGDOMS: { key: string; photo: PhotoKey }[] = [
  { key: 'kongo', photo: 'nkondi' },
  { key: 'luba', photo: 'lubaSeat' },
  { key: 'lunda', photo: 'chibinda' },
  { key: 'kuba', photo: 'kubaCloth' },
];

const MASKS: { key: string; photo: PhotoKey }[] = [
  { key: 'chokwe', photo: 'maskChokwe' },
  { key: 'kuba', photo: 'maskKuba' },
  { key: 'kubaMukyeem', photo: 'maskKubaMukyeem' },
  { key: 'songye', photo: 'maskSongye' },
  { key: 'pende', photo: 'maskPende' },
  { key: 'lega', photo: 'maskLega' },
];

const OBJECTS: PhotoKey[] = ['lubaHeadrest', 'tekeFigure', 'chokweChief'];

type Item = { name: string; text: string };
type Figure = { value: string; label: string };

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.6 },
};

/** A photo with its caption. Works of art are shown whole (contain), landscapes fill the frame. */
const Photo = ({ photo, caption, className, contain }: { photo: PhotoKey; caption?: string; className?: string; contain?: boolean }) => {
  const { src } = RDC_PHOTOS[photo];
  return (
    <figure className={cn('group relative overflow-hidden rounded-3xl shadow-lg', contain ? 'bg-gradient-to-b from-stone-100 to-stone-200' : 'bg-muted', className)}>
      <img
        src={src}
        alt={caption ?? ''}
        loading="lazy"
        decoding="async"
        className={cn('h-full w-full transition-transform duration-700 group-hover:scale-105', contain ? 'object-contain p-4' : 'object-cover')}
      />
      {caption && (
        <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-5 pb-4 pt-12 text-sm font-semibold text-white">{caption}</figcaption>
      )}
    </figure>
  );
};

/** A card with a photo (or a coloured panel with an icon) and a short text. */
const Card = ({ photo, name, text, badge, light, contain, icon, index = 0 }: { photo?: PhotoKey; name: string; text: string; badge?: string; light?: boolean; contain?: boolean; icon?: ReactNode; index?: number }) => (
  <motion.article {...reveal} transition={{ duration: 0.5, delay: (index % 4) * 0.06 }} className={cn('flex flex-col overflow-hidden rounded-3xl', light ? 'bg-white/10 ring-1 ring-white/10' : 'border border-border bg-card shadow-sm')}>
    <div className="relative">
      {photo ? (
        <Photo photo={photo} contain={contain} className={cn('rounded-none shadow-none', contain ? 'aspect-[4/5]' : 'aspect-[4/3]')} />
      ) : (
        <div className="flex aspect-[4/3] items-center justify-center bg-gradient-to-br from-emerald-800 via-teal-800 to-stone-900 text-white/80" aria-hidden="true">{icon}</div>
      )}
      {badge && <span className="absolute left-3 top-3 rounded-full bg-congo-yellow px-3 py-1 text-xs font-bold uppercase tracking-wider text-stone-900 shadow">{badge}</span>}
    </div>
    <div className="flex-1 p-5">
      <h4 className={cn('font-heading text-lg font-bold', !light && 'text-foreground')}>{name}</h4>
      <p className={cn('mt-2 text-sm leading-relaxed', light ? 'text-white/75' : 'text-muted-foreground')}>{text}</p>
    </div>
  </motion.article>
);

const SectionTitle = ({ icon, eyebrow, title, light }: { icon: ReactNode; eyebrow: string; title: string; light?: boolean }) => (
  <div>
    <p className={cn('inline-flex items-center gap-2 text-sm font-bold uppercase tracking-[0.2em]', light ? 'text-congo-yellow' : 'text-congo-blue')}>
      {icon}
      {eyebrow}
    </p>
    <h2 className={cn('mt-3 text-balance font-heading text-3xl font-bold leading-tight md:text-4xl lg:text-5xl', light && 'text-white')}>{title}</h2>
  </div>
);

const Facts = ({ facts, light }: { facts: Figure[]; light?: boolean }) => (
  <dl className={cn('mt-8 grid gap-3', facts.length === 4 ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-3')}>
    {facts.map(({ value, label }) => (
      <div key={label} className={cn('rounded-2xl p-4', light ? 'bg-white/10' : 'bg-congo-blue/5')}>
        <dt className="sr-only">{label}</dt>
        <dd className={cn('font-heading text-lg font-bold md:text-2xl', light ? 'text-white' : 'text-congo-blue')}>{value}</dd>
        <dd className={cn('mt-1 text-xs leading-snug', light ? 'text-white/70' : 'text-muted-foreground')}>{label}</dd>
      </div>
    ))}
  </dl>
);

export const RdcPage = () => {
  const { t } = useTranslation();
  const list = <T,>(key: string) => t(key, { returnObjects: true }) as T;
  const figures = list<Record<string, Figure>>('rdc_page.figures');
  const fish = list<Record<string, Item>>('rdc_page.fish.items');
  const flora = list<Record<string, Item>>('rdc_page.flora.items');
  const wildlife = list<Record<string, Item & { credit?: string }>>('rdc_page.wildlife.items');
  const minerals = list<Item[]>('rdc_page.minerals.items');
  const kingdoms = list<Record<string, Item & { caption: string }>>('rdc_page.kingdoms.items');
  const masks = list<Record<string, Item>>('rdc_page.masks.items');
  const objects = list<Record<string, string>>('rdc_page.masks.objects');
  const culture = list<Item[]>('rdc_page.people.culture');
  const wonders = list<Record<string, Item>>('rdc_page.wonders.items');
  const modern = (key: string) => t(`rdc_page.modern.captions.${key}`);

  return (
    <div className="min-h-screen overflow-x-clip bg-background">
      {/* Hero */}
      <section className="relative isolate flex min-h-[88vh] items-end overflow-hidden bg-black text-white">
        <img src={RDC_PHOTOS.riverAerial.src} alt={t('rdc_page.river.caption_kisangani')} className="absolute inset-0 -z-10 h-full w-full object-cover opacity-80" {...{ fetchpriority: 'high' }} />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/50 to-black/10" aria-hidden="true" />
        <div className="section-container w-full pb-14 pt-32 md:pb-20">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="max-w-3xl">
            <div className="mb-6 flex h-1.5 w-28 overflow-hidden rounded-full" aria-hidden="true">
              <span className="flex-1 bg-congo-blue" /><span className="flex-1 bg-congo-yellow" /><span className="flex-1 bg-congo-red" />
            </div>
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-congo-yellow">{t('rdc_page.eyebrow')}</p>
            <h1 className="mt-4 text-balance font-heading text-5xl font-bold leading-[1.05] md:text-6xl lg:text-7xl">{t('rdc_page.title')}</h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/85 md:text-xl">{t('rdc_page.lead')}</p>
          </motion.div>
          <dl className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {Object.entries(figures).map(([key, { value, label }]) => (
              <div key={key} className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
                <dt className="sr-only">{label}</dt>
                <dd className="font-heading text-xl font-bold md:text-2xl">{value}</dd>
                <dd className="mt-1 text-xs font-semibold uppercase tracking-wider text-white/70">{label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Chapters */}
      <nav aria-label={t('rdc_page.title')} className="sticky top-16 z-30 border-b border-border bg-background/90 backdrop-blur md:top-20">
        <div className="section-container flex gap-2 overflow-x-auto py-3 [scrollbar-width:none]">
          {SECTIONS.map((key) => (
            <a key={key} href={`#${key}`} className="shrink-0 rounded-full border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-congo-blue hover:text-congo-blue">
              {t(`rdc_page.nav.${key}`)}
            </a>
          ))}
        </div>
      </nav>

      {/* The giant */}
      <section id="giant" className="section-container scroll-mt-36 py-14 md:py-28">
        <motion.div {...reveal} className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <SectionTitle icon={<Mountain className="h-4 w-4" />} eyebrow={t('rdc_page.nav.giant')} title={t('rdc_page.giant.title')} />
            <p className="mt-6 text-lg leading-relaxed text-muted-foreground">{t('rdc_page.giant.text')}</p>
            <ul className="mt-6 space-y-3">
              {list<string[]>('rdc_page.giant.points').map((point) => (
                <li key={point} className="flex gap-3 text-foreground">
                  <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-congo-red" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <Photo photo="riverKinsuka" caption={t('rdc_page.river.caption_kinsuka')} className="aspect-[4/3]" />
        </motion.div>
      </section>

      {/* Modern DRC */}
      <section id="modern" className="scroll-mt-36 bg-gradient-to-b from-slate-950 to-[#0b1f3a] py-14 text-white md:py-28">
        <div className="section-container">
          <motion.div {...reveal} className="grid gap-10 lg:grid-cols-2">
            <SectionTitle light icon={<Building2 className="h-4 w-4" />} eyebrow={t('rdc_page.nav.modern')} title={t('rdc_page.modern.title')} />
            <p className="text-lg leading-relaxed text-white/80">{t('rdc_page.modern.text')}</p>
          </motion.div>
          <motion.div {...reveal} className="mt-12 grid gap-5 md:grid-cols-3">
            <Photo photo="kinshasaNight" caption={modern('kinshasaNight')} className="aspect-[4/3] md:col-span-2 md:row-span-2 md:aspect-auto" />
            <Photo photo="boulevard" caption={modern('boulevard')} className="aspect-[4/3]" />
            <Photo photo="towerMoto" caption={modern('towerMoto')} className="aspect-[4/3]" />
          </motion.div>
          <motion.div {...reveal} className="mt-16 grid items-center gap-10 lg:grid-cols-2">
            <div>
              <h3 className="font-heading text-2xl font-bold md:text-3xl">{t('rdc_page.modern.kinshasa_title')}</h3>
              <p className="mt-4 text-lg leading-relaxed text-white/80">{t('rdc_page.modern.kinshasa_text')}</p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Photo photo="gombe" caption={modern('gombe')} className="aspect-square" />
              <Photo photo="tower" caption={modern('tower')} className="aspect-square" />
            </div>
          </motion.div>
          <motion.div {...reveal}>
            <Photo photo="kinshasaSkyline" caption={modern('kinshasaSkyline')} className="mt-12 aspect-[16/9] md:aspect-[21/9]" />
          </motion.div>
          <div className="mt-12 md:mt-20 grid items-start gap-10 lg:grid-cols-2">
            <motion.div {...reveal}>
              <h3 className="font-heading text-2xl font-bold md:text-3xl">{t('rdc_page.modern.lubumbashi_title')}</h3>
              <p className="mt-4 text-lg leading-relaxed text-white/80">{t('rdc_page.modern.lubumbashi_text')}</p>
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                {list<Item[]>('rdc_page.modern.lubumbashi_more').map(({ name, text }) => (
                  <div key={name} className="rounded-2xl bg-white/5 p-5 ring-1 ring-white/10">
                    <p className="font-heading text-lg font-bold text-congo-yellow">{name}</p>
                    <p className="mt-2 text-sm leading-relaxed text-white/75">{text}</p>
                  </div>
                ))}
              </div>
            </motion.div>
            <motion.div {...reveal} className="grid grid-cols-2 gap-4">
              <Photo photo="lubNight" caption={modern('lubNight')} className="row-span-2 aspect-[3/4] h-full" />
              <Photo photo="lubBuffalo" caption={modern('lubBuffalo')} className="aspect-[4/3]" />
              <Photo photo="lubMazembe" caption={modern('lubMazembe')} className="aspect-[4/3]" />
              <Photo photo="lubGouvernorat" caption={modern('lubGouvernorat')} className="aspect-[4/3]" />
              <Photo photo="lubCathedral" caption={modern('lubCathedral')} className="aspect-[4/3]" />
              <Photo photo="lubGarden" caption={modern('lubGarden')} className="aspect-[4/3]" />
              <Photo photo="lubUnilu" caption={modern('lubUnilu')} className="aspect-[4/3]" />
            </motion.div>
          </div>
          <h3 className="mt-12 md:mt-20 font-heading text-2xl font-bold md:text-3xl">{t('rdc_page.modern.cities_title')}</h3>
          <MoreGrid light first={8} className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {list<(Item & { photo?: PhotoKey })[]>('rdc_page.modern.cities').filter((city) => city.photo).map(({ name, text, photo }, index) => (
              <Card key={name} light photo={photo} name={name} text={text} index={index} />
            ))}
          </MoreGrid>
          <MoreGrid light first={8} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {list<(Item & { photo?: PhotoKey })[]>('rdc_page.modern.cities').filter((city) => !city.photo).map(({ name, text }, index) => (
              <motion.div key={name} {...reveal} transition={{ duration: 0.5, delay: (index % 4) * 0.06 }} className="rounded-2xl bg-white/5 p-5 ring-1 ring-white/10">
                <p className="inline-flex items-center gap-2 font-heading text-lg font-bold text-congo-yellow"><MapPin className="h-4 w-4" aria-hidden="true" />{name}</p>
                <p className="mt-2 text-sm leading-relaxed text-white/75">{text}</p>
              </motion.div>
            ))}
          </MoreGrid>
        </div>
      </section>

      {/* River and lakes */}
      <section id="river" className="scroll-mt-36 bg-[#06263f] py-14 text-white md:py-28">
        <div className="section-container">
          <motion.div {...reveal} className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
            <Photo photo="riverAerial" caption={t('rdc_page.river.caption_kisangani')} className="aspect-[4/3] lg:order-2" />
            <div>
              <SectionTitle light icon={<Waves className="h-4 w-4" />} eyebrow={t('rdc_page.nav.river')} title={t('rdc_page.river.title')} />
              <p className="mt-6 text-lg leading-relaxed text-white/80">{t('rdc_page.river.text')}</p>
              <Facts light facts={list<Figure[]>('rdc_page.river.facts')} />
            </div>
          </motion.div>

          <motion.div {...reveal} className="mt-14 md:mt-24">
            <h3 className="max-w-3xl font-heading text-2xl font-bold md:text-3xl">{t('rdc_page.lakes.title')}</h3>
            <p className="mt-4 max-w-3xl leading-relaxed text-white/80">{t('rdc_page.lakes.text')}</p>
            <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              <Photo photo="kivu" caption={t('rdc_page.lakes.caption_kivu')} className="aspect-[4/3] lg:col-span-2 lg:row-span-2 lg:aspect-auto" />
              <Photo photo="tanganyika" caption={t('rdc_page.lakes.caption_tanganyika')} className="aspect-[4/3]" />
              <Photo photo="edward" caption={t('rdc_page.lakes.caption_edward')} className="aspect-[4/3]" />
            </div>
            <h4 className="mt-14 font-heading text-xl font-bold">{t('rdc_page.lakes.list_title')}</h4>
            <MoreGrid light first={6} className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list<Item[]>('rdc_page.lakes.list').map(({ name, text }) => (
                <div key={name} className="rounded-2xl bg-white/5 p-5 ring-1 ring-white/10">
                  <p className="font-heading text-lg font-bold text-congo-yellow">{name}</p>
                  <p className="mt-2 text-sm leading-relaxed text-white/75">{text}</p>
                </div>
              ))}
            </MoreGrid>
          </motion.div>

          <motion.div {...reveal} className="mt-14 md:mt-24">
            <h3 className="max-w-3xl font-heading text-2xl font-bold md:text-3xl">{t('rdc_page.lakes.falls_title')}</h3>
            <div className="mt-4 max-w-3xl space-y-3 leading-relaxed text-white/80">
              <p>{t('rdc_page.lakes.falls')}</p>
              <p>{t('rdc_page.lakes.falls_more')}</p>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              <Photo photo="boyoma" caption={t('rdc_page.lakes.caption_boyoma')} className="aspect-[4/3]" />
              <Photo photo="amouniala" caption={t('rdc_page.lakes.caption_amouniala')} className="aspect-[4/3]" />
              <Photo photo="zongo" caption={t('rdc_page.lakes.caption_zongo')} className="aspect-[4/3]" />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Fish */}
      <section id="fish" className="scroll-mt-36 bg-gradient-to-b from-[#06263f] to-[#0b3b5c] py-14 text-white md:py-28">
        <div className="section-container">
          <motion.div {...reveal} className="grid gap-10 lg:grid-cols-2">
            <SectionTitle light icon={<Fish className="h-4 w-4" />} eyebrow={t('rdc_page.nav.fish')} title={t('rdc_page.fish.title')} />
            <p className="text-lg leading-relaxed text-white/80">{t('rdc_page.fish.text')}</p>
          </motion.div>
          <MoreGrid light first={6} className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FISH.map(({ key, photo }, index) => (
              <Card key={key} light photo={photo} name={fish[key].name} text={fish[key].text} index={index} />
            ))}
          </MoreGrid>
        </div>
      </section>

      {/* Forest and flora */}
      <section id="forest" className="scroll-mt-36 bg-gradient-to-b from-emerald-950 to-emerald-900 py-14 text-white md:py-28">
        <div className="section-container">
          <motion.div {...reveal} className="grid gap-10 lg:grid-cols-2">
            <SectionTitle light icon={<Trees className="h-4 w-4" />} eyebrow={t('rdc_page.nav.forest')} title={t('rdc_page.forest.title')} />
            <div className="space-y-4 text-lg leading-relaxed text-white/80">
              <p>{t('rdc_page.forest.text')}</p>
              <p>{t('rdc_page.forest.parks')}</p>
            </div>
          </motion.div>

          <motion.div {...reveal} className="mt-14">
            <h3 className="font-heading text-xl font-bold text-congo-yellow">{t('rdc_page.biodiversity.title')}</h3>
            <Facts light facts={list<Figure[]>('rdc_page.biodiversity.items')} />
          </motion.div>

          <motion.div {...reveal} className="mt-12 md:mt-20 max-w-3xl">
            <h3 className="inline-flex items-center gap-2 font-heading text-2xl font-bold md:text-3xl"><Flower2 className="h-6 w-6 text-congo-yellow" aria-hidden="true" />{t('rdc_page.flora.title')}</h3>
            <p className="mt-4 leading-relaxed text-white/80">{t('rdc_page.flora.text')}</p>
          </motion.div>
          <MoreGrid light first={8} className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FLORA.map(({ key, photo }, index) => (
              <Card key={key} light photo={photo} name={flora[key].name} text={flora[key].text} index={index} icon={<Leaf className="h-16 w-16" />} />
            ))}
          </MoreGrid>
        </div>
      </section>

      {/* Wildlife */}
      <section id="wildlife" className="scroll-mt-36 bg-gradient-to-b from-emerald-900 to-stone-950 py-14 text-white md:py-28">
        <div className="section-container">
          <motion.div {...reveal} className="grid gap-10 lg:grid-cols-2">
            <SectionTitle light icon={<PawPrint className="h-4 w-4" />} eyebrow={t('rdc_page.nav.wildlife')} title={t('rdc_page.wildlife.title')} />
            <p className="text-lg leading-relaxed text-white/80">{t('rdc_page.wildlife.text')}</p>
          </motion.div>
          <MoreGrid light first={6} className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {WILDLIFE.map(({ key, photo, onlyHere }, index) => (
              <Card key={key} light photo={photo} name={wildlife[key].name} text={wildlife[key].text} badge={onlyHere ? t('rdc_page.wildlife.only_here') : undefined} index={index} />
            ))}
          </MoreGrid>
        </div>
      </section>

      {/* Volcanoes */}
      <section id="volcanoes" className="scroll-mt-36 bg-gradient-to-b from-stone-950 to-[#2a0d06] py-14 text-white md:py-28">
        <div className="section-container">
          <motion.div {...reveal} className="grid items-center gap-12 lg:grid-cols-2">
            <Photo photo="nyiragongo" caption={t('rdc_page.volcanoes.caption_nyiragongo')} className="aspect-[4/3]" />
            <div>
              <SectionTitle light icon={<Mountain className="h-4 w-4" />} eyebrow={t('rdc_page.nav.volcanoes')} title={t('rdc_page.volcanoes.title')} />
              <p className="mt-6 text-lg leading-relaxed text-white/80">{t('rdc_page.volcanoes.text')}</p>
              <p className="mt-4 text-lg leading-relaxed text-white/80">{t('rdc_page.volcanoes.mountains')}</p>
            </div>
          </motion.div>
          <motion.div {...reveal} className="mt-12 grid gap-5 md:grid-cols-[2fr_1fr]">
            <Photo photo="ruwenzori" caption={t('rdc_page.volcanoes.caption_ruwenzori')} className="aspect-[16/9]" />
            <Photo photo="rwenzoriPeak" caption={t('rdc_page.volcanoes.caption_peak')} className="aspect-[16/9] md:aspect-auto" />
          </motion.div>
        </div>
      </section>

      {/* Energy */}
      <section id="energy" className="section-container scroll-mt-36 py-14 md:py-28">
        <motion.div {...reveal} className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <SectionTitle icon={<Zap className="h-4 w-4" />} eyebrow={t('rdc_page.nav.energy')} title={t('rdc_page.energy.title')} />
            <p className="mt-6 text-lg leading-relaxed text-muted-foreground">{t('rdc_page.energy.text')}</p>
            <div className="mt-6 rounded-3xl border border-congo-yellow/50 bg-congo-yellow/10 p-6">
              <Zap className="h-6 w-6 text-amber-600" aria-hidden="true" />
              <p className="mt-3 font-semibold leading-relaxed text-foreground">{t('rdc_page.energy.grand_inga')}</p>
            </div>
          </div>
          <Photo photo="inga" caption={t('rdc_page.energy.caption')} className="aspect-[4/3]" />
        </motion.div>
      </section>

      {/* Minerals */}
      <section id="minerals" className="scroll-mt-36 bg-muted/50 py-14 md:py-28">
        <div className="section-container">
          <motion.div {...reveal} className="grid items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <SectionTitle icon={<Gem className="h-4 w-4" />} eyebrow={t('rdc_page.nav.minerals')} title={t('rdc_page.minerals.title')} />
              <p className="mt-6 text-lg leading-relaxed text-muted-foreground">{t('rdc_page.minerals.text')}</p>
            </div>
            <Photo photo="kolwezi" caption={t('rdc_page.minerals.caption_kolwezi')} className="aspect-[16/10]" />
          </motion.div>
          <MoreGrid first={6} className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {minerals.map(({ name, text }, index) => (
              <Card key={name} photo={MINERAL_PHOTOS[index]} name={name} text={text} index={index} icon={<Gem className="h-16 w-16" />} />
            ))}
          </MoreGrid>
        </div>
      </section>

      {/* Land and food */}
      <section id="land" className="section-container scroll-mt-36 py-14 md:py-28">
        <motion.div {...reveal} className="grid gap-10 lg:grid-cols-2">
          <SectionTitle icon={<Sprout className="h-4 w-4" />} eyebrow={t('rdc_page.nav.land')} title={t('rdc_page.land.title')} />
          <p className="text-lg leading-relaxed text-muted-foreground">{t('rdc_page.land.text')}</p>
        </motion.div>
        <motion.div {...reveal} className="mt-10 grid gap-5 md:grid-cols-3">
          {(['bomboLumene', 'coffee', 'pineapple'] as const).map((photo) => (
            <Photo key={photo} photo={photo} caption={t(`rdc_page.land.captions.${photo}`)} className="aspect-[4/3]" />
          ))}
        </motion.div>
        <MoreGrid first={6} className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list<Item[]>('rdc_page.land.items').map(({ name, text }) => (
            <div key={name} className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <p className="font-heading text-lg font-bold text-foreground">{name}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </div>
          ))}
        </MoreGrid>
      </section>

      {/* Wonders */}
      <section id="wonders" className="scroll-mt-36 bg-gradient-to-b from-sky-950 to-[#06263f] py-14 text-white md:py-28">
        <div className="section-container">
          <motion.div {...reveal} className="grid gap-10 lg:grid-cols-2">
            <SectionTitle light icon={<Compass className="h-4 w-4" />} eyebrow={t('rdc_page.nav.wonders')} title={t('rdc_page.wonders.title')} />
            <p className="text-lg leading-relaxed text-white/80">{t('rdc_page.wonders.text')}</p>
          </motion.div>
          <MoreGrid light first={8} className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WONDERS.map((photo, index) => (
              <Card key={photo} light photo={photo} name={wonders[photo].name} text={wonders[photo].text} index={index} />
            ))}
          </MoreGrid>
          <h3 className="mt-16 font-heading text-xl font-bold text-congo-yellow">{t('rdc_page.wonders.more_title')}</h3>
          <MoreGrid light first={6} className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list<Item[]>('rdc_page.wonders.more').map(({ name, text }) => (
              <div key={name} className="rounded-2xl bg-white/5 p-5 ring-1 ring-white/10">
                <p className="font-heading text-lg font-bold">{name}</p>
                <p className="mt-2 text-sm leading-relaxed text-white/75">{text}</p>
              </div>
            ))}
          </MoreGrid>
        </div>
      </section>

      {/* Kingdoms and masks */}
      <section id="kingdoms" className="scroll-mt-36 bg-gradient-to-b from-[#2b1608] to-stone-950 py-14 text-white md:py-28">
        <div className="section-container">
          <motion.div {...reveal} className="grid gap-10 lg:grid-cols-2">
            <SectionTitle light icon={<Crown className="h-4 w-4" />} eyebrow={t('rdc_page.nav.kingdoms')} title={t('rdc_page.kingdoms.title')} />
            <p className="text-lg leading-relaxed text-white/80">{t('rdc_page.kingdoms.text')}</p>
          </motion.div>
          <MoreGrid light first={8} className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {KINGDOMS.map(({ key, photo }, index) => (
              <Card key={key} light contain photo={photo} name={kingdoms[key].name} text={kingdoms[key].text} index={index} />
            ))}
          </MoreGrid>

          <motion.div {...reveal} className="mt-14 md:mt-24 grid gap-10 lg:grid-cols-2">
            <h3 className="inline-flex items-start gap-3 font-heading text-3xl font-bold leading-tight md:text-4xl"><Drama className="mt-1 h-8 w-8 shrink-0 text-congo-yellow" aria-hidden="true" />{t('rdc_page.masks.title')}</h3>
            <p className="text-lg leading-relaxed text-white/80">{t('rdc_page.masks.text')}</p>
          </motion.div>
          <MoreGrid light first={6} className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {MASKS.map(({ key, photo }, index) => (
              <Card key={key} light contain photo={photo} name={masks[key].name} text={masks[key].text} index={index} />
            ))}
          </MoreGrid>

          <h4 className="mt-12 md:mt-20 font-heading text-xl font-bold text-congo-yellow">{t('rdc_page.masks.objects_title')}</h4>
          <motion.div {...reveal} className="mt-6 grid gap-5 sm:grid-cols-3">
            {OBJECTS.map((photo) => (
              <Photo key={photo} photo={photo} contain caption={objects[photo]} className="aspect-[4/5]" />
            ))}
          </motion.div>
        </div>
      </section>

      {/* Did you know */}
      <section id="stories" className="section-container scroll-mt-36 py-14 md:py-28">
        <motion.div {...reveal} className="grid gap-10 lg:grid-cols-2">
          <SectionTitle icon={<Lightbulb className="h-4 w-4" />} eyebrow={t('rdc_page.nav.stories')} title={t('rdc_page.stories.title')} />
          <p className="text-lg leading-relaxed text-muted-foreground">{t('rdc_page.stories.text')}</p>
        </motion.div>
        <MoreGrid first={6} className="mt-12 grid gap-5 md:grid-cols-3">
          {list<(Item & { photo?: PhotoKey })[]>('rdc_page.stories.items').filter((story) => story.photo).map(({ name, text, photo }, index) => (
            <Card key={name} photo={photo} name={name} text={text} index={index} />
          ))}
        </MoreGrid>
        <MoreGrid first={6} className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list<(Item & { photo?: PhotoKey })[]>('rdc_page.stories.items').filter((story) => !story.photo).map(({ name, text }, index) => (
            <motion.div key={name} {...reveal} transition={{ duration: 0.5, delay: index * 0.06 }} className="rounded-3xl border-l-4 border-congo-blue bg-congo-blue/5 p-6">
              <p className="font-heading text-lg font-bold text-foreground">{name}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </motion.div>
          ))}
        </MoreGrid>
      </section>

      {/* People and culture */}
      <section id="people" className="relative scroll-mt-36 overflow-hidden bg-congo-blue py-14 text-white md:py-28">
        <div className="section-container relative">
          <motion.div {...reveal} className="grid gap-10 lg:grid-cols-2">
            <div>
              <SectionTitle light icon={<Languages className="h-4 w-4" />} eyebrow={t('rdc_page.nav.people')} title={t('rdc_page.people.title')} />
              <p className="mt-6 text-lg leading-relaxed text-white/85">{t('rdc_page.people.text')}</p>
            </div>
            <div className="self-end">
              <p className="text-sm font-bold uppercase tracking-wider text-white/70">{t('rdc_page.people.languages_title')}</p>
              <ul className="mt-4 flex flex-wrap gap-3">
                {list<string[]>('rdc_page.people.languages').map((language) => (
                  <li key={language} className="rounded-full bg-white px-5 py-2 font-heading text-lg font-bold text-congo-blue shadow">{language}</li>
                ))}
              </ul>
            </div>
          </motion.div>

          <motion.div {...reveal} className="mt-16 rounded-3xl bg-white/10 p-6 ring-1 ring-white/20 md:p-10">
            <h3 className="font-heading text-2xl font-bold md:text-3xl">{t('rdc_page.people.peoples_title')}</h3>
            <p className="mt-4 max-w-4xl leading-relaxed text-white/85">{t('rdc_page.people.text_peoples')}</p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {list<string[]>('rdc_page.people.groups').map((group) => (
                <li key={group} className="rounded-full border border-white/30 px-3 py-1 text-sm font-semibold text-white/90">{group}</li>
              ))}
            </ul>
          </motion.div>

          <motion.div {...reveal} className="mt-16 grid gap-5 md:grid-cols-[2fr_1fr]">
            <Photo photo="rumba" caption={t('rdc_page.people.rumba_caption')} className="aspect-[16/9]" />
            <Photo photo="rumbaUnesco" contain className="aspect-[16/9] md:aspect-auto" />
          </motion.div>
          <MoreGrid light first={6} className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {culture.map(({ name, text }, index) => (
              <motion.div key={name} {...reveal} transition={{ duration: 0.5, delay: (index % 3) * 0.08 }} className="rounded-3xl bg-white/10 p-6 ring-1 ring-white/20 backdrop-blur">
                <span className={cn('block h-1.5 w-12 rounded-full', ['bg-congo-yellow', 'bg-congo-red', 'bg-white'][index % 3])} aria-hidden="true" />
                <p className="mt-4 font-heading text-xl font-bold">{name}</p>
                <p className="mt-2 leading-relaxed text-white/80">{text}</p>
              </motion.div>
            ))}
          </MoreGrid>
        </div>
      </section>

      {/* Timeline */}
      <section className="section-container py-20">
        <div className="flex flex-col items-center gap-6 rounded-3xl border border-congo-blue/20 bg-congo-blue/5 px-6 py-10 text-center md:flex-row md:px-12 md:text-left">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-congo-blue text-white" aria-hidden="true"><History className="h-8 w-8" /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl md:text-3xl">{t('rdc_page.timeline.title')}</h2>
            <p className="mt-2 max-w-2xl leading-relaxed text-muted-foreground">{t('rdc_page.timeline.text')}</p>
          </div>
          <Button asChild variant="hero" size="lg">
            <Link to="/rdc-timeline">{t('rdc_page.timeline.action')}<ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" /></Link>
          </Button>
        </div>
      </section>

    </div>
  );
};

export default RdcPage;
