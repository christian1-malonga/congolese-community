import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, HandCoins, PiggyBank, TrendingUp, Users, Wallet } from 'lucide-react';
import { fetchMembershipSummary, fetchTreasury, type MembershipSummary, type Treasury } from '@/api/api';
import { IconTile, Panel, PanelTitle, Pill } from '@/components/portal/PortalUI';
import { formatAmount, formatDate, formatMonth } from '@/components/portal/labels';

const shortMonth = (value: string) => new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '');

/** The community's cash box. It belongs to the association, so a new president finds everything recorded before. */
export const TreasuryPanel = ({ refreshKey = 0 }: { refreshKey?: number }) => {
  const [treasury, setTreasury] = useState<Treasury | null>(null);

  useEffect(() => { fetchTreasury().then(setTreasury).catch(() => setTreasury(null)); }, [refreshKey]);

  if (!treasury) return null;
  const highest = Math.max(1, ...treasury.months.map((item) => Number(item.amount)));
  const tiles = [
    { label: 'En caisse aujourd’hui', value: treasury.balance, icon: PiggyBank, tone: 'green' as const },
    { label: 'Cotisations de ce mois-ci', value: treasury.collected_this_month, icon: CalendarCheck, tone: 'blue' as const },
    { label: `Cotisations de ${new Date().getFullYear()}`, value: treasury.collected_this_year, icon: TrendingUp, tone: 'blue' as const },
    { label: 'Reste à encaisser', value: treasury.outstanding, icon: HandCoins, tone: 'red' as const },
  ];

  return (
    <Panel className="overflow-hidden">
      <PanelTitle
        title="Caisse de la communauté"
        description="Tout ce qui a été enregistré, par chaque président. L’historique reste quand le président change."
        action={<Pill tone="green"><Users className="mr-1 inline h-3.5 w-3.5" />{treasury.members_up_to_date} / {treasury.members} à jour</Pill>}
      />
      <div className="grid grid-cols-2 gap-3 border-t border-border p-5 lg:grid-cols-4 md:p-6">
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-xl bg-muted/50 p-4">
            <IconTile icon={tile.icon} tone={tile.tone} />
            <p className="mt-3 font-heading text-2xl font-bold tabular-nums">{formatAmount(tile.value)} <span className="text-sm font-semibold text-muted-foreground">{treasury.currency}</span></p>
            <p className="mt-0.5 text-xs text-muted-foreground">{tile.label}</p>
          </div>
        ))}
      </div>
      <p className="border-t border-border px-5 py-3 text-sm text-muted-foreground md:px-6">
        En caisse : {Number(treasury.opening) > 0 && <>{formatAmount(treasury.opening)} {treasury.currency} d’avant le site + </>}{formatAmount(treasury.total_collected)} {treasury.currency} de cotisations, plus les autres recettes, moins les dépenses.
      </p>
      <div className="grid gap-6 border-t border-border p-5 md:p-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Cotisations reçues par mois</h3>
          <div className="mt-4 flex h-36 items-end gap-1.5" role="img" aria-label="Montants reçus pendant les douze derniers mois">
            {treasury.months.map((item) => (
              <div key={item.month} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                <div className="w-full rounded-t-md bg-congo-blue/80 transition-all" style={{ height: `${Math.max(2, (Number(item.amount) / highest) * 100)}%` }} title={`${formatMonth(item.month)} : ${formatAmount(item.amount)} ${treasury.currency}`} />
                <span className="text-[10px] text-muted-foreground">{shortMonth(item.month)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Derniers versements</h3>
          {treasury.latest.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">Aucun versement enregistré pour le moment.</p> : (
            <ul className="mt-3 divide-y divide-border">
              {treasury.latest.map((payment) => (
                <li key={payment.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{payment.member}</p>
                    <p className="truncate text-xs text-muted-foreground"><span className="first-letter:uppercase">{formatMonth(payment.payment_month)}</span> · le {formatDate(payment.payment_date)}{payment.recorded_by ? ` · par ${payment.recorded_by}` : ''}</p>
                  </div>
                  <span className="shrink-0 font-heading font-bold tabular-nums">{formatAmount(payment.amount)} {treasury.currency}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Panel>
  );
};

/** The president is a member too: their own dues, on the presidency home page. */
export const MyDuesCard = () => {
  const [dues, setDues] = useState<MembershipSummary | null>(null);
  useEffect(() => { fetchMembershipSummary().then(setDues).catch(() => setDues(null)); }, []);
  if (!dues) return null;
  return (
    <Panel className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center md:p-6">
      <IconTile icon={Wallet} tone={dues.up_to_date ? 'green' : 'red'} />
      <div className="min-w-0 flex-1">
        <p className="font-heading font-bold">Ma cotisation</p>
        <p className="text-sm text-muted-foreground">
          {dues.up_to_date ? 'Vous êtes à jour.' : `Il vous reste ${formatAmount(dues.debt_amount)} ${dues.currency} à régler.`} {formatAmount(dues.paid_amount)} {dues.currency} versés au total.
        </p>
      </div>
      <Link to="/portal#cotisations" className="inline-flex items-center gap-1.5 text-sm font-semibold text-congo-blue hover:underline">Voir mon espace membre <ArrowRight className="h-4 w-4" /></Link>
    </Panel>
  );
};
