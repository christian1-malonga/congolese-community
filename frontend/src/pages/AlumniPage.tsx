import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { GraduationCap, Images, Search, Users } from 'lucide-react';
import { getAlumni, getMediaUrl, type AlumniMember } from '@/api/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ShowMore } from '@/components/ShowMore';
import { useShowMore } from '@/hooks/useShowMore';
import { ContactBand, PageIntro } from '@/components/community/PageIntro';
import { initials } from '@/components/marketplace/shared';
import { cn } from '@/lib/utils';

/** The graduation album of Congolese Excellence 2026. */
const CEREMONY_ALBUM = '/gallery/160';

export const AlumniPage = () => {
  const { t, i18n } = useTranslation();
  const [alumni, setAlumni] = useState<AlumniMember[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [year, setYear] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    getAlumni().then(setAlumni).catch(() => setFailed(true));
  }, []);

  const list = useMemo(() => alumni ?? [], [alumni]);
  // A promotion is the month of its graduation (« 2026-06 »), or the year alone when no date is known.
  const promotionOf = (item: AlumniMember) => item.graduation_date?.slice(0, 7) || item.academic_year;
  const years = useMemo(() => [...new Set(list.map(promotionOf).filter(Boolean))].sort().reverse(), [list]);
  const promotionName = (value: string) => {
    if (!/^\d{4}-\d{2}$/.test(value)) return value;
    const [year, month] = value.split('-').map(Number);
    return new Date(year, month - 1, 1).toLocaleDateString(i18n.language?.startsWith('en') ? 'en-GB' : 'fr-FR', { month: 'long', year: 'numeric' });
  };
  // A diploma reads "Licence en Architecture": the field is what follows « en ».
  const fields = useMemo(() => new Set(list.map((item) => item.role.replace(/^.*?\ben\s+/i, '').replace(/\s*\(.*\)$/, ''))), [list]);
  const query = search.trim().toLowerCase();
  const matching = list.filter((item) => (year === 'all' || promotionOf(item) === year) && `${item.name} ${item.role}`.toLowerCase().includes(query));
  const inOrder = years.flatMap((value) => matching.filter((item) => promotionOf(item) === value));
  const { shown, left, more } = useShowMore(inOrder, 12, 'alumni');

  return (
    <div className="min-h-screen bg-background">
      <PageIntro
        eyebrow={t('community_pages.alumni.eyebrow')}
        title={t('community_pages.alumni.title')}
        description={t('community_pages.alumni.description')}
        stats={list.length ? [
          { value: list.length, label: t('community_pages.alumni.stat_graduates', { count: list.length }) },
          { value: years.length, label: t('community_pages.alumni.stat_years', { count: years.length }) },
          { value: fields.size, label: t('community_pages.alumni.stat_fields', { count: fields.size }) },
        ] : undefined}
      />

      <section className="section-container py-12 md:py-16">
        {alumni === null ? (
          failed ? <p className="py-16 text-center text-muted-foreground">{t('community_pages.load_error')}</p> : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{[1, 2, 3, 4, 5, 6, 7, 8].map((item) => <div key={item} className="aspect-[4/5] animate-pulse rounded-3xl bg-muted" />)}</div>
          )
        ) : list.length === 0 ? (
          <div className="rounded-3xl bg-card px-6 py-14 text-center shadow-[var(--shadow-card)]">
            <GraduationCap className="mx-auto h-12 w-12 text-congo-blue/50" aria-hidden="true" />
            <p className="mt-4 text-muted-foreground">{t('community_pages.alumni.empty')}</p>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-wrap gap-2" role="group" aria-label={t('community_pages.alumni.filter_label')}>
                {['all', ...years].map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={year === value}
                    onClick={() => setYear(value)}
                    className={cn('min-h-10 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue focus-visible:ring-offset-2',
                      year === value ? 'border-congo-blue bg-congo-blue text-white' : 'border-border bg-card hover:border-congo-blue/50')}
                  >
                    {value === 'all' ? t('community_pages.alumni.all_years') : t('community_pages.alumni.class_of', { year: promotionName(value) })}
                  </button>
                ))}
              </div>
              <div className="relative w-full md:max-w-xs">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('community_pages.alumni.search')} aria-label={t('community_pages.alumni.search')} className="h-11 rounded-full bg-card pl-9" />
              </div>
            </div>

            {years.filter((value) => year === 'all' || value === year).map((value) => {
              const group = shown.filter((item) => promotionOf(item) === value);
              if (!group.length) return null;
              return (
                <div key={value} className="mt-10">
                  <div className="flex items-baseline gap-3">
                    <h2 className="text-2xl md:text-3xl">{t('community_pages.alumni.class_of', { year: promotionName(value) })}</h2>
                    <span className="text-sm font-semibold text-muted-foreground">{t('community_pages.alumni.count', { count: inOrder.filter((item) => promotionOf(item) === value).length })}</span>
                  </div>
                  <ul className="mt-6 grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
                    {group.map((item) => {
                      const picture = item.image_url || item.image;
                      return (
                        <li key={item.id} className="flex flex-col overflow-hidden rounded-3xl bg-card shadow-[var(--shadow-card)]">
                          {picture ? (
                            // The community's poster, shown whole and untouched.
                            <a href={getMediaUrl(picture)} target="_blank" rel="noopener noreferrer" className="block bg-muted" aria-label={t('community_pages.alumni.open_poster', { name: item.name })}>
                              <img src={getMediaUrl(picture)} alt={t('community_pages.alumni.poster_alt', { name: item.name })} loading="lazy" className="block h-auto w-full" />
                            </a>
                          ) : (
                            <span className="flex aspect-[4/5] items-center justify-center bg-hero font-heading text-4xl font-bold text-white/80" aria-hidden="true">{initials(item.name)}</span>
                          )}
                          <div className="flex flex-1 flex-col p-4">
                            <p className="line-clamp-2 break-words font-heading text-base font-bold leading-tight sm:text-lg">{item.name}</p>
                            <p className="mt-1 line-clamp-2 break-words text-xs leading-snug text-muted-foreground sm:text-sm">{item.role}</p>
                            {item.bio && <p title={item.bio} className="mt-3 w-fit max-w-full truncate rounded-lg bg-congo-yellow/90 px-2 py-1 text-xs font-bold leading-snug text-black">{item.bio}</p>}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
            <ShowMore left={left} onMore={more} />
            {shown.length === 0 && <p className="mt-10 text-center text-muted-foreground">{t('community_pages.alumni.no_match')}</p>}
          </>
        )}
      </section>

      <section className="section-container pb-12">
        <div className="grid gap-6 rounded-3xl bg-card p-6 shadow-[var(--shadow-card)] md:grid-cols-[auto_1fr_auto] md:items-center md:p-10">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-congo-yellow/20 text-congo-blue" aria-hidden="true"><Images className="h-7 w-7" /></span>
          <div>
            <h2 className="text-2xl">{t('community_pages.alumni.ceremony_title')}</h2>
            <p className="mt-2 leading-relaxed text-muted-foreground">{t('community_pages.alumni.ceremony_text')}</p>
          </div>
          <Button asChild variant="outline" size="lg"><Link to={CEREMONY_ALBUM}>{t('community_pages.alumni.ceremony_button')}</Link></Button>
        </div>
      </section>

      <ContactBand
        icon={<Users className="h-8 w-8" />}
        title={t('community_pages.alumni.cta_title')}
        text={t('community_pages.alumni.cta_text')}
        action={<Button asChild variant="hero" size="lg"><Link to="/contact">{t('community_pages.contact_committee')}</Link></Button>}
      />
    </div>
  );
};

export default AlumniPage;
