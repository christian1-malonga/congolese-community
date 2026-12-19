import { useEffect, useMemo, useState, type AnchorHTMLAttributes } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { useTranslation } from 'react-i18next';
import { FaFacebookF, FaWhatsapp } from 'react-icons/fa';
import { HiArrowLeft, HiArrowRight, HiCalendar, HiCheck, HiClock, HiLink, HiLocationMarker, HiNewspaper, HiPhotograph } from 'react-icons/hi';
import { getEventById, getEvents, getMediaUrl, getNews, getNewsArticleById, type Event, type NewsArticle, type PageMedia } from '@/api/api';
import { PostCard } from '@/components/PostCard';
import { MediaViewer, MediaWall } from '@/components/content/MediaGallery';
import { RegistrationCard } from '@/components/content/RegistrationCard';
import { todayKey } from '@/components/portal/labels';
import { Skeleton } from '@/components/ui/skeleton';
import { postDate } from '@/lib/utils';
import { usePageTitle } from '@/hooks/usePageTitle';

export type ContentDetailKind = 'news' | 'event';
type Content = Event | NewsArticle;

const dayOf = (content: Content) => (content.date || content.created_at).slice(0, 10);

/** « vendredi 7 août 2026 » */
const longDate = (value: string, language: string) => {
  const day = new Intl.DateTimeFormat(language.startsWith('en') ? 'en-GB' : 'fr-FR', { weekday: 'long' }).format(new Date(`${value}T00:00:00`));
  return `${day} ${postDate(value, language)}`;
};

/** A result written « RDC 37 – 18 Soudan » in the text is also shown as a scoreboard. */
const readScore = (text: string) => {
  const found = text.match(/RDC (\d+) – (\d+) (\p{L}+)/u);
  return found ? { ours: Number(found[1]), theirs: Number(found[2]), opponent: found[3] } : null;
};

const TextLink = ({ href = '', children }: AnchorHTMLAttributes<HTMLAnchorElement>) => href.startsWith('/')
  ? <Link to={href}>{children}</Link>
  : <a href={href} target="_blank" rel="noreferrer">{children}</a>;

