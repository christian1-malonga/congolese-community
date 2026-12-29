import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ChevronDown, ClipboardList, Clock, ExternalLink, GraduationCap, Languages, Search, UserRound, Users } from 'lucide-react';
import { getFaculties, type Faculty, type FacultyDepartment } from '@/api/api';
import { Button } from '@/components/ui/button';
import { ContactBand } from '@/components/community/PageIntro';
import { AREA_TONES, FACULTY_ICONS, NEU_WEBSITE, plain } from '@/components/faculties/facultyMeta';
import { cn } from '@/lib/utils';
import { usePageTitle } from '@/hooks/usePageTitle';
import { KeepNames } from '@/components/KeepNames';

const useFaculties = () => {
  const [faculties, setFaculties] = useState<Faculty[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    getFaculties().then(setFaculties).catch(() => setFailed(true));
  }, []);
  return { faculties, failed };
};

/** A fact shown only when the committee has filled it in the admin. */
const Fact = ({ icon: Icon, label, value }: { icon: typeof Clock; label: string; value: string }) =>
  value ? (
    <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-4">
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-congo-blue" aria-hidden="true" />
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="mt-0.5 font-semibold text-foreground">{value}</p>
      </div>
    </div>
  ) : null;

const DepartmentRow = ({ department, open, onToggle }: { department: FacultyDepartment; open: boolean; onToggle: () => void }) => {
  const { t } = useTranslation();
  const panelId = `department-${department.id}`;
  return (
    <li id={panelId} className={cn('scroll-mt-28 rounded-2xl border bg-card transition-colors', open ? 'border-congo-blue/40 shadow-sm' : 'border-border')}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={`${panelId}-body`}
        className="flex w-full items-center gap-4 rounded-2xl px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue"
      >
        <GraduationCap className="h-5 w-5 shrink-0 text-congo-blue" aria-hidden="true" />
        <span className="min-w-0 flex-1 font-semibold text-foreground">{department.name}</span>
        <ChevronDown className={cn('h-5 w-5 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} aria-hidden="true" />
      </button>
      {open && (
        <div id={`${panelId}-body`} className="border-t border-border px-5 pb-5 pt-4">
          {department.description && <p className="leading-relaxed text-muted-foreground">{department.description}</p>}
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Fact icon={Languages} label={t('faculties_page.facts.language')} value={department.teaching_language} />
            <Fact icon={Clock} label={t('faculties_page.facts.duration')} value={department.duration} />
            <Fact icon={UserRound} label={t('faculties_page.facts.head')} value={department.head} />
          </div>
          {department.official_url && (
            <a
              href={department.official_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-congo-blue hover:underline"
            >
              {t('faculties_page.official_courses')}
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </div>
      )}
    </li>
  );
};

export const FacultyDetailPage = () => {
  const { t } = useTranslation();
  const { facultyId } = useParams();
  const { hash } = useLocation();
  const { faculties, failed } = useFaculties();
  const [query, setQuery] = useState('');
  const [openIds, setOpenIds] = useState<number[]>([]);

  const faculty = faculties?.find((item) => String(item.id) === facultyId);
  usePageTitle(faculty?.name);

  // A link to #department-12 opens that department and scrolls to it.
  useEffect(() => {
    const id = Number(hash.replace('#department-', ''));
    if (!faculty || !id) return;
    setOpenIds((previous) => (previous.includes(id) ? previous : [...previous, id]));
    requestAnimationFrame(() => document.getElementById(`department-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, [faculty, hash]);

  const departments = useMemo(() => {
    const words = plain(query.trim());
    return (faculty?.departments ?? []).filter((item) => !words || plain(`${item.name} ${item.description}`).includes(words));
  }, [faculty, query]);

  if (failed || (faculties && !faculty)) {
    return (
      <div className="section-container flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
        <GraduationCap className="h-12 w-12 text-muted-foreground/40" aria-hidden="true" />
        <p className="mt-4 text-lg text-muted-foreground">{failed ? t('faculties_page.error') : t('faculties_page.not_found')}</p>
        <Button asChild variant="hero" className="mt-6"><Link to="/faculties">{t('faculties_page.back')}</Link></Button>
      </div>
    );
  }
  if (!faculty) return <p className="section-container py-24 text-center text-muted-foreground">{t('faculties_page.loading')}</p>;

  const Icon = FACULTY_ICONS[faculty.icon] ?? GraduationCap;
  const tone = AREA_TONES[faculty.area];
  const toggle = (id: number) => setOpenIds((previous) => (previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]));

  return (
    <div className="min-h-screen bg-background">
      <section className="relative overflow-hidden bg-hero text-primary-foreground">
        <div className="section-container relative py-12 md:py-16">
          <Link to="/faculties" className="inline-flex items-center gap-2 text-sm font-semibold text-primary-foreground/80 hover:text-primary-foreground">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t('faculties_page.back')}
          </Link>
          <div className="mt-6 flex flex-col gap-5 md:flex-row md:items-center">
            <span className={cn('flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl', tone.tile)} aria-hidden="true">
              <Icon className="h-8 w-8" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary-foreground/70">{t(`faculties_page.areas.${faculty.area}`)}</p>
              <h1 className="mt-1 text-balance font-heading text-3xl font-bold leading-tight md:text-4xl lg:text-5xl">{faculty.name}</h1>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3 text-sm font-semibold">
            <span className="rounded-full border border-white/15 bg-white/10 px-4 py-1.5">{t('faculties_page.departments_count', { count: faculty.departments.length })}</span>
            {faculty.congolese_students > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-4 py-1.5">
                <Users className="h-4 w-4" aria-hidden="true" />
                {t('faculties_page.students_count', { count: faculty.congolese_students })}
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="section-container grid gap-10 py-12 md:py-16 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="text-2xl md:text-3xl">{t('faculties_page.departments_title')}</h2>
            {faculty.departments.length > 5 && (
              <div className="relative sm:w-72">
                <label htmlFor="department-search" className="sr-only">{t('faculties_page.search_departments')}</label>
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input
                  id="department-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t('faculties_page.search_departments')}
                  className="h-10 w-full rounded-full border border-border bg-card pl-10 pr-4 text-sm focus:border-congo-blue focus:outline-none focus:ring-2 focus:ring-congo-blue/30"
                />
              </div>
            )}
          </div>
          {departments.length > 0 ? (
            <ul className="mt-6 space-y-3">
              {departments.map((department) => (
                <DepartmentRow key={department.id} department={department} open={openIds.includes(department.id)} onToggle={() => toggle(department.id)} />
              ))}
            </ul>
          ) : (
            <p className="mt-6 rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">{t('faculties_page.no_departments')}</p>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
          {faculty.description && (
            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="text-lg">{t('faculties_page.about')}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{faculty.description}</p>
            </div>
          )}
          <Fact icon={UserRound} label={t('faculties_page.facts.dean')} value={faculty.dean} />
          <Fact icon={Languages} label={t('faculties_page.facts.language')} value={faculty.teaching_language} />
          <Fact icon={Clock} label={t('faculties_page.facts.duration')} value={faculty.duration} />
          <div className="rounded-2xl border border-congo-blue/20 bg-congo-blue/5 p-5 text-sm">
            <p className="flex items-start gap-2 font-semibold text-foreground">
              <Users className="mt-0.5 h-4 w-4 shrink-0 text-congo-blue" aria-hidden="true" />
              {faculty.congolese_students > 0
                ? t('faculties_page.community_here', { count: faculty.congolese_students })
                : t('faculties_page.community_none')}
            </p>
          </div>
          <Button asChild variant="outline" className="w-full">
            <a href={faculty.official_url || NEU_WEBSITE} target="_blank" rel="noopener noreferrer">
              <span><KeepNames>{faculty.official_url ? t('faculties_page.official_page') : t('faculties_page.official_site')}</KeepNames></span>
              <ExternalLink className="ml-2 h-4 w-4" aria-hidden="true" />
            </a>
          </Button>
        </aside>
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

/** Old links to /departments/:id lead to the department inside its faculty. */
export const DepartmentRedirect = () => {
  const { departmentId } = useParams();
  const { faculties, failed } = useFaculties();
  if (!faculties && !failed) return null;
  const faculty = faculties?.find((item) => item.departments.some((department) => String(department.id) === departmentId));
  return <Navigate replace to={faculty ? `/faculties/${faculty.id}#department-${departmentId}` : '/faculties'} />;
};

/** Old links to /faculties/:id/departments lead to the faculty page. */
export const FacultyDepartmentsRedirect = () => <Navigate replace to={`/faculties/${useParams().facultyId}`} />;

export default FacultyDetailPage;
