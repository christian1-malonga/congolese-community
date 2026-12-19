import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { CheckCircle2, Clock, Megaphone, Plus, RotateCcw, Trash2, XCircle } from 'lucide-react';
import { getMediaUrl } from '@/api/api';
import { createClassified, deleteClassified, fetchClassifieds, setClassifiedClosed, type Classified, type ClassifiedCategory } from '@/api/community';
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
          {visible.map((item) => (
            <li key={item.id} className={cn('flex flex-col overflow-hidden rounded-xl bg-card shadow-[var(--shadow-card)]', (item.is_closed || item.status === 'rejected') && 'opacity-70')}>
              {item.image && <img src={getMediaUrl(item.image)} alt="" className="aspect-[4/3] w-full object-cover" loading="lazy" />}
              <div className="flex flex-1 flex-col p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone="blue">{item.category_label}</Pill>
                  {item.is_closed && <Pill tone="green"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />Terminée</Pill>}
                  {item.status === 'pending' && <Pill tone="yellow"><Clock className="h-3.5 w-3.5" aria-hidden="true" />En attente de validation</Pill>}
                  {item.status === 'rejected' && <Pill tone="red"><XCircle className="h-3.5 w-3.5" aria-hidden="true" />Refusée</Pill>}
                </div>
                {item.status === 'rejected' && item.reason && <p className="mt-3 rounded-lg bg-congo-red/5 p-3 text-sm text-congo-red">Raison du refus : {item.reason}</p>}
                <h3 className="mt-3 font-heading text-lg font-bold leading-snug">{item.title}</h3>
                {item.price !== null && <p className="mt-1 font-heading text-xl font-bold text-congo-blue">{formatMoney(item.price, item.currency)}</p>}
                <p className="mt-2 flex-1 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{item.description}</p>
                <div className="mt-4 border-t border-border pt-3 text-sm">
                  <p><span className="text-muted-foreground">Contact :</span> <span className="font-semibold">{item.contact}</span></p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.author_name} · {formatDate(item.created_at.slice(0, 10))}</p>
                </div>
                {(item.is_mine || item.can_remove) && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.is_mine && item.status === 'approved' && (
                      <Button size="sm" variant="outline" onClick={() => toggleClosed(item)}>
                        {item.is_closed ? <><RotateCcw className="mr-1 h-4 w-4" aria-hidden="true" />Remettre en ligne</> : <><CheckCircle2 className="mr-1 h-4 w-4" aria-hidden="true" />Terminée</>}
                      </Button>
                    )}
                    {item.can_remove && (
                      <Button size="sm" variant="ghost" className="text-congo-red hover:text-congo-red" onClick={() => setRemoval({ title: 'Supprimer cette annonce ?', description: `« ${item.title} » sera supprimée définitivement.`, run: async () => { await deleteClassified(item.id); load(); } })}>
                        <Trash2 className="mr-1 h-4 w-4" aria-hidden="true" />Supprimer
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </li>
          ))}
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
        <Field id="ad-title" label="Titre" wide>
          <Input id="ad-title" required maxLength={120} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Par exemple : Frigo en bon état" />
        </Field>
        <Field id="ad-description" label="Description" wide>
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
