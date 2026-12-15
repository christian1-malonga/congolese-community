import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ImagePlus, RefreshCw } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EmptyPanel } from '@/components/portal/PortalUI';
import { cn } from '@/lib/utils';

export const Field = ({ id, label, hint, wide, children }: { id: string; label: string; hint?: string; wide?: boolean; children: ReactNode }) => (
  <div className={cn('min-w-0 space-y-2', wide && 'sm:col-span-2')}>
    <Label htmlFor={id}>{label}</Label>
    {children}
    {hint && <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>}
  </div>
);

/** Picture choice with a preview of what visitors will see. */
export const PictureField = ({ id, file, current, required, onPick }: { id: string; file: File | null; current?: string | null; required?: boolean; onPick: (file: File | null) => void }) => {
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const shown = preview ?? current;
  return (
    <Field id={id} label="Photo" wide hint={`JPG, PNG ou WebP.${current ? ' Laissez vide pour garder la photo actuelle.' : ''}`}>
      <div className="flex min-w-0 items-center gap-4">
        <span className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground">
          {shown ? <img src={shown} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-6 w-6" />}
        </span>
        <Input id={id} type="file" required={required} accept="image/jpeg,image/png,image/webp" className="min-w-0 cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-2 file:py-1 file:text-xs file:font-semibold file:text-primary-foreground" onChange={(event) => onPick(event.target.files?.[0] || null)} />
      </div>
    </Field>
  );
};

export const FormDialog = ({ open, title, description, submitLabel, saving, onClose, onSubmit, children }: {
  open: boolean; title: string; description: string; submitLabel: string; saving: boolean; onClose: () => void; onSubmit: () => void; children: ReactNode;
}) => (
  <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
    <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl sm:max-w-2xl">
      <DialogHeader className="text-left">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <form onSubmit={(event: FormEvent) => { event.preventDefault(); onSubmit(); }} className="grid min-w-0 gap-4 sm:grid-cols-2">
        {children}
        <div className="flex flex-wrap justify-end gap-3 sm:col-span-2">
          <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
          <Button type="submit" variant="hero" disabled={saving}>{saving ? 'Enregistrement…' : submitLabel}</Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
);

export type Removal = { title: string; description: string; run: () => Promise<unknown> };

export const RemovalDialog = ({ removal, onClose }: { removal: Removal | null; onClose: () => void }) => (
  <AlertDialog open={Boolean(removal)} onOpenChange={(open) => !open && onClose()}>
    {removal && (
      <AlertDialogContent className="w-[calc(100%-2rem)] rounded-xl">
        <AlertDialogHeader className="text-left"><AlertDialogTitle className="break-words">{removal.title}</AlertDialogTitle><AlertDialogDescription>{removal.description}</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel>Annuler</AlertDialogCancel><AlertDialogAction onClick={() => void removal.run()}>Supprimer</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    )}
  </AlertDialog>
);

export const ListSkeleton = () => (
  <div role="status" aria-label="Chargement" className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
    {[1, 2, 3].map((item) => <div key={item} className="h-80 animate-pulse rounded-xl bg-muted" />)}
  </div>
);

export const LoadFailed = ({ onRetry }: { onRetry: () => void }) => (
  <EmptyPanel icon={RefreshCw} tone="red" title="Chargement impossible" description="Vérifiez votre connexion puis réessayez." action={<Button variant="outline" onClick={onRetry}>Réessayer</Button>} />
);
