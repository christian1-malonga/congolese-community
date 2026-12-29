import { useCallback, useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { Check, Megaphone, Trash2, X } from 'lucide-react';
import { getMediaUrl } from '@/api/api';
import { deleteClassified, fetchClassifiedsToReview, reviewClassified, type Classified, type ClassifiedStatus } from '@/api/community';
import { CutText } from '@/components/CutText';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { EmptyPanel, Pill } from '@/components/portal/PortalUI';
import { formatDate } from '@/components/portal/labels';
import { ListSkeleton, LoadFailed, RemovalDialog, type Removal } from '@/components/presidency/ManagerKit';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { formatMoney } from '@/lib/currency';

const FILTERS: { key: ClassifiedStatus; label: string }[] = [
  { key: 'pending', label: 'À valider' },
  { key: 'approved', label: 'Publiées' },
  { key: 'rejected', label: 'Refusées' },
];

const REASONS = ['Contenu vulgaire ou insultant', 'Ne respecte pas les règles de la communauté', 'Annonce sans rapport avec la communauté', 'Informations incomplètes'];

const errorText = (error: unknown) =>
  (isAxiosError(error) && typeof error.response?.data?.error === 'string' && error.response.data.error) || 'Réessayez dans un instant.';

/** Members' ads are published only after the president or an admin approves them. */
export const ClassifiedsReview = () => {
  const { toast } = useToast();
  const [filter, setFilter] = useState<ClassifiedStatus>('pending');
  const [items, setItems] = useState<Classified[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);
  const [refusing, setRefusing] = useState<Classified | null>(null);
  const [reason, setReason] = useState('');
  const [removal, setRemoval] = useState<Removal | null>(null);

  const load = useCallback(() => {
    setItems(null);
    setFailed(false);
    fetchClassifiedsToReview(filter).then(setItems).catch(() => setFailed(true));
  }, [filter]);
  useEffect(() => { load(); }, [load]);

  const review = async (item: Classified, action: 'approve' | 'reject', why = '') => {
    setBusy(item.id);
    try {
      await reviewClassified(item.id, action, why);
      toast(action === 'approve'
        ? { title: 'Annonce publiée', description: `« ${item.title} » est visible par les membres. L’auteur est prévenu.` }
        : { title: 'Annonce refusée', description: 'L’auteur est prévenu, avec la raison.' });
      setRefusing(null);
      setReason('');
      load();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Action impossible', description: errorText(error) });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Annonces">
        {FILTERS.map(({ key, label }) => (
          <button key={key} type="button" role="tab" aria-selected={filter === key} onClick={() => setFilter(key)} className={cn('rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors', filter === key ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-accent')}>{label}</button>
        ))}
      </div>

      {failed ? <LoadFailed onRetry={load} /> : items === null ? <ListSkeleton /> : items.length === 0 ? (
        <EmptyPanel icon={Megaphone} title={filter === 'pending' ? 'Aucune annonce à valider' : 'Aucune annonce ici'} description={filter === 'pending' ? 'Quand un membre enverra une annonce, elle arrivera ici et vous recevrez une notification.' : 'Rien pour le moment.'} />
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {items.map((item) => (
            <li key={item.id} className="relative flex min-w-0 flex-col rounded-xl bg-card p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-center gap-4">
                {/* Always a picture area, so that an ad with a photo is not taller than the others. */}
                {item.image
                  ? <img src={getMediaUrl(item.image)} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" loading="lazy" />
                  : <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-congo-blue/10 text-congo-blue"><Megaphone className="h-7 w-7" aria-hidden="true" /></span>}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill tone="blue">{item.category_label}</Pill>
                    {item.is_closed && <Pill tone="green">Terminée</Pill>}
                  </div>
                  <p className="mt-1 truncate font-heading font-bold text-congo-blue">{item.price !== null ? formatMoney(item.price, item.currency) : 'Sans prix'}</p>
                </div>
              </div>
              <CutText
                always
                lines={3}
                name={item.title}
                text={item.description}
                subtitle={[item.category_label, item.price !== null && formatMoney(item.price, item.currency)].filter(Boolean).join(' · ')}
                heading={<h3 className="mb-1 font-heading text-lg font-bold leading-snug text-foreground">{item.title}</h3>}
                top={item.image && <img src={getMediaUrl(item.image)} alt="" className="mx-auto max-h-96 rounded-xl object-contain" />}
                className="mt-3 text-sm leading-relaxed text-muted-foreground"
              >
                {item.status === 'rejected' && item.reason && <p className="break-words rounded-lg bg-congo-red/5 p-3 text-sm text-congo-red">{`Refusée : ${item.reason}`}</p>}
                <div className="rounded-xl bg-muted/60 p-4">
                  <p className="break-words"><span className="text-muted-foreground">Contact :</span> <span className="font-semibold">{item.contact}</span></p>
                  <p className="mt-1 text-sm text-muted-foreground">{`Envoyée par ${item.author_name} le ${formatDate(item.created_at.slice(0, 10))}`}</p>
                </div>
              </CutText>
              <div className="mt-auto pt-3">
                <p className="truncate text-sm"><span className="text-muted-foreground">Contact :</span> <span className="font-semibold">{item.contact}</span></p>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">{`Envoyée par ${item.author_name} le ${formatDate(item.created_at.slice(0, 10))}`}</p>
                {item.status === 'rejected' && item.reason && <p className="mt-2 truncate text-sm text-congo-red">{`Refusée : ${item.reason}`}</p>}
                <div className="relative z-10 mt-4 flex w-fit flex-wrap gap-2">
                  {item.status === 'pending' && (
                    <>
                      <Button size="sm" variant="hero" disabled={busy === item.id} onClick={() => review(item, 'approve')}><Check className="mr-1 h-4 w-4" aria-hidden="true" />Valider</Button>
                      <Button size="sm" variant="outline" disabled={busy === item.id} onClick={() => { setRefusing(item); setReason(''); }}><X className="mr-1 h-4 w-4" aria-hidden="true" />Refuser</Button>
                    </>
                  )}
                  <Button size="sm" variant="ghost" className="text-congo-red hover:text-congo-red" onClick={() => setRemoval({ title: 'Supprimer cette annonce ?', description: `« ${item.title} » sera supprimée définitivement.`, run: async () => { await deleteClassified(item.id); load(); } })}>
                    <Trash2 className="mr-1 h-4 w-4" aria-hidden="true" />Supprimer
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={refusing !== null} onOpenChange={(open) => !open && setRefusing(null)}>
        <DialogContent className="w-[calc(100%-2rem)] rounded-xl sm:max-w-lg">
          <DialogHeader className="text-left">
            <DialogTitle>Refuser l’annonce</DialogTitle>
            <DialogDescription>« {refusing?.title} ». L’auteur recevra la raison par notification et par e-mail.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-2">
            {REASONS.map((item) => (
              <button key={item} type="button" onClick={() => setReason(item)} className={cn('rounded-full border px-3 py-1.5 text-xs font-semibold', reason === item ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:bg-accent')}>{item}</button>
            ))}
          </div>
          <div>
            <Label htmlFor="refuse-reason">Raison</Label>
            <Textarea id="refuse-reason" className="mt-1.5" rows={3} maxLength={255} value={reason} onChange={(event) => setReason(event.target.value)} />
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setRefusing(null)}>Annuler</Button>
            <Button variant="destructive" disabled={reason.trim().length < 3 || busy !== null} onClick={() => refusing && review(refusing, 'reject', reason.trim())}>Refuser l’annonce</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <RemovalDialog removal={removal} onClose={() => setRemoval(null)} />
    </div>
  );
};
