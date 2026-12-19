import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { AlarmClock, Mail } from 'lucide-react';
import { fetchDailyTasks, fetchEmailStatus, runDailyTasks, sendTestEmail, type DailyJob, type DailyTasks } from '@/api/community';
import { Button } from '@/components/ui/button';
import { IconTile, Panel, Pill } from '@/components/portal/PortalUI';
import { useToast } from '@/hooks/use-toast';
import { ExchangeRatesPanel } from './ExchangeRatesPanel';

const errorText = (error: unknown) =>
  (isAxiosError(error) && typeof error.response?.data?.error === 'string' && error.response.data.error) || 'Réessayez dans un instant.';

/** The hour of the daily run, in the visitor's own time (the server counts in UTC). */
const localHour = (hourUtc: number) => {
  const date = new Date();
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
};

/** The site's e-mail, and the reminders the site sends by itself every day. */
export const SiteToolsPanel = () => {
  const { toast } = useToast();
  const [email, setEmail] = useState<{ configured: boolean; recipient: string } | null>(null);
  const [daily, setDaily] = useState<DailyTasks | null>(null);
  const [busy, setBusy] = useState<'email' | 'daily' | null>(null);

  const loadDaily = () => fetchDailyTasks().then(setDaily).catch(() => setDaily(null));
  useEffect(() => {
    fetchEmailStatus().then(setEmail).catch(() => setEmail(null));
    loadDaily();
  }, []);

  const testEmail = async () => {
    setBusy('email');
    try {
      const { sent_to: sentTo } = await sendTestEmail();
      toast({ title: 'E-mail envoyé', description: `Regardez la boîte ${sentTo} (et les spams).` });
    } catch (error) {
      toast({ variant: 'destructive', title: 'E-mail non envoyé', description: errorText(error) });
    } finally {
      setBusy(null);
    }
  };

  const runNow = async () => {
    setBusy('daily');
    try {
      const { sent } = await runDailyTasks();
      const total = Object.values(sent).reduce<number>((sum, count) => sum + (count ?? 0), 0);
      toast({ title: 'Envois faits', description: total === 0 ? 'Rien n’était à envoyer.' : `${total} message${total > 1 ? 's' : ''} envoyé${total > 1 ? 's' : ''}.` });
      loadDaily();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Envois impossibles', description: errorText(error) });
    } finally {
      setBusy(null);
    }
  };

  const jobs = daily ? (Object.keys(daily.labels) as DailyJob[]) : [];
  const pendingTotal = jobs.reduce((sum, job) => sum + (daily?.pending[job] ?? 0), 0);
  const last = daily?.last_run;

  return (
    <div className="grid gap-4">
      <Panel className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center md:p-6">
        <IconTile icon={Mail} tone="blue" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg">E-mail du site</h2>
            {email && (email.configured ? <Pill tone="green">Réglé</Pill> : <Pill tone="red">Pas encore réglé</Pill>)}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {email?.configured
              ? 'Envoyez-vous un e-mail de test pour vérifier que tout marche.'
              : 'Sans lui : pas de « mot de passe oublié », ni de rappels par e-mail. À régler dans le fichier backend/.env.'}
          </p>
        </div>
        <Button variant="outline" disabled={!email?.configured || busy !== null} onClick={testEmail}>{busy === 'email' ? 'Envoi…' : 'Tester'}</Button>
      </Panel>

      <Panel className="p-5 md:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <IconTile icon={AlarmClock} tone="yellow" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg">Envois automatiques</h2>
              {daily && (daily.autorun ? <Pill tone="green">Automatique</Pill> : <Pill tone="yellow">Désactivé</Pill>)}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {!daily ? 'Chargement…' : daily.autorun
                ? `Chaque jour vers ${localHour(daily.hour_utc)}, le site envoie seul ces messages, sur le site, par e-mail et par WhatsApp. Il doit être allumé à ce moment-là. Les rappels d’événements, eux, attendent votre accord dans « Messages aux membres ».`
                : 'Les envois automatiques sont désactivés : utilisez le bouton pour envoyer.'}
            </p>
            {last && (
              <p className="mt-1 text-xs text-muted-foreground">
                Dernier passage : {new Date(last.finished_at).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}
              </p>
            )}
          </div>
          <Button variant="outline" disabled={!daily || busy !== null} onClick={runNow}>{busy === 'daily' ? 'Envoi…' : 'Envoyer maintenant'}</Button>
        </div>
        {daily && (
          <ul className="mt-4 grid gap-2 border-t border-border pt-4 sm:grid-cols-2">
            {jobs.map((job) => {
              const count = daily.pending[job];
              return (
                <li key={job} className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-3 py-2 text-sm">
                  <span className="min-w-0">{daily.labels[job]}</span>
                  {count === null ? <Pill tone="red">Erreur</Pill> : count > 0 ? <Pill tone="yellow">{count} à envoyer</Pill> : <span className="shrink-0 text-xs text-muted-foreground">Rien aujourd’hui</span>}
                </li>
              );
            })}
          </ul>
        )}
        {daily && pendingTotal > 0 && daily.autorun && <p className="mt-3 text-xs text-muted-foreground">Ils partiront au prochain passage automatique, ou tout de suite avec le bouton.</p>}
      </Panel>

      <ExchangeRatesPanel />
    </div>
  );
};
