import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { Check, Copy, Landmark, Loader2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { fetchMyPaymentClaims, sendPaymentClaim, type MyPaymentClaims, type PayableMonth } from '@/api/api';
import { cn } from '@/lib/utils';
import { claimStatus, formatAmount, formatDate, formatMonth } from './labels';
import { Panel, PanelTitle, Pill } from './PortalUI';
import { ReceiptViewer } from './ReceiptViewer';
import { CurrencySelect } from '@/components/ui/CurrencySelect';
import { fetchExchangeRates } from '@/api/community';
import { claimAmount, convertFromTry, formatMoney, type Currency, type ExchangeRates } from '@/lib/currency';

const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;

const monthHint: Record<PayableMonth['status'], string> = {
  late: 'En retard',
  partial: 'Reste à payer',
  current: 'Ce mois-ci',
  ahead: 'En avance',
};

const errorText = (error: unknown) =>
  (isAxiosError(error) && typeof error.response?.data?.error === 'string' && error.response.data.error) || 'L’envoi a échoué. Réessayez.';

/** Paying dues by bank transfer: the association's IBAN, then the receipt the member sends for the bureau to confirm. */
export const BankTransferPanel = ({ memberName, onChanged }: { memberName: string; onChanged: () => void }) => {
  const { toast } = useToast();
  const [data, setData] = useState<MyPaymentClaims | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [receipt, setReceipt] = useState<File | null>(null);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const [currency, setCurrency] = useState<Currency>('TRY');
  const [rates, setRates] = useState<ExchangeRates | null>(null);
  useEffect(() => { fetchExchangeRates().then(setRates).catch(() => setRates(null)); }, []);

  const load = useCallback(() => {
    fetchMyPaymentClaims()
      .then((result) => {
        setData(result);
        setFailed(false);
        setSelected((previous) => previous.filter((month) => result.payable_months.some((item) => item.month === month)));
      })
      .catch(() => setFailed(true));
  }, []);

  useEffect(load, [load]);

  if (failed) return null;
  if (!data) return <Panel className="flex h-40 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Chargement" /></Panel>;

  const { bank, payable_months: payable, claims } = data;
  const total = payable.filter((item) => selected.includes(item.month)).reduce((sum, item) => sum + Number(item.amount), 0);
  const firstMonth = [...selected].sort()[0];
  const reference = `NEUCA – ${memberName}${firstMonth ? ` – ${formatMonth(firstMonth)}${selected.length > 1 ? ` (+${selected.length - 1})` : ''}` : ''}`;

  const toggle = (month: string) => setSelected((previous) => (previous.includes(month) ? previous.filter((item) => item !== month) : [...previous, month]));

  const copyIban = async () => {
    try {
      await navigator.clipboard.writeText(bank.iban);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: 'Copie impossible', description: 'Sélectionnez l’IBAN et copiez-le à la main.' });
    }
  };

  const pickFile = (file: File | null) => {
    if (file && file.size > MAX_RECEIPT_BYTES) {
      toast({ variant: 'destructive', title: 'Fichier trop lourd', description: 'Le reçu doit faire moins de 5 Mo.' });
      setFileKey((key) => key + 1);
      setReceipt(null);
      return;
    }
    setReceipt(file);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!selected.length || !receipt) return;
    setSending(true);
    try {
      await sendPaymentClaim(selected, receipt, note.trim(), currency);
      toast({ title: 'Reçu envoyé', description: 'Le bureau va vérifier votre virement. Vous serez prévenu dès qu’il est confirmé.' });
      setSelected([]);
      setReceipt(null);
      setNote('');
      setFileKey((key) => key + 1);
      load();
      onChanged();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Envoi impossible', description: errorText(error) });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <Panel>
        <PanelTitle title="Payer par virement" description="Faites le virement depuis votre banque, puis envoyez le reçu ici. Le bureau le vérifie et votre cotisation est marquée payée." />
        {!bank.configured ? (
          <p className="mx-5 mb-6 rounded-lg bg-muted p-4 text-sm text-muted-foreground md:mx-6">Le bureau n’a pas encore renseigné le compte bancaire de l’association. Le paiement par virement sera bientôt disponible.</p>
        ) : (
          <div className="grid gap-6 px-5 pb-6 md:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <div className="h-fit rounded-xl bg-gradient-to-br from-congo-blue to-[#0b2a55] p-5 text-white shadow-md">
              <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-congo-yellow"><Landmark className="h-4 w-4" aria-hidden="true" />Compte de la caisse</p>
              {bank.account_holder && <p className="mt-4 text-sm text-white/70">Titulaire<span className="block text-base font-semibold text-white">{bank.account_holder}</span></p>}
              {bank.bank_name && <p className="mt-3 text-sm text-white/70">Banque<span className="block text-base font-semibold text-white">{bank.bank_name}</span></p>}
              <p className="mt-3 text-sm text-white/70">IBAN</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="select-all break-all font-mono text-base font-semibold tracking-wide sm:text-lg">{bank.iban_display}</span>
                <Button type="button" size="sm" variant="secondary" onClick={copyIban} className="h-8">
                  {copied ? <Check className="mr-1 h-4 w-4" aria-hidden="true" /> : <Copy className="mr-1 h-4 w-4" aria-hidden="true" />}
                  {copied ? 'Copié' : 'Copier'}
                </Button>
              </div>
              <p className="mt-4 text-sm text-white/70">Référence à écrire<span className="block break-words text-base font-semibold text-white">{reference}</span></p>
              {bank.instructions && <p className="mt-4 whitespace-pre-line rounded-lg bg-white/10 p-3 text-sm text-white/85">{bank.instructions}</p>}
            </div>

            {payable.length === 0 ? (
              <p className="h-fit rounded-lg bg-emerald-500/10 p-4 text-sm text-emerald-800">Aucun mois à payer pour le moment. Les mois déjà envoyés attendent la confirmation du bureau.</p>
            ) : (
              <form onSubmit={submit} className="space-y-5">
                <fieldset>
                  <legend className="text-sm font-semibold">1. Les mois que vous payez</legend>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {payable.map((item) => {
                      const checked = selected.includes(item.month);
                      return (
                        <label key={item.month} className={cn('flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors', checked ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/60')}>
                          <span className="flex items-center gap-2">
                            <input type="checkbox" className="h-4 w-4 accent-[hsl(var(--primary))]" checked={checked} onChange={() => toggle(item.month)} />
                            <span><span className="font-semibold first-letter:uppercase">{formatMonth(item.month)}</span><span className={cn('block text-xs', item.status === 'late' ? 'text-congo-red' : 'text-muted-foreground')}>{monthHint[item.status]}</span></span>
                          </span>
                          <span className="font-heading font-bold">{formatAmount(item.amount)} TL</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                <div className="rounded-lg bg-muted px-4 py-3 text-sm">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <label htmlFor="claim-currency" className="font-semibold">Je paie en</label>
                    <CurrencySelect id="claim-currency" value={currency} onChange={setCurrency} className="h-9" />
                  </div>
                  <p className="mt-2">
                    Montant à virer :{' '}
                    <span className="font-heading text-lg font-bold">
                      {currency === 'TRY' ? formatMoney(total, 'TRY') : convertFromTry(total, currency, rates) === null ? '…' : formatMoney(convertFromTry(total, currency, rates)!, currency)}
                    </span>
                    {currency !== 'TRY' && <span className="block text-xs text-muted-foreground">Soit {formatMoney(total, 'TRY')}, au taux du jour. Les cotisations restent comptées en TL.</span>}
                  </p>
                </div>
                <div>
                  <Label htmlFor="receipt" className="font-semibold">2. Le reçu du virement</Label>
                  <Input key={fileKey} id="receipt" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="mt-2" onChange={(event) => pickFile(event.target.files?.[0] ?? null)} />
                  <p className="mt-1 text-xs text-muted-foreground">Photo, capture d’écran ou PDF, 5 Mo au maximum. Seuls vous et le bureau pouvez le voir.</p>
                </div>
                <div>
                  <Label htmlFor="claim-note" className="font-semibold">Message au bureau <span className="font-normal text-muted-foreground">(facultatif)</span></Label>
                  <Textarea id="claim-note" className="mt-2" rows={2} maxLength={255} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Par exemple : virement fait depuis le compte de mon frère." />
                </div>
                <Button type="submit" disabled={sending || !selected.length || !receipt} className="w-full sm:w-auto">
                  {sending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : <Upload className="mr-2 h-4 w-4" aria-hidden="true" />}
                  J’ai payé, envoyer le reçu
                </Button>
              </form>
            )}
          </div>
        )}
      </Panel>

      {claims.length > 0 && (
        <Panel className="overflow-hidden">
          <PanelTitle title="Mes reçus envoyés" />
          <ul className="divide-y divide-border border-t border-border">
            {claims.map((claim) => (
              <li key={claim.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 md:px-6">
                <div className="min-w-0">
                  <p className="font-semibold">{claim.months.map((item) => formatMonth(item.month)).join(', ')}</p>
                  <p className="text-sm text-muted-foreground">Envoyé le {formatDate(claim.created_at)} · {claimAmount(claim)}</p>
                  {claim.status === 'rejected' && claim.reason && <p className="mt-1 text-sm text-congo-red">Motif : {claim.reason}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <ReceiptViewer receiptUrl={claim.receipt_url} description={`${claim.member_name} · ${claimAmount(claim)}`} label="Reçu" />
                  <Pill tone={claimStatus[claim.status].tone}>{claimStatus[claim.status].label}</Pill>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
};
