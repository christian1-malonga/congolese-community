import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, BookOpenCheck, CalendarClock, CalendarRange, ClipboardList, ExternalLink, GraduationCap, Palmtree, type LucideIcon } from 'lucide-react';
import { fetchAcademicCalendar, type AcademicDate } from '@/api/community';
import { Button } from '@/components/ui/button';
import { ContactBand, PageIntro } from '@/components/community/PageIntro';
import { todayKey } from '@/components/portal/labels';
import { cn } from '@/lib/utils';

const KIND: Record<AcademicDate['kind'], { icon: LucideIcon; tone: string }> = {
  classes: { icon: GraduationCap, tone: 'bg-congo-blue/10 text-congo-blue' },
  exam: { icon: BookOpenCheck, tone: 'bg-congo-red/10 text-congo-red' },
  registration: { icon: ClipboardList, tone: 'bg-amber-100 text-amber-700' },
  deadline: { icon: CalendarClock, tone: 'bg-congo-red text-white' },
  holiday: { icon: Palmtree, tone: 'bg-emerald-100 text-emerald-700' },
  other: { icon: CalendarRange, tone: 'bg-muted text-foreground' },
};

const day = (value: string, options: Intl.DateTimeFormatOptions) => new Date(`${value}T00:00:00`).toLocaleDateString('fr-FR', options);

const daysUntil = (value: string, today: string) => Math.round((new Date(`${value}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / 86_400_000);

/** The dates of the university year: exams, holidays, registrations and deadlines. */
export const CalendarPage = () => {
  const [dates, setDates] = useState<AcademicDate[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [showPast, setShowPast] = useState(false);
  const today = todayKey();

  useEffect(() => { fetchAcademicCalendar().then(setDates).catch(() => setFailed(true)); }, []);

  const past = (item: AcademicDate) => (item.end_date ?? item.start_date) < today;
  const months = useMemo(() => {
    const groups: { key: string; label: string; items: AcademicDate[] }[] = [];
    (dates ?? []).filter((item) => showPast || !past(item)).forEach((item) => {
      const key = item.start_date.slice(0, 7);
      let group = groups.find((entry) => entry.key === key);
      if (!group) {
        group = { key, label: day(`${key}-01`, { month: 'long', year: 'numeric' }), items: [] };
        groups.push(group);
      }
      group.items.push(item);
    });
    return groups;
  }, [dates, showPast]); // eslint-disable-line react-hooks/exhaustive-deps

  const pastCount = (dates ?? []).filter(past).length;
  const next = (dates ?? []).find((item) => !past(item));

  return (
    <div className="min-h-screen bg-background">
      <PageIntro
        eyebrow="Année universitaire"
        title="Calendrier universitaire"
        description="Les examens, les vacances, les inscriptions et les dates limites de Near East University. Les membres reçoivent un rappel quelques jours avant chaque date."
        stats={next ? [{ value: daysUntil(next.start_date, today) <= 0 ? 'En cours' : `J-${daysUntil(next.start_date, today)}`, label: next.title }] : undefined}
      />

      <section className="section-container py-12 md:py-16">
        {dates === null ? (
          failed ? <p className="py-16 text-center text-muted-foreground">Le calendrier n’a pas pu être chargé. Réessayez dans un instant.</p> : (
            <div className="space-y-4">{[1, 2, 3].map((item) => <div key={item} className="h-24 animate-pulse rounded-2xl bg-muted" />)}</div>
          )
        ) : dates.length === 0 ? (
          <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-border p-10 text-center">
            <CalendarRange className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden="true" />
            <h2 className="mt-4 text-2xl">Le calendrier arrive bientôt</h2>
            <p className="mt-2 text-muted-foreground">Le bureau ajoute les dates dès que l’université les publie.</p>
          </div>
        ) : (
          <div className="mx-auto max-w-4xl space-y-10">
            {pastCount > 0 && (
              <div className="flex justify-end">
                <Button variant="outline" size="sm" onClick={() => setShowPast(!showPast)}>{showPast ? 'Cacher les dates passées' : `Voir les dates passées (${pastCount})`}</Button>
              </div>
            )}
            {months.map((month) => (
              <div key={month.key}>
                <h2 className="mb-4 text-2xl first-letter:uppercase">{month.label}</h2>
                <ul className="space-y-3">
                  {month.items.map((item) => {
                    const { icon: Icon, tone } = KIND[item.kind] ?? KIND.other;
                    const isPast = past(item);
                    const running = !isPast && item.start_date <= today;
                    const left = daysUntil(item.start_date, today);
                    return (
                      <li key={item.id} className={cn('flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center', isPast && 'opacity-60')}>
                        <div className="flex w-full shrink-0 items-center gap-4 sm:w-48">
                          <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-xl', tone)}><Icon className="h-6 w-6" aria-hidden="true" /></span>
                          <div>
                            <p className="font-heading text-lg font-bold leading-tight">{day(item.start_date, { day: 'numeric', month: 'short' })}</p>
                            {item.end_date && item.end_date !== item.start_date && <p className="text-sm text-muted-foreground">au {day(item.end_date, { day: 'numeric', month: 'short' })}</p>}
                          </div>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold uppercase tracking-wider text-congo-blue">{item.kind_label}</p>
                          <h3 className="mt-0.5 font-heading text-lg font-bold leading-snug">{item.title}</h3>
                          {item.note && <p className="mt-1 text-sm text-muted-foreground">{item.note}</p>}
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          {running && <span className="rounded-full bg-congo-yellow px-3 py-1 text-xs font-bold text-black">En cours</span>}
                          {!isPast && !running && left <= 14 && <span className="rounded-full bg-congo-red/10 px-3 py-1 text-xs font-bold text-congo-red">{left === 1 ? 'Demain' : `Dans ${left} jours`}</span>}
                          {item.link_url && (
                            <Button asChild variant="outline" size="sm"><a href={item.link_url} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" aria-hidden="true" />Détails</a></Button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            {months.length === 0 && <p className="py-10 text-center text-muted-foreground">Aucune date à venir pour le moment.</p>}
          </div>
        )}
      </section>

      <ContactBand
        icon={<BellRing className="h-8 w-8" />}
        title="Ne ratez plus une date"
        text="Créez votre compte membre : vous recevrez une notification et un e-mail quelques jours avant chaque examen ou date limite."
        action={<Button asChild variant="hero" size="lg"><Link to="/login#inscription">Créer mon compte</Link></Button>}
      />
    </div>
  );
};

export default CalendarPage;
