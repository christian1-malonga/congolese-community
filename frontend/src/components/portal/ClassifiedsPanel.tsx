import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { Car, CheckCircle2, Clock, HandHelping, Home, Megaphone, Plus, RotateCcw, SearchCheck, ShoppingBag, Trash2, XCircle, type LucideIcon } from 'lucide-react';
import { getMediaUrl } from '@/api/api';
import { createClassified, deleteClassified, fetchClassifieds, setClassifiedClosed, type Classified, type ClassifiedCategory } from '@/api/community';
import { CutText } from '@/components/CutText';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { EmptyPanel, Pill } from '@/components/portal/PortalUI';
import { formatAmount, formatDate } from '@/components/portal/labels';
import { Field, FormDialog, PictureField, RemovalDialog, type Removal } from '@/components/presidency/ManagerKit';
import { RespectNotice } from '@/components/portal/RespectNotice';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { CurrencySelect } from '@/components/ui/CurrencySelect';
import { formatMoney, type Currency } from '@/lib/currency';

const CATEGORIES: { value: ClassifiedCategory; label: string }[] = [
  { value: 'sale', label: 'À vendre' },
  { value: 'housing', label: 'Logement' },
  { value: 'ride', label: 'Covoiturage' },
  { value: 'lost', label: 'Perdu ou trouvé' },
  { value: 'service', label: 'Service et aide' },
  { value: 'other', label: 'Autre' },
];

/** In place of the photo, when the ad has none: all the cards keep the same shape. */
const CATEGORY_ICONS: Record<ClassifiedCategory, LucideIcon> = { sale: ShoppingBag, housing: Home, ride: Car, lost: SearchCheck, service: HandHelping, other: Megaphone };

const EMPTY = { category: 'sale' as ClassifiedCategory, title: '', description: '', price: '', currency: 'TRY' as Currency, contact: '', image: null as File | null };

const errorText = (error: unknown) =>
  (isAxiosError(error) && typeof error.response?.data?.error === 'string' && error.response.data.error) || 'Vérifiez les informations et réessayez.';

