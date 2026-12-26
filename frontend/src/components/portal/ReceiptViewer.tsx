import { useEffect, useState } from 'react';
import { FileText, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { fetchReceiptBlob } from '@/api/api';

const WORD_FILES: Record<string, string> = {
  'application/msword': 'document.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'document.docx',
};

/** Shows a private document (receipt, passport): it is downloaded with the session, never through a public link. */
export const ReceiptViewer = ({ receiptUrl, description, title = 'Reçu de virement', label = 'Voir le reçu' }: { receiptUrl: string; description: string; title?: string; label?: string }) => {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [type, setType] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    let objectUrl: string | null = null;
    let cancelled = false;
    setFailed(false);
    fetchReceiptBlob(receiptUrl)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setType(blob.type);
        setUrl(objectUrl);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setUrl(null);
    };
  }, [open, receiptUrl]);

  const wordFile = WORD_FILES[type];

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        <FileText className="mr-1.5 h-4 w-4" aria-hidden="true" />
        {label}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <div className="flex min-h-64 items-center justify-center overflow-hidden rounded-lg bg-muted">
            {failed ? <p className="p-6 text-sm text-muted-foreground">Le document n’a pas pu être chargé.</p>
              : !url ? <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="Chargement" />
                : wordFile ? <p className="p-6 text-center text-sm text-muted-foreground">Ce document est un fichier Word : téléchargez-le pour l’ouvrir.</p>
                : type === 'application/pdf' ? <iframe src={url} title={title} className="h-[70vh] w-full" />
                  : <img src={url} alt={title} className="max-h-[70vh] w-auto object-contain" />}
          </div>
          {url && (wordFile
            ? <a href={url} download={wordFile} className="text-sm font-semibold text-primary hover:underline">Télécharger le document</a>
            : <a href={url} target="_blank" rel="noreferrer" className="text-sm font-semibold text-primary hover:underline">Ouvrir en grand</a>)}
        </DialogContent>
      </Dialog>
    </>
  );
};