const ShareBar = ({ title }: { title: string }) => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const url = window.location.href;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt(t('content_detail.copy_link'), url);
    }
  };
  const style = 'flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-primary transition-colors hover:border-congo-blue hover:text-congo-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue';
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-2 text-sm font-semibold text-muted-foreground">{t('content_detail.share')}</span>
      <a href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`} target="_blank" rel="noreferrer" aria-label="WhatsApp" className={style}><FaWhatsapp className="h-5 w-5" /></a>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer" aria-label="Facebook" className={style}><FaFacebookF className="h-4 w-4" /></a>
      <button type="button" onClick={copy} aria-label={t('content_detail.copy_link')} className={style}>{copied ? <HiCheck className="h-5 w-5 text-green-700" /> : <HiLink className="h-5 w-5" />}</button>
      <span role="status" className="text-sm font-semibold text-green-800">{copied && t('content_detail.copied')}</span>
    </div>
  );
};

const Scoreboard = ({ ours, theirs, opponent }: { ours: number; theirs: number; opponent: string }) => (
  <div className="mb-10 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl bg-primary px-4 py-6 text-center text-primary-foreground sm:gap-8 sm:px-10 sm:py-8">
    <p className="font-heading text-lg font-bold sm:text-2xl">RDC</p>
    <p className="whitespace-nowrap font-heading text-4xl font-bold tabular-nums sm:text-6xl">
      <span className={ours >= theirs ? 'text-congo-yellow-light' : 'text-white/70'}>{ours}</span>
      <span className="mx-2 text-white/40 sm:mx-4">–</span>
      <span className={theirs >= ours ? 'text-congo-yellow-light' : 'text-white/70'}>{theirs}</span>
    </p>
    <p className="font-heading text-lg font-bold [overflow-wrap:anywhere] sm:text-2xl">{opponent}</p>
  </div>
);

const prose = [
  'prose prose-lg prose-slate max-w-none leading-relaxed [overflow-wrap:anywhere]',
  'prose-p:text-foreground/90 prose-li:text-foreground/90 prose-li:marker:text-congo-blue prose-a:font-semibold prose-a:text-congo-blue',
  'prose-blockquote:border-l-4 prose-blockquote:border-congo-yellow prose-blockquote:font-heading prose-blockquote:text-xl prose-blockquote:font-semibold prose-blockquote:not-italic prose-blockquote:leading-snug',
  '[&_blockquote_p]:text-primary [&_blockquote_p]:before:content-none [&_blockquote_p]:after:content-none',
].join(' ');

export default function ContentDetailPage({ kind }: { kind: ContentDetailKind }) {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const [content, setContent] = useState<Content | null>(null);
  usePageTitle(content?.title);
  const [loading, setLoading] = useState(true);
  const [others, setOthers] = useState<Content[]>([]);
  const [viewer, setViewer] = useState<number | null>(null);
  const [broken, setBroken] = useState(false);
  const isEvent = kind === 'event';

  useEffect(() => {
    let active = true;
    const key = Number(id);
    // One page can open another one from its last section.
    window.scrollTo(0, 0);
    setLoading(true);
    setContent(null);
    setViewer(null);
    setBroken(false);
    const load = async () => {
      try {
        const result = Number.isFinite(key) ? await (isEvent ? getEventById(key) : getNewsArticleById(key)) : null;
        if (active) setContent(result);
      } catch {
        if (active) setContent(null);
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [id, isEvent]);

  useEffect(() => {
    let active = true;
    const list: Promise<Content[]> = isEvent ? getEvents() : getNews();
    list.then((items) => { if (active) setOthers(items.filter((item) => item.is_active !== false)); }).catch(() => { if (active) setOthers([]); });
    return () => { active = false; };
  }, [isEvent]);

  // The three pages published closest to this one.
  const related = useMemo(() => {
    if (!content) return [];
    const here = new Date(dayOf(content)).getTime();
    const distance = (item: Content) => Math.abs(new Date(dayOf(item)).getTime() - here);
    return others.filter((item) => item.id !== content.id).sort((a, b) => distance(a) - distance(b)).slice(0, 3).sort((a, b) => dayOf(b).localeCompare(dayOf(a)));
  }, [content, others]);

  const back = isEvent ? '/events' : '/news';
  const backLink = (
    <Link to={back} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-white/80 transition-colors hover:text-white">
      <HiArrowLeft className="h-5 w-5" />{t(isEvent ? 'content_detail.back_events' : 'content_detail.back_news')}
    </Link>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-background" aria-busy="true">
        <div className="bg-hero"><div className="section-container space-y-5 py-16 lg:py-24"><Skeleton className="h-5 w-40 bg-white/15" /><Skeleton className="h-12 w-full max-w-2xl bg-white/15" /><Skeleton className="h-12 w-2/3 max-w-xl bg-white/15" /></div></div>
        <div className="mx-auto max-w-3xl space-y-4 px-4 py-16"><Skeleton className="h-5 w-full" /><Skeleton className="h-5 w-full" /><Skeleton className="h-5 w-3/4" /></div>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="min-h-screen bg-background">
        <section className="bg-hero py-20 text-primary-foreground"><div className="section-container">{backLink}<h1 className="mt-6 text-4xl font-bold">{t('content_detail.not_found')}</h1></div></section>
      </div>
    );
  }

  const event = isEvent ? content as Event : null;
  const article = isEvent ? null : content as NewsArticle;
  const day = dayOf(content);
  const body = article?.content || event?.description || '';
  const score = readScore(body);
  const media = content.media ?? [];
  const cover = broken ? null : content.image_url || content.image;
  // An article made of one video has the first picture of this video as its cover.
  const videoOnly = Boolean(article) && media.length === 1 && media[0].type === 'video';
  const all: PageMedia[] = cover && !videoOnly ? [{ id: 0, url: cover, poster_url: null, type: 'image' }, ...media] : media;
  const upcoming = event !== null && event.date >= todayKey();
  const facts = event ? [
    { icon: HiCalendar, label: t('content_detail.date'), text: longDate(day, i18n.language) },
    ...(event.time ? [{ icon: HiClock, label: t('content_detail.time'), text: event.time }] : []),
    ...(event.location ? [{ icon: HiLocationMarker, label: t('content_detail.place'), text: event.location }] : []),
  ] : [];
  const photos = media.filter((item) => item.type === 'image').length;
  const videos = media.length - photos;

  return (
    <div className="min-h-screen bg-background">
      <section className="relative isolate overflow-hidden bg-hero text-primary-foreground">
        {cover && <img src={getMediaUrl(cover)} alt="" aria-hidden="true" className="absolute inset-0 -z-10 h-full w-full scale-110 object-cover opacity-30 blur-2xl" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy-800 via-navy-800/90 to-navy-800/60" />
        <div className="section-container py-8 md:py-12 lg:py-16">
          {backLink}
          <div className={cover ? 'mt-6 grid items-center gap-10 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16' : 'mt-8 max-w-4xl'}>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-3 text-sm font-semibold">
                <span className="rounded-full bg-congo-yellow px-3 py-1 text-navy-900">{event ? t(`events.categories.${event.category}`, event.category) : t('content_detail.news')}</span>
                {event
                  ? <span className="rounded-full border border-white/35 px-3 py-1">{t(upcoming ? 'content_detail.upcoming' : 'content_detail.past')}</span>
                  : <time dateTime={day} className="flex items-center gap-2 text-white/85"><HiCalendar className="h-5 w-5" />{postDate(day, i18n.language)}</time>}
              </p>
              <h1 className="mt-5 text-balance font-heading text-3xl font-bold leading-[1.12] tracking-tight [overflow-wrap:anywhere] sm:text-4xl lg:text-5xl">{content.title}</h1>
              {article?.excerpt && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/85 md:text-xl">{article.excerpt}</p>}
              {facts.length > 0 && (
                <dl className="mt-8 space-y-4">
                  {facts.map(({ icon: Icon, label, text }) => (
                    <div key={label} className="flex items-start gap-4">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-congo-yellow-light"><Icon className="h-6 w-6" /></span>
                      <div className="min-w-0"><dt className="text-sm text-white/70">{label}</dt><dd className="font-semibold leading-snug first-letter:uppercase [overflow-wrap:anywhere]">{text}</dd></div>
                    </div>
                  ))}
                </dl>
              )}
            </div>
            {cover && (
              <button type="button" disabled={videoOnly} onClick={() => setViewer(0)} aria-label={t('content_detail.enlarge')} className="group mx-auto block w-fit overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-congo-yellow disabled:cursor-default">
                <img src={getMediaUrl(cover)} alt={content.title} onError={() => setBroken(true)} className="max-h-[30rem] w-auto max-w-full transition-transform duration-500 group-enabled:group-hover:scale-[1.02] motion-reduce:transition-none lg:max-w-[26rem] xl:max-w-[30rem]" />
              </button>
            )}
          </div>
        </div>
        <div className="congo-stripe" />
      </section>

      <div className="section-container py-12 md:py-16">
        <div className="mx-auto max-w-3xl">
          {score && <Scoreboard {...score} />}
          <div className={prose}>
            {body ? <ReactMarkdown components={{ a: ({ href, children }) => <TextLink href={href}>{children}</TextLink> }}>{body}</ReactMarkdown> : <p>{t('content_detail.no_description')}</p>}
          </div>
          {event && upcoming && <div className="mt-10"><RegistrationCard event={event} /></div>}
        </div>

        {media.length > 0 && (
          <section className={`mx-auto mt-14 ${media.length > 2 && media.length !== 4 ? 'max-w-5xl' : 'max-w-3xl'}`}>
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 className="text-2xl font-bold md:text-3xl">{t(videos && !photos ? 'content_detail.in_video' : 'content_detail.in_pictures')}</h2>
              {media.length > 1 && <p className="text-sm text-muted-foreground">{[photos > 0 && t('content_detail.photos', { count: photos }), videos > 0 && t('content_detail.videos', { count: videos })].filter(Boolean).join(' · ')}</p>}
            </div>
            <MediaWall items={media} title={content.title} onOpen={(index) => setViewer(all.length - media.length + index)} />
          </section>
        )}

        <div className="mx-auto mt-12 flex max-w-3xl flex-wrap items-center justify-between gap-6 border-t border-border pt-8">
          <ShareBar title={content.title} />
          {content.album && (
            <Link to={`/gallery/${content.album.id}`} className="group inline-flex min-h-11 items-center gap-2 font-bold text-congo-blue hover:underline">
              <HiPhotograph className="h-5 w-5 shrink-0" />{t('content_detail.see_album')}<HiArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" />
            </Link>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="bg-muted/60 py-14 md:py-20">
          <div className="section-container">
            <h2 className="mb-8 text-2xl font-bold md:text-3xl">{t(isEvent ? 'content_detail.other_events' : 'content_detail.other_news')}</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
              {related.map((item) => (
                <PostCard
                  key={item.id}
                  to={`${back}/${item.id}`}
                  title={item.title}
                  text={'description' in item ? item.description : item.excerpt || item.content}
                  image={item.image_url || item.image}
                  icon={isEvent ? HiCalendar : HiNewspaper}
                  date={postDate(dayOf(item), i18n.language)}
                  action={t(isEvent ? 'events.see' : 'news.read')}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <MediaViewer items={all} title={content.title} index={viewer} onChange={setViewer} />
    </div>
  );
}
