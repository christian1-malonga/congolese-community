import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRightLeft, Bus, Clock, MapPin, RefreshCcw } from 'lucide-react';
import type { ShuttleLine } from '@/api/api';
import { cn } from '@/lib/utils';

type Day = 'weekday' | 'saturday' | 'sunday';

const times = (value: string) => value.split(/[,;\s]+/).map((item) => item.trim()).filter((item) => /^\d{1,2}:\d{2}$/.test(item));
const minutes = (time: string) => { const [h, m] = time.split(':').map(Number); return h * 60 + m; };

/** The day and the time in Cyprus, wherever the visitor is and whatever their phone says. */
const cyprusNow = (): { day: Day; minutes: number } => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Nicosia', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date()).map(({ type, value }) => [type, value]));
  return { day: parts.weekday === 'Sun' ? 'sunday' : parts.weekday === 'Sat' ? 'saturday' : 'weekday', minutes: Number(parts.hour) * 60 + Number(parts.minute) };
};

/** Lines, stops and timetables of the NEU shuttles, with the next departure of the day. */
export const ShuttleBoard = ({ lines }: { lines: ShuttleLine[] }) => {
  const { t } = useTranslation();
  const [lineId, setLineId] = useState(lines[0]?.id);
  const [now, setNow] = useState(cyprusNow);
  const [day, setDay] = useState<Day>(now.day);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(cyprusNow()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const line = lines.find((item) => item.id === lineId) ?? lines[0];
  const today = now.day;
  const nowMinutes = now.minutes;
  const wait = (count: number) => {
    if (count < 1) return t('services_page.now');
    if (count < 60) return t('services_page.in_minutes', { count });
    return t(count % 60 ? 'services_page.in_hours_minutes' : 'services_page.in_hours', { hours: Math.floor(count / 60), minutes: String(count % 60).padStart(2, '0') });
  };

  // Each line can have one or two directions: from the campus, and back from the city.
  const directions = useMemo(() => {
    if (!line) return [];
    const list = [{ key: 'out', label: line.kind === 'city' ? t('services_page.campus_to_city') : t('services_page.loop'), value: line[day] }];
    if (line.kind === 'city') list.push({ key: 'back', label: t('services_page.city_to_campus'), value: day === 'weekday' ? line.city_to_campus : '' });
    return list.map((item) => ({ ...item, times: times(item.value) }));
  }, [line, day, t]);

  if (!line) return null;
  const next = day === today ? directions.map((direction) => ({ ...direction, next: direction.times.find((time) => minutes(time) >= nowMinutes) })) : [];
  const days: Day[] = ['weekday', 'saturday', 'sunday'];

  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-card)]">
      <div className="border-b border-border p-4 sm:p-6">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label={t('services_page.choose_line')}>
          {lines.map((item) => (
            <button key={item.id} type="button" role="tab" aria-selected={item.id === line.id} onClick={() => setLineId(item.id)}
              className={cn('inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue focus-visible:ring-offset-2',
                item.id === line.id ? 'border-congo-blue bg-congo-blue text-white' : 'border-border bg-background hover:border-congo-blue/50')}>
              {item.kind === 'city' ? <ArrowRightLeft className="h-4 w-4" aria-hidden="true" /> : <RefreshCcw className="h-4 w-4" aria-hidden="true" />}{item.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-0 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <div className="border-b border-border p-6 lg:border-b-0 lg:border-r">
          <h3 className="flex items-center gap-2 text-lg"><MapPin className="h-5 w-5 text-congo-blue" aria-hidden="true" />{t('services_page.stops', { count: line.stops.length })}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{line.kind === 'city' ? t('services_page.kind_city') : t('services_page.kind_loop')}</p>
          <ol className="relative mt-5">
            {line.stops.map((stop, index) => {
              const edge = index === 0 || index === line.stops.length - 1;
              return (
                <li key={`${stop}-${index}`} className="relative flex gap-3 pb-4 last:pb-0">
                  {index < line.stops.length - 1 && <span className="absolute left-[7px] top-4 h-full w-0.5 bg-congo-blue/25" aria-hidden="true" />}
                  <span className={cn('relative z-10 mt-1 h-4 w-4 shrink-0 rounded-full border-[3px]', edge ? 'border-congo-blue bg-congo-yellow' : 'border-congo-blue bg-card')} aria-hidden="true" />
                  <span className={cn('text-sm leading-snug', edge ? 'font-semibold text-foreground' : 'text-muted-foreground')}>{stop}</span>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="min-w-0 p-6">
          {next.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {next.map((direction) => (
                <div key={direction.key} className="rounded-2xl bg-hero p-5 text-primary-foreground">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary-foreground/70"><Bus className="h-4 w-4" aria-hidden="true" />{t('services_page.next_departure')} · {direction.label}</p>
                  {direction.next ? (
                    <p className="mt-2 font-heading text-4xl font-bold">{direction.next}<span className="ml-2 text-base font-semibold text-congo-yellow">{wait(minutes(direction.next) - nowMinutes)}</span></p>
                  ) : (
                    <p className="mt-2 text-lg font-semibold">{t(direction.times.length ? 'services_page.no_more_today' : 'services_page.no_bus_today')}</p>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className={cn('flex flex-wrap gap-2', next.length > 0 && 'mt-6')} role="tablist" aria-label={t('services_page.choose_day')}>
            {days.map((item) => (
              <button key={item} type="button" role="tab" aria-selected={day === item} onClick={() => setDay(item)}
                className={cn('min-h-11 rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue focus-visible:ring-offset-2',
                  day === item ? 'bg-foreground text-background' : 'bg-muted text-foreground hover:bg-muted/70')}>
                {t(`services_page.days.${item}`)}{item === today && <span className="ml-1.5 text-xs opacity-70">({t('services_page.today')})</span>}
              </button>
            ))}
          </div>

          <div className="mt-5 space-y-5">
            {directions.map((direction) => (
              <div key={direction.key}>
                <h4 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-muted-foreground"><Clock className="h-4 w-4" aria-hidden="true" />{direction.label}</h4>
                {direction.times.length ? (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {direction.times.map((time) => {
                      const past = day === today && minutes(time) < nowMinutes;
                      const isNext = day === today && next.find((item) => item.key === direction.key)?.next === time;
                      return (
                        <li key={time} className={cn('rounded-lg px-3 py-1.5 font-mono text-sm font-semibold tabular-nums',
                          isNext ? 'bg-congo-yellow text-black ring-2 ring-congo-yellow/50' : past ? 'bg-muted text-muted-foreground/60 line-through' : 'bg-congo-blue/10 text-congo-blue')}>
                          {time}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="mt-3 rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">{t('services_page.no_bus')}</p>
                )}
              </div>
            ))}
          </div>
          <p className="mt-6 text-xs leading-relaxed text-muted-foreground">{t('services_page.shuttle_note')}</p>
        </div>
      </div>
    </div>
  );
};
