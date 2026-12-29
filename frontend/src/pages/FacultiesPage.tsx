import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ClipboardList, ExternalLink, GraduationCap, Info, Search, Users, X } from 'lucide-react';
import { getFaculties, type Faculty } from '@/api/api';
import { Button } from '@/components/ui/button';
import { ContactBand, PageIntro } from '@/components/community/PageIntro';
import { AREAS, AREA_TONES, FACULTY_ICONS, NEU_WEBSITE, plain, type Area } from '@/components/faculties/facultyMeta';
import { cn } from '@/lib/utils';
import { KeepNames } from '@/components/KeepNames';

const FacultyCard = ({ faculty, matching }: { faculty: Faculty; matching: number }) => {
  const { t } = useTranslation();
  const Icon = FACULTY_ICONS[faculty.icon] ?? GraduationCap;
  const tone = AREA_TONES[faculty.area];
  return (
    <Link
      to={`/faculties/${faculty.id}`}
      className="group flex h-full flex-col rounded-2xl border border-border bg-card p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-congo-blue/40 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue focus-visible:ring-offset-2"
    >
      <div className="flex items-start justify-between gap-3">
        <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-xl', tone.tile)} aria-hidden="true">
          <Icon className="h-6 w-6" />
        </span>
        <span className={cn('rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset', tone.badge)}>
          {t(`faculties_page.areas.${faculty.area}`)}
        </span>
      </div>
      {/* The name and the text share the same lines: a long name does not make the card taller. */}
      <div className="mt-5 line-clamp-4 break-words">
        <h2 className="mb-2 text-lg font-bold leading-snug text-foreground transition-colors group-hover:text-congo-blue">{faculty.name}</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">{faculty.description}</p>
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-5 text-sm">
        <span className="font-semibold text-foreground">{t('faculties_page.departments_count', { count: faculty.departments.length })}</span>
        {faculty.congolese_students > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-congo-blue/10 px-2.5 py-0.5 text-xs font-semibold text-congo-blue">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {t('faculties_page.students_count', { count: faculty.congolese_students })}
          </span>
        )}
      </div>
      {matching > 0 && (
        <p className="mt-3 rounded-lg bg-congo-yellow/15 px-3 py-1.5 text-xs font-semibold text-amber-900">
          {t('faculties_page.matching', { count: matching })}
        </p>
      )}
      <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-congo-blue">
        {t('faculties_page.open')}
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
      </span>
    </Link>
  );
};

export const FacultiesPage = () => {
  const { t } = useTranslation();
  const [faculties, setFaculties] = useState<Faculty[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [area, setArea] = useState<Area | 'all'>('all');

  useEffect(() => {
    getFaculties().then(setFaculties).catch(() => setFailed(true));
  }, []);

  const list = useMemo(() => faculties ?? [], [faculties]);
  const words = plain(query.trim());

  // Each faculty with the number of its departments that match the search.
  const results = useMemo(() => list
    .filter((faculty) => area === 'all' || faculty.area === area)
    .map((faculty) => {
      if (!words) return { faculty, matching: 0, shown: true };
      const matching = faculty.departments.filter((item) => plain(item.name).includes(words)).length;
      return { faculty, matching, shown: matching > 0 || plain(`${faculty.name} ${faculty.description}`).includes(words) };
    })
    .filter((item) => item.shown), [list, area, words]);

  const totalDepartments = list.reduce((sum, faculty) => sum + faculty.departments.length, 0);
  const totalStudents = list.reduce((sum, faculty) => sum + faculty.congolese_students, 0);
  const usedAreas = AREAS.filter((key) => list.some((faculty) => faculty.area === key));

  return (
    <div className="min-h-screen bg-background">
      <PageIntro
        eyebrow={t('faculties_page.eyebrow')}
        title={t('faculties_page.title')}
        description={t('faculties_page.description')}
        stats={faculties ? [
          { value: list.length, label: t('faculties_page.stats.faculties', { count: list.length }) },
          { value: totalDepartments, label: t('faculties_page.stats.departments', { count: totalDepartments }) },
          ...(totalStudents > 0 ? [{ value: totalStudents, label: t('faculties_page.stats.students', { count: totalStudents }) }] : []),
        ] : undefined}
      />

      <section className="section-container py-12 md:py-16">
        <div className="mx-auto max-w-3xl">
          <label htmlFor="faculty-search" className="sr-only">{t('faculties_page.search')}</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              id="faculty-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('faculties_page.search')}
              className="h-12 w-full rounded-full border border-border bg-card pl-12 pr-12 text-base shadow-sm focus:border-congo-blue focus:outline-none focus:ring-2 focus:ring-congo-blue/30"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={t('faculties_page.clear')}
                className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {usedAreas.length > 1 && (
            <div className="mt-5 flex flex-wrap justify-center gap-2" role="group" aria-label={t('faculties_page.all')}>
              {(['all', ...usedAreas] as const).map((key) => {
                const count = key === 'all' ? list.length : list.filter((faculty) => faculty.area === key).length;
                const active = area === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setArea(key)}
                    className={cn(
                      'inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue focus-visible:ring-offset-2',
                      active ? 'border-congo-blue bg-congo-blue text-white' : 'border-border bg-card text-foreground hover:border-congo-blue/50',
                    )}
                  >
                    {key === 'all' ? t('faculties_page.all') : t(`faculties_page.areas.${key}`)}
                    <span className={cn('rounded-full px-1.5 text-xs', active ? 'bg-white/20' : 'bg-muted')}>{count}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-10">
          {failed && <p className="py-16 text-center text-muted-foreground">{t('faculties_page.error')}</p>}
          {!faculties && !failed && <p className="py-16 text-center text-muted-foreground">{t('faculties_page.loading')}</p>}
          {faculties && results.length === 0 && (
            <div className="mx-auto max-w-md py-16 text-center">
              <GraduationCap className="mx-auto h-12 w-12 text-muted-foreground/40" aria-hidden="true" />
              <h2 className="mt-4 text-xl font-bold">{t('faculties_page.empty_title')}</h2>
              <p className="mt-2 text-muted-foreground">{t('faculties_page.empty_text')}</p>
            </div>
          )}
          {results.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {results.map(({ faculty, matching }) => <FacultyCard key={faculty.id} faculty={faculty} matching={matching} />)}
            </div>
          )}
        </div>

        <p className="mx-auto mt-12 flex max-w-3xl items-start gap-3 rounded-2xl border border-border bg-muted/40 p-4 text-sm leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-congo-blue" aria-hidden="true" />
          <span>
            {t('faculties_page.official_note')}{' '}
            <a href={NEU_WEBSITE} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 py-2 font-semibold text-congo-blue hover:underline">
              <span><KeepNames>{t('faculties_page.official_site')}</KeepNames></span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </span>
        </p>
      </section>

      <ContactBand
        icon={<ClipboardList className="h-8 w-8" />}
        title={t('faculties_page.census_title')}
        text={t('faculties_page.census_text')}
        action={<Button asChild variant="hero" size="lg"><Link to="/census">{t('faculties_page.census_action')}</Link></Button>}
      />
    </div>
  );
};

export default FacultiesPage;
