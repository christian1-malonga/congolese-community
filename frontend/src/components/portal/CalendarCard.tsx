import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarRange } from 'lucide-react';
import { fetchAcademicCalendar, type AcademicDate } from '@/api/community';
import { Button } from '@/components/ui/button';
import { IconTile, Panel, PanelTitle } from '@/components/portal/PortalUI';
import { todayKey } from '@/components/portal/labels';

const shortDate = (value: string) => new Date(`${value}T00:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

/** The next dates of the university year, on the member's dashboard. */
export const CalendarCard = () => {
  const [dates, setDates] = useState<AcademicDate[] | null>(null);
  useEffect(() => { fetchAcademicCalendar().then(setDates).catch(() => setDates([])); }, []);

  const today = todayKey();
  const next = (dates ?? []).filter((item) => (item.end_date ?? item.start_date) >= today).slice(0, 4);

  return (
    <Panel>
      <PanelTitle title="Prochaines dates de l’université" description="Examens, vacances, inscriptions. Vous recevez un rappel quelques jours avant." action={<Button asChild variant="outline" size="sm"><Link to="/calendrier">Tout voir</Link></Button>} />
      <div className="px-5 pb-6 md:px-6">
        {dates === null ? <div className="h-20 animate-pulse rounded-xl bg-muted" /> : next.length === 0 ? (
          <div className="flex items-center gap-4 py-2">
            <IconTile icon={CalendarRange} tone="blue" />
            <p className="text-sm text-muted-foreground">Le bureau n’a pas encore ajouté de date à venir.</p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {next.map((item) => {
              const now = item.start_date <= today;
              return (
                <li key={item.id} className="flex items-center gap-3 py-2.5">
                  <span className="w-24 shrink-0 text-sm font-bold text-congo-blue">{shortDate(item.start_date)}{item.end_date && item.end_date !== item.start_date && ` → ${shortDate(item.end_date)}`}</span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{item.title}</span>
                  <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">{now ? 'En cours' : item.kind_label}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Panel>
  );
};
