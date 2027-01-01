import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { DuesMonth, DuesStatus } from '@/api/api';
import { formatMoney, type Totals } from '@/lib/currency';
import { formatAmount, formatMonth } from './labels';
import neuCaLogo from '@/assets/logo-NEUCA.jpeg';
import flagImage from '@/assets/congo_logo.jpg';

export type Tone = 'blue' | 'yellow' | 'red' | 'green';

const toneClasses: Record<Tone, string> = {
  blue: 'bg-congo-blue/10 text-congo-blue',
  yellow: 'bg-congo-yellow/15 text-amber-700',
  red: 'bg-congo-red/10 text-congo-red',
  green: 'bg-emerald-500/10 text-emerald-700',
};

export const IconTile = ({ icon: Icon, tone = 'blue', className }: { icon: LucideIcon; tone?: Tone; className?: string }) => (
  <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-xl', toneClasses[tone], className)}><Icon className="h-6 w-6" /></span>
);

export const Pill = ({ tone = 'blue', children, className }: { tone?: Tone; children: ReactNode; className?: string }) => (
  <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold', toneClasses[tone], className)}>{children}</span>
);

export const Panel = ({ children, className }: { children: ReactNode; className?: string }) => (
  <section className={cn('rounded-xl bg-card shadow-[var(--shadow-card)]', className)}>{children}</section>
);

export const PanelTitle = ({ title, description, action }: { title: string; description?: string; action?: ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-4 pt-5 md:px-6 md:pt-6">
    <div className="min-w-0">
      <h2 className="text-lg md:text-xl">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
    </div>
    {action}
  </div>
);

export const StatCard = ({ label, value, icon, tone, onClick }: { label: string; value: ReactNode; icon: LucideIcon; tone: Tone; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="card-hover flex h-full w-full flex-col items-start gap-3 rounded-xl bg-card p-4 text-left shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:gap-4 sm:p-5">
    <IconTile icon={icon} tone={tone} />
    <span className="min-w-0">
      <span className="block font-heading text-2xl font-bold leading-tight text-foreground">{value}</span>
      <span className="block text-sm text-muted-foreground">{label}</span>
    </span>
  </button>
);

/** A total, one line for each currency: 13 000 TL and 300 $ are never added together. */
export const TotalLines = ({ totals }: { totals: Totals }) => (
  <>{totals.length === 0 ? formatMoney(0) : totals.map((item) => <span key={item.currency} className="block whitespace-nowrap tabular-nums">{formatMoney(item.amount, item.currency)}</span>)}</>
);

/** Same card as the home page's "Accès rapide" section. */
export const QuickCard = ({ title, description, icon, tone, onClick }: { title: string; description: string; icon: LucideIcon; tone: Tone; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="card-hover group h-full rounded-xl bg-card p-5 text-left shadow-[var(--shadow-card)] md:p-6">
    <IconTile icon={icon} tone={tone} className="transition-transform duration-300 group-hover:scale-110" />
    <span className="mt-4 flex items-center gap-2 font-heading text-lg font-bold text-foreground">
      {title}<ArrowRight className="h-4 w-4 text-congo-blue transition-transform group-hover:translate-x-1" />
    </span>
    <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{description}</span>
  </button>
);

export const EmptyPanel = ({ icon, title, description, tone = 'blue', action }: { icon: LucideIcon; title: string; description: string; tone?: Tone; action?: ReactNode }) => (
  <Panel className="flex flex-col items-center px-6 py-14 text-center">
    <IconTile icon={icon} tone={tone} className="h-16 w-16 rounded-2xl" />
    <h2 className="mt-5 text-xl">{title}</h2>
    <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{description}</p>
    {action && <div className="mt-6">{action}</div>}
  </Panel>
);

const duesLook: Record<DuesStatus, { text: string; className: string }> = {
  paid: { text: 'payé', className: 'bg-primary text-primary-foreground' },
  partial: { text: 'incomplet', className: 'border border-dashed border-amber-600/50 bg-congo-yellow/10 text-amber-700' },
  late: { text: 'impayé', className: 'border border-dashed border-congo-red/40 bg-congo-red/5 text-congo-red' },
  current: { text: 'à régler', className: 'border border-congo-blue/40 bg-congo-blue/5 text-congo-blue' },
  not_due: { text: 'non dû', className: 'bg-muted text-muted-foreground' },
};

/** The last twelve months of dues and any older month still owed; `onPick` makes them selectable. */
export const DuesCalendar = ({ months, compact, selected, onPick }: { months: DuesMonth[]; compact?: boolean; selected?: string; onPick?: (month: string) => void }) => (
  <div className={cn('grid grid-cols-3 gap-2 min-[400px]:grid-cols-4 sm:grid-cols-6', !compact && '2xl:grid-cols-12')}>
    {months.filter((item, index) => index >= months.length - 12 || item.status === 'late' || item.status === 'partial').map(({ month, status, missing }) => {
      const key = month.slice(0, 7);
      const look = duesLook[status];
      const label = `${formatMonth(month)} : ${look.text}${status === 'partial' ? `, reste ${formatAmount(missing)} TL` : ''}`;
      const className = cn(
        'flex h-[4.5rem] w-full min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-xs font-semibold',
        look.className,
        selected === key && 'ring-2 ring-congo-yellow ring-offset-2',
        onPick && 'transition-transform hover:-translate-y-0.5',
      );
      const content = (
        <>
          <span>{new Date(`${key}-01T00:00:00`).toLocaleDateString('fr-FR', { month: 'short' })} {key.slice(2, 4)}</span>
          {status === 'paid' ? <Check className="h-4 w-4 text-congo-yellow" /> : <span className="text-xs font-medium">{look.text}</span>}
        </>
      );
      return onPick
        ? <button key={key} type="button" aria-label={label} aria-pressed={selected === key} onClick={() => onPick(key)} className={className}>{content}</button>
        : <div key={key} role="img" aria-label={label} className={className}>{content}</div>;
    })}
  </div>
);

/** Full-page loading and access messages shown before a private space opens. */
export const PortalGate = ({ loading, title, description, children }: { loading?: boolean; title: string; description?: string; children?: ReactNode }) => (
  <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-primary p-4">
    <img src={flagImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
    <div className="absolute inset-0 bg-gradient-to-b from-primary/80 via-primary/75 to-primary/95" />
    <div className="relative w-full max-w-md overflow-hidden rounded-xl bg-card text-center shadow-2xl" role={loading ? 'status' : undefined}>
      <div className="congo-stripe" />
      <div className="p-8">
        <img src={neuCaLogo} alt="" className={cn('mx-auto h-20 w-20 rounded-full object-contain', loading && 'animate-pulse')} />
        <h1 className="mt-5 text-2xl">{title}</h1>
        {description && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>}
        {children && <div className="mt-6 space-y-3">{children}</div>}
        {!loading && <Button asChild variant="link" className="mt-3"><Link to="/">Retour au site</Link></Button>}
      </div>
    </div>
  </div>
);
