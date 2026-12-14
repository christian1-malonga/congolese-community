import { useState } from 'react';
import { Award, CalendarClock, Edit2, Plus, Shield, Trash2 } from 'lucide-react';
import { isAxiosError } from 'axios';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EmptyPanel, Panel, PanelTitle, Pill } from '@/components/portal/PortalUI';
import { formatDate, positionLabels } from '@/components/portal/labels';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { createCommitteeMember, createNewMandate, deleteCommitteeMember, deleteMandate, transferMemberToAlumni, updateCommitteeMember, updateMandate, type Member } from '@/api/api';
import type { Mandate } from '@/types';

type MandateDraft = { title: string; academic_year: string; start_date: string; end_date: string };
type Confirmation = { title: string; description: string; label: string; run: () => Promise<unknown> };
/** Members whose mandate was never recorded get a group of their own. */
const NO_MANDATE = 0;

const serverMessage = (error: unknown, fallback: string) => {
  const data: unknown = isAxiosError(error) && (error.response?.status ?? 500) < 500 ? error.response?.data : null;
  if (!data || typeof data !== 'object') return fallback;
  const first = Object.values(data)[0];
  return String(Array.isArray(first) ? first[0] : first);
};

const todayKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const statusOf = (mandate: Mandate): { label: string; tone: 'green' | 'yellow' | 'blue' } => {
  if (mandate.is_current) return { label: 'En cours', tone: 'green' };
  if (mandate.start_date && mandate.start_date > todayKey()) return { label: 'À venir', tone: 'yellow' };
  return { label: 'Terminé', tone: 'blue' };
};

const periodOf = (mandate: Mandate) => {
  if (mandate.start_date && mandate.end_date) return `Du ${formatDate(mandate.start_date)} au ${formatDate(mandate.end_date)}`;
  if (mandate.start_date) return `Depuis le ${formatDate(mandate.start_date)}`;
  if (mandate.end_date) return `Jusqu’au ${formatDate(mandate.end_date)}`;
  return `Années ${mandate.academic_year}`;
};

const nextMandate = (): MandateDraft => {
  const year = new Date().getFullYear();
  const today = todayKey();
  return {
    title: `Comité ${year} - ${year + 1}`,
    academic_year: `${year} - ${year + 1}`,
    start_date: today,
    end_date: `${year + 1}${today.slice(4).replace('-02-29', '-02-28')}`,
  };
};

