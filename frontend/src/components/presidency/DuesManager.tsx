import { useEffect, useRef, useState } from 'react';
import { ChevronRight, CreditCard, Search, Trash2 } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DuesCalendar, EmptyPanel, Panel, PanelTitle, Pill } from '@/components/portal/PortalUI';
import { formatAmount, formatMonth } from '@/components/portal/labels';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { TreasuryPanel } from './TreasuryPanel';
import { PaymentClaimsManager } from './PaymentClaimsManager';
import { deleteMembershipPayment, fetchDuesOverview, fetchMembershipSummary, recordMembershipPayment, updateDuesStart, type DuesAccount, type MembershipSummary } from '@/api/api';
import { CurrencySelect } from '@/components/ui/CurrencySelect';
import { fetchExchangeRates } from '@/api/community';
import { convertToTry, formatMoney, type Currency, type ExchangeRates } from '@/lib/currency';

const thisMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

/** Accounts list, payments and the month each member starts owing dues. */
export const DuesManager = () => {
  const { toast } = useToast();
  const [accounts, setAccounts] = useState<DuesAccount[] | null>(null);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [summary, setSummary] = useState<MembershipSummary | null>(null);
  const [month, setMonth] = useState(thisMonth());
  const [amount, setAmount] = useState('200');
  const [currency, setCurrency] = useState<Currency>('TRY');
  const [rates, setRates] = useState<ExchangeRates | null>(null);
  useEffect(() => { fetchExchangeRates().then(setRates).catch(() => setRates(null)); }, []);
  const amountTry = convertToTry(Number(amount.replace(',', '.')), currency, rates);
  const [start, setStart] = useState('');
  const [busy, setBusy] = useState(false);
  const [treasuryKey, setTreasuryKey] = useState(0);
  const [confirm, setConfirm] = useState<{ kind: 'clear' } | { kind: 'remove'; month: string } | null>(null);
  const detail = useRef<HTMLDivElement>(null);

  const loadAccounts = () => fetchDuesOverview().then(setAccounts).catch(() => setAccounts((previous) => previous ?? []));
  useEffect(() => { void loadAccounts(); }, []);

  const show = (data: MembershipSummary) => {
    setSummary(data);
    setStart(data.dues_start.slice(0, 7));
    const next = data.months.find((item) => item.status === 'late' || item.status === 'partial') ?? data.months.find((item) => item.status === 'current');
    setMonth(next?.month.slice(0, 7) ?? thisMonth());
    setAmount(String(data.monthly_fee));
  };

  const open = async (userId: number) => {
    setSelectedId(userId);
    setSummary(null);
    try {
      show(await fetchMembershipSummary(userId));
      // On phones and tablets the account opens below the list.
      if (window.innerWidth < 1280) requestAnimationFrame(() => detail.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } catch {
      setSelectedId(null);
      toast({ title: 'Compte non chargé', description: 'Réessayez dans un instant.', variant: 'destructive' });
    }
  };

  const apply = async (request: () => Promise<MembershipSummary>, title: string) => {
    setBusy(true);
    try {
      const data = await request();
      show(data);
      toast({ title, description: data.up_to_date ? 'Ce membre est à jour.' : `Il reste ${formatAmount(data.debt_amount)} TL à régler.` });
      void loadAccounts();
      setTreasuryKey((key) => key + 1);
    } catch {
      toast({ title: 'Compte non modifié', description: 'Vérifiez le mois et le montant, puis réessayez.', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };

  const term = search.trim().toLowerCase();
  const visible = (accounts ?? []).filter((account) => `${account.name} ${account.email}`.toLowerCase().includes(term));
  const selected = accounts?.find((account) => account.user_id === selectedId);

  return (
    <div className="space-y-6">
    <TreasuryPanel refreshKey={treasuryKey} />
    <PaymentClaimsManager onChanged={() => {
      void loadAccounts();
      setTreasuryKey((key) => key + 1);
      if (selectedId) fetchMembershipSummary(selectedId).then(show).catch(() => undefined);
    }} />
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[300px_minmax(0,1fr)]">
      <Panel className="min-w-0 overflow-hidden">
        <PanelTitle title="Membres" description="Choisissez un compte." />
        <div className="relative px-5 pb-4">
          <Search className="absolute left-8 top-3 h-4 w-4 text-muted-foreground" />
          <Input type="search" aria-label="Rechercher un membre" placeholder="Nom ou email" className="pl-9" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        <div className="scrollbar-thin max-h-72 divide-y divide-border overflow-y-auto border-t border-border xl:max-h-[560px]">
          {visible.map((account) => {
            const active = selectedId === account.user_id;
            return (
              <button key={account.user_id} type="button" aria-pressed={active} onClick={() => open(account.user_id)} className={cn('flex w-full items-center gap-3 px-5 py-3.5 text-left transition-colors', active ? 'bg-congo-blue/10' : 'hover:bg-accent')}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{account.name}</span>
                  <span className={cn('block truncate text-xs', account.up_to_date ? 'text-emerald-700' : 'font-medium text-congo-red')}>{account.up_to_date ? 'À jour' : `${formatAmount(account.debt_amount)} TL dus`}</span>
                </span>
                <ChevronRight className={cn('h-4 w-4 shrink-0', active ? 'text-congo-blue' : 'text-muted-foreground')} />
              </button>
            );
          })}
          {accounts && visible.length === 0 && <p className="p-6 text-sm text-muted-foreground">{term ? 'Aucun membre ne correspond à cette recherche.' : 'Aucun compte approuvé pour le moment.'}</p>}
          {!accounts && <p className="p-6 text-sm text-muted-foreground" role="status">Chargement…</p>}
        </div>
      </Panel>

      <div ref={detail} className="min-w-0 scroll-mt-24 space-y-6">
        {!selectedId || !summary ? (
          <EmptyPanel icon={CreditCard} title={selectedId ? 'Chargement du compte…' : 'Sélectionnez un membre'} description="Ses mois réglés, son historique et le formulaire de versement apparaîtront ici." />
        ) : (
          <>
            <Panel>
              <PanelTitle
                title={selected?.name ?? 'Compte sélectionné'}
                description={`${formatAmount(summary.paid_amount)} TL versés au total. Cliquez sur un mois pour le choisir.`}
                action={summary.up_to_date ? <Pill tone="green">À jour</Pill> : <Pill tone="red">{formatAmount(summary.debt_amount)} TL dus</Pill>}
              />
              <div className="px-5 pb-6 md:px-6">
                <DuesCalendar compact months={summary.months} selected={month} onPick={setMonth} />
                <form onSubmit={(event) => { event.preventDefault(); void apply(() => recordMembershipPayment({ user_id: selectedId, payment_month: `${month}-01`, amount: Number(amount.replace(',', '.')), currency }), 'Versement enregistré'); }} className="mt-6 grid items-end gap-4 sm:grid-cols-[1fr_220px_auto]">
                  <div className="min-w-0 space-y-2"><Label htmlFor="paymentMonth">Mois réglé</Label><Input id="paymentMonth" type="month" required value={month} onChange={(event) => setMonth(event.target.value)} /></div>
                  <div className="min-w-0 space-y-2">
                    <Label htmlFor="paymentAmount">Total versé</Label>
                    <div className="flex gap-2">
                      <Input id="paymentAmount" inputMode="decimal" required value={amount} onChange={(event) => setAmount(event.target.value)} />
                      <CurrencySelect value={currency} onChange={setCurrency} short className="w-20 shrink-0" />
                    </div>
                  </div>
                  <Button type="submit" variant="hero" disabled={busy}>Enregistrer</Button>
                </form>
                <p className="mt-3 text-xs text-muted-foreground">
                  {currency !== 'TRY' && (amountTry !== null && Number.isFinite(amountTry) ? `Soit ${formatMoney(amountTry, 'TRY')} au taux du jour : c’est ce montant en TL qui compte pour les mois. ` : 'Taux de change pas encore connu. ')}
                  Pour un mois déjà enregistré, le nouveau total remplace l’ancien.
                </p>
              </div>
            </Panel>

            <Panel>
              <PanelTitle title="Début des cotisations" description="Les mois avant cette date ne sont jamais comptés comme impayés." />
              <div className="flex flex-col gap-4 px-5 pb-6 sm:flex-row sm:flex-wrap sm:items-end md:px-6">
                <form onSubmit={(event) => { event.preventDefault(); void apply(() => updateDuesStart(selectedId, `${start}-01`), 'Début des cotisations modifié'); }} className="flex min-w-0 flex-1 flex-wrap items-end gap-3">
                  <div className="min-w-[10rem] flex-1 space-y-2"><Label htmlFor="duesStart">Cotise depuis</Label><Input id="duesStart" type="month" required value={start} onChange={(event) => setStart(event.target.value)} /></div>
                  <Button type="submit" variant="outline" disabled={busy || start === summary.dues_start.slice(0, 7)}>Modifier</Button>
                </form>
                {!summary.up_to_date && <Button type="button" variant="outline" disabled={busy} onClick={() => setConfirm({ kind: 'clear' })}>Effacer les arriérés</Button>}
              </div>
            </Panel>

            <Panel className="overflow-hidden">
              <PanelTitle title="Historique des versements" />
              {summary.payments.length === 0 ? <p className="px-6 pb-8 text-sm text-muted-foreground">Aucun versement enregistré pour ce membre.</p> : (
                <ul className="divide-y divide-border border-t border-border">
                  {summary.payments.map((payment) => (
                    <li key={payment.id} className="flex items-center gap-3 px-5 py-2.5 text-sm md:px-6">
                      <span className="min-w-0 flex-1 first-letter:uppercase">{formatMonth(payment.payment_month)}</span>
                      <span className="text-right font-heading font-bold">
                        {payment.currency !== 'TRY' && payment.paid_amount ? <>{formatMoney(payment.paid_amount, payment.currency)} <span className="block text-xs font-normal text-muted-foreground">soit {formatMoney(payment.amount, 'TRY')}</span></> : formatMoney(payment.amount, 'TRY')}
                      </span>
                      <Button type="button" variant="ghost" size="icon" disabled={busy} aria-label={`Retirer le versement de ${formatMonth(payment.payment_month)}`} onClick={() => setConfirm({ kind: 'remove', month: payment.payment_month })}><Trash2 className="h-4 w-4 text-congo-red" /></Button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </>
        )}
      </div>

      <AlertDialog open={Boolean(confirm)} onOpenChange={(value) => !value && setConfirm(null)}>
        {confirm && selectedId && (
          <AlertDialogContent className="w-[calc(100%-2rem)] rounded-xl">
            <AlertDialogHeader className="text-left">
              <AlertDialogTitle>{confirm.kind === 'remove' ? `Retirer le versement de ${formatMonth(confirm.month)} ?` : 'Effacer les arriérés ?'}</AlertDialogTitle>
              <AlertDialogDescription>{confirm.kind === 'remove' ? 'Ce versement sera supprimé et le membre recevra une notification.' : `Les cotisations de ${selected?.name ?? 'ce membre'} seront comptées à partir de ${formatMonth(thisMonth())}. Les versements déjà enregistrés restent dans l’historique.`}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Annuler</AlertDialogCancel>
              <AlertDialogAction onClick={() => void (confirm.kind === 'remove'
                ? apply(() => deleteMembershipPayment(selectedId, confirm.month), 'Versement retiré')
                : apply(() => updateDuesStart(selectedId, `${thisMonth()}-01`), 'Arriérés effacés'))}
              >{confirm.kind === 'remove' ? 'Retirer' : 'Effacer'}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </div>
    </div>
  );
};
