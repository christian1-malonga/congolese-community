import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { PiggyBank } from 'lucide-react';
import { fetchOpeningFund, saveOpeningFund, type OpeningFund } from '@/api/community';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { IconTile, Panel, PanelTitle } from '@/components/portal/PortalUI';
import { formatDate, todayKey } from '@/components/portal/labels';
import { useToast } from '@/hooks/use-toast';
import { CURRENCIES, formatMoney, type Currency } from '@/lib/currency';
import { Field, FormDialog } from './ManagerKit';

type Form = { amounts: Record<Currency, string>; date: string; note: string };

const formOf = (fund: OpeningFund): Form => ({
  amounts: Object.fromEntries(CURRENCIES.map(({ code }) => [code, fund.amounts.find((item) => item.currency === code)?.amount.replace(/\.00$/, '').replace('.', ',') ?? ''])) as Record<Currency, string>,
  date: fund.date ?? todayKey(),
  note: fund.note,
});

/** The money collected before the site, when the names of those who paid were not written down. */
export const OpeningFundPanel = ({ onChanged }: { onChanged: () => void }) => {
  const { toast } = useToast();
  const [fund, setFund] = useState<OpeningFund | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchOpeningFund().then(setFund).catch(() => setFund(null)); }, []);
  if (!fund) return null;

  const submit = async () => {
    if (!form) return;
    setSaving(true);
    try {
      setFund(await saveOpeningFund(form));
      setForm(null);
      toast({ title: 'Argent d’avant le site enregistré', description: 'Le solde de la caisse est à jour.' });
      onChanged();
    } catch (error) {
      const message = isAxiosError(error) && typeof error.response?.data?.error === 'string' ? error.response.data.error : 'Vérifiez les montants et réessayez.';
      toast({ variant: 'destructive', title: 'Montant non enregistré', description: message });
    } finally {
      setSaving(false);
    }
  };

  const known = fund.amounts.length > 0;
  return (
    <Panel>
      <PanelTitle
        title="Argent déjà en caisse avant le site"
        description="Les cotisations reçues avant la mise en ligne, sans les noms. Ce montant s’ajoute au solde de la caisse et ne change le compte d’aucun membre."
        action={<Button variant={known ? 'outline' : 'hero'} size="sm" onClick={() => setForm(formOf(fund))}>{known ? 'Modifier' : 'Ajouter le montant'}</Button>}
      />
      <div className="flex items-center gap-4 px-5 pb-6 md:px-6">
        <IconTile icon={PiggyBank} tone={known ? 'green' : 'yellow'} />
        {known ? (
          <div className="min-w-0">
            <p className="font-heading text-2xl font-bold">{fund.amounts.map((item) => formatMoney(item.amount, item.currency)).join(' + ')}</p>
            <p className="text-sm text-muted-foreground">Compté le {formatDate(fund.date)}{fund.recorded_by ? ` · noté par ${fund.recorded_by}` : ''}{fund.note ? ` · ${fund.note}` : ''}</p>
          </div>
        ) : <p className="text-sm text-muted-foreground">Aucun montant pour le moment.</p>}
      </div>

      <FormDialog
        open={form !== null}
        title="Argent déjà en caisse avant le site"
        description="Écrivez ce que la caisse contenait vraiment. Laissez vide les monnaies que vous n’avez pas."
        submitLabel="Enregistrer"
        saving={saving}
        onClose={() => setForm(null)}
        onSubmit={submit}
      >
        {form && (
          <>
            {CURRENCIES.map(({ code, label }) => (
              <Field key={code} id={`opening-${code}`} label={label}>
                <Input id={`opening-${code}`} inputMode="decimal" value={form.amounts[code]} onChange={(event) => setForm({ ...form, amounts: { ...form.amounts, [code]: event.target.value } })} />
              </Field>
            ))}
            <Field id="opening-date" label="Compté le">
              <Input id="opening-date" required type="date" max={todayKey()} value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
            </Field>
            <Field id="opening-note" label="Remarque (facultatif)">
              <Input id="opening-note" maxLength={255} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} />
            </Field>
          </>
        )}
      </FormDialog>
    </Panel>
  );
};
