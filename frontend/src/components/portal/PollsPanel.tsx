import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { CheckCircle2, Clock, Lock, Vote } from 'lucide-react';
import { fetchPolls, votePoll, type Poll } from '@/api/community';
import { Button } from '@/components/ui/button';
import { EmptyPanel, Panel, Pill } from '@/components/portal/PortalUI';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const when = (value: string) => new Date(value).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

const PollCard = ({ poll, onVoted }: { poll: Poll; onVoted: (poll: Poll) => void }) => {
  const { toast } = useToast();
  const [choice, setChoice] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const canVote = poll.state === 'open' && !poll.has_voted;

  const send = async () => {
    if (choice === null) return;
    setSending(true);
    try {
      onVoted(await votePoll(poll.id, choice));
      toast({ title: 'Vote enregistré', description: 'Merci ! Votre choix reste secret.' });
    } catch (error) {
      const message = isAxiosError(error) && typeof error.response?.data?.error === 'string' ? error.response.data.error : 'Réessayez dans un instant.';
      toast({ variant: 'destructive', title: 'Vote non enregistré', description: message });
    } finally {
      setSending(false);
    }
  };

  const status = poll.state === 'upcoming'
    ? <Pill tone="yellow"><Clock className="h-3.5 w-3.5" aria-hidden="true" />Ouvre le {when(poll.opens_at)}</Pill>
    : poll.state === 'open'
      ? <Pill tone="green">Ouvert jusqu’au {when(poll.closes_at)}</Pill>
      : <Pill tone="red"><Lock className="h-3.5 w-3.5" aria-hidden="true" />Terminé</Pill>;

  return (
    <Panel className="p-5 md:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <Pill tone="blue">{poll.kind_label}</Pill>
        {status}
        {poll.has_voted && <Pill tone="green"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />Vous avez voté</Pill>}
      </div>
      <h2 className="mt-3 text-xl md:text-2xl">{poll.title}</h2>
      {poll.description && <p className="mt-2 whitespace-pre-line leading-relaxed text-muted-foreground">{poll.description}</p>}

      <fieldset className="mt-5 space-y-2" disabled={!canVote || sending}>
        <legend className="sr-only">Choix</legend>
        {poll.options.map((option) => {
          const share = poll.results_visible && poll.total_votes ? Math.round(((option.votes ?? 0) / poll.total_votes) * 100) : 0;
          return (
            <label key={option.id} className={cn('relative flex cursor-pointer items-center gap-3 overflow-hidden rounded-xl border p-4 transition-colors', choice === option.id ? 'border-congo-blue bg-congo-blue/5' : 'border-border', !canVote && 'cursor-default')}>
              {poll.results_visible && <span className="absolute inset-y-0 left-0 bg-congo-blue/10" style={{ width: `${share}%` }} aria-hidden="true" />}
              {canVote && <input type="radio" name={`poll-${poll.id}`} value={option.id} checked={choice === option.id} onChange={() => setChoice(option.id)} className="relative h-4 w-4 accent-[hsl(var(--primary))]" />}
              <span className="relative min-w-0 flex-1">
                <span className="block font-semibold">{option.label}</span>
                {option.description && <span className="block text-sm text-muted-foreground">{option.description}</span>}
              </span>
              {poll.results_visible && <span className="relative shrink-0 text-sm font-bold">{`${option.votes} voix · ${share}\u00a0%`}</span>}
            </label>
          );
        })}
      </fieldset>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {poll.participants} membre{poll.participants > 1 ? 's ont' : ' a'} voté.
          {!poll.results_visible && poll.state !== 'closed' && ' Les résultats seront visibles à la clôture.'}
        </p>
        {canVote && <Button variant="hero" disabled={choice === null || sending} onClick={send}>{sending ? 'Envoi…' : 'Voter'}</Button>}
      </div>
    </Panel>
  );
};

/** Online votes: one member, one secret vote. */
export const PollsPanel = () => {
  const [polls, setPolls] = useState<Poll[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetchPolls().then(setPolls).catch(() => setFailed(true));
  }, []);

  if (failed) return <EmptyPanel icon={Vote} title="Votes indisponibles" description="Les votes n’ont pas pu être chargés. Réessayez dans un instant." />;
  if (!polls) return <div className="h-48 animate-pulse rounded-xl bg-muted" />;
  if (polls.length === 0) return <EmptyPanel icon={Vote} title="Aucun vote pour le moment" description="Quand le bureau ouvrira une élection ou un sondage, vous voterez ici." />;

  return (
    <div className="space-y-6">
      {polls.map((poll) => <PollCard key={poll.id} poll={poll} onVoted={(updated) => setPolls((list) => (list ?? []).map((item) => (item.id === updated.id ? updated : item)))} />)}
    </div>
  );
};
