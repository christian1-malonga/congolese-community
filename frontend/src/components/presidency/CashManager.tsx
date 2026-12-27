import { useCallback, useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { ArrowDownRight, ArrowUpRight, Plus, Trash2, Wallet } from 'lucide-react';
import { CASH_CATEGORIES, createCashEntry, deleteCashEntry, fetchCashEntries, type CashDirection, type CashEntry } from '@/api/community';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyPanel, Panel, PanelTitle } from '@/components/portal/PortalUI';
import { ReceiptViewer } from '@/components/portal/ReceiptViewer';
import { FinancialReportPanel } from '@/components/portal/FinancialReportPanel';
import { formatAmount, formatDate, todayKey } from '@/components/portal/labels';
import { Field, FormDialog, ListSkeleton, LoadFailed, RemovalDialog, type Removal } from '@/components/presidency/ManagerKit';
import { OpeningFundPanel } from '@/components/presidency/OpeningFundPanel';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { CurrencySelect } from '@/components/ui/CurrencySelect';
import { formatMoney, type Currency } from '@/lib/currency';

const blank = (direction: CashDirection) => ({ direction, category: direction === 'out' ? 'event' : 'donation', label: '', amount: '', currency: 'TRY' as Currency, date: todayKey(), note: '', receipt: null as File | null });

