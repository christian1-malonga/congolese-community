import { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, PiggyBank, Receipt, Wallet } from 'lucide-react';
import { fetchFinancialReport, type FinancialReport } from '@/api/community';
import { EmptyPanel, Panel, PanelTitle, Pill, StatCard } from '@/components/portal/PortalUI';
import { formatAmount, formatDate } from '@/components/portal/labels';
import { formatMoney } from '@/lib/currency';

/** The cash box, open to every approved member: totals per month and every expense of the year. */
export const FinancialReportPanel = () => {
  const [year, setYear] = useState<number | undefined>(undefined);
  const [report, setReport] = useState<FinancialReport | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetchFinancialReport(year).then(setReport).catch(() => setFailed(true));
  }, [year]);

  if (failed) return <EmptyPanel icon={Wallet} title="Rapport indisponible" description="Le rapport financier n’a pas pu être chargé. Réessayez dans un instant." />;
  if (!report) return <div className="h-48 animate-pulse rounded-xl bg-muted" />;

  const income = Number(report.dues) + Number(report.other_income);
  const highest = Math.max(1, ...report.months.map((month) => Math.max(Number(month.dues) + Number(month.other_income), Number(month.expenses))));
  const money = (value: string | number) => `${formatAmount(value)} ${report.currency}`;
  const noop = () => undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Les cotisations de chacun restent privées : ce rapport montre seulement les totaux et les dépenses du bureau.</p>
        <label className="flex items-center gap-2 text-sm font-semibold">
          Année
          <select className="h-9 rounded-md border border-input bg-background px-2" value={report.year} onChange={(event) => setYear(Number(event.target.value))}>
            {report.years.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Solde de la caisse" value={money(report.balance)} icon={PiggyBank} tone="blue" onClick={noop} />
        <StatCard label={`Entrées ${report.year}`} value={money(income)} icon={ArrowUpRight} tone="green" onClick={noop} />
        <StatCard label={`Dépenses ${report.year}`} value={money(report.expenses)} icon={ArrowDownRight} tone="red" onClick={noop} />
        <StatCard label="Dont cotisations" value={money(report.dues)} icon={Wallet} tone="yellow" onClick={noop} />
      </div>

      {Number(report.opening) > 0 && (
        <p className="rounded-xl bg-card p-4 text-sm shadow-[var(--shadow-card)] md:px-6">Le solde contient <strong>{money(report.opening)}</strong> de cotisations reçues avant la mise en ligne du site.</p>
      )}

      {report.balances.some((item) => item.currency !== 'TRY') && (
        <Panel className="p-5 md:p-6">
          <p className="text-sm font-semibold">Ce que la caisse contient, monnaie par monnaie</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {report.balances.map((item) => (
              <span key={item.currency} className="rounded-full bg-muted px-3 py-1.5 font-heading font-bold">{formatMoney(item.amount, item.currency)}</span>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Les totaux ci-dessus sont en TL : chaque montant en $, € ou £ est compté au taux de change de son jour.</p>
        </Panel>
      )}

      <Panel>
        <PanelTitle title={`Mois par mois, ${report.year}`} description="En vert ce qui est entré, en rouge ce qui est sorti." />
        <div className="overflow-x-auto px-5 pb-6 md:px-6">
          <div className="flex h-48 min-w-[36rem] items-end gap-2">
            {report.months.map((month) => {
              const inValue = Number(month.dues) + Number(month.other_income);
              const outValue = Number(month.expenses);
              return (
                <div key={month.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <div className="flex h-full w-full items-end justify-center gap-0.5">
                    <span className="w-1/2 max-w-4 rounded-t bg-emerald-500" style={{ height: `${(inValue / highest) * 100}%` }} title={`Entrées : ${money(inValue)}`} />
                    <span className="w-1/2 max-w-4 rounded-t bg-congo-red" style={{ height: `${(outValue / highest) * 100}%` }} title={`Dépenses : ${money(outValue)}`} />
                  </div>
                  <span className="text-xs text-muted-foreground">{month.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <PanelTitle title="Dépenses et autres recettes" description="Chaque mouvement enregistré par le bureau cette année." />
          {report.entries.length === 0 ? (
            <p className="px-5 pb-6 text-sm text-muted-foreground md:px-6">Aucun mouvement enregistré pour {report.year}.</p>
          ) : (
            <ul className="divide-y divide-border px-5 pb-4 md:px-6">
              {report.entries.map((entry) => (
                <li key={entry.id} className="flex items-center gap-3 py-3">
                  <span className={entry.direction === 'out' ? 'text-congo-red' : 'text-emerald-600'}>{entry.direction === 'out' ? <ArrowDownRight className="h-5 w-5" aria-hidden="true" /> : <ArrowUpRight className="h-5 w-5" aria-hidden="true" />}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{entry.label}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(entry.date)} · {entry.category_label}</p>
                  </div>
                  {entry.has_receipt && <Pill tone="blue" className="hidden sm:inline-flex"><Receipt className="h-3.5 w-3.5" aria-hidden="true" />Justifiée</Pill>}
                  <span className={`shrink-0 font-bold ${entry.direction === 'out' ? 'text-congo-red' : 'text-emerald-600'}`}>{entry.direction === 'out' ? '−' : '+'}{formatMoney(entry.amount, entry.currency)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel>
          <PanelTitle title="Où va l’argent" />
          {report.expenses_by_category.length === 0 ? (
            <p className="px-5 pb-6 text-sm text-muted-foreground md:px-6">Pas encore de dépense cette année.</p>
          ) : (
            <ul className="space-y-3 px-5 pb-6 md:px-6">
              {report.expenses_by_category.map((item) => (
                <li key={item.category}>
                  <div className="flex justify-between text-sm"><span>{item.category}</span><span className="font-bold">{money(item.amount)}</span></div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-congo-red" style={{ width: `${(Number(item.amount) / Math.max(1, Number(report.expenses))) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
};
