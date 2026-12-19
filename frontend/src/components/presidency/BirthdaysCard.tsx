import { useEffect, useState } from 'react';
import { Cake, PartyPopper } from 'lucide-react';
import { fetchBirthdays, type Birthday } from '@/api/community';
import { IconTile, Panel, PanelTitle, Pill } from '@/components/portal/PortalUI';
import { cn } from '@/lib/utils';

const dayLabel = (person: Birthday) => {
  if (person.in_days === 0) return 'Aujourd’hui';
  if (person.in_days === 1) return 'Demain';
  return new Date(2000, person.month - 1, person.day).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
};

/** For the bureau only: the next 30 days of birthdays.  The site sends the wishes by itself on the day. */
export const BirthdaysCard = () => {
  const [people, setPeople] = useState<Birthday[] | null>(null);
  useEffect(() => { fetchBirthdays().then(setPeople).catch(() => setPeople([])); }, []);

  const today = people?.filter((person) => person.in_days === 0) ?? [];
  const tomorrow = people?.filter((person) => person.in_days === 1) ?? [];
  const names = (list: Birthday[]) => list.map((person) => person.name).join(', ');

  return (
    <Panel>
      <PanelTitle
        title="Anniversaires des 30 prochains jours"
        description="Visible par le bureau seulement. Le jour venu, le site envoie lui-même une lettre de vœux au nom du bureau : sur le site, par e-mail et par WhatsApp."
      />
      <div className="px-5 pb-6 md:px-6">
        {(today.length > 0 || tomorrow.length > 0) && (
          <div className="mb-4 grid gap-2">
            {today.length > 0 && (
              <div className="flex items-center gap-3 rounded-xl bg-congo-yellow/15 p-4">
                <PartyPopper className="h-6 w-6 shrink-0 text-congo-red" aria-hidden="true" />
                <p className="text-sm font-semibold">Aujourd’hui, c’est l’anniversaire de {names(today)}.</p>
              </div>
            )}
            {tomorrow.length > 0 && (
              <div className="flex items-center gap-3 rounded-xl bg-congo-blue/10 p-4">
                <Cake className="h-6 w-6 shrink-0 text-congo-blue" aria-hidden="true" />
                <p className="text-sm font-semibold">Demain, c’est l’anniversaire de {names(tomorrow)}.</p>
              </div>
            )}
          </div>
        )}
        {people === null ? <div className="h-20 animate-pulse rounded-xl bg-muted" /> : people.length === 0 ? (
          <div className="flex items-center gap-4 py-2">
            <IconTile icon={Cake} tone="yellow" />
            <p className="text-sm text-muted-foreground">Aucun anniversaire dans les 30 prochains jours.</p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {people.map((person, index) => (
              <li key={`${person.name}-${index}`} className="flex items-center gap-3 py-2.5">
                <Cake className={cn('h-5 w-5 shrink-0', person.in_days === 0 ? 'text-congo-red' : 'text-muted-foreground')} aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate font-semibold">{person.name}</span>
                {person.wished && <Pill tone="green">Vœux envoyés</Pill>}
                <span className={cn('shrink-0 text-sm', person.in_days <= 1 ? 'font-semibold text-congo-red' : 'text-muted-foreground')}>{dayLabel(person)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
};
