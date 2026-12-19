import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { Lightbulb, MessageCircleReply, ShieldCheck } from 'lucide-react';
import { fetchSuggestions, sendSuggestion, type Suggestion, type SuggestionCategory } from '@/api/community';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RespectNotice } from '@/components/portal/RespectNotice';
import { EmptyPanel, IconTile, Panel, PanelTitle, Pill } from '@/components/portal/PortalUI';
import { formatDate } from '@/components/portal/labels';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const CATEGORIES: { value: SuggestionCategory; label: string }[] = [
  { value: 'idea', label: 'Une idée' },
  { value: 'complaint', label: 'Une plainte' },
  { value: 'question', label: 'Une question' },
  { value: 'other', label: 'Autre chose' },
];

/** Write to the bureau without giving your name, and read the answers it chose to share. */
export const SuggestionsPanel = () => {
  const { toast } = useToast();
  const [category, setCategory] = useState<SuggestionCategory>('idea');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [answers, setAnswers] = useState<Suggestion[] | null>(null);

  useEffect(() => { fetchSuggestions().then(setAnswers).catch(() => setAnswers([])); }, []);

  const send = async () => {
    setSending(true);
    try {
      await sendSuggestion(category, message.trim());
      toast({ title: 'Message envoyé au bureau', description: 'Merci ! Il est arrivé sans votre nom.' });
      setMessage('');
    } catch (error) {
      const text = isAxiosError(error) && typeof error.response?.data?.error === 'string' ? error.response.data.error : 'Réessayez dans un instant.';
      toast({ variant: 'destructive', title: 'Message non envoyé', description: text });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <Panel>
        <PanelTitle title="Écrire au bureau" description="Une idée pour la communauté, un problème, une question : dites-le librement." />
        <div className="space-y-4 px-5 pb-6 md:px-6">
          <div className="flex items-start gap-3 rounded-xl bg-congo-blue/5 p-4 text-sm">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-congo-blue" aria-hidden="true" />
            <p><strong>C’est anonyme.</strong> Le site ne garde ni votre nom, ni votre compte, ni l’heure d’envoi : le bureau voit seulement le message et le jour. N’écrivez pas votre nom dans le texte si vous voulez rester anonyme.</p>
          </div>
          <RespectNotice complaint />
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Type de message">
            {CATEGORIES.map(({ value, label }) => (
              <button key={value} type="button" role="radio" aria-checked={category === value} onClick={() => setCategory(value)} className={cn('rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors', category === value ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-accent')}>{label}</button>
            ))}
          </div>
          <div>
            <Label htmlFor="suggestion-message">Votre message</Label>
            <Textarea id="suggestion-message" className="mt-1.5" rows={5} maxLength={2000} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Par exemple : on pourrait organiser une journée sportive entre étudiants." />
            <p className="mt-1 text-right text-xs text-muted-foreground">{message.length} / 2000</p>
          </div>
          <Button variant="hero" disabled={sending || message.trim().length < 10} onClick={send}>{sending ? 'Envoi…' : 'Envoyer anonymement'}</Button>
        </div>
      </Panel>

      <div>
        <h2 className="mb-4 text-xl md:text-2xl">Le bureau vous répond</h2>
        {answers === null ? <div className="h-32 animate-pulse rounded-xl bg-muted" /> : answers.length === 0 ? (
          <EmptyPanel icon={MessageCircleReply} title="Pas encore de réponse publique" description="Quand le bureau répondra à une idée ou à une question pour tout le monde, la réponse apparaîtra ici." />
        ) : (
          <ul className="space-y-4">
            {answers.map((item) => (
              <li key={item.id}>
                <Panel className="p-5 md:p-6">
                  <div className="flex items-start gap-4">
                    <IconTile icon={Lightbulb} tone="yellow" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Pill tone="blue">{item.category_label}</Pill>
                        {item.status === 'done' && <Pill tone="green">Traité</Pill>}
                        <span className="text-xs text-muted-foreground">{formatDate(item.created_on)}</span>
                      </div>
                      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">« {item.message} »</p>
                      <div className="mt-3 rounded-lg border-l-4 border-congo-blue bg-muted/50 p-3 text-sm leading-relaxed">
                        <p className="font-semibold text-congo-blue">Réponse du bureau</p>
                        <p className="mt-1 whitespace-pre-line">{item.answer}</p>
                      </div>
                    </div>
                  </div>
                </Panel>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