/** The committee, one mandate at a time: members of different mandates are never shown together. */
export const CommitteeManager = ({ mandates, members, onChanged }: { mandates: Mandate[]; members: Member[]; onChanged: () => Promise<void> }) => {
  const { toast } = useToast();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [memberForm, setMemberForm] = useState<{ id: number | null; draft: Partial<Member> } | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [mandateForm, setMandateForm] = useState<{ id: number | null; draft: MandateDraft } | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [saving, setSaving] = useState(false);

  // Newest first, with the running mandate always on top.
  const startKey = (mandate: Mandate) => mandate.start_date ?? mandate.academic_year.slice(0, 4);
  const sorted = [...mandates].sort((a, b) => Number(b.is_current) - Number(a.is_current) || startKey(b).localeCompare(startKey(a)));
  const membersOf = (id: number) => members.filter((member) => (member.mandate ?? NO_MANDATE) === id);
  const unassigned = membersOf(NO_MANDATE);
  const known = selectedId !== null && (selectedId === NO_MANDATE ? unassigned.length > 0 : mandates.some((mandate) => mandate.id === selectedId));
  const currentId = known ? selectedId : sorted[0]?.id ?? (unassigned.length ? NO_MANDATE : null);
  const mandate = sorted.find((item) => item.id === currentId);
  const team = currentId === null ? [] : membersOf(currentId);

  const perform = async (action: () => Promise<unknown>, success: { title: string; description: string }, failure: string) => {
    setSaving(true);
    try {
      await action();
      toast(success);
      await onChanged();
      return true;
    } catch (error) {
      console.error(error);
      toast({ title: 'Action non enregistrée', description: serverMessage(error, failure), variant: 'destructive' });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const openMember = (member?: Member) => {
    setPhoto(null);
    setMemberForm({
      id: member?.id ?? null,
      draft: member
        ? { name: member.name, role: member.role, position: member.position, order: member.order, mandate: member.mandate }
        : { name: '', role: '', position: 'presidency', order: team.length ? Math.max(...team.map((item) => item.order)) + 1 : 1, mandate: currentId || undefined },
    });
  };

  const saveMember = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!memberForm) return;
    const { id, draft } = memberForm;
    if (!draft.mandate) {
      toast({ title: 'Mandat manquant', description: 'Choisissez le mandat de cette personne.', variant: 'destructive' });
      return;
    }
    const done = await perform(
      () => id ? updateCommitteeMember(id, draft, photo) : createCommitteeMember(draft, photo),
      { title: id ? 'Membre modifié' : 'Membre ajouté', description: `${draft.name} figure dans « ${mandates.find((item) => item.id === draft.mandate)?.title} ».` },
      'Impossible d’enregistrer ce membre. Réessayez.',
    );
    if (done) {
      setSelectedId(draft.mandate);
      setMemberForm(null);
    }
  };

  const saveMandate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!mandateForm) return;
    const { id, draft } = mandateForm;
    let savedId = id;
    const done = await perform(
      async () => { savedId = id ? (await updateMandate(id, draft)).id : (await createNewMandate(draft)).id; },
      { title: id ? 'Mandat modifié' : 'Mandat ouvert', description: `${draft.title}, ${draft.academic_year}.` },
      'Impossible d’enregistrer ce mandat. Réessayez.',
    );
    if (done) {
      setSelectedId(savedId);
      setMandateForm(null);
    }
  };

  const setMemberField = (values: Partial<Member>) => setMemberForm((form) => form && { ...form, draft: { ...form.draft, ...values } });
  const setMandateField = (values: Partial<MandateDraft>) => setMandateForm((form) => form && { ...form, draft: { ...form.draft, ...values } });

  const askRemove = (member: Member) => setConfirmation({
    title: `Retirer ${member.name} ?`,
    description: 'Cette personne ne figurera plus dans ce comité, ni ici ni sur le site public.',
    label: 'Retirer',
    run: () => perform(() => deleteCommitteeMember(member.id), { title: 'Membre retiré', description: `${member.name} ne figure plus dans ce comité.` }, 'Impossible de retirer ce membre.'),
  });
  const askTransfer = (member: Member) => setConfirmation({
    title: `Passer ${member.name} en ancien membre ?`,
    description: 'Cette personne quittera ce comité et apparaîtra dans la liste des anciens membres.',
    label: 'Confirmer',
    run: () => perform(() => transferMemberToAlumni(member.id), { title: 'Membre transféré', description: `${member.name} est maintenant dans les anciens membres.` }, 'Impossible de transférer ce membre.'),
  });
  const askDeleteMandate = (item: Mandate) => setConfirmation({
    title: `Supprimer « ${item.title} » ?`,
    description: 'Ce mandat est vide. Sa suppression est définitive.',
    label: 'Supprimer',
    run: () => perform(() => deleteMandate(item.id), { title: 'Mandat supprimé', description: `« ${item.title} » a été supprimé.` }, 'Impossible de supprimer ce mandat.'),
  });

  const tabs = [
    ...sorted.map((item) => ({ id: item.id, title: item.title, years: item.academic_year, status: statusOf(item) })),
    ...(unassigned.length ? [{ id: NO_MANDATE, title: 'Membres sans mandat', years: 'À classer', status: null }] : []),
  ];

  return (
    <div className="space-y-6">
      <Panel>
        <PanelTitle
          title="Mandats"
          description="Chaque mandat garde son propre comité."
          action={<Button variant="hero" onClick={() => setMandateForm({ id: null, draft: nextMandate() })}><Plus className="h-4 w-4" /> Nouveau mandat</Button>}
        />
        {tabs.length > 0 && (
          <div className="grid gap-3 px-5 pb-6 sm:grid-cols-2 md:px-6 2xl:grid-cols-3">
            {tabs.map((tab) => {
              const active = tab.id === currentId;
              const count = membersOf(tab.id).length;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedId(tab.id)}
                  className={cn('min-w-0 rounded-xl border-2 p-4 text-left transition-colors', active ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:border-congo-blue/50 hover:bg-accent/50')}
                >
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-heading text-lg font-bold">{tab.years}</span>
                    {tab.status && <Pill tone={tab.status.tone} className={cn(active && 'bg-white/15 text-white')}>{tab.status.label}</Pill>}
                  </span>
                  <span className="mt-1 block break-words text-sm font-medium">{tab.title}</span>
                  <span className={cn('mt-1 block text-sm', active ? 'text-white/80' : 'text-muted-foreground')}>{count} {count > 1 ? 'membres' : 'membre'}</span>
                </button>
              );
            })}
          </div>
        )}
      </Panel>

      {mandates.length > 0 && !mandates.some((item) => item.is_current) && (
        <Panel className="flex items-start gap-4 p-5 md:p-6">
          <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div className="min-w-0 text-sm leading-relaxed">
            <p className="font-heading text-base font-bold">Aucun mandat n’est en cours aujourd’hui</p>
            <p className="mt-1 text-muted-foreground">Le site public n’affiche donc aucun comité actuel. Prolongez la date de fin d’un mandat, ou ouvrez-en un nouveau.</p>
          </div>
        </Panel>
      )}

      {currentId === null ? (
        <EmptyPanel icon={Shield} title="Aucun mandat enregistré" description="Ouvrez un premier mandat pour y ajouter les membres du comité." />
      ) : (
        <section aria-label={mandate ? `Comité ${mandate.academic_year}` : 'Membres sans mandat'} className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <h2 className="break-words text-xl md:text-2xl">{mandate ? mandate.title : 'Membres sans mandat'}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{mandate ? periodOf(mandate) : 'Modifiez chaque personne pour lui choisir un mandat.'}</p>
            </div>
            {mandate && (
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => setMandateForm({ id: mandate.id, draft: { title: mandate.title, academic_year: mandate.academic_year, start_date: mandate.start_date ?? '', end_date: mandate.end_date ?? '' } })}><Edit2 className="h-4 w-4" /> Modifier le mandat</Button>
                {team.length === 0 && <Button variant="outline" className="text-congo-red hover:text-congo-red" onClick={() => askDeleteMandate(mandate)}><Trash2 className="h-4 w-4" /> Supprimer</Button>}
                <Button variant="hero" onClick={() => openMember()}><Plus className="h-4 w-4" /> Ajouter un membre</Button>
              </div>
            )}
          </div>

          {team.length === 0 ? (
            <EmptyPanel icon={Shield} title="Ce comité est vide" description="Ajoutez les membres élus pour ce mandat." />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {team.map((member) => (
                <Panel key={member.id} className="card-hover flex min-w-0 flex-col overflow-hidden">
                  <div className="relative aspect-[4/3] bg-hero">
                    {member.image_url
                      ? <img src={member.image_url} alt={member.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover object-top" />
                      : <span className="flex h-full items-center justify-center font-heading text-5xl font-bold text-white/80">{member.name.substring(0, 2).toUpperCase()}</span>}
                    <Pill className="absolute left-3 top-3 bg-card text-primary shadow">{positionLabels[member.position] ?? member.position}</Pill>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="break-words text-lg leading-snug">{member.name}</h3>
                    <p className="mt-1 break-words text-sm font-medium text-congo-blue">{member.role}</p>
                    <div className="mt-auto flex flex-wrap gap-2 pt-5">
                      <Button variant="outline" size="sm" className="flex-1" onClick={() => openMember(member)}><Edit2 className="h-3.5 w-3.5" /> Modifier</Button>
                      <Button variant="outline" size="sm" className="flex-1 text-congo-red hover:text-congo-red" onClick={() => askRemove(member)}><Trash2 className="h-3.5 w-3.5" /> Retirer</Button>
                      <Button variant="ghost" size="sm" className="w-full" onClick={() => askTransfer(member)}><Award className="h-3.5 w-3.5" /> Passer en ancien membre</Button>
                    </div>
                  </div>
                </Panel>
              ))}
            </div>
          )}
        </section>
      )}

      <Dialog open={Boolean(memberForm)} onOpenChange={(open) => !open && setMemberForm(null)}>
        {memberForm && (
          <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl sm:max-w-xl">
            <DialogHeader className="text-left">
              <DialogTitle>{memberForm.id ? 'Modifier le membre' : 'Ajouter un membre'}</DialogTitle>
              <DialogDescription>La personne apparaît dans le comité du mandat choisi.</DialogDescription>
            </DialogHeader>
            <form onSubmit={saveMember} className="grid min-w-0 gap-4 sm:grid-cols-2">
              <div className="min-w-0 space-y-2 sm:col-span-2">
                <Label htmlFor="memberMandate">Mandat</Label>
                <Select value={memberForm.draft.mandate ? String(memberForm.draft.mandate) : ''} onValueChange={(value) => setMemberField({ mandate: Number(value) })}>
                  <SelectTrigger id="memberMandate"><SelectValue placeholder="Choisir un mandat" /></SelectTrigger>
                  <SelectContent>{sorted.map((item) => <SelectItem key={item.id} value={String(item.id)}>{item.academic_year}, {item.title}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label htmlFor="memberName">Nom complet</Label><Input id="memberName" required maxLength={255} value={memberForm.draft.name} onChange={(event) => setMemberField({ name: event.target.value })} /></div>
              <div className="space-y-2"><Label htmlFor="memberRole">Fonction</Label><Input id="memberRole" required maxLength={255} value={memberForm.draft.role} onChange={(event) => setMemberField({ role: event.target.value })} placeholder="Président, Secrétaire…" /></div>
              <div className="space-y-2">
                <Label htmlFor="memberPosition">Pôle</Label>
                <Select value={memberForm.draft.position} onValueChange={(value) => setMemberField({ position: value })}>
                  <SelectTrigger id="memberPosition"><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(positionLabels).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label htmlFor="memberOrder">Ordre d’affichage</Label><Input id="memberOrder" type="number" min="0" required value={memberForm.draft.order ?? ''} onChange={(event) => setMemberField({ order: event.target.value === '' ? undefined : Number(event.target.value) })} /></div>
              <div className="min-w-0 space-y-2 sm:col-span-2">
                <Label htmlFor="memberPhoto">Photo</Label>
                <Input id="memberPhoto" type="file" accept="image/jpeg,image/png,image/webp" className="cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-2 file:py-1 file:text-xs file:font-semibold file:text-primary-foreground" onChange={(event) => setPhoto(event.target.files?.[0] || null)} />
                <p className="text-xs text-muted-foreground">JPG, PNG ou WebP.{memberForm.id ? ' Laissez vide pour garder la photo actuelle.' : ''}</p>
              </div>
              <div className="flex flex-wrap justify-end gap-3 sm:col-span-2">
                <Button type="button" variant="outline" onClick={() => setMemberForm(null)}>Annuler</Button>
                <Button type="submit" variant="hero" disabled={saving}>{saving ? 'Enregistrement…' : memberForm.id ? 'Enregistrer' : 'Ajouter'}</Button>
              </div>
            </form>
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={Boolean(mandateForm)} onOpenChange={(open) => !open && setMandateForm(null)}>
        {mandateForm && (
          <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl sm:max-w-xl">
            <DialogHeader className="text-left">
              <DialogTitle>{mandateForm.id ? 'Modifier le mandat' : 'Ouvrir un nouveau mandat'}</DialogTitle>
              <DialogDescription>{mandateForm.id ? 'Le statut du mandat suit ses dates.' : 'S’il commence aujourd’hui ou avant, le mandat en cours se termine la veille de son début. Son comité reste dans l’historique.'}</DialogDescription>
            </DialogHeader>
            <form onSubmit={saveMandate} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="mandateTitle">Titre</Label><Input id="mandateTitle" required maxLength={255} value={mandateForm.draft.title} onChange={(event) => setMandateField({ title: event.target.value })} /></div>
              <div className="space-y-2"><Label htmlFor="mandateYear">Années</Label><Input id="mandateYear" required maxLength={50} placeholder="2026 - 2027" value={mandateForm.draft.academic_year} onChange={(event) => setMandateField({ academic_year: event.target.value })} /></div>
              <div className="min-w-0 space-y-2"><Label htmlFor="mandateStart">Début</Label><Input id="mandateStart" type="date" required value={mandateForm.draft.start_date} onChange={(event) => setMandateField({ start_date: event.target.value })} /></div>
              <div className="min-w-0 space-y-2"><Label htmlFor="mandateEnd">Fin</Label><Input id="mandateEnd" type="date" required min={mandateForm.draft.start_date || undefined} value={mandateForm.draft.end_date} onChange={(event) => setMandateField({ end_date: event.target.value })} /></div>
              <div className="flex flex-wrap justify-end gap-3 sm:col-span-2">
                <Button type="button" variant="outline" onClick={() => setMandateForm(null)}>Annuler</Button>
                <Button type="submit" variant="hero" disabled={saving}>{saving ? 'Enregistrement…' : mandateForm.id ? 'Enregistrer' : 'Ouvrir le mandat'}</Button>
              </div>
            </form>
          </DialogContent>
        )}
      </Dialog>

      <AlertDialog open={Boolean(confirmation)} onOpenChange={(open) => !open && setConfirmation(null)}>
        {confirmation && (
          <AlertDialogContent className="w-[calc(100%-2rem)] rounded-xl">
            <AlertDialogHeader className="text-left"><AlertDialogTitle>{confirmation.title}</AlertDialogTitle><AlertDialogDescription>{confirmation.description}</AlertDialogDescription></AlertDialogHeader>
            <AlertDialogFooter><AlertDialogCancel>Annuler</AlertDialogCancel><AlertDialogAction onClick={() => void confirmation.run()}>{confirmation.label}</AlertDialogAction></AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </div>
  );
};
