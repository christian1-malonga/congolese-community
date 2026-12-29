import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { CheckCircle2, Clock, MessageSquareQuote, XCircle } from 'lucide-react';
import { fetchMyTestimonials, sendTestimonial, type MyTestimonial } from '@/api/community';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RespectNotice } from '@/components/portal/RespectNotice';
import { IconTile, Panel, Pill } from '@/components/portal/PortalUI';
import { formatDate } from '@/components/portal/labels';
import { Field, FormDialog, PictureField } from '@/components/presidency/ManagerKit';
import { useToast } from '@/hooks/use-toast';

const LONGEST = 3000; // Same limit as on the server.

/** A card on the member dashboard that opens the testimonial form. */
export const TestimonialForm = ({ memberName, startOpen = false }: { memberName: string; startOpen?: boolean }) => {
  const { toast } = useToast();
  const [open, setOpen] = useState(startOpen);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: memberName, role: '', quote: '', photo: null as File | null });
  const [mine, setMine] = useState<MyTestimonial[]>([]);

  const loadMine = () => fetchMyTestimonials().then(setMine).catch(() => setMine([]));
  useEffect(() => { loadMine(); }, []);

  const submit = async () => {
    setSaving(true);
    try {
      await sendTestimonial(form);
      toast({ title: 'Merci pour votre témoignage', description: 'Il apparaîtra sur le site quand le président ou un admin l’aura validé.' });
      loadMine();
      setOpen(false);
      setForm({ name: memberName, role: '', quote: '', photo: null });
    } catch (error) {
      const message = isAxiosError(error) && typeof error.response?.data?.error === 'string' ? error.response.data.error : 'Réessayez dans un instant.';
      toast({ variant: 'destructive', title: 'Témoignage non envoyé', description: message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Panel className="p-5 md:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <IconTile icon={MessageSquareQuote} tone="yellow" />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg md:text-xl">Racontez votre parcours</h2>
          <p className="mt-1 text-sm text-muted-foreground">Votre témoignage peut aider un futur étudiant. Le président ou un admin le valide avant qu’il soit publié.</p>
        </div>
        <Button variant="outline" onClick={() => setOpen(true)}>Écrire mon témoignage</Button>
      </div>

      {mine.length > 0 && (
        <ul className="mt-5 divide-y divide-border border-t border-border">
          {mine.map((item) => (
            <li key={item.id} className="py-3">
              <div className="flex flex-wrap items-center gap-2">
                {item.status === 'pending' && <Pill tone="yellow"><Clock className="h-3.5 w-3.5" aria-hidden="true" />En attente de validation</Pill>}
                {item.status === 'approved' && <Pill tone="green"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />Publié</Pill>}
                {item.status === 'rejected' && <Pill tone="red"><XCircle className="h-3.5 w-3.5" aria-hidden="true" />Non publié</Pill>}
                <span className="text-xs text-muted-foreground">Envoyé le {formatDate(item.created_at.slice(0, 10))}</span>
              </div>
              <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">« {item.quote} »</p>
              {item.status === 'rejected' && item.reason && <p className="mt-1.5 text-sm text-congo-red">Raison : {item.reason}</p>}
            </li>
          ))}
        </ul>
      )}

      <FormDialog open={open} title="Mon témoignage" description="Quelques phrases sur vos études, votre arrivée ou ce que la communauté vous a apporté." submitLabel="Envoyer" saving={saving} onClose={() => setOpen(false)} onSubmit={submit}>
        <RespectNotice className="sm:col-span-2" />
        <Field id="tm-name" label="Nom affiché">
          <Input id="tm-name" required maxLength={160} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        </Field>
        <Field id="tm-role" label="Qui êtes-vous ?">
          <Input id="tm-role" maxLength={160} value={form.role} placeholder="Étudiant en médecine, 3e année" onChange={(event) => setForm({ ...form, role: event.target.value })} />
        </Field>
        <Field id="tm-quote" label="Votre témoignage" wide>
          <Textarea id="tm-quote" required minLength={30} maxLength={LONGEST} rows={6} value={form.quote} onChange={(event) => setForm({ ...form, quote: event.target.value })} aria-describedby="tm-quote-help" />
          <p id="tm-quote-help" className="mt-1.5 flex justify-between gap-4 text-xs text-muted-foreground"><span>Les premières lignes apparaissent sur la carte. Un clic montre tout le texte.</span><span className="shrink-0">{`${form.quote.length} / ${LONGEST}`}</span></p>
        </Field>
        <div className="sm:col-span-2">
          <PictureField id="tm-photo" file={form.photo} onPick={(photo) => setForm({ ...form, photo })} />
        </div>
      </FormDialog>
    </Panel>
  );
};
