import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Activity, AlertTriangle, ChevronLeft, ChevronRight, Database, FilePlus2, RefreshCw, Search, ShieldCheck, TerminalSquare } from 'lucide-react';
import {
  createDatabaseRecord,
  deleteDatabaseRecord,
  fetchDatabaseRecords,
  fetchDatabaseSchema,
  markDatabaseMessageRead,
  runPassportReminderCommand,
  updateDatabaseRecord,
  type DatabaseField,
  type DatabaseRecordPage,
  type DatabaseSchema,
  type DatabaseTable,
} from '@/api/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';

const PAGE_SIZE = 25;
type Draft = Record<string, unknown>;

const readable = (value: unknown) => {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Oui' : 'Non';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

const inputValue = (field: DatabaseField, value: unknown) => {
  if (value === null || value === undefined) return '';
  const text = String(value);
  return field.type === 'DateTimeField' ? text.slice(0, 16) : field.type === 'DateField' ? text.slice(0, 10) : text;
};

const DatabaseExplorer = () => {
  const { toast } = useToast();
  const [schema, setSchema] = useState<DatabaseSchema | null>(null);
  const [selectedTableName, setSelectedTableName] = useState('');
  const [recordPage, setRecordPage] = useState<DatabaseRecordPage | null>(null);
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [tableFilter, setTableFilter] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [draftFiles, setDraftFiles] = useState<Record<string, File>>({});
  const [saving, setSaving] = useState(false);
  const [loadingSchema, setLoadingSchema] = useState(true);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [commandBusy, setCommandBusy] = useState(false);
  const [commandPreview, setCommandPreview] = useState('');

  const selectedTable = useMemo(
    () => schema?.tables.find((table) => table.model_slug === selectedTableName || table.table === selectedTableName) ?? null,
    [schema, selectedTableName],
  );

  const loadSchema = useCallback(async () => {
    setLoadingSchema(true);
    try {
      const result = await fetchDatabaseSchema();
      setSchema(result);
      setSelectedTableName((current) => current || result.tables.find((table) => table.operations.includes('list'))?.model_slug || '');
    } catch {
      toast({ title: 'Base de données indisponible', description: 'Vérifiez votre session de présidence et la disponibilité du serveur.', variant: 'destructive' });
    } finally {
      setLoadingSchema(false);
    }
  }, [toast]);

  const loadRecords = useCallback(async () => {
    if (!selectedTable?.model_slug || !selectedTable.operations.includes('list')) {
      setRecordPage(null);
      return;
    }
    setLoadingRecords(true);
    try {
      setRecordPage(await fetchDatabaseRecords(selectedTable.model_slug, page, searchTerm.trim()));
    } catch {
      setRecordPage(null);
      toast({ title: 'Lecture refusée', description: 'Impossible de lire les enregistrements de cette table.', variant: 'destructive' });
    } finally {
      setLoadingRecords(false);
    }
  }, [page, searchTerm, selectedTable, toast]);

  useEffect(() => { void loadSchema(); }, [loadSchema]);
  useEffect(() => { void loadRecords(); }, [loadRecords]);

  const visibleTables = useMemo(() => {
    const terms = tableFilter.trim().toLowerCase();
    return (schema?.tables ?? []).filter((table) =>
      !terms || `${table.table} ${table.model ?? ''} ${table.label} ${table.app ?? ''}`.toLowerCase().includes(terms),
    );
  }, [schema, tableFilter]);

  const selectTable = (table: DatabaseTable) => {
    setSelectedTableName(table.model_slug || table.table);
    setPage(1);
    setRecordPage(null);
    setDraft(null);
    setDraftFiles({});
  };

  const beginCreate = () => {
    if (!selectedTable) return;
    const blank: Draft = {};
    selectedTable.fields.filter((field) => field.editable && !field.primary_key && !field.sensitive).forEach((field) => {
      if (field.type === 'BooleanField') blank[field.name] = false;
      else blank[field.name] = field.null ? null : '';
    });
    setDraft(blank);
    setDraftFiles({});
  };

  const beginEdit = (record: Record<string, unknown>) => {
    setDraft({ ...record });
    setDraftFiles({});
  };

  const buildPayload = () => {
    if (!draft || !selectedTable) return draft ?? {};
    const payload: Draft = {};
    selectedTable.fields.forEach((field) => {
      if (!field.editable || field.primary_key || field.sensitive || field.type.includes('File') || field.type.includes('Image')) return;
      const current = draft[field.name];
      if (current === '' && field.null) payload[field.name] = null;
      else if (field.type === 'JSONField' && typeof current === 'string' && current.trim()) payload[field.name] = JSON.parse(current);
      else if (['IntegerField', 'AutoField', 'BigAutoField', 'PositiveIntegerField', 'PositiveSmallIntegerField', 'SmallIntegerField'].includes(field.type) && current !== '' && current !== null) payload[field.name] = Number.parseInt(String(current), 10);
      else if (['FloatField', 'DecimalField'].includes(field.type) && current !== '' && current !== null) payload[field.name] = Number(current);
      else if (field.type === 'BooleanField') payload[field.name] = Boolean(current);
      else if (current !== undefined) payload[field.name] = current;
    });

    if (!Object.keys(draftFiles).length) return payload;
    const form = new FormData();
    Object.entries(payload).forEach(([name, value]) => form.append(name, value !== null && typeof value === 'object' ? JSON.stringify(value) : String(value)));
    Object.entries(draftFiles).forEach(([name, file]) => form.append(name, file));
    return form;
  };

  const saveDraft = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft || !selectedTable || !selectedTable.model_slug) return;
    const id = draft.id;
    try {
      setSaving(true);
      const payload = buildPayload();
      if (id !== undefined && id !== null) await updateDatabaseRecord(selectedTable.model_slug, String(id), payload);
      else await createDatabaseRecord(selectedTable.model_slug, payload);
      toast({ title: id ? 'Enregistrement mis à jour' : 'Enregistrement créé', description: 'La modification a été validée et enregistrée.' });
      setDraft(null);
      setDraftFiles({});
      await loadRecords();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Une contrainte de validation a refusé la modification.';
      toast({ title: 'Enregistrement refusé', description: message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const removeRecord = async (record: Record<string, unknown>) => {
    if (!selectedTable?.model_slug || record.id === undefined) return;
    if (!window.confirm('Confirmer la suppression ou l’archivage de cet enregistrement ? Cette opération peut aussi affecter ses éléments liés.')) return;
    try {
      await deleteDatabaseRecord(selectedTable.model_slug, String(record.id));
      toast({ title: 'Enregistrement retiré', description: 'La table a été mise à jour.' });
      await loadRecords();
    } catch {
      toast({ title: 'Suppression refusée', description: 'Le serveur a refusé cette opération ou la contrainte associée.', variant: 'destructive' });
    }
  };

  const markRead = async (record: Record<string, unknown>) => {
    if (record.id === undefined) return;
    try {
      await markDatabaseMessageRead(String(record.id));
      await loadRecords();
    } catch {
      toast({ title: 'Modification refusée', description: 'Le statut du message ne peut pas être modifié.', variant: 'destructive' });
    }
  };

  const previewReminderCommand = async () => {
    setCommandBusy(true);
    try {
      const result = await runPassportReminderCommand('preview');
      setCommandPreview(result.output);
      toast({ title: 'Prévisualisation terminée', description: 'Aucun rappel n’a été envoyé.' });
    } catch {
      setCommandPreview('');
      toast({ title: 'Commande indisponible', description: 'La prévisualisation du serveur a échoué.', variant: 'destructive' });
    } finally {
      setCommandBusy(false);
    }
  };

  const sendReminderCommand = async () => {
    if (!commandPreview || !window.confirm('Envoyer maintenant les rappels correspondant à la prévisualisation ? Cela peut envoyer des e-mails et déclencher le webhook WhatsApp configuré.')) return;
    setCommandBusy(true);
    try {
      const result = await runPassportReminderCommand('send', true);
      setCommandPreview('');
      toast({ title: 'Commande terminée', description: result.output || 'Les rappels ont été traités.' });
    } catch {
      toast({ title: 'Envoi refusé', description: 'La prévisualisation peut avoir expiré. Relancez-la et confirmez une nouvelle fois.', variant: 'destructive' });
    } finally {
      setCommandBusy(false);
    }
  };

  const renderField = (field: DatabaseField) => {
    if (!draft) return null;
    const fieldId = `database-field-${field.name}`;
    const value = draft[field.name];
    const setValue = (next: unknown) => setDraft((current) => current ? { ...current, [field.name]: next } : current);

    if (field.type.includes('File') || field.type.includes('Image')) {
      return <div key={field.name} className="space-y-2"><Label htmlFor={fieldId}>{field.label}{field.required && !draft.id ? ' *' : ''}</Label>{value ? <p className="break-all text-xs text-muted-foreground">Fichier actuel : {readable(value)}</p> : null}<Input id={fieldId} type="file" onChange={(event) => { const file = event.target.files?.[0]; if (file) setDraftFiles((current) => ({ ...current, [field.name]: file })); }} />{field.help_text && <p className="text-xs text-muted-foreground">{field.help_text}</p>}</div>;
    }

    if (field.type === 'BooleanField') {
      return <label key={field.name} htmlFor={fieldId} className="flex items-center gap-3 rounded-lg border p-3 text-sm"><input id={fieldId} type="checkbox" checked={Boolean(value)} onChange={(event) => setValue(event.target.checked)} className="h-4 w-4 accent-primary" />{field.label}</label>;
    }

    if (field.choices.length) {
      return <div key={field.name} className="space-y-2"><Label htmlFor={fieldId}>{field.label}{field.required && !draft.id ? ' *' : ''}</Label><select id={fieldId} value={value === null || value === undefined ? '' : String(value)} onChange={(event) => setValue(event.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">—</option>{field.choices.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}</select></div>;
    }

    if (field.type === 'TextField' || field.type === 'JSONField') {
      const text = value === null || value === undefined ? '' : typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value);
      return <div key={field.name} className="space-y-2 sm:col-span-2"><Label htmlFor={fieldId}>{field.label}{field.required && !draft.id ? ' *' : ''}</Label><Textarea id={fieldId} rows={field.type === 'JSONField' ? 5 : 3} value={text} onChange={(event) => setValue(event.target.value)} placeholder={field.type === 'JSONField' ? '{ }' : ''} />{field.help_text && <p className="text-xs text-muted-foreground">{field.help_text}</p>}</div>;
    }

    const inputType = field.type === 'DateField' ? 'date'
      : field.type === 'DateTimeField' ? 'datetime-local'
        : field.type === 'EmailField' ? 'email'
          : field.type === 'URLField' ? 'url'
            : ['IntegerField', 'AutoField', 'BigAutoField', 'PositiveIntegerField', 'PositiveSmallIntegerField', 'SmallIntegerField', 'FloatField', 'DecimalField', 'ForeignKey'].includes(field.type) ? 'number'
              : 'text';
    return <div key={field.name} className="space-y-2"><Label htmlFor={fieldId}>{field.label}{field.required && !draft.id ? ' *' : ''}</Label><Input id={fieldId} type={inputType} step={['FloatField', 'DecimalField'].includes(field.type) ? 'any' : undefined} maxLength={field.max_length ?? undefined} required={field.required && !draft.id} value={inputValue(field, value)} onChange={(event) => setValue(event.target.value)} />{field.help_text && <p className="text-xs text-muted-foreground">{field.help_text}</p>}</div>;
  };

  if (loadingSchema) return <Card className="p-10 text-center"><Activity className="mx-auto mb-3 h-8 w-8 animate-pulse text-primary" /><p className="text-sm text-muted-foreground">Lecture du schéma réel de la base de données…</p></Card>;
  if (!schema) return <Card className="p-8"><p>Le catalogue de la base de données n’a pas pu être chargé.</p><Button className="mt-4" onClick={() => void loadSchema()}><RefreshCw className="mr-2 h-4 w-4" />Réessayer</Button></Card>;

  const editableFields = selectedTable?.fields.filter((field) => field.editable && !field.primary_key && !field.sensitive) ?? [];
  const displayFields = selectedTable?.fields.filter((field) => !field.sensitive) ?? [];
  const writable = selectedTable?.operations.includes('create') ?? false;
  const currentPage = recordPage?.page ?? page;
  const lastPage = Math.max(1, Math.ceil((recordPage?.count ?? 0) / PAGE_SIZE));

  return (
    <section className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><div className="mb-2 flex items-center gap-2"><Database className="h-6 w-6 text-primary" /><Badge variant="outline">Schéma en direct</Badge></div><h2 className="text-2xl font-heading font-bold">Base de données et commandes</h2><p className="mt-1 max-w-3xl text-sm text-muted-foreground">Catalogue généré à partir des modèles et tables réellement installés dans Django. Les validations et règles métier restent appliquées côté serveur.</p></div>
        <Button variant="outline" onClick={() => { void loadSchema(); void loadRecords(); }}><RefreshCw className="mr-2 h-4 w-4" />Actualiser</Button>
      </header>

      <div className="grid gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
        <Card className="h-fit overflow-hidden border-border/60">
          <div className="border-b p-4"><div className="mb-3 flex items-center justify-between"><h3 className="font-semibold">Tables réelles</h3><Badge variant="secondary">{schema.tables.length}</Badge></div><div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input value={tableFilter} onChange={(event) => setTableFilter(event.target.value)} placeholder="Filtrer les tables…" className="pl-9" /></div></div>
          <div className="max-h-[560px] divide-y overflow-y-auto">{visibleTables.map((table) => <button key={table.table} type="button" onClick={() => selectTable(table)} className={`flex w-full items-start justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60 ${table.model_slug === selectedTableName ? 'bg-primary/5' : ''}`}><span className="min-w-0"><span className="block truncate text-sm font-medium">{table.table}</span><span className="mt-0.5 block truncate text-xs text-muted-foreground">{table.model ?? table.category}</span></span><span className="flex shrink-0 items-center gap-1"><Badge variant={table.category === 'application' ? 'default' : 'outline'} className="text-[10px]">{table.fields.length}</Badge></span></button>)}{visibleTables.length === 0 && <p className="p-5 text-sm text-muted-foreground">Aucune table correspondante.</p>}</div>
          <div className="border-t bg-muted/30 p-4 text-xs leading-5 text-muted-foreground"><ShieldCheck className="mr-1 inline h-4 w-4 text-emerald-600" />{schema.application_models} modèles applicatifs répertoriés. Les comptes, mots de passe, sessions et tables système ne donnent jamais accès à une console SQL.</div>
        </Card>

        <div className="space-y-5">
          {selectedTable ? <Card className="border-border/60 p-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div><div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-bold">{selectedTable.table}</h3><Badge variant="outline">{selectedTable.category}</Badge>{selectedTable.app && <Badge variant="secondary">{selectedTable.app}</Badge>}</div><p className="mt-1 text-sm text-muted-foreground">{selectedTable.model ?? 'Table interne'} · {selectedTable.fields.length} champ(s) · {selectedTable.operations.length ? selectedTable.operations.join(' · ') : 'Schéma seulement'}</p></div>{writable && <Button onClick={beginCreate}><FilePlus2 className="mr-2 h-4 w-4" />Nouveau</Button>}</div>
            <div className="mt-4 flex flex-wrap gap-2">{selectedTable.fields.map((field) => <span key={field.name} title={field.help_text} className="rounded-md border bg-background px-2 py-1 text-xs"><span className="font-medium">{field.name}</span><span className="ml-1 text-muted-foreground">{field.type}{field.relation ? ` → ${field.relation}` : ''}{field.sensitive ? ' · protégé' : ''}</span></span>)}</div>
            {selectedTable.operations.includes('use-existing-presidency-workflow') && <p className="mt-4 rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">Les lignes de cette table s’administrent par les workflows sécurisés existants (comptes, notifications ou cotisations), et ne sont pas modifiables en SQL libre.</p>}
            {!selectedTable.operations.includes('list') && !selectedTable.operations.includes('use-existing-presidency-workflow') && <p className="mt-4 rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">Cette table est inventoriée dans son schéma réel, mais ses lignes système ne sont pas exposées au navigateur.</p>}
          </Card> : <Card className="p-8 text-sm text-muted-foreground">Sélectionnez une table pour inspecter son schéma et les opérations autorisées.</Card>}

          {selectedTable?.operations.includes('list') && <Card className="overflow-hidden border-border/60">
            <div className="flex flex-col justify-between gap-3 border-b p-4 sm:flex-row sm:items-center"><div><h3 className="font-semibold">Enregistrements</h3><p className="text-xs text-muted-foreground">{recordPage ? `${recordPage.count} résultat(s)` : 'Chargement…'} · affichage paginé</p></div><div className="flex items-center gap-2"><div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input value={searchTerm} onChange={(event) => { setSearchTerm(event.target.value); setPage(1); }} placeholder="Rechercher…" className="w-56 pl-9" /></div><Button variant="outline" size="icon" aria-label="Actualiser les lignes" onClick={() => void loadRecords()}><RefreshCw className="h-4 w-4" /></Button></div></div>
            {loadingRecords ? <div className="p-8 text-center text-sm text-muted-foreground">Lecture des lignes autorisées…</div> : !recordPage?.results.length ? <div className="p-8 text-center text-sm text-muted-foreground">Aucun enregistrement trouvé.</div> : <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-muted/40 text-xs uppercase text-muted-foreground"><tr>{displayFields.map((field) => <th key={field.name} className="px-4 py-3">{field.label}</th>)}<th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y">{recordPage.results.map((record, index) => <tr key={String(record.id ?? index)} className="align-top"><>{displayFields.map((field) => <td key={field.name} className="max-w-[220px] truncate px-4 py-3" title={readable(record[field.name])}>{readable(record[field.name])}</td>)}</><td className="px-4 py-3"><div className="flex justify-end gap-2">{selectedTable.operations.includes('update') && <Button variant="outline" size="sm" onClick={() => beginEdit(record)}>Modifier</Button>}{selectedTable.model_slug === 'communications_message' && record.is_read === false && <Button variant="outline" size="sm" onClick={() => void markRead(record)}>Marquer lu</Button>}{selectedTable.operations.includes('delete') && <Button variant="destructive" size="sm" onClick={() => void removeRecord(record)}>Retirer</Button>}</div></td></tr>)}</tbody></table></div>}
            <div className="flex items-center justify-between border-t p-3"><span className="text-xs text-muted-foreground">Page {currentPage} / {lastPage}</span><div className="flex gap-2"><Button variant="outline" size="sm" disabled={currentPage <= 1 || loadingRecords} onClick={() => setPage((value) => Math.max(1, value - 1))}><ChevronLeft className="mr-1 h-4 w-4" />Précédent</Button><Button variant="outline" size="sm" disabled={currentPage >= lastPage || loadingRecords} onClick={() => setPage((value) => value + 1)}>Suivant<ChevronRight className="ml-1 h-4 w-4" /></Button></div></div>
          </Card>}
        </div>
      </div>

      {draft && selectedTable && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDraft(null); }}><Card role="dialog" aria-modal="true" aria-labelledby="database-editor-title" className="max-h-[90vh] w-full max-w-4xl overflow-y-auto p-6"><div className="mb-5 flex items-start justify-between gap-3"><div><h3 id="database-editor-title" className="text-xl font-bold">{draft.id ? 'Modifier' : 'Créer'} · {selectedTable.label}</h3><p className="text-sm text-muted-foreground">Enregistrement traité par le sérialiseur et les validations Django.</p></div><Button variant="outline" onClick={() => { setDraft(null); setDraftFiles({}); }}>Fermer</Button></div><form onSubmit={(event) => void saveDraft(event)}><div className="grid gap-4 sm:grid-cols-2">{editableFields.map(renderField)}</div><div className="mt-6 flex justify-end gap-3 border-t pt-4"><Button type="button" variant="outline" onClick={() => { setDraft(null); setDraftFiles({}); }}>Annuler</Button><Button type="submit" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</Button></div></form></Card></div>}

      <Card className="border-border/60 p-5">
        <div className="flex items-start gap-3"><TerminalSquare className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><div className="flex-1"><h3 className="font-semibold">Commande Django approuvée</h3><p className="mt-1 text-sm text-muted-foreground">Prévisualisez les rappels de passeport. L’envoi réel exige une confirmation explicite et une prévisualisation serveur de moins de cinq minutes.</p><div className="mt-4 flex flex-wrap gap-2"><Button variant="outline" disabled={commandBusy} onClick={() => void previewReminderCommand()}><Search className="mr-2 h-4 w-4" />Prévisualiser sans envoi</Button><Button variant="hero" disabled={!commandPreview || commandBusy} onClick={() => void sendReminderCommand()}><AlertTriangle className="mr-2 h-4 w-4" />Confirmer et envoyer</Button></div>{commandPreview && <pre className="mt-4 whitespace-pre-wrap rounded-lg bg-muted p-3 text-xs">{commandPreview}</pre>}</div></div>
      </Card>
    </section>
  );
};

export default DatabaseExplorer;
