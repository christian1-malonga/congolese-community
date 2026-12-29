import { useState, type ReactNode } from 'react';
import { CalendarDays, Clock, Edit2, Eye, EyeOff, MapPin, Newspaper, Plus, Trash2, Users, type LucideIcon } from 'lucide-react';
import { ShowMore } from '@/components/ShowMore';
import { useShowMore } from '@/hooks/useShowMore';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { EmptyPanel, Panel, PanelTitle, Pill } from '@/components/portal/PortalUI';
import { eventCategoryLabels, formatDate, todayKey } from '@/components/portal/labels';
import { deleteEvent, deleteNews, getEventParticipants, getEvents, getMediaUrl, getNews, saveEvent, saveNews, type Event, type EventDraft, type EventRegistration, type NewsArticle, type NewsDraft } from '@/api/api';
import { Field, FormDialog, ListSkeleton, LoadFailed, PictureField, RemovalDialog, type Removal } from './ManagerKit';
import { useManagedList } from './useManagedList';

/** Card shared by events and news: same picture size, same buttons. */
const PublicationCard = ({ title, image, icon: Icon, badge, hidden, children, actions, onEdit, onToggle, onDelete, busy }: {
  title: string; image: string | null; icon: LucideIcon; badge?: ReactNode; hidden: boolean; children: ReactNode; actions?: ReactNode;
  onEdit: () => void; onToggle: () => void; onDelete: () => void; busy: boolean;
}) => (
  <Panel className="card-hover flex min-w-0 flex-col overflow-hidden">
    <div className="relative aspect-[16/10] bg-hero">
      {image ? <img src={image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-white/70"><Icon className="h-12 w-12" /></span>}
      <span className="absolute inset-x-3 top-3 flex flex-wrap gap-2">{badge}{hidden && <Pill className="bg-card text-congo-red shadow"><EyeOff className="h-3.5 w-3.5" /> Masqué</Pill>}</span>
    </div>
    <div className="flex flex-1 flex-col p-5">
      <h3 className="line-clamp-2 break-words text-lg leading-snug">{title}</h3>
      {children}
      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        {actions}
        <Button variant="outline" size="sm" className="flex-1" onClick={onEdit}><Edit2 className="h-3.5 w-3.5" /> Modifier</Button>
        <Button variant="outline" size="sm" className="flex-1" disabled={busy} onClick={onToggle}>{hidden ? <><Eye className="h-3.5 w-3.5" /> Publier</> : <><EyeOff className="h-3.5 w-3.5" /> Masquer</>}</Button>
        <Button variant="ghost" size="sm" className="w-full text-congo-red hover:text-congo-red" onClick={onDelete}><Trash2 className="h-3.5 w-3.5" /> Supprimer</Button>
      </div>
    </div>
  </Panel>
);

const VisibilityField = ({ id, visible, onChange }: { id: string; visible: boolean; onChange: (visible: boolean) => void }) => (
  <Field id={id} label="Visibilité">
    <Select value={visible ? 'public' : 'hidden'} onValueChange={(value) => onChange(value === 'public')}>
      <SelectTrigger id={id}><SelectValue /></SelectTrigger>
      <SelectContent><SelectItem value="public">Visible sur le site</SelectItem><SelectItem value="hidden">Masqué</SelectItem></SelectContent>
    </Select>
  </Field>
);

const picture = (item: { image_url?: string | null; image: string | null }) => (item.image_url || item.image ? getMediaUrl(item.image_url || item.image) : null);

export const EventsManager = () => {
  const { items, failed, saving, perform, refresh } = useManagedList(getEvents);
  const [form, setForm] = useState<{ event: Event | null; draft: EventDraft } | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [removal, setRemoval] = useState<Removal | null>(null);
  const [participants, setParticipants] = useState<{ event: Event; list: EventRegistration[] | null; failed?: boolean } | null>(null);

  const today = todayKey();
  // Next events first, then the past ones from the most recent.
  const sorted = [...(items ?? [])].sort((a, b) => {
    const upcoming = Number(b.date >= today) - Number(a.date >= today);
    return upcoming || (a.date >= today ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date));
  });

  const { shown, left, more } = useShowMore(sorted, 9, 'president-events');

  const open = (event: Event | null) => {
    setPhoto(null);
    setForm({
      event,
      draft: event
        ? { title: event.title, description: event.description, category: event.category, date: event.date, time: event.time ?? '', location: event.location ?? '', capacity: event.capacity ? String(event.capacity) : '', is_active: event.is_active }
        : { title: '', description: '', category: 'cultural', date: '', time: '', location: '', capacity: '', is_active: true },
    });
  };
  const change = (values: Partial<EventDraft>) => setForm((current) => current && { ...current, draft: { ...current.draft, ...values } });

  const save = async () => {
    if (!form) return;
    const { event, draft } = form;
    const description = draft.is_active ? `« ${draft.title} » est visible sur le site.` : `« ${draft.title} » est enregistré, mais masqué.`;
    if (await perform(() => saveEvent(event?.id ?? null, draft, photo), event ? 'Événement modifié' : 'Événement ajouté', description)) setForm(null);
  };

  const showParticipants = async (event: Event) => {
    setParticipants({ event, list: null });
    try {
      const list = await getEventParticipants(event.id);
      setParticipants((current) => current?.event.id === event.id ? { event, list } : current);
    } catch (error) {
      console.error(error);
      setParticipants((current) => current?.event.id === event.id ? { event, list: null, failed: true } : current);
    }
  };

  return (
    <div className="space-y-6">
      <Panel>
        <PanelTitle title="Événements" description="Rencontres, matchs, fêtes et activités de la communauté." action={<Button variant="hero" onClick={() => open(null)}><Plus className="h-4 w-4" /> Ajouter un événement</Button>} />
      </Panel>

      {items === null ? (failed ? <LoadFailed onRetry={refresh} /> : <ListSkeleton />) : sorted.length === 0 ? (
        <EmptyPanel icon={CalendarDays} title="Aucun événement" description="Ajoutez le premier événement : il apparaîtra sur l’accueil et dans la page Événements." />
      ) : (
        <>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((event) => (
            <PublicationCard
              key={event.id}
              title={event.title}
              image={picture(event)}
              icon={CalendarDays}
              hidden={!event.is_active}
              badge={<Pill className="bg-card text-primary shadow">{event.date >= today ? 'À venir' : 'Passé'}</Pill>}
              busy={saving}
              onEdit={() => open(event)}
              onToggle={() => perform(() => saveEvent(event.id, { is_active: !event.is_active }), event.is_active ? 'Événement masqué' : 'Événement publié', event.title)}
              onDelete={() => setRemoval({
                title: `Supprimer « ${event.title} » ?`,
                description: event.registrations_count ? `La suppression est définitive et efface aussi ${event.registrations_count > 1 ? `les ${event.registrations_count} inscriptions` : 'l’inscription reçue'}. Pour le retirer du site sans rien perdre, utilisez « Masquer ».` : 'La suppression est définitive. Pour le retirer du site sans le perdre, utilisez « Masquer ».',
                run: () => perform(() => deleteEvent(event.id), 'Événement supprimé', event.title),
              })}
              actions={<Button variant="secondary" size="sm" className="w-full" onClick={() => showParticipants(event)}><Users className="h-3.5 w-3.5" /> {event.registrations_count} {event.registrations_count > 1 ? 'inscrits' : 'inscrit'}{event.capacity ? ` sur ${event.capacity}` : ''}</Button>}
            >
              <div className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                <p className="flex items-center gap-2"><CalendarDays className="h-4 w-4 shrink-0 text-congo-blue" />{formatDate(event.date)}</p>
                {event.time && <p className="flex items-center gap-2"><Clock className="h-4 w-4 shrink-0 text-congo-blue" />{event.time}</p>}
                {event.location && <p className="flex min-w-0 items-center gap-2"><MapPin className="h-4 w-4 shrink-0 text-congo-blue" /><span className="min-w-0 break-words">{event.location}</span></p>}
              </div>
            </PublicationCard>
          ))}
        </div>
        <ShowMore left={left} onMore={more} />
        </>
      )}

      {form && (
        <FormDialog open title={form.event ? 'Modifier l’événement' : 'Ajouter un événement'} description="Le titre, la date et la description sont obligatoires." submitLabel={form.event ? 'Enregistrer' : 'Ajouter'} saving={saving} onClose={() => setForm(null)} onSubmit={save}>
          <Field id="eventTitle" label="Titre" wide><Input id="eventTitle" required maxLength={255} value={form.draft.title} onChange={(event) => change({ title: event.target.value })} /></Field>
          <Field id="eventDate" label="Date"><Input id="eventDate" type="date" required value={form.draft.date} onChange={(event) => change({ date: event.target.value })} /></Field>
          <Field id="eventTime" label="Horaire"><Input id="eventTime" maxLength={50} placeholder="14h à 18h" value={form.draft.time ?? ''} onChange={(event) => change({ time: event.target.value })} /></Field>
          <Field id="eventLocation" label="Lieu"><Input id="eventLocation" maxLength={255} value={form.draft.location} onChange={(event) => change({ location: event.target.value })} /></Field>
          <Field id="eventCategory" label="Type">
            <Select value={form.draft.category} onValueChange={(value) => change({ category: value })}>
              <SelectTrigger id="eventCategory"><SelectValue /></SelectTrigger>
              <SelectContent>{Object.entries(eventCategoryLabels).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field id="eventCapacity" label="Nombre de places" hint="Laissez vide si les places sont illimitées."><Input id="eventCapacity" type="number" min="1" value={form.draft.capacity} onChange={(event) => change({ capacity: event.target.value })} /></Field>
          <VisibilityField id="eventVisibility" visible={form.draft.is_active} onChange={(is_active) => change({ is_active })} />
          <Field id="eventDescription" label="Description" wide><Textarea id="eventDescription" required rows={5} value={form.draft.description} onChange={(event) => change({ description: event.target.value })} /></Field>
          <PictureField id="eventPhoto" file={photo} current={form.event && picture(form.event)} onPick={setPhoto} />
        </FormDialog>
      )}

      <Dialog open={Boolean(participants)} onOpenChange={(next) => !next && setParticipants(null)}>
        {participants && (
          <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl sm:max-w-lg">
            <DialogHeader className="text-left"><DialogTitle>Personnes inscrites</DialogTitle><DialogDescription className="break-words">{participants.event.title}, {formatDate(participants.event.date)}</DialogDescription></DialogHeader>
            {participants.failed ? <p className="py-6 text-sm text-congo-red">La liste n’a pas pu être chargée. Fermez puis réessayez.</p>
              : !participants.list ? <p role="status" className="py-6 text-sm text-muted-foreground">Chargement…</p>
                : participants.list.length === 0 ? <p className="py-6 text-sm text-muted-foreground">Personne ne s’est encore inscrit.</p> : (
                  <ul className="min-w-0 divide-y divide-border">
                    {participants.list.map((person) => (
                      <li key={person.id} className="min-w-0 py-3">
                        <p className="break-words font-semibold">{person.name}</p>
                        <p className="mt-0.5 break-all text-sm text-muted-foreground">{person.email}</p>
                        {person.phone && <p className="text-sm text-muted-foreground">{person.phone}</p>}
                      </li>
                    ))}
                  </ul>
                )}
          </DialogContent>
        )}
      </Dialog>
      <RemovalDialog removal={removal} onClose={() => setRemoval(null)} />
    </div>
  );
};

export const NewsManager = () => {
  const { items, failed, saving, perform, refresh } = useManagedList(getNews);
  const [form, setForm] = useState<{ article: NewsArticle | null; draft: NewsDraft } | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [removal, setRemoval] = useState<Removal | null>(null);

  const { shown, left, more } = useShowMore(items ?? [], 9, 'president-news');

  const open = (article: NewsArticle | null) => {
    setPhoto(null);
    setForm({ article, draft: article ? { title: article.title, excerpt: article.excerpt, content: article.content, is_active: article.is_active } : { title: '', excerpt: '', content: '', is_active: true } });
  };
  const change = (values: Partial<NewsDraft>) => setForm((current) => current && { ...current, draft: { ...current.draft, ...values } });

  const save = async () => {
    if (!form) return;
    const { article, draft } = form;
    const description = draft.is_active ? `« ${draft.title} » est visible sur le site.` : `« ${draft.title} » est enregistrée, mais masquée.`;
    if (await perform(() => saveNews(article?.id ?? null, draft, photo), article ? 'Actualité modifiée' : 'Actualité ajoutée', description)) setForm(null);
  };

  return (
    <div className="space-y-6">
      <Panel>
        <PanelTitle title="Actualités" description="Annonces et nouvelles de la communauté." action={<Button variant="hero" onClick={() => open(null)}><Plus className="h-4 w-4" /> Ajouter une actualité</Button>} />
      </Panel>

      {items === null ? (failed ? <LoadFailed onRetry={refresh} /> : <ListSkeleton />) : items.length === 0 ? (
        <EmptyPanel icon={Newspaper} title="Aucune actualité" description="Ajoutez la première : elle apparaîtra sur l’accueil et dans la page Actualités." />
      ) : (
        <>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((article) => (
            <PublicationCard
              key={article.id}
              title={article.title}
              image={picture(article)}
              icon={Newspaper}
              hidden={!article.is_active}
              busy={saving}
              onEdit={() => open(article)}
              onToggle={() => perform(() => saveNews(article.id, { is_active: !article.is_active }), article.is_active ? 'Actualité masquée' : 'Actualité publiée', article.title)}
              onDelete={() => setRemoval({ title: `Supprimer « ${article.title} » ?`, description: 'La suppression est définitive. Pour la retirer du site sans la perdre, utilisez « Masquer ».', run: () => perform(() => deleteNews(article.id), 'Actualité supprimée', article.title) })}
            >
              <p className="mt-2 text-sm text-muted-foreground">{formatDate(article.date)}</p>
              <p className="mt-2 line-clamp-3 break-words text-sm leading-relaxed text-muted-foreground">{article.excerpt || article.content}</p>
            </PublicationCard>
          ))}
        </div>
        <ShowMore left={left} onMore={more} />
        </>
      )}

      {form && (
        <FormDialog open title={form.article ? 'Modifier l’actualité' : 'Ajouter une actualité'} description="Le titre et le texte sont obligatoires." submitLabel={form.article ? 'Enregistrer' : 'Ajouter'} saving={saving} onClose={() => setForm(null)} onSubmit={save}>
          <Field id="newsTitle" label="Titre" wide><Input id="newsTitle" required maxLength={255} value={form.draft.title} onChange={(event) => change({ title: event.target.value })} /></Field>
          <Field id="newsExcerpt" label="Résumé" wide hint="Une ou deux phrases affichées sur la carte."><Textarea id="newsExcerpt" rows={2} value={form.draft.excerpt} onChange={(event) => change({ excerpt: event.target.value })} /></Field>
          <Field id="newsContent" label="Texte complet" wide><Textarea id="newsContent" required rows={7} value={form.draft.content} onChange={(event) => change({ content: event.target.value })} /></Field>
          <VisibilityField id="newsVisibility" visible={form.draft.is_active} onChange={(is_active) => change({ is_active })} />
          <PictureField id="newsPhoto" file={photo} current={form.article && picture(form.article)} onPick={setPhoto} />
        </FormDialog>
      )}
      <RemovalDialog removal={removal} onClose={() => setRemoval(null)} />
    </div>
  );
};
