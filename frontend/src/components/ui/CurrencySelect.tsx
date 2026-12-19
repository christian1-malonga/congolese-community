import { CURRENCIES, type Currency } from '@/lib/currency';
import { cn } from '@/lib/utils';

/** A small list to choose TL, $, € or £, next to an amount. */
export const CurrencySelect = ({ id, value, onChange, className, short = false }: { id?: string; value: Currency; onChange: (value: Currency) => void; className?: string; short?: boolean }) => (
  <select
    id={id}
    aria-label="Monnaie"
    className={cn('h-10 rounded-md border border-input bg-background px-3 text-sm', className)}
    value={value}
    onChange={(event) => onChange(event.target.value as Currency)}
  >
    {CURRENCIES.map(({ code, symbol, label }) => <option key={code} value={code}>{short ? symbol : label}</option>)}
  </select>
);