/** Expenses and other income of the cash box, with their receipts. Members see the totals in « Finances ». */
export const CashManager = () => {
  const { toast } = useToast();
  const [year, setYear] = useState(new Date().getFullYear());
  const [entries, setEntries] = useState<CashEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [form, setForm] = useState<ReturnType<typeof blank> | null>(null);
  const [saving, setSaving] = useState(false);
  const [removal, setRemoval] = useState<Removal | null>(null);
  const [reportKey, setReportKey] = useState(0);

  const load = useCallback(() => {
    setFailed(false);
    fetchCashEntries(year).then(setEntries).catch(() => setFailed(true));
  }, [year]);
  useEffect(() => { load(); }, [load]);

  const changed = () => { load(); setReportKey((key) => key + 1); };

  const submit = async () => {
    if (!form) return;
    setSaving(true);
    try {
      await createCashEntry(form);
      toast({ title: form.direction === 'out' ? 'Dépense enregistrée' : 'Recette enregistrée', description: 'Les membres la voient dans « Finances ».' });
      setForm(null);
      changed();
    } catch (error) {
      const message = isAxiosError(error) && typeof error.response?.data?.error === 'string' ? error.response.data.error : 'Vérifiez les informations et réessayez.';
      toast({ variant: 'destructive', title: 'Mouvement non enregistré', description: message });
    } finally {
      setSaving(false);
    }
  };

  const categories = form ? CASH_CATEGORIES.filter((item) => item.direction === form.direction || item.direction === 'both') : [];

  return (
    <div className="space-y-6">
      <OpeningFundPanel onChanged={() => setReportKey((key) => key + 1)} />

      <Panel>
        <PanelTitle
          title="Dépenses et autres recettes"
          description="Les cotisations sont comptées toutes seules. Ici, notez ce que la caisse dépense, et les dons ou sponsors reçus."
          action={(
            <div className="flex flex-wrap gap-2">
              <select aria-label="Année" className="h-9 rounded-md border border-input bg-background px-2 text-sm" value={year} onChange={(event) => setYear(Number(event.target.value))}>
                {[0, 1, 2].map((offset) => new Date().getFullYear() - offset).map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
              <Button variant="outline" size="sm" onClick={() => setForm(blank('in'))}><ArrowUpRight className="mr-1 h-4 w-4" aria-hidden="true" />Recette</Button>
              <Button variant="hero" size="sm" onClick={() => setForm(blank('out'))}><Plus className="mr-1 h-4 w-4" aria-hidden="true" />Dépense</Button>
            </div>
          )}
        />
        <div className="px-5 pb-6 md:px-6">
          {failed ? <LoadFailed onRetry={load} /> : entries === null ? <ListSkeleton /> : entries.length === 0 ? (
            <EmptyPanel icon={Wallet} title={`Aucun mouvement en ${year}`} description="Ajoutez une dépense avec sa facture ou son reçu : les membres verront où va l’argent." />
          ) : (
            <ul className="divide-y divide-border">
              {entries.map((entry) => (
                <li key={entry.id} className="flex flex-wrap items-center gap-3 py-3">
                  <span className={entry.direction === 'out' ? 'text-congo-red' : 'text-emerald-600'}>{entry.direction === 'out' ? <ArrowDownRight className="h-5 w-5" aria-hidden="true" /> : <ArrowUpRight className="h-5 w-5" aria-hidden="true" />}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{entry.label}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(entry.date)} · {entry.category_label}{entry.recorded_by ? ` · noté par ${entry.recorded_by}` : ''}{entry.note ? ` · ${entry.note}` : ''}</p>
                  </div>
                  <span className={cn('font-bold', entry.direction === 'out' ? 'text-congo-red' : 'text-emerald-600')}>{entry.direction === 'out' ? '−' : '+'}{formatMoney(entry.amount, entry.currency)}</span>
                  {entry.receipt_url && <ReceiptViewer receiptUrl={entry.receipt_url} title="Justificatif" description={`${entry.label} · ${formatMoney(entry.amount, entry.currency)}`} label="Justificatif" />}
                  <Button variant="ghost" size="sm" className="text-congo-red hover:text-congo-red" aria-label={`Supprimer « ${entry.label} »`} onClick={() => setRemoval({ title: 'Supprimer ce mouvement ?', description: `« ${entry.label} » (${formatMoney(entry.amount, entry.currency)}) et son justificatif seront supprimés.`, run: async () => { await deleteCashEntry(entry.id); changed(); } })}>
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Panel>

      <div>
        <h2 className="mb-4 text-xl md:text-2xl">Ce que voient les membres</h2>
        <FinancialReportPanel key={reportKey} />
      </div>

      <FormDialog
        open={form !== null}
        title={form?.direction === 'in' ? 'Nouvelle recette' : 'Nouvelle dépense'}
        description="Ajoutez la photo ou le PDF de la facture : elle reste privée, seul le bureau la voit."
        submitLabel="Enregistrer"
        saving={saving}
        onClose={() => setForm(null)}
        onSubmit={submit}
      >
        {form && (
          <>
            <Field id="cash-label" label="À quoi correspond ce mouvement ?" wide>
              <Input id="cash-label" required maxLength={200} value={form.label} placeholder={form.direction === 'out' ? 'Par exemple : location de la salle pour la fête' : 'Par exemple : don d’un ancien membre'} onChange={(event) => setForm({ ...form, label: event.target.value })} />
            </Field>
            <Field id="cash-amount" label="Montant">
              <div className="flex gap-2">
                <Input id="cash-amount" required inputMode="decimal" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} />
                <CurrencySelect value={form.currency} onChange={(currency) => setForm({ ...form, currency })} short className="w-24 shrink-0" />
              </div>
            </Field>
            <Field id="cash-date" label="Date">
              <Input id="cash-date" required type="date" max={todayKey()} value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
            </Field>
            <Field id="cash-category" label="Catégorie">
              <select id="cash-category" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
                {categories.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select>
            </Field>
            <Field id="cash-note" label="Remarque (facultatif)">
              <Input id="cash-note" maxLength={255} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} />
            </Field>
            <Field id="cash-receipt" label="Facture ou reçu (photo ou PDF, 5 Mo au plus)" wide>
              <Input id="cash-receipt" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="cursor-pointer" onChange={(event) => setForm({ ...form, receipt: event.target.files?.[0] || null })} />
            </Field>
          </>
        )}
      </FormDialog>

      <RemovalDialog removal={removal} onClose={() => setRemoval(null)} />
    </div>
  );
};
