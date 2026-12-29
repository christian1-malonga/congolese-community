import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { isAxiosError } from 'axios';
import { Check, EyeOff, Trash2, X, type LucideIcon } from 'lucide-react';
import type { ReviewStatus } from '@/api/community';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { EmptyPanel } from '@/components/portal/PortalUI';
import { ListSkeleton, LoadFailed, RemovalDialog, type Removal } from '@/components/presidency/ManagerKit';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

type Item = { id: number; title?: string; name?: string; status: ReviewStatus; reason: string };

const errorText = (error: unknown) =>
  (isAxiosError(error) && typeof error.response?.data?.error === 'string' && error.response.data.error) || 'Réessayez dans un instant.';

/** What members send, checked by the president or an admin: validate, refuse with a reason, take off, delete. */
export function ModerationBoard<T extends Item>({ noun, icon, filters, reasons, fetchItems, review, remove, render, emptyText }: {
  /** « le témoignage », « le document »… */
  noun: string;
  icon: LucideIcon;
  filters: Record<ReviewStatus, string>;
  reasons: string[];
  fetchItems: (status: ReviewStatus) => Promise<T[]>;
  review: (id: number, action: 'approve' | 'reject', reason?: string) => Promise<unknown>;
  remove: (id: number) => Promise<unknown>;
  render: (item: T) => ReactNode;
  emptyText: string;
}) {
  const { toast } = useToast();
  const [filter, setFilter] = useState<ReviewStatus>('pending');
  const [items, setItems] = useState<T[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);
  const [refusing, setRefusing] = useState<T | null>(null);
  const [reason, setReason] = useState('');
  const [removal, setRemoval] = useState<Removal | null>(null);

  const load = useCallback(() => {
    setItems(null);
    setFailed(false);
    fetchItems(filter).then(setItems).catch(() => setFailed(true));
  }, [fetchItems, filter]);
  useEffect(() => { load(); }, [load]);

  const label = (item: T) => item.title || item.name || '';

  const act = async (item: T, action: 'approve' | 'reject', why = '') => {
    setBusy(item.id);
    try {
      await review(item.id, action, why);
      toast(action === 'approve'
        ? { title: 'Validé et publié', description: 'L’auteur est prévenu par notification et par e-mail.' }
        : { title: item.status === 'approved' ? 'Retiré du site' : 'Refusé', description: 'L’auteur est prévenu, avec la raison.' });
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
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtrer">
        {(Object.keys(filters) as ReviewStatus[]).map((key) => (
          <button key={key} type="button" role="tab" aria-selected={filter === key} onClick={() => setFilter(key)} className={cn('rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors', filter === key ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-accent')}>{filters[key]}</button>
        ))}
      </div>

      {failed ? <LoadFailed onRetry={load} /> : items === null ? <ListSkeleton /> : items.length === 0 ? (
        <EmptyPanel icon={icon} title={filter === 'pending' ? 'Rien à valider' : 'Rien ici pour le moment'} description={filter === 'pending' ? emptyText : 'Rien pour le moment.'} />
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {items.map((item) => (
            <li key={item.id} className="relative flex min-w-0 flex-col rounded-xl bg-card p-5 shadow-[var(--shadow-card)]">
              <div className="min-w-0">{render(item)}</div>
              {item.status === 'rejected' && item.reason && <div className="mt-3 rounded-lg bg-congo-red/5 p-3"><p className="line-clamp-2 break-words text-sm text-congo-red" title={item.reason}>{`Refusé : ${item.reason}`}</p></div>}
              <div className="relative z-10 mt-auto flex w-fit flex-wrap gap-2 pt-4">
                {item.status !== 'approved' && (
                  <Button size="sm" variant="hero" disabled={busy === item.id} onClick={() => act(item, 'approve')}><Check className="mr-1 h-4 w-4" aria-hidden="true" />Valider</Button>
                )}
                {item.status === 'pending' && (
                  <Button size="sm" variant="outline" disabled={busy === item.id} onClick={() => { setRefusing(item); setReason(''); }}><X className="mr-1 h-4 w-4" aria-hidden="true" />Refuser</Button>
                )}
                {item.status === 'approved' && (
                  <Button size="sm" variant="outline" disabled={busy === item.id} onClick={() => { setRefusing(item); setReason(''); }}><EyeOff className="mr-1 h-4 w-4" aria-hidden="true" />Retirer du site</Button>
                )}
                <Button size="sm" variant="ghost" className="text-congo-red hover:text-congo-red" onClick={() => setRemoval({ title: 'Supprimer définitivement ?', description: `« ${label(item)} » sera supprimé et ne pourra pas être récupéré.`, run: async () => { await remove(item.id); load(); } })}>
                  <Trash2 className="mr-1 h-4 w-4" aria-hidden="true" />Supprimer
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={refusing !== null} onOpenChange={(open) => !open && setRefusing(null)}>
        <DialogContent className="w-[calc(100%-2rem)] rounded-xl sm:max-w-lg">
          <DialogHeader className="text-left">
            <DialogTitle>{refusing?.status === 'approved' ? `Retirer ${noun}` : `Refuser ${noun}`}</DialogTitle>
            <DialogDescription>« {refusing && label(refusing)} ». L’auteur recevra la raison par notification et par e-mail.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-2">
            {reasons.map((item) => (
              <button key={item} type="button" onClick={() => setReason(item)} className={cn('rounded-full border px-3 py-1.5 text-xs font-semibold', reason === item ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:bg-accent')}>{item}</button>
            ))}
          </div>
          <div>
            <Label htmlFor="moderation-reason">Raison</Label>
            <Textarea id="moderation-reason" className="mt-1.5" rows={3} maxLength={255} value={reason} onChange={(event) => setReason(event.target.value)} />
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setRefusing(null)}>Annuler</Button>
            <Button variant="destructive" disabled={reason.trim().length < 3 || busy !== null} onClick={() => refusing && act(refusing, 'reject', reason.trim())}>{refusing?.status === 'approved' ? 'Retirer' : 'Refuser'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <RemovalDialog removal={removal} onClose={() => setRemoval(null)} />
    </div>
  );
}
