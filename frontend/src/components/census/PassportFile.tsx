import { useEffect, useRef, useState } from 'react';
import { isAxiosError } from 'axios';
import { FileText, FileUp, Loader2, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ReceiptViewer } from '@/components/portal/ReceiptViewer';
import { Panel, Pill } from '@/components/portal/PortalUI';
import { passportFileUrl, sendMyPassport } from '@/api/api';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import type { CensusData } from '@/types';

const MAX_BYTES = 10 * 1024 * 1024;
const EXTENSIONS = ['.jpg', '.jpeg', '.png', '.pdf', '.doc', '.docx'];
const ACCEPT = [
  ...EXTENSIONS, 'image/jpeg', 'image/png', 'application/pdf', 'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
].join(',');

const fileSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} Ko` : `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} Mo`);

/** Choosing the copy of the passport: a photo, a PDF or a Word document. */
export const PassportInput = ({ id, file, onChange }: { id: string; file: File | null; onChange: (file: File | null) => void }) => {
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState('');
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!file?.type.startsWith('image/')) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const choose = (chosen?: File) => {
    // The same file can be chosen again after being removed.
    if (input.current) input.current.value = '';
    if (!chosen) return;
    if (!EXTENSIONS.some((extension) => chosen.name.toLowerCase().endsWith(extension))) {
      setProblem('Choisissez un fichier JPEG, PNG, PDF ou Word.');
    } else if (chosen.size > MAX_BYTES) {
      setProblem(`Ce fichier fait ${fileSize(chosen.size)}. Le maximum est de 10 Mo.`);
    } else {
      setProblem('');
      onChange(chosen);
    }
  };

  return (
    <div className="space-y-2">
      <input
        ref={input}
        id={id}
        type="file"
        accept={ACCEPT}
        className="peer sr-only"
        aria-describedby={problem ? `${id}-help ${id}-error` : `${id}-help`}
        aria-invalid={Boolean(problem)}
        onChange={(event) => choose(event.target.files?.[0])}
      />
      <div className={cn('flex flex-col gap-4 rounded-2xl border-2 border-dashed p-4 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 sm:flex-row sm:items-center', problem ? 'border-congo-red' : file ? 'border-emerald-300 bg-emerald-50/60' : 'border-border bg-muted/30')}>
        {preview
          ? <img src={preview} alt="Aperçu de votre passeport" className="h-24 w-32 shrink-0 rounded-lg border border-border bg-card object-contain" />
          : <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-congo-blue/10 text-congo-blue">{file ? <FileText className="h-6 w-6" aria-hidden="true" /> : <FileUp className="h-6 w-6" aria-hidden="true" />}</span>}
        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-semibold">{file ? file.name : 'Photo ou scan de la page avec votre photo'}</p>
          <p id={`${id}-help`} className="mt-0.5 text-sm text-muted-foreground">{file ? fileSize(file.size) : 'JPEG, PNG, PDF ou Word, 10 Mo au maximum'}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button type="button" variant="outline" onClick={() => input.current?.click()}>{file ? 'Changer' : 'Choisir le fichier'}</Button>
          {file && <Button type="button" variant="ghost" size="icon" aria-label="Retirer le fichier" onClick={() => onChange(null)}><X className="h-4 w-4" aria-hidden="true" /></Button>}
        </div>
      </div>
      {problem && <p id={`${id}-error`} role="alert" className="text-sm text-congo-red">{problem}</p>}
      <p className="flex items-start gap-2 text-sm text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />Fichier privé : vous, le président et les administrateurs êtes les seuls à pouvoir l’ouvrir.</p>
    </div>
  );
};

/** The copy of the passport of one form: open it, and for its owner, send or replace it. */
export const PassportPanel = ({ census, onSaved }: { census: CensusData; onSaved?: (census: CensusData) => void }) => {
  const [replacing, setReplacing] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const { toast } = useToast();
  const sent = Boolean(census.has_passport_file);

  const send = async () => {
    if (!census.id || !file) return;
    setSending(true);
    try {
      onSaved?.(await sendMyPassport(census.id, file));
      setFile(null);
      setReplacing(false);
      toast({ title: 'Passeport enregistré', description: 'La copie de votre passeport est jointe à votre fiche.' });
    } catch (error) {
      const message = isAxiosError(error) ? error.response?.data?.error : undefined;
      toast({ title: 'Passeport non envoyé', description: message ?? 'Le serveur n’a pas répondu. Réessayez dans un instant.', variant: 'destructive' });
    } finally {
      setSending(false);
    }
  };

  return (
    <Panel className="p-5 md:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg md:text-xl">Copie du passeport</h2>
        <Pill tone={sent ? 'green' : 'yellow'}>{sent ? 'Envoyée' : 'Pas encore envoyée'}</Pill>
        {sent && census.id && (
          <div className="flex w-full flex-wrap gap-2 sm:ml-auto sm:w-auto">
            <ReceiptViewer receiptUrl={passportFileUrl(census.id)} title="Copie du passeport" label="Voir le passeport" description={`${census.first_name} ${census.last_name}`} />
            {onSaved && !replacing && <Button type="button" variant="outline" size="sm" onClick={() => setReplacing(true)}>Remplacer</Button>}
          </div>
        )}
      </div>
      {onSaved && (!sent || replacing) && (
        <div className="mt-4 space-y-4">
          <PassportInput id="passport-file" file={file} onChange={setFile} />
          <div className="flex flex-wrap gap-2">
            <Button type="button" disabled={!file || sending} onClick={send}>
              {sending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}{sending ? 'Envoi…' : 'Envoyer mon passeport'}
            </Button>
            {replacing && <Button type="button" variant="outline" disabled={sending} onClick={() => { setReplacing(false); setFile(null); }}>Annuler</Button>}
          </div>
        </div>
      )}
    </Panel>
  );
};
