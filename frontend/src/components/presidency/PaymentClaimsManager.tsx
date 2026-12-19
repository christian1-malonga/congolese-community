import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { Check, Landmark, Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Panel, PanelTitle, Pill } from '@/components/portal/PortalUI';
import { ReceiptViewer } from '@/components/portal/ReceiptViewer';
import { claimStatus, formatAmount, formatDate, formatMonth } from '@/components/portal/labels';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { fetchAllPaymentClaims, fetchBankDetails, reviewPaymentClaim, updateBankDetails, type BankDetails, type PaymentClaim, type PaymentClaimStatus } from '@/api/api';
import { claimAmount, formatMoney } from '@/lib/currency';

const errorText = (error: unknown, fallback: string) =>
  (isAxiosError(error) && typeof error.response?.data?.error === 'string' && error.response.data.error) || fallback;

const FILTERS: { key: PaymentClaimStatus; label: string }[] = [
  { key: 'pending', label: 'À confirmer' },
  { key: 'confirmed', label: 'Confirmés' },
  { key: 'rejected', label: 'Refusés' },
];

/** The association's IBAN, shown to members. */
const BankDetailsForm = () => {
  const { toast } = useToast();
  const [form, setForm] = useState<Pick<BankDetails, 'account_holder' | 'bank_name' | 'iban' | 'instructions'> | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchBankDetails()
      .then(({ account_holder, bank_name, iban_display, instructions }) => setForm({ account_holder, bank_name, iban: iban_display, instructions }))
      .catch(() => setForm({ account_holder: '', bank_name: '', iban: '', instructions: '' }));
  }, []);

  if (!form) return null;
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) => setForm({ ...form, [key]: event.target.value });

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const saved = await updateBankDetails(form);
      setForm({ ...form, iban: saved.iban_display });
      toast({ title: 'Compte bancaire enregistré', description: saved.configured ? 'Les membres voient maintenant cet IBAN dans « Mes cotisations ».' : 'Sans IBAN, les membres ne peuvent pas payer par virement.' });
    } catch (error) {
      toast({ variant: 'destructive', title: 'Compte non enregistré', description: errorText(error, 'Vérifiez les informations et réessayez.') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Panel>
      <PanelTitle title="Compte bancaire de la caisse" description="L’IBAN que les membres voient pour payer leur cotisation par virement." />
      <form onSubmit={save} className="grid gap-4 px-5 pb-6 md:grid-cols-2 md:px-6">
        <div className="md:col-span-2">
          <Label htmlFor="bank-iban">IBAN</Label>
          <Input id="bank-iban" className="mt-1.5 font-mono" value={form.iban} onChange={set('iban')} placeholder="TR00 0000 0000 0000 0000 0000 00" autoComplete="off" />
        </div>
        <div>
          <Label htmlFor="bank-holder">Titulaire du compte</Label>
          <Input id="bank-holder" className="mt-1.5" value={form.account_holder} onChange={set('account_holder')} maxLength={150} />
        </div>
        <div>
          <Label htmlFor="bank-name">Banque</Label>
          <Input id="bank-name" className="mt-1.5" value={form.bank_name} onChange={set('bank_name')} maxLength={150} />
        </div>
        <div className="md:col-span-2">
          <Label htmlFor="bank-instructions">Consignes pour les membres <span className="font-normal text-muted-foreground">(facultatif)</span></Label>
          <Textarea id="bank-instructions" className="mt-1.5" rows={2} value={form.instructions} onChange={set('instructions')} placeholder="Par exemple : écrivez votre nom et le mois dans la référence du virement." />
        </div>
        <div className="md:col-span-2">
          <Button type="submit" disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}Enregistrer</Button>
        </div>
      </form>
    </Panel>
  );
};

