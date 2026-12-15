import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { formatDate } from './labels';

const two = (value: number) => String(value).padStart(2, '0');

/** Live countdown to the day the passport expires: days, hours, minutes and seconds. */
export const PassportCountdown = ({ expiration, className }: { expiration: string; className?: string }) => {
  const [now, setNow] = useState(() => Date.now());
  const target = new Date(`${expiration.slice(0, 10)}T00:00:00`).getTime();
  const seconds = Math.max(0, Math.floor((target - now) / 1000));
  const expired = seconds === 0;

  useEffect(() => {
    if (expired) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [expired]);

  if (expired) {
    return (
      <div className={cn('flex min-h-24 flex-col items-center justify-center rounded-xl bg-congo-red p-4 text-center text-white', className)}>
        <span className="font-heading text-2xl font-bold">Passeport expiré</span>
        <span className="mt-1 text-sm text-white/85">depuis le {formatDate(expiration)}</span>
      </div>
    );
  }

  const days = Math.floor(seconds / 86_400);
  const parts = [
    { value: days.toLocaleString('fr-FR'), label: days === 1 ? 'jour' : 'jours' },
    { value: two(Math.floor(seconds / 3600) % 24), label: 'heures' },
    { value: two(Math.floor(seconds / 60) % 60), label: 'minutes' },
    { value: two(seconds % 60), label: 'secondes' },
  ];

  return (
    <div role="timer" aria-label={`Temps restant avant l’expiration du passeport, le ${formatDate(expiration)}`} className={cn('rounded-xl bg-hero px-1 py-4 text-white sm:px-3 sm:py-5', className)}>
      <div className="grid grid-cols-[1.7fr_1fr_1fr_1fr] divide-x divide-white/15 text-center">
        {parts.map(({ value, label }, index) => (
          <span key={label} className="min-w-0 px-0.5">
            <span className={cn('block whitespace-nowrap font-heading text-2xl font-bold leading-none tabular-nums min-[360px]:text-[1.7rem] sm:text-3xl', index === 0 && 'text-congo-yellow')}>{value}</span>
            <span className="mt-1.5 block text-[10px] text-white/80 min-[360px]:text-[11px] sm:text-xs">{label}</span>
          </span>
        ))}
      </div>
    </div>
  );
};
