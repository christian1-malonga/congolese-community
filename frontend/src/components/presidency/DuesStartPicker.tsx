import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatAmount, formatMonth, monthKey, ofMonth } from '@/components/portal/labels';
import { cn } from '@/lib/utils';

const CHOICES = [
  { offset: 0, label: 'Ce mois-ci' },
  { offset: -1, label: '1 mois avant' },
  { offset: -2, label: '2 mois avant' },
  { offset: -3, label: '3 mois avant' },
];

/** How many whole months are already late when the dues start on this month. */
const lateMonths = (start: string) => {
  const [year, month] = start.split('-').map(Number);
  const [thisYear, thisMonth] = monthKey().split('-').map(Number);
  return (thisYear - year) * 12 + thisMonth - month;
};

/** The first month a member owes: this month for a newcomer, an earlier one for a former student. */
export const DuesStartPicker = ({ id, value, onChange, monthlyFee }: { id: string; value: string; onChange: (month: string) => void; monthlyFee?: number }) => {
  const late = value ? lateMonths(value) : 0;
  return (
    <div className="min-w-0 space-y-3">
      <div role="group" aria-label="Choix rapides" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {CHOICES.map(({ offset, label }) => {
          const key = monthKey(offset);
          return (
            <button
              key={key}
              type="button"
              aria-pressed={value === key}
              onClick={() => onChange(key)}
              className={cn('rounded-lg border px-3 py-2 text-left transition-colors', value === key ? 'border-primary bg-primary/10' : 'border-border hover:bg-accent')}
            >
              <span className="block text-sm font-semibold">{label}</span>
              <span className="block text-xs text-muted-foreground first-letter:uppercase">{formatMonth(key)}</span>
            </button>
          );
        })}
      </div>
      <div className="space-y-2">
        <Label htmlFor={id}>Ou un autre mois</Label>
        <Input id={id} type="month" required value={value} onChange={(event) => onChange(event.target.value)} />
      </div>
      {value && monthlyFee !== undefined && (
        <p className="rounded-lg bg-muted p-3 text-sm" aria-live="polite">
          {late > 0
            ? <>Cette personne devra <strong>{formatAmount(late * monthlyFee)} TL</strong> pour {late === 1 ? 'le mois déjà passé' : `les ${late} mois déjà passés`}, puis {monthlyFee} TL par mois.</>
            : late === 0
              ? <>Cette personne ne doit rien du passé. Elle cotise {monthlyFee} TL à partir de ce mois-ci.</>
              : <>Cette personne ne doit rien pour l’instant. Elle cotise {monthlyFee} TL par mois à partir {ofMonth(value)}.</>}
        </p>
      )}
    </div>
  );
};
