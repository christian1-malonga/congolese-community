import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Briefcase, CalendarHeart, Camera, CheckCircle2, ClipboardList, Compass, Globe2, HandHeart,
  Heart, Images, Landmark, Mail, PartyPopper, Quote, Sparkles, Trophy, Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ContactBand } from '@/components/community/PageIntro';
import aboutUsImage from '../../about_picture/photo about.jpeg';
import presidentPhoto from '@/assets/president-photo.jpeg';
import { KeepNames } from '@/components/KeepNames';
import { getAboutContent, getEvents, getGalleryHighlights, getMediaUrl, getMembers, Member, type AboutContent } from '@/api/api';
import type { GalleryHighlight } from '@/types';

const FOUNDED = 2019;
/** The picture of a card follows the page it opens, so that it stays right when cards are added, moved or removed. */
const DO_SIGNS = {
  '/contact': { Icon: HandHeart, tone: 'bg-rose-100 text-rose-700' },
  '/events': { Icon: PartyPopper, tone: 'bg-amber-100 text-amber-700' },
  '/gallery': { Icon: Trophy, tone: 'bg-emerald-100 text-emerald-700' },
  '/services': { Icon: Landmark, tone: 'bg-indigo-100 text-indigo-700' },
  '/marketplace': { Icon: Briefcase, tone: 'bg-orange-100 text-orange-700' },
};
const OTHER_SIGN = { Icon: Sparkles, tone: 'bg-sky-100 text-sky-700' };
const VALUE_ICONS = [Heart, Sparkles, Users, Globe2];

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5 },
};

const photoOf = (member: Member | null) => (member && (member.image_url || member.image) ? getMediaUrl(member.image_url || member.image) : '');
const coverOf = (album: GalleryHighlight) => getMediaUrl(album.cover_image_url || album.cover_image);
const initials = (name: string) => name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase();

