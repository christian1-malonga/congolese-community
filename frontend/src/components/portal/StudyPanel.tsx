import { useEffect, useMemo, useState } from 'react';
import { isAxiosError } from 'axios';
import { BookOpen, Clock, Download, Plus, Search, Trash2, XCircle } from 'lucide-react';
import { getFaculties, type Faculty } from '@/api/api';
import { deleteStudyResource, fetchStudyResources, openStudyFile, shareStudyResource, STUDY_KINDS, type StudyKind, type StudyResource } from '@/api/community';
import { CutText } from '@/components/CutText';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { EmptyPanel, Pill } from '@/components/portal/PortalUI';
import { formatDate, formatFileSize } from '@/components/portal/labels';
import { Field, FormDialog, RemovalDialog, type Removal } from '@/components/presidency/ManagerKit';
import { RespectNotice } from '@/components/portal/RespectNotice';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const ACCEPT = '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png';
const EMPTY = { kind: 'course' as StudyKind, title: '', course: '', course_code: '', faculty: '', academic_year: '', description: '', file: null as File | null };
const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const errorText = (error: unknown) =>
  (isAxiosError(error) && typeof error.response?.data?.error === 'string' && error.response.data.error) || 'Vérifiez les informations et réessayez.';

/** Courses, summaries and old exams shared between members, checked by the bureau first. */
export const StudyPanel = () => {
  const { toast } = useToast();
  const [items, setItems] = useState<StudyResource[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [facultyFilter, setFacultyFilter] = useState('');
  const [kindFilter, setKindFilter] = useState<StudyKind | 'all' | 'mine'>('all');
  const [query, setQuery] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [opening, setOpening] = useState<number | null>(null);
  const [removal, setRemoval] = useState<Removal | null>(null);

  const load = () => fetchStudyResources().then(setItems).catch(() => setFailed(true));
  useEffect(() => {
    load();
    getFaculties().then(setFaculties).catch(() => setFaculties([]));
  }, []);

  const visible = useMemo(() => {
    const words = plain(query.trim());
    return (items ?? []).filter((item) => {
      if (kindFilter === 'mine') return item.is_mine;
      if (item.status !== 'approved') return false;
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      if (facultyFilter && String(item.faculty_id) !== facultyFilter) return false;
      return !words || plain([item.title, item.course, item.course_code, item.description, item.faculty].join(' ')).includes(words);
    });
  }, [items, kindFilter, facultyFilter, query]);

  const submit = async () => {
    if (!form.file) {
      toast({ variant: 'destructive', title: 'Fichier manquant', description: 'Ajoutez le fichier du cours ou de l’examen.' });
      return;
    }
    setSaving(true);
    try {
      const saved = await shareStudyResource({ ...form, file: form.file });
      toast(saved.status === 'approved'
        ? { title: 'Document en ligne', description: 'Les membres le voient déjà.' }
        : { title: 'Merci pour le partage !', description: 'Le bureau vérifie le fichier, puis il sera visible par tous les membres.' });
      setOpen(false);
      setForm(EMPTY);
      load();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Document non envoyé', description: errorText(error) });
    } finally {
      setSaving(false);
    }
  };

  const download = async (item: StudyResource) => {
    setOpening(item.id);
    try {
      await openStudyFile(item);
    } catch {
      toast({ variant: 'destructive', title: 'Fichier indisponible', description: 'Le fichier n’a pas pu être ouvert. Réessayez dans un instant.' });
    } finally {
      setOpening(null);
    }
  };

  if (failed) return <EmptyPanel icon={BookOpen} title="Cours indisponibles" description="La banque de cours n’a pas pu être chargée. Réessayez dans un instant." />;
  if (!items) return <div className="h-48 animate-pulse rounded-xl bg-muted" />;

  const chips: { key: typeof kindFilter; label: string }[] = [{ key: 'all', label: 'Tout' }, ...STUDY_KINDS.map(({ value, label }) => ({ key: value, label })), { key: 'mine', label: 'Mes partages' }];
  const usedFaculties = faculties.filter((faculty) => items.some((item) => item.faculty_id === faculty.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Chercher une matière, un code (ANA101)…" className="pl-9" aria-label="Chercher un cours" />
        </div>
        {usedFaculties.length > 0 && (
          <select aria-label="Faculté" className="h-10 min-w-0 rounded-md border border-input bg-background px-3 text-sm lg:w-64" value={facultyFilter} onChange={(event) => setFacultyFilter(event.target.value)}>
            <option value="">Toutes les facultés</option>
            {usedFaculties.map((faculty) => <option key={faculty.id} value={faculty.id}>{faculty.name}</option>)}
          </select>
        )}
        <Button variant="hero" onClick={() => setOpen(true)}><Plus className="mr-1 h-4 w-4" aria-hidden="true" />Partager un document</Button>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Type de document">
        {chips.map(({ key, label }) => (
          <button key={key} type="button" role="tab" aria-selected={kindFilter === key} onClick={() => setKindFilter(key)} className={cn('rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors', kindFilter === key ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-accent')}>{label}</button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyPanel
          icon={BookOpen}
          title={kindFilter === 'mine' ? 'Vous n’avez rien partagé' : items.some((item) => item.status === 'approved') ? 'Aucun document ne correspond' : 'La banque de cours est encore vide'}
          description="Partagez vos cours, résumés et anciens examens : ils aideront les étudiants des promotions suivantes."
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((item) => {
            const course = [item.course, item.course_code].filter(Boolean).join(' · ');
            const faculty = [item.faculty || 'Faculté non précisée', item.academic_year].filter(Boolean).join(' · ');
            const file = [item.file_type.toUpperCase(), formatFileSize(item.file_size), item.author_name, formatDate(item.created_at.slice(0, 10))].join(' · ');
            const refused = item.status === 'rejected' && item.reason ? `Raison du refus : ${item.reason}` : '';
            return (
              <li key={item.id} className={cn('relative flex min-w-0 flex-col rounded-xl bg-card p-5 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-xl)]', item.status === 'rejected' && 'opacity-80')}>
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone="blue">{item.kind_label}</Pill>
                  {item.status === 'pending' && <Pill tone="yellow"><Clock className="h-3.5 w-3.5" aria-hidden="true" />En attente de validation</Pill>}
                  {item.status === 'rejected' && <Pill tone="red"><XCircle className="h-3.5 w-3.5" aria-hidden="true" />Refusé</Pill>}
                </div>
                <p className="mb-1 mt-3 truncate text-sm font-semibold text-congo-blue">{course}</p>
                <CutText
                  always
                  lines={3}
                  name={item.title}
                  text={item.description || 'Aucune précision donnée.'}
                  preview={refused || item.description || (item.file_name ? `Fichier : ${item.file_name}` : 'Aucune précision donnée.')}
                  subtitle={course}
                  heading={<h3 className="mb-1 font-heading text-base font-bold leading-snug text-foreground">{item.title}</h3>}
                  className={cn('text-sm leading-relaxed', refused ? 'text-congo-red' : 'text-muted-foreground')}
                >
                  {refused && <p className="rounded-lg bg-congo-red/5 p-3 text-sm text-congo-red">{refused}</p>}
                  <div className="rounded-xl bg-muted/60 p-4 text-sm text-muted-foreground"><p>{faculty}</p><p className="mt-1">{file}</p></div>
                </CutText>
                <div className="mt-auto pt-4 text-xs text-muted-foreground">
                  <p className="truncate border-t border-border pt-3">{faculty}</p>
                  <p className="mt-0.5 truncate">{file}</p>
                </div>
                <div className="relative z-10 mt-3 flex w-fit flex-wrap gap-2">
                  <Button size="sm" variant={item.status === 'approved' ? 'hero' : 'outline'} disabled={opening === item.id} onClick={() => download(item)}>
                    <Download className="mr-1 h-4 w-4" aria-hidden="true" />{opening === item.id ? 'Ouverture…' : ['pdf', 'jpg', 'jpeg', 'png'].includes(item.file_type) ? 'Ouvrir' : 'Télécharger'}
                  </Button>
                  {item.can_remove && (
                    <Button size="sm" variant="ghost" className="text-congo-red hover:text-congo-red" onClick={() => setRemoval({ title: 'Supprimer ce document ?', description: `« ${item.title} » sera supprimé définitivement.`, run: async () => { await deleteStudyResource(item.id); load(); } })}>
                      <Trash2 className="mr-1 h-4 w-4" aria-hidden="true" />Supprimer
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <FormDialog open={open} title="Partager un document" description="Un cours, un résumé ou un ancien examen. Le bureau vérifie le fichier avant de le montrer aux membres." submitLabel="Envoyer" saving={saving} onClose={() => setOpen(false)} onSubmit={submit}>
        <RespectNotice className="sm:col-span-2" />
        <Field id="st-kind" label="Type">
          <select id="st-kind" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={form.kind} onChange={(event) => setForm({ ...form, kind: event.target.value as StudyKind })}>
            {STUDY_KINDS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        <Field id="st-faculty" label="Faculté">
          <select id="st-faculty" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={form.faculty} onChange={(event) => setForm({ ...form, faculty: event.target.value })}>
            <option value="">Je ne sais pas / plusieurs</option>
            {faculties.map((faculty) => <option key={faculty.id} value={faculty.id}>{faculty.name}</option>)}
          </select>
        </Field>
        <Field id="st-course" label="Matière">
          <Input id="st-course" required maxLength={80} value={form.course} onChange={(event) => setForm({ ...form, course: event.target.value })} placeholder="Par exemple : Anatomie 1" />
        </Field>
        <Field id="st-code" label="Code du cours (facultatif)">
          <Input id="st-code" maxLength={30} value={form.course_code} onChange={(event) => setForm({ ...form, course_code: event.target.value })} placeholder="Par exemple : ANA101" />
        </Field>
        <Field id="st-title" label="Titre" hint={`Court et clair. ${form.title.length} / 60`} wide>
          <Input id="st-title" required maxLength={60} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Par exemple : Examen final, janvier 2026" />
        </Field>
        <Field id="st-year" label="Année universitaire (facultatif)">
          <Input id="st-year" maxLength={20} value={form.academic_year} onChange={(event) => setForm({ ...form, academic_year: event.target.value })} placeholder="2025-2026" />
        </Field>
        <Field id="st-file" label="Fichier" hint="PDF, Word, PowerPoint, Excel ou photo. 20 Mo au plus.">
          <Input id="st-file" type="file" required accept={ACCEPT} className="min-w-0 cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-2 file:py-1 file:text-xs file:font-semibold file:text-primary-foreground" onChange={(event) => setForm({ ...form, file: event.target.files?.[0] || null })} />
        </Field>
        <Field id="st-description" label="Précision (facultatif)" hint={`La carte montre le début. Un clic ouvre tout le texte. ${form.description.length} / 1000`} wide>
          <Textarea id="st-description" rows={3} maxLength={1000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Chapitres couverts, professeur, corrigé inclus…" />
        </Field>
      </FormDialog>

      <RemovalDialog removal={removal} onClose={() => setRemoval(null)} />
    </div>
  );
};
