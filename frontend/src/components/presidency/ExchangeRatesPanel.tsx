import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { ArrowLeftRight } from 'lucide-react';
import { fetchExchangeRates, setExchangeRate } from '@/api/community';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { IconTile, Panel, Pill } from '@/components/portal/PortalUI';
import { formatDate } from '@/components/portal/labels';
import { useToast } from '@/hooks/use-toast';
import { formatMoney, type ExchangeRates } from '@/lib/currency';

type Foreign = keyof ExchangeRates;

const errorText = (error: unknown) =>
  (isAxiosError(error) && typeof error.response?.data?.error === 'string' && error.response.data.error) || 'Réessayez dans un instant.';

/** The day's rates for $, € and £: automatic each morning, or fixed by hand by the bureau. */
export const ExchangeRatesPanel = () => {
  const { toast } = useToast();
  const [rates, setRates] = useState<ExchangeRates | null>(null);
  const [editing, setEditing] = useState<Foreign | null>(null);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { fetchExchangeRates().then(setRates).catch(() => setRates(null)); }, []);

  const save = async (currency: Foreign, rate: string | null) => {
    setBusy(true);
    try {
      setRates(await setExchangeRate(currency, rate));
      setEditing(null);
      toast({ title: rate === null ? 'Taux automatique remis' : 'Taux enregistré', description: rate === null ? 'Il sera mis à jour chaque matin.' : 'Ce taux reste fixe jusqu’à ce que vous remettiez l’automatique.' });
    } catch (error) {
      toast({ variant: 'destructive', title: 'Taux non enregistré', description: errorText(error) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel className="p-5 md:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <IconTile icon={ArrowLeftRight} tone="green" />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg">Taux de change</h2>
          <p className="mt-1 text-sm text-muted-foreground">Pour les cotisations, la caisse et les prix en $, € et £. Mis à jour chaque matin (Banque centrale européenne), sauf si vous fixez un taux à la main.</p>
        </div>
      </div>
      <ul className="mt-4 grid gap-2 border-t border-border pt-4 md:grid-cols-3">
        {(['USD', 'EUR', 'GBP'] as Foreign[]).map((code) => {
          const item = rates?.[code];
          return (
            <li key={code} className="rounded-lg bg-muted/50 px-3 py-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-heading text-base font-bold">1 {item?.symbol ?? code} = {item?.rate ? formatMoney(item.rate, 'TRY') : '…'}</span>
                {item && (item.is_manual ? <Pill tone="yellow">À la main</Pill> : <Pill tone="green">Auto</Pill>)}
              </div>
              {item?.rate_date && <p className="mt-0.5 text-xs text-muted-foreground">Taux du {formatDate(item.rate_date)}</p>}
              {editing === code ? (
                <form className="mt-2 flex gap-2" onSubmit={(event) => { event.preventDefault(); void save(code, value); }}>
                  <Input aria-label={`Valeur de 1 ${item?.symbol ?? code} en TL`} inputMode="decimal" value={value} onChange={(event) => setValue(event.target.value)} className="h-9" autoFocus />
                  <Button type="submit" size="sm" disabled={busy || !value.trim()}>OK</Button>
                </form>
              ) : (
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => { setEditing(code); setValue(item?.rate ? String(Number(item.rate)) : ''); }}>Fixer à la main</Button>
                  {item?.is_manual && <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => save(code, null)}>Remettre en auto</Button>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
};