/** Members' small ads: sales, housing, rides, lost and found. */
export const ClassifiedsPanel = () => {
  const { toast } = useToast();
  const [items, setItems] = useState<Classified[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<ClassifiedCategory | 'all' | 'mine'>('all');
  const [form, setForm] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removal, setRemoval] = useState<Removal | null>(null);

  const load = () => fetchClassifieds().then(setItems).catch(() => setFailed(true));
  useEffect(() => { load(); }, []);

  const submit = async () => {
    setSaving(true);
    try {
      const saved = await createClassified(form);
      toast(saved.status === 'approved'
        ? { title: 'Annonce publiée', description: 'Elle reste visible 60 jours. Marquez-la « terminée » quand c’est fini.' }
        : { title: 'Annonce envoyée au bureau', description: 'Elle sera visible par les membres dès que le président ou un admin l’aura validée.' });
      setOpen(false);
      setForm(EMPTY);
      load();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Annonce non publiée', description: errorText(error) });
    } finally {
      setSaving(false);
    }
  };

  const toggleClosed = async (item: Classified) => {
    try {
      await setClassifiedClosed(item.id, !item.is_closed);
      load();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Action impossible', description: errorText(error) });
    }
  };

  if (failed) return <EmptyPanel icon={Megaphone} title="Annonces indisponibles" description="Les annonces n’ont pas pu être chargées. Réessayez dans un instant." />;
  if (!items) return <div className="h-48 animate-pulse rounded-xl bg-muted" />;

  const live = (item: Classified) => item.status === 'approved' && !item.is_closed;
  const visible = items.filter((item) => (filter === 'all' ? live(item) || item.is_mine : filter === 'mine' ? item.is_mine : item.category === filter && live(item)));
  const chips: { key: typeof filter; label: string }[] = [{ key: 'all', label: 'Toutes' }, ...CATEGORIES.map(({ value, label }) => ({ key: value, label })), { key: 'mine', label: 'Mes annonces' }];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Catégorie">
          {chips.map(({ key, label }) => (
            <button key={key} type="button" role="tab" aria-selected={filter === key} onClick={() => setFilter(key)} className={cn('rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors', filter === key ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-accent')}>{label}</button>
          ))}
        </div>
        <Button variant="hero" onClick={() => setOpen(true)}><Plus className="mr-1 h-4 w-4" aria-hidden="true" />Publier une annonce</Button>
      </div>

      {visible.length === 0 ? (
        <EmptyPanel icon={Megaphone} title="Aucune annonce ici" description="Vendez un meuble, cherchez un colocataire, proposez un trajet ou signalez un objet perdu." />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((item) => {
            const Icon = CATEGORY_ICONS[item.category] ?? Megaphone;
            const refused = item.status === 'rejected' && item.reason ? `Raison du refus : ${item.reason}` : '';
            return (
              <li key={item.id} className={cn('relative flex min-w-0 flex-col overflow-hidden rounded-xl bg-card shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-xl)]', (item.is_closed || item.status === 'rejected') && 'opacity-70')}>
                <div className="relative aspect-video shrink-0 bg-hero">
                  {item.image
                    ? <img src={getMediaUrl(item.image)} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                    : <span className="flex h-full items-center justify-center text-white/60"><Icon className="h-14 w-14" aria-hidden="true" /></span>}
                  <span className="absolute inset-x-3 top-3 flex flex-wrap gap-2">
                    <Pill className="bg-card text-primary shadow">{item.category_label}</Pill>
                    {item.is_closed && <Pill className="bg-card text-emerald-700 shadow"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />Terminée</Pill>}
                    {item.status === 'pending' && <Pill className="bg-card text-amber-700 shadow"><Clock className="h-3.5 w-3.5" aria-hidden="true" />En attente de validation</Pill>}
                    {item.status === 'rejected' && <Pill className="bg-card text-congo-red shadow"><XCircle className="h-3.5 w-3.5" aria-hidden="true" />Refusée</Pill>}
                  </span>
                  <span className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
                    {item.price !== null ? <span className="min-w-0 truncate rounded-full bg-card px-3 py-1 font-heading font-bold text-congo-blue shadow">{formatMoney(item.price, item.currency)}</span> : <span />}
                    <span className="relative z-10 flex shrink-0 gap-2">
                      {item.is_mine && item.status === 'approved' && (
                        <Button size="sm" variant="secondary" className="bg-card shadow" onClick={() => toggleClosed(item)}>
                          {item.is_closed ? <><RotateCcw className="h-4 w-4" aria-hidden="true" />Remettre</> : <><CheckCircle2 className="h-4 w-4" aria-hidden="true" />Terminée</>}
                        </Button>
                      )}
                      {item.can_remove && (
                        <Button size="sm" variant="secondary" className="bg-card text-congo-red shadow hover:text-congo-red" aria-label={`Supprimer l’annonce « ${item.title} »`} title="Supprimer" onClick={() => setRemoval({ title: 'Supprimer cette annonce ?', description: `« ${item.title} » sera supprimée définitivement.`, run: async () => { await deleteClassified(item.id); load(); } })}>
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      )}
                    </span>
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <CutText
                    always
                    lines={3}
                    name={item.title}
                    text={item.description}
                    preview={refused || item.description}
                    subtitle={[item.category_label, item.price !== null && formatMoney(item.price, item.currency)].filter(Boolean).join(' · ')}
                    heading={<h3 className="mb-1 font-heading text-base font-bold leading-snug text-foreground">{item.title}</h3>}
                    top={item.image && <img src={getMediaUrl(item.image)} alt="" className="mx-auto max-h-96 rounded-xl object-contain" />}
                    className={cn('text-sm leading-relaxed', refused ? 'text-congo-red' : 'text-muted-foreground')}
                  >
                    {refused && <p className="rounded-lg bg-congo-red/5 p-3 text-sm text-congo-red">{refused}</p>}
                    <div className="rounded-xl bg-muted/60 p-4">
                      <p className="break-words"><span className="text-muted-foreground">Contact :</span> <span className="select-all font-semibold">{item.contact}</span></p>
                      <p className="mt-1 text-sm text-muted-foreground">{`${item.author_name} · ${formatDate(item.created_at.slice(0, 10))}`}</p>
                    </div>
                  </CutText>
                  <div className="mt-auto pt-4 text-sm">
                    <p className="truncate border-t border-border pt-3"><span className="text-muted-foreground">Contact :</span> <span className="font-semibold">{item.contact}</span></p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{`${item.author_name} · ${formatDate(item.created_at.slice(0, 10))}`}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <FormDialog open={open} title="Publier une annonce" description="Le bureau la relit avant de la publier. Ensuite, elle reste visible 60 jours." submitLabel="Publier" saving={saving} onClose={() => setOpen(false)} onSubmit={submit}>
        <RespectNotice className="sm:col-span-2" />
        <Field id="ad-category" label="Catégorie">
          <select id="ad-category" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value as ClassifiedCategory })}>
            {CATEGORIES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        <Field id="ad-price" label="Prix (facultatif)">
          <div className="flex gap-2">
            <Input id="ad-price" inputMode="decimal" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} placeholder="Par exemple : 1500" />
            <CurrencySelect value={form.currency} onChange={(currency) => setForm({ ...form, currency })} short className="w-24 shrink-0" />
          </div>
        </Field>
        <Field id="ad-title" label="Titre" hint={`Court et clair. ${form.title.length} / 50`} wide>
          <Input id="ad-title" required maxLength={50} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Par exemple : Frigo en bon état" />
        </Field>
        <Field id="ad-description" label="Description" hint={`La carte montre le début. Un clic ouvre tout le texte. ${form.description.length} / 2000`} wide>
          <Textarea id="ad-description" required rows={4} maxLength={2000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
        </Field>
        <Field id="ad-contact" label="Comment vous joindre" wide>
          <Input id="ad-contact" required maxLength={120} value={form.contact} onChange={(event) => setForm({ ...form, contact: event.target.value })} placeholder="Téléphone, WhatsApp ou e-mail" />
        </Field>
        <div className="sm:col-span-2">
          <PictureField id="ad-image" file={form.image} onPick={(image) => setForm({ ...form, image })} />
        </div>
      </FormDialog>

      <RemovalDialog removal={removal} onClose={() => setRemoval(null)} />
    </div>
  );
};