const SectionTitle = ({ eyebrow, title, light, center }: { eyebrow: string; title: string; light?: boolean; center?: boolean }) => (
  <div className={center ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
    <p className={`text-sm font-bold uppercase tracking-[0.2em] ${light ? 'text-congo-yellow' : 'text-congo-blue'}`}>{eyebrow}</p>
    <h2 className={`mt-3 text-balance font-heading text-3xl font-bold leading-tight md:text-4xl ${light ? 'text-white' : ''}`}>{title}</h2>
  </div>
);

export const AboutPage = () => {
  const { t } = useTranslation();
  const [members, setMembers] = useState<Member[]>([]);
  const [albums, setAlbums] = useState<GalleryHighlight[]>([]);
  const [eventCount, setEventCount] = useState<number | null>(null);
  const [about, setAbout] = useState<AboutContent | null>(null);
  const [failed, setFailed] = useState(false);

  const loadAbout = () => {
    setFailed(false);
    getAboutContent().then(setAbout).catch(() => setFailed(true));
  };

  useEffect(() => {
    loadAbout();
    getMembers().then(setMembers).catch(() => undefined);
    getGalleryHighlights().then(setAlbums).catch(() => undefined);
    getEvents().then((events) => setEventCount(events.length)).catch(() => undefined);
  }, []);

  const current = members.filter((member) => member.is_current);
  const president = current.find((member) => member.position === 'presidency' && /pr[ée]sident/i.test(member.role) && !/vice/i.test(member.role)) ?? null;
  const covers = albums.filter((album) => album.cover_image_url || album.cover_image);
  const recent = [...covers].sort((a, b) => (b.event_date ?? b.created_at).localeCompare(a.event_date ?? a.created_at)).slice(0, 4);

  const stats = [
    { value: String(FOUNDED), label: t('about_page.stats.founded') },
    { value: String(new Date().getFullYear() - FOUNDED), label: t('about_page.stats.years') },
    ...(eventCount ? [{ value: String(eventCount), label: t('about_page.stats.events') }] : []),
    ...(albums.length ? [{ value: String(albums.length), label: t('about_page.stats.albums') }] : []),
  ];

  if (!about) {
    return (
      <div className="min-h-screen bg-background">
        <section className="bg-hero py-24 text-center text-primary-foreground">
          {failed ? (
            <div className="section-container">
              <p className="text-lg">{t('about_page.error')}</p>
              <Button variant="hero-outline" className="mt-4" onClick={loadAbout}>{t('about_page.retry')}</Button>
            </div>
          ) : (
            <div className="section-container mx-auto max-w-3xl space-y-4" aria-busy="true">
              <div className="mx-auto h-12 w-3/4 animate-pulse rounded-xl bg-white/10" />
              <div className="mx-auto h-5 w-2/3 animate-pulse rounded bg-white/10" />
            </div>
          )}
        </section>
      </div>
    );
  }

  const heroImage = about.hero_image ? getMediaUrl(about.hero_image) : aboutUsImage;
  const advisorPhoto = about.advisor_photo ? getMediaUrl(about.advisor_photo) : '';

  return (
    <div className="min-h-screen overflow-x-clip bg-background">
      {/* Hero */}
      <section className="bg-hero text-primary-foreground">
        <div className="section-container grid items-center gap-12 py-14 md:py-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:py-24">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="min-w-0 text-center lg:text-left">
            <div className="congo-stripe mx-auto mb-6 w-24 rounded-full lg:mx-0" />
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary-foreground/70">{t('about_page.eyebrow')}</p>
            <h1 className="mt-3 text-balance font-heading text-4xl font-bold leading-tight md:text-5xl lg:text-6xl"><KeepNames>{about.title}</KeepNames></h1>
            <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-primary-foreground/85 lg:mx-0">{about.intro}</p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <Button asChild variant="hero" size="lg" className="bg-congo-yellow text-[#0b2447] hover:bg-congo-yellow/90">
                <Link to="/census"><ClipboardList className="mr-2 h-5 w-5" />{t('about_page.join')}</Link>
              </Button>
              <Button asChild variant="hero-outline" size="lg">
                <Link to="/committee">{t('about_page.see_committee')}<ArrowRight className="ml-2 h-5 w-5" /></Link>
              </Button>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, delay: 0.1 }} className="min-w-0">
            <img src={heroImage} alt={t('about_page.image_alt')} className="h-auto w-full rounded-3xl shadow-2xl ring-1 ring-white/10" />
          </motion.div>
        </div>

        <div className="border-t border-white/10">
          <dl className="section-container grid grid-cols-2 gap-px py-2 md:grid-cols-4">
            {stats.map(({ value, label }) => (
              <div key={label} className="px-2 py-5 text-center">
                <dd className="font-heading text-3xl font-bold text-white md:text-4xl">{value}</dd>
                <dt className="mt-1 text-xs font-semibold uppercase tracking-wider text-primary-foreground/70">{label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Mission */}
      <section className="section-container py-16 md:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <motion.div {...reveal} className="min-w-0">
            <SectionTitle eyebrow={t('about_page.mission_eyebrow')} title={about.mission_title} />
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{about.mission_text}</p>
            <ul className="mt-6 space-y-3">
              {about.mission_points.map((point) => (
                <li key={point} className="flex gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                  <span className="leading-relaxed">{point}</span>
                </li>
              ))}
            </ul>
          </motion.div>
          {about.mission_quote && <motion.figure {...reveal} className="min-w-0 rounded-[2rem] bg-[#0b2447] p-8 text-white shadow-xl md:p-12">
            <Quote className="h-10 w-10 text-congo-yellow" aria-hidden="true" />
            <blockquote className="mt-5 text-balance font-heading text-2xl font-semibold leading-snug md:text-3xl">{about.mission_quote}</blockquote>
            <figcaption className="mt-6 flex items-center gap-3 text-sm font-semibold text-white/70">
              <span className="congo-stripe w-12 rounded-full" aria-hidden="true" />NEUCA
            </figcaption>
          </motion.figure>}
        </div>
      </section>

      {/* What we do */}
      <section className="bg-muted/40 py-16 md:py-24">
        <div className="section-container">
          <SectionTitle eyebrow={t('about_page.do_eyebrow')} title={t('about_page.do_title')} center />
          <div className="mt-12 flex flex-wrap justify-center gap-5">
            {about.activities.map((action, index) => {
              const { Icon, tone } = DO_SIGNS[action.link as keyof typeof DO_SIGNS] ?? OTHER_SIGN;
              return (
                <motion.div key={action.title} {...reveal} transition={{ duration: 0.45, delay: (index % 3) * 0.08 }} className="w-full sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]">
                  <Link to={action.link || '/'} className="group flex h-full flex-col rounded-3xl border border-border bg-card p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl">
                    <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tone}`}><Icon className="h-6 w-6" aria-hidden="true" /></span>
                    <h3 className="mt-5 font-heading text-xl font-bold">{action.title}</h3>
                    <p className="mt-2 flex-1 leading-relaxed text-muted-foreground">{action.text}</p>
                    <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-congo-blue">
                      {t('about_page.discover')}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                    </span>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="section-container py-16 md:py-24">
        <SectionTitle eyebrow={t('about_page.values_eyebrow')} title={t('about_page.values_title')} center />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {about.values.map((value, index) => {
            const Icon = VALUE_ICONS[index % VALUE_ICONS.length];
            return (
              <motion.div key={value.title} {...reveal} transition={{ duration: 0.45, delay: index * 0.07 }} className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 text-center shadow-sm">
                <span className="absolute inset-x-0 top-0 h-1.5 congo-stripe" aria-hidden="true" />
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-congo-blue/10 text-congo-blue"><Icon className="h-7 w-7" aria-hidden="true" /></span>
                <h3 className="mt-4 font-heading text-xl font-bold">{value.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{value.text}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Leaders */}
      <section className="bg-muted/40 py-16 md:py-24">
        <div className="section-container">
          <SectionTitle eyebrow={t('about_page.guides_eyebrow')} title={t('about_page.guides_title')} center />
          <div className={`mt-12 grid gap-6 ${about.advisor_name ? 'lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]' : 'mx-auto max-w-3xl'}`}>
            <motion.article {...reveal} className="grid overflow-hidden rounded-[2rem] bg-[#0b2447] text-white shadow-xl sm:grid-cols-[minmax(0,15rem)_1fr]">
              <div className="aspect-[4/5] sm:aspect-auto sm:min-h-[22rem]">
                <img
                  src={photoOf(president) || presidentPhoto}
                  alt={president?.name ?? 'Christian Malonga'}
                  onError={(event) => { if (!event.currentTarget.src.endsWith(presidentPhoto)) event.currentTarget.src = presidentPhoto; }}
                  className="h-full w-full object-cover"
                  style={{ objectPosition: president?.focus_position || '50% 15%' }}
                />
              </div>
              <div className="flex flex-col justify-center gap-4 p-7 md:p-9">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-congo-yellow">{t('about_page.president_label')}</p>
                <div>
                  <h3 className="font-heading text-3xl font-bold text-white">{president?.name ?? 'Christian Malonga'}</h3>
                  <p className="mt-1 text-white/70">{t('about_page.president_role')}{president?.academic_year ? ` · ${president.academic_year}` : ''}</p>
                </div>
                {about.president_quote && (
                  <p className="flex gap-3 text-lg leading-relaxed text-white/90">
                    <Quote className="h-6 w-6 shrink-0 text-congo-yellow" aria-hidden="true" />
                    {about.president_quote}
                  </p>
                )}
              </div>
            </motion.article>

            {about.advisor_name && <motion.article {...reveal} transition={{ duration: 0.5, delay: 0.1 }} className="flex flex-col items-center gap-5 rounded-[2rem] border border-congo-yellow/50 bg-gradient-to-br from-amber-50 to-card p-7 text-center shadow-sm md:p-9">
              <div className="h-36 w-36 overflow-hidden rounded-3xl bg-congo-blue shadow-lg ring-4 ring-white">
                {advisorPhoto
                  ? <img src={advisorPhoto} alt={about.advisor_name} className="h-full w-full object-cover object-top" />
                  : <span className="flex h-full w-full items-center justify-center font-heading text-4xl font-bold text-white">{initials(about.advisor_name)}</span>}
              </div>
              <div>
                <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-amber-700"><Compass className="h-4 w-4" aria-hidden="true" />{t('about_page.advisor_label')}</p>
                <h3 className="mt-2 font-heading text-3xl font-bold">{about.advisor_name}</h3>
                {about.advisor_role && <p className="mt-1 font-semibold text-congo-blue">{about.advisor_role}</p>}
              </div>
              <p className="leading-relaxed text-muted-foreground">{about.advisor_text}</p>
            </motion.article>}
          </div>
          <div className="mt-8 text-center">
            <Button asChild variant="outline" size="lg"><Link to="/committee"><Users className="mr-2 h-5 w-5" />{t('about_page.see_committee')}</Link></Button>
          </div>
        </div>
      </section>

      {/* History */}
      <section className="section-container py-16 md:py-24">
        <SectionTitle eyebrow={t('about_page.history_eyebrow')} title={t('about_page.history_title')} center />
        <ol className="relative mx-auto mt-12 max-w-3xl space-y-6 border-l-2 border-congo-blue/20 pl-8 md:pl-10">
          {about.history.map((step, index) => (
            <motion.li key={step.year} {...reveal} transition={{ duration: 0.45, delay: index * 0.06 }} className="relative">
              <span className={`absolute -left-[2.6rem] top-5 flex h-6 w-6 items-center justify-center rounded-full border-4 border-background md:-left-[3.1rem] ${index === about.history.length - 1 ? 'bg-congo-yellow' : 'bg-congo-blue'}`} aria-hidden="true" />
              <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
                <p className="inline-flex items-center gap-2 rounded-full bg-congo-blue/10 px-3 py-1 text-sm font-bold text-congo-blue"><CalendarHeart className="h-4 w-4" aria-hidden="true" />{step.year}</p>
                <h3 className="mt-3 font-heading text-xl font-bold">{step.title}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{step.text}</p>
              </div>
            </motion.li>
          ))}
        </ol>
      </section>

      {/* Moments */}
      {recent.length > 0 && (
        <section className="bg-muted/40 py-16 md:py-24">
          <div className="section-container">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <SectionTitle eyebrow={t('about_page.moments_eyebrow')} title={t('about_page.moments_title')} />
              <Button asChild variant="outline"><Link to="/gallery"><Images className="mr-2 h-4 w-4" />{t('about_page.all_photos')}</Link></Button>
            </div>
            <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
              {recent.map((album, index) => (
                <motion.div key={album.id} {...reveal} transition={{ duration: 0.45, delay: index * 0.07 }}>
                  <Link to={`/gallery/${album.id}`} className="group relative block aspect-[4/5] overflow-hidden rounded-3xl bg-muted shadow-sm">
                    <img src={coverOf(album)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-4 pt-16">
                      <Camera className="mb-1 h-4 w-4 text-congo-yellow" aria-hidden="true" />
                      <span className="line-clamp-2 font-heading text-sm font-bold text-white md:text-base">{album.title}</span>
                    </span>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="pt-16 md:pt-24">
        <ContactBand
          icon={<Heart className="h-8 w-8" />}
          title={about.cta_title || t('about_page.cta_title')}
          text={about.cta_text}
          action={(
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild variant="hero" size="lg"><Link to="/census"><ClipboardList className="mr-2 h-5 w-5" />{t('about_page.join')}</Link></Button>
              <Button asChild variant="outline" size="lg"><Link to="/contact"><Mail className="mr-2 h-5 w-5" />{t('about_page.contact')}</Link></Button>
            </div>
          )}
        />
      </div>
    </div>
  );
};
