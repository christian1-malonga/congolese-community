import { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import type { CensusData } from '@/types';

/** Download and print buttons for a member's own census form. The PDF is made in the browser. */
export const CensusPdfButtons = ({ census, className }: { census: CensusData; className?: string }) => {
  const [busy, setBusy] = useState<'download' | 'print' | null>(null);
  const { toast } = useToast();

  const run = async (action: 'download' | 'print') => {
    setBusy(action);
    try {
      const pdf = import('./censusPdf');
      if (action === 'download') await (await pdf).downloadCensusPdf(census);
      else await (await pdf).printCensusPdf(census);
    } catch (error) {
      console.error(error);
      toast({ title: 'PDF non créé', description: 'Vérifiez votre connexion puis réessayez.', variant: 'destructive' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className={cn('flex flex-wrap gap-3', className)}>
      <Button type="button" variant="hero" className="flex-1 sm:flex-none" disabled={busy !== null} onClick={() => run('download')}><Download className="h-4 w-4" /> {busy === 'download' ? 'Création…' : 'Télécharger le PDF'}</Button>
      <Button type="button" variant="outline" className="flex-1 sm:flex-none" disabled={busy !== null} onClick={() => run('print')}><Printer className="h-4 w-4" /> {busy === 'print' ? 'Création…' : 'Imprimer'}</Button>
    </div>
  );
};
