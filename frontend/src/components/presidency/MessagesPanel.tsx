import { useEffect, useMemo, useState } from 'react';
import { isAxiosError } from 'axios';
import { Bell, CalendarDays, Check, ChevronDown, Mail, MessageCircle, Search, Send, X } from 'lucide-react';
import {
  decideEventReminder, fetchEventReminders, fetchMessages, sendMessage,
  type ChannelStatus, type EventReminder, type MessageChannel, type MessageKind, type MessagesData, type SentMessage,
} from '@/api/community';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { EmptyPanel, IconTile, Panel, PanelTitle, Pill } from '@/components/portal/PortalUI';
import { formatDate } from '@/components/portal/labels';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const errorText = (error: unknown) =>
  (isAxiosError(error) && typeof error.response?.data?.error === 'string' && error.response.data.error) || 'Réessayez dans un instant.';

const CHANNELS: { id: MessageChannel; label: string; icon: typeof Bell }[] = [
  { id: 'site', label: 'Sur le site', icon: Bell },
  { id: 'email', label: 'Par e-mail', icon: Mail },
  { id: 'whatsapp', label: 'Par WhatsApp', icon: MessageCircle },
];

const KINDS: { id: MessageKind | 'all'; label: string }[] = [
  { id: 'all', label: 'Tous' },
  { id: 'manual', label: 'Écrits par le bureau' },
  { id: 'birthday', label: 'Anniversaires' },
  { id: 'passport', label: 'Passeports' },
  { id: 'calendar', label: 'Calendrier' },
  { id: 'dues', label: 'Cotisations' },
  { id: 'event', label: 'Événements' },
];

const STATUS_TEXT: Record<ChannelStatus, string> = {
  sent: 'envoyé',
  failed: 'échec',
  missing: 'pas d’adresse ou de numéro',
  not_set: 'pas encore réglé',
  off: 'non choisi',
};

