/** TL, dollar, euro and pound.  Dues are counted in TL; the other three are turned into TL at the day's rate. */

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
  const text = Number.isFinite(number) ? number.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) : String(value);
  return `${text} ${currencySymbol(code)}`;
};

export type ExchangeRates = Record<Exclude<Currency, 'TRY'>, { symbol: string; rate: string | null; rate_date: string | null; is_manual: boolean }>;

/** TL → another currency with the day's rates (null when the rate is not known yet). */
export const convertFromTry = (amountTry: number, code: Currency, rates: ExchangeRates | null) => {
  if (code === 'TRY') return amountTry;
  const rate = Number(rates?.[code]?.rate);
  return rate > 0 ? Math.round((amountTry / rate) * 100) / 100 : null;
};

export const convertToTry = (amount: number, code: Currency, rates: ExchangeRates | null) => {
  if (code === 'TRY') return amount;
  const rate = Number(rates?.[code]?.rate);
  return rate > 0 ? Math.round(amount * rate * 100) / 100 : null;
};

/** « 25 $ (soit 1 285 TL) » for a transfer paid in another currency, else « 1 285 TL ». */
export const claimAmount = (claim: { amount: string; currency?: string; paid_amount?: string | null }) =>
  claim.currency && claim.currency !== 'TRY' && claim.paid_amount
    ? `${formatMoney(claim.paid_amount, claim.currency)} (soit ${formatMoney(claim.amount, 'TRY')})`
    : formatMoney(claim.amount, 'TRY');
