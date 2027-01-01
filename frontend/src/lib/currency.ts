/** TL, dollar, euro and pound.  An amount always stays in its own currency: nothing is converted. */

export type Currency = 'TRY' | 'USD' | 'EUR' | 'GBP';

export const CURRENCIES: { code: Currency; symbol: string; label: string }[] = [
  { code: 'TRY', symbol: 'TL', label: 'TL (livre turque)' },
  { code: 'USD', symbol: '$', label: '$ (dollar)' },
  { code: 'EUR', symbol: '€', label: '€ (euro)' },
  { code: 'GBP', symbol: '£', label: '£ (livre sterling)' },
];

export const currencySymbol = (code?: string | null) => CURRENCIES.find((item) => item.code === code)?.symbol ?? 'TL';

/** « 1 200 TL », « 25 $ », « 9,50 € ». */
export const formatMoney = (value: number | string, code?: string | null) => {
  const number = Number(String(value).replace(/\s/g, '').replace(',', '.'));
  const text = Number.isFinite(number) ? number.toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(number) ? 0 : 2, maximumFractionDigits: 2 }) : String(value);
  return `${text} ${currencySymbol(code)}`;
};

/** A total, one amount for each currency: 13 000 TL and 300 $ are never added together. */
export type Totals = { currency: string; symbol: string; amount: number | string }[];

/** « 13 000 TL et 300 $ », or « 0 TL » when there is nothing. */
export const formatTotals = (totals: Totals) => {
  const parts = totals.map((item) => formatMoney(item.amount, item.currency));
  return parts.length < 2 ? parts[0] ?? formatMoney(0) : `${parts.slice(0, -1).join(', ')} et ${parts[parts.length - 1]}`;
};

/** What a total holds in one currency. */
export const amountIn = (totals: Totals, currency: string) => Number(totals.find((item) => item.currency === currency)?.amount ?? 0);

/** The currencies really used in some totals, in the usual order; TL when nothing was recorded. */
export const currenciesOf = (...totals: Totals[]): Currency[] => {
  const used = CURRENCIES.map((item) => item.code).filter((code) => totals.some((list) => amountIn(list, code) !== 0));
  return used.length ? used : ['TRY'];
};