/** Tomorrow's event reminders: the bureau decides. */
const EventProposals = () => {
  const { toast } = useToast();
  const [events, setEvents] = useState<EventReminder[] | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const load = () => fetchEventReminders().then((data) => setEvents(data.events)).catch(() => setEvents([]));
  useEffect(() => { load(); }, []);

  const decide = async (event: EventReminder, action: 'send' | 'refuse') => {
    setBusy(event.id);
    try {
      const { sent } = await decideEventReminder(event.id, action);
      toast(action === 'send'
        ? { title: 'Rappel envoyé', description: `${sent} inscrit${sent > 1 ? 's' : ''} prévenu${sent > 1 ? 's' : ''}.` }
        : { title: 'Rappel refusé', description: 'Les inscrits ne recevront pas de rappel.' });
      load();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Action impossible', description: errorText(error) });
    } finally {
      setBusy(null);
    }
  };

  if (!events || events.length === 0) return null;
  return (
    <Panel>
      <PanelTitle title="À valider" description="Le rappel d’un événement n’est pas automatique : envoyez-le aux inscrits la veille, ou refusez-le." />
      <ul className="divide-y divide-border px-5 pb-4 md:px-6">
        {events.map((event) => (
          <li key={event.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center">
            <IconTile icon={CalendarDays} tone="yellow" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{event.title}</p>
              <p className="text-sm text-muted-foreground">Demain{event.time && ` à ${event.time}`} · {event.count} inscrit{event.count > 1 ? 's' : ''} à prévenir</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" disabled={busy !== null} onClick={() => decide(event, 'send')}><Check className="mr-1 h-4 w-4" aria-hidden="true" />Envoyer</Button>
              <Button size="sm" variant="outline" disabled={busy !== null} onClick={() => decide(event, 'refuse')}><X className="mr-1 h-4 w-4" aria-hidden="true" />Refuser</Button>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
};

const StatusDot = ({ channel, status }: { channel: MessageChannel; status: ChannelStatus }) => {
  if (status === 'off') return null;
  const { icon: Icon, label } = CHANNELS.find((item) => item.id === channel)!;
  const tone = status === 'sent' ? 'text-green-700 bg-green-50' : status === 'failed' ? 'text-congo-red bg-red-50' : 'text-muted-foreground bg-muted';
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold', tone)} title={`${label} : ${STATUS_TEXT[status]}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span className="sr-only">{label} :</span>{STATUS_TEXT[status]}
    </span>
  );
};

const HistoryItem = ({ item }: { item: SentMessage }) => {
  const [open, setOpen] = useState(false);
  return (
    <li className="py-3">
      <button type="button" className="flex w-full items-start gap-3 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{item.subject}</span>
            <Pill tone={item.kind === 'manual' ? 'blue' : item.kind === 'birthday' ? 'yellow' : 'red'}>{item.kind_label}</Pill>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            À {item.recipient} · {new Date(item.created_at).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}
            {item.sent_by ? ` · écrit par ${item.sent_by}` : ' · envoyé par le site'}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {CHANNELS.map((channel) => <StatusDot key={channel.id} channel={channel.id} status={item[channel.id]} />)}
          </div>
        </div>
        <ChevronDown className={cn('mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} aria-hidden="true" />
      </button>
      {open && (
        <div className="mt-3 rounded-xl bg-muted/50 p-4">
          <p className="whitespace-pre-line text-sm leading-relaxed">{item.body}</p>
          {item.whatsapp_link && (
            <Button asChild size="sm" variant="outline" className="mt-3">
              <a href={item.whatsapp_link} target="_blank" rel="noreferrer"><MessageCircle className="mr-1 h-4 w-4" aria-hidden="true" />Envoyer à la main sur WhatsApp</a>
            </Button>
          )}
        </div>
      )}
    </li>
  );
};

/** The bureau writes to the members, and sees everything the site sent (automatic or written). */
export const MessagesPanel = () => {
  const { toast } = useToast();
  const [data, setData] = useState<MessagesData | null>(null);
  const [kind, setKind] = useState<MessageKind | 'all'>('all');
  const [everyone, setEveryone] = useState(true);
  const [chosen, setChosen] = useState<number[]>([]);
  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [channels, setChannels] = useState<MessageChannel[]>(['site', 'email']);
  const [sending, setSending] = useState(false);

  const load = (filter = kind) => fetchMessages(filter === 'all' ? undefined : filter).then(setData).catch(() => setData(null));
  useEffect(() => { load(kind); }, [kind]); // eslint-disable-line react-hooks/exhaustive-deps

  const members = useMemo(() => {
    const words = search.trim().toLowerCase();
    return (data?.members ?? []).filter((member) => !words || member.name.toLowerCase().includes(words));
  }, [data, search]);
  const count = everyone ? data?.members.length ?? 0 : chosen.length;
  const ready = subject.trim().length >= 3 && body.trim().length >= 10 && channels.length > 0 && count > 0;

  const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);

  const send = async () => {
    if (!window.confirm(`Envoyer « ${subject.trim()} » à ${count} membre${count > 1 ? 's' : ''} ?`)) return;
    setSending(true);
    try {
      const result = await sendMessage({ recipients: everyone ? 'all' : chosen, subject: subject.trim(), body: body.trim(), channels });
      const parts = channels.map((channel) => `${CHANNELS.find((item) => item.id === channel)!.label.toLowerCase()} : ${result.sent[channel]}`);
      toast({ title: `Message envoyé à ${result.count} membre${result.count > 1 ? 's' : ''}`, description: parts.join(' · ') });
      setSubject('');
      setBody('');
      setChosen([]);
      load();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Message non envoyé', description: errorText(error) });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid gap-6">
      <EventProposals />

      <Panel>
        <PanelTitle title="Écrire aux membres" description="Tapez votre message, choisissez qui le reçoit et comment, puis envoyez." />
        <div className="grid gap-5 px-5 pb-6 md:px-6">
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-semibold">Destinataires</legend>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant={everyone ? 'default' : 'outline'} onClick={() => setEveryone(true)}>Tous les membres ({data?.members.length ?? 0})</Button>
              <Button type="button" size="sm" variant={everyone ? 'outline' : 'default'} onClick={() => setEveryone(false)}>Choisir des membres{!everyone && chosen.length > 0 && ` (${chosen.length})`}</Button>
            </div>
            {!everyone && (
              <div className="rounded-xl border border-border">
                <div className="relative border-b border-border p-2">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Chercher un membre" className="pl-9" aria-label="Chercher un membre" />
                </div>
                <ul className="max-h-64 divide-y divide-border overflow-y-auto">
                  {members.map((member) => (
                    <li key={member.id}>
                      <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-muted/50">
                        <Checkbox checked={chosen.includes(member.id)} onCheckedChange={() => setChosen(toggle(chosen, member.id))} />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">{member.name}</span>
                        {!member.has_email && <span className="text-xs text-muted-foreground">sans e-mail</span>}
                        {!member.has_whatsapp && <span className="text-xs text-muted-foreground">sans WhatsApp</span>}
                      </label>
                    </li>
                  ))}
                  {members.length === 0 && <li className="px-3 py-4 text-sm text-muted-foreground">Aucun membre trouvé.</li>}
                </ul>
              </div>
            )}
          </fieldset>

          <div className="grid gap-2">
            <Label htmlFor="message-subject">Objet</Label>
            <Input id="message-subject" value={subject} maxLength={200} onChange={(event) => setSubject(event.target.value)} placeholder="Ex. : Assemblée générale samedi" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="message-body">Message</Label>
            <Textarea id="message-body" value={body} maxLength={5000} rows={7} onChange={(event) => setBody(event.target.value)} placeholder="Bonjour à tous, …" />
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Envoyer</legend>
            <div className="flex flex-wrap gap-2">
              {CHANNELS.map(({ id, label, icon: Icon }) => (
                <label key={id} className={cn('flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm', channels.includes(id) ? 'border-congo-blue bg-congo-blue/5' : 'border-border')}>
                  <Checkbox checked={channels.includes(id)} onCheckedChange={() => setChannels(toggle(channels, id))} />
                  <Icon className="h-4 w-4" aria-hidden="true" />{label}
                  {data && !data.channels[id] && <span className="text-xs text-muted-foreground">(pas encore réglé)</span>}
                </label>
              ))}
            </div>
            {data && !data.channels.whatsapp && channels.includes('whatsapp') && (
              <p className="mt-2 text-xs text-muted-foreground">WhatsApp n’est pas encore relié au site : après l’envoi, chaque message aura un bouton « Envoyer à la main sur WhatsApp » dans l’historique.</p>
            )}
          </fieldset>

          <div>
            <Button disabled={!ready || sending} onClick={send}><Send className="mr-2 h-4 w-4" aria-hidden="true" />{sending ? 'Envoi…' : `Envoyer à ${count} membre${count > 1 ? 's' : ''}`}</Button>
          </div>
        </div>
      </Panel>

      <Panel>
        <PanelTitle title="Historique des envois" description="Tout ce que le site a envoyé : les messages du bureau et les envois automatiques (anniversaires, passeports, calendrier, cotisations)." />
        <div className="px-5 pb-6 md:px-6">
          <div className="mb-3 flex flex-wrap gap-2">
            {KINDS.map((item) => (
              <Button key={item.id} type="button" size="sm" variant={kind === item.id ? 'default' : 'outline'} onClick={() => setKind(item.id)}>{item.label}</Button>
            ))}
          </div>
          {data === null ? <div className="h-24 animate-pulse rounded-xl bg-muted" /> : data.messages.length === 0 ? (
            <EmptyPanel icon={Send} title="Aucun envoi pour l’instant" description={`Les messages apparaîtront ici dès le premier envoi${kind === 'all' ? '' : ' de ce type'}.`} />
          ) : (
            <ul className="divide-y divide-border">{data.messages.map((item) => <HistoryItem key={item.id} item={item} />)}</ul>
          )}
          {data && data.messages.length > 0 && <p className="mt-2 text-xs text-muted-foreground">Les 200 derniers envois. Envois du {formatDate(data.messages[data.messages.length - 1].created_at.slice(0, 10))} au {formatDate(data.messages[0].created_at.slice(0, 10))}.</p>}
        </div>
      </Panel>
    </div>
  );
};