/** Receipts sent by members: the president checks the bank account, then confirms or refuses. */
export const PaymentClaimsManager = ({ onChanged }: { onChanged: () => void }) => {
  const { toast } = useToast();
  const [filter, setFilter] = useState<PaymentClaimStatus>('pending');
  const [claims, setClaims] = useState<PaymentClaim[] | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [refusing, setRefusing] = useState<PaymentClaim | null>(null);
  const [reason, setReason] = useState('');

  const load = useCallback(() => {
    setClaims(null);
    fetchAllPaymentClaims(filter).then(setClaims).catch(() => setClaims([]));
  }, [filter]);
  useEffect(load, [load]);

  const review = async (claim: PaymentClaim, action: 'confirm' | 'reject', why = '') => {
    setBusyId(claim.id);
    try {
      await reviewPaymentClaim(claim.id, action, why);
      toast({
        title: action === 'confirm' ? 'Paiement confirmé' : 'Paiement refusé',
        description: action === 'confirm' ? `${claim.member_name} est crédité de ${formatMoney(claim.amount, 'TRY')}.` : `${claim.member_name} a été prévenu du motif.`,
      });
      setRefusing(null);
      setReason('');
      load();
      onChanged();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Action impossible', description: errorText(error, 'Réessayez dans un instant.') });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Panel className="overflow-hidden">
        <PanelTitle
          title="Virements reçus"
          description="Vérifiez sur le compte de la caisse que l’argent est bien arrivé, puis confirmez : les mois sont marqués payés automatiquement."
          action={(
            <div className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
              {FILTERS.map((item) => (
                <button key={item.key} type="button" onClick={() => setFilter(item.key)} className={cn('rounded-md px-3 py-1.5 text-sm font-semibold transition-colors', filter === item.key ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}>
                  {item.label}
                </button>
              ))}
            </div>
          )}
        />
        {!claims ? (
          <div className="flex h-24 items-center justify-center border-t border-border"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label="Chargement" /></div>
        ) : claims.length === 0 ? (
          <p className="border-t border-border px-5 py-6 text-sm text-muted-foreground md:px-6">{filter === 'pending' ? 'Aucun virement à confirmer pour le moment.' : 'Aucun virement dans cette liste.'}</p>
        ) : (
          <ul className="divide-y divide-border border-t border-border">
            {claims.map((claim) => (
              <li key={claim.id} className="flex flex-col gap-3 px-5 py-4 md:px-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <p className="font-semibold">{claim.member_name} <span className="font-heading text-primary">· {claimAmount(claim)}</span></p>
                  <p className="text-sm text-muted-foreground">{claim.months.map((item) => formatMonth(item.month)).join(', ')} · envoyé le {formatDate(claim.created_at)}</p>
                  {claim.note && <p className="mt-1 text-sm italic text-muted-foreground">« {claim.note} »</p>}
                  {claim.status !== 'pending' && <p className="mt-1 text-xs text-muted-foreground">{claimStatus[claim.status].label} par {claim.reviewed_by || 'le bureau'}{claim.reviewed_at ? ` le ${formatDate(claim.reviewed_at)}` : ''}{claim.reason ? ` · Motif : ${claim.reason}` : ''}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <ReceiptViewer receiptUrl={claim.receipt_url} description={`${claim.member_name} · ${claimAmount(claim)}`} />
                  {claim.status === 'pending' ? (
                    <>
                      <Button size="sm" variant="outline" className="text-congo-red hover:text-congo-red" disabled={busyId === claim.id} onClick={() => { setRefusing(claim); setReason(''); }}>
                        <X className="mr-1 h-4 w-4" aria-hidden="true" />Refuser
                      </Button>
                      <Button size="sm" disabled={busyId === claim.id} onClick={() => review(claim, 'confirm')}>
                        {busyId === claim.id ? <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" /> : <Check className="mr-1 h-4 w-4" aria-hidden="true" />}Confirmer
                      </Button>
                    </>
                  ) : <Pill tone={claimStatus[claim.status].tone}>{claimStatus[claim.status].label}</Pill>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <BankDetailsForm />

      <Dialog open={!!refusing} onOpenChange={(open) => !open && setRefusing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Landmark className="h-5 w-5" aria-hidden="true" />Refuser ce virement</DialogTitle>
            <DialogDescription>{refusing?.member_name} verra ce motif et pourra envoyer une nouvelle demande.</DialogDescription>
          </DialogHeader>
          <Label htmlFor="refuse-reason">Motif</Label>
          <Textarea id="refuse-reason" rows={3} maxLength={255} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Par exemple : le montant reçu est incomplet." />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRefusing(null)}>Annuler</Button>
            <Button variant="destructive" disabled={!reason.trim() || busyId === refusing?.id} onClick={() => refusing && review(refusing, 'reject', reason.trim())}>Refuser</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
