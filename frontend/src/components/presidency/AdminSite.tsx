import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, ArrowDown, ArrowUp, Calendar, Check, ChevronLeft, ChevronRight, Clock, Database, Edit2, Eye,
  FileText, History, KeyRound, Loader2, Minus, Plus, Search, Trash2, X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import {
  AdminCell, AdminChangeList, AdminDeletionSummary, AdminFieldSchema, AdminForm, AdminFormErrors, AdminIndex,
  AdminInlineRowPayload, AdminLogEntry, AdminMessage, changeAdminUserPassword, deleteAdminObject, fetchAdminChangeList,
  fetchAdminDeleteSummary, fetchAdminForm, fetchAdminHistory, fetchAdminIndex, runAdminAction, saveAdminForm,
  saveAdminListEditable,
} from '@/api/adminSite';

/*
 * React version of the Django admin (/admin/). Every screen is driven by the registered ModelAdmin
 * through /api/admin-site/: same apps, tables, columns, filters, search, sorting, date hierarchy,
 * list_editable, actions, fieldsets, inlines, permissions and history. Only the design differs.
 */

type View =
  | { type: 'index' }
  | { type: 'changelist'; app: string; model: string; qs: string }
  | { type: 'form'; app: string; model: string; pk: string | null; nonce?: number }
  | { type: 'delete'; app: string; model: string; pk: string }
  | { type: 'history'; app: string; model: string; pk: string }
  | { type: 'password'; pk: string; repr?: string };

type Nav = (view: View) => void;

const errorText = (error: unknown): string => {
  const data = (error as { response?: { data?: unknown; status?: number } })?.response?.data;
  const status = (error as { response?: { status?: number } })?.response?.status;
  if (status === 403) return "Vous n'avez pas la permission d'effectuer cette action.";
  if (status === 404) return 'Élément introuvable. Il a peut-être été supprimé.';
  if (data && typeof data === 'object') {
    const detail = (data as Record<string, unknown>).detail;
    if (typeof detail === 'string') return detail;
    const first = Object.values(data as Record<string, unknown>)[0];
    if (typeof first === 'string') return first;
    if (Array.isArray(first) && typeof first[0] === 'string') return first[0];
  }
  return 'Une erreur est survenue. Veuillez réessayer.';
};

const useMessages = () => {
  const { toast } = useToast();
  return useCallback((messages: AdminMessage[] | undefined) => {
    (messages || []).forEach((m) => toast({
      title: m.level === 'error' ? 'Erreur' : m.level === 'warning' ? 'Attention' : 'Succès',
      description: m.message,
      variant: m.level === 'error' ? 'destructive' : undefined,
    }));
  }, [toast]);
};

const Spinner = ({ label = 'Chargement…' }: { label?: string }) => (
  <div className="flex items-center justify-center gap-3 py-16 text-sm text-muted-foreground">
    <Loader2 className="h-5 w-5 animate-spin text-congo-blue" /> {label}
  </div>
);

const Panel = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <div className={cn('overflow-hidden rounded-2xl border border-border/60 bg-card shadow-[var(--shadow-card)]', className)}>{children}</div>
);

const PanelHeader = ({ title, children }: { title: React.ReactNode; children?: React.ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 bg-hero px-5 py-3 text-white">
    <h3 className="font-heading text-sm font-semibold uppercase tracking-[0.12em]">{title}</h3>
    {children}
  </div>
);

const selectClass = 'h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring';

const BoolIcon = ({ value }: { value: boolean | null }) => {
  if (value === null || value === undefined) return <Minus className="h-4 w-4 text-muted-foreground" aria-label="Inconnu" />;
  return value
    ? <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600" aria-label="Oui"><Check className="h-3.5 w-3.5" /></span>
    : <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-congo-red/15 text-congo-red" aria-label="Non"><X className="h-3.5 w-3.5" /></span>;
};

const CellView = ({ cell }: { cell: AdminCell | string | undefined }) => {
  if (cell === undefined) return <span className="text-muted-foreground">-</span>;
  if (typeof cell === 'string') return <span>{cell}</span>;
  if (cell.type === 'bool') return <BoolIcon value={cell.value} />;
  if (cell.type === 'file') {
    if (!cell.value) return <span className="text-muted-foreground">-</span>;
    return cell.value.url
      ? <a href={cell.value.url} target="_blank" rel="noreferrer" className="break-all text-congo-blue underline-offset-2 hover:underline">{cell.value.name}</a>
      : <span className="break-all">{cell.value.name}</span>;
  }
  return <span className="whitespace-pre-line break-words">{cell.value}</span>;
};

const Breadcrumbs = ({ items }: { items: { label: string; onClick?: () => void }[] }) => (
  <nav className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground" aria-label="Fil d'Ariane">
    {items.map((item, index) => (
      <React.Fragment key={`${item.label}-${index}`}>
        {index > 0 && <ChevronRight className="h-3 w-3" />}
        {item.onClick ? <button type="button" onClick={item.onClick} className="font-medium text-congo-blue hover:underline">{item.label}</button> : <span className="font-medium text-foreground">{item.label}</span>}
      </React.Fragment>
    ))}
  </nav>
);

const actionLabel = (entry: AdminLogEntry) => ({ addition: 'Ajout', change: 'Modification', deletion: 'Suppression' }[entry.action]);

// ── field widget (used by change form, inlines and list_editable) ──────────

interface WidgetProps {
  field: AdminFieldSchema;
  value: unknown;
  onChange: (value: unknown) => void;
  file?: File | null;
  onFile?: (file: File | null) => void;
  cleared?: boolean;
  onClear?: (cleared: boolean) => void;
  compact?: boolean;
  disabled?: boolean;
  idPrefix?: string;
}

const MultiSelect = ({ field, value, onChange, disabled }: { field: AdminFieldSchema; value: string[]; onChange: (v: string[]) => void; disabled?: boolean }) => {
  const [filter, setFilter] = useState('');
  const choices = (field.choices || []).filter((c) => c.value !== '');
  const visible = choices.filter((c) => c.label.toLowerCase().includes(filter.toLowerCase()));
  const selected = new Set(value);
  return (
    <div className="rounded-xl border border-border/70">
      <div className="flex items-center gap-2 border-b border-border/60 bg-muted/40 px-3 py-2">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filtrer" className="w-full bg-transparent text-sm outline-none" />
        <Badge variant="outline" className="shrink-0">{selected.size} choisi(s)</Badge>
      </div>
      <div className="max-h-56 overflow-y-auto p-2">
        {visible.length === 0 && <p className="px-2 py-3 text-xs text-muted-foreground">Aucun choix.</p>}
        {visible.map((choice) => (
          <label key={choice.value} className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted/60">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[hsl(var(--congo-blue))]" disabled={disabled} checked={selected.has(choice.value)}
              onChange={(e) => onChange(e.target.checked ? [...value, choice.value] : value.filter((v) => v !== choice.value))} />
            <span>{choice.label}</span>
          </label>
        ))}
      </div>
      <div className="flex justify-end gap-2 border-t border-border/60 px-3 py-2">
        <button type="button" disabled={disabled} className="text-xs font-medium text-congo-blue hover:underline" onClick={() => onChange(Array.from(new Set([...value, ...visible.map((c) => c.value)])))}>Tout choisir</button>
        <button type="button" disabled={disabled} className="text-xs font-medium text-congo-red hover:underline" onClick={() => onChange([])}>Tout enlever</button>
      </div>
    </div>
  );
};

const FieldWidget = ({ field, value, onChange, file, onFile, cleared, onClear, compact, disabled, idPrefix = 'f' }: WidgetProps) => {
  const id = `${idPrefix}-${field.name}`;
  const isDisabled = disabled || field.disabled;
  const str = value === null || value === undefined ? '' : String(value);
  switch (field.kind) {
    case 'readonly':
    case 'password_hash':
      return <div className="min-h-10 rounded-md bg-muted/40 px-3 py-2 text-sm"><CellView cell={(field.display as AdminCell) ?? (str || '-')} /></div>;
    case 'hidden':
      return null;
    case 'checkbox':
      return (
        <label htmlFor={id} className={cn('inline-flex items-center gap-2', compact ? '' : 'h-10')}>
          <input id={id} type="checkbox" className="h-4 w-4 accent-[hsl(var(--congo-blue))]" checked={Boolean(value)} disabled={isDisabled} onChange={(e) => onChange(e.target.checked)} />
          {!compact && <span className="text-sm">{field.label}</span>}
        </label>
      );
    case 'select':
      return (
        <select id={id} className={selectClass} value={str} disabled={isDisabled} onChange={(e) => onChange(e.target.value)}>
          {(field.choices || []).map((c) => <option key={`${c.value}-${c.label}`} value={c.value}>{c.label}</option>)}
        </select>
      );
    case 'multiselect':
      return <MultiSelect field={field} value={Array.isArray(value) ? (value as string[]) : []} onChange={onChange} disabled={isDisabled} />;
    case 'textarea':
    case 'json':
      return <Textarea id={id} rows={compact ? 2 : field.kind === 'json' ? 6 : 5} className={field.kind === 'json' ? 'font-mono text-xs' : ''} value={str} disabled={isDisabled} onChange={(e) => onChange(e.target.value)} />;
    case 'file':
    case 'image': {
      const current = value as { name: string; url: string | null } | null;
      return (
        <div className="space-y-2">
          {current && (
            <div className="flex flex-wrap items-center gap-3 rounded-lg bg-muted/40 px-3 py-2 text-xs">
              {field.kind === 'image' && current.url && !compact && <img src={current.url} alt="" className="h-14 w-14 rounded-md object-cover" />}
              <span className="text-muted-foreground">Actuellement :</span>
              {current.url ? <a href={current.url} target="_blank" rel="noreferrer" className="break-all font-medium text-congo-blue hover:underline">{current.name}</a> : <span className="break-all">{current.name}</span>}
              {!field.required && onClear && (
                <label className="inline-flex items-center gap-1.5 text-congo-red">
                  <input type="checkbox" className="h-3.5 w-3.5" checked={Boolean(cleared)} disabled={isDisabled} onChange={(e) => onClear(e.target.checked)} /> Effacer
                </label>
              )}
            </div>
          )}
          <input id={id} type="file" disabled={isDisabled} accept={field.kind === 'image' ? 'image/*' : undefined}
            className="block w-full text-xs file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-primary-foreground"
            onChange={(e) => onFile?.(e.target.files?.[0] || null)} />
          {file && <p className="text-xs text-emerald-600">Nouveau fichier : {file.name}</p>}
        </div>
      );
    }
    default: {
      const typeMap: Record<string, string> = { email: 'email', url: 'url', number: 'number', password: 'password', date: 'date', time: 'time', datetime: 'datetime-local' };
      return (
        <Input id={id} type={typeMap[field.kind] || 'text'} step={field.kind === 'number' ? 'any' : field.kind === 'time' ? 1 : undefined}
          maxLength={field.max_length || undefined} value={str} disabled={isDisabled} onChange={(e) => onChange(e.target.value)} className={compact ? 'h-9 min-w-[7rem]' : ''} />
      );
    }
  }
};

const FieldErrors = ({ errors }: { errors?: string[] }) => (errors && errors.length ? (
  <ul className="mt-1 space-y-0.5">{errors.map((e) => <li key={e} className="text-xs font-medium text-congo-red">{e}</li>)}</ul>
) : null);

// ── index ───────────────────────────────────────────────────────────────────

const IndexScreen = ({ nav }: { nav: Nav }) => {
  const [data, setData] = useState<AdminIndex | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { fetchAdminIndex().then(setData).catch((e) => setError(errorText(e))); }, []);
  if (error) return <Panel className="p-8 text-center text-sm text-congo-red">{error}</Panel>;
  if (!data) return <Spinner />;
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-5">
        {data.app_list.length === 0 && <Panel className="p-8 text-center text-sm text-muted-foreground">Vous n'avez la permission de voir aucune table.</Panel>}
        {data.app_list.map((app) => (
          <Panel key={app.app_label}>
            <PanelHeader title={app.name} />
            <table className="w-full text-sm">
              <tbody className="divide-y divide-border/60">
                {app.models.map((m) => (
                  <tr key={m.model_name} className="transition-colors hover:bg-muted/40">
                    <td className="px-5 py-3">
                      <button type="button" className="text-left font-semibold text-primary hover:text-congo-blue" onClick={() => nav({ type: 'changelist', app: app.app_label, model: m.model_name, qs: '' })}>{m.name}</button>
                    </td>
                    <td className="w-px whitespace-nowrap px-2 py-3 text-right">
                      {m.perms.add && <Button size="sm" variant="ghost" className="h-8 gap-1 text-emerald-700" onClick={() => nav({ type: 'form', app: app.app_label, model: m.model_name, pk: null })}><Plus className="h-3.5 w-3.5" /> Ajouter</Button>}
                    </td>
                    <td className="w-px whitespace-nowrap py-3 pr-4 text-right">
                      <Button size="sm" variant="ghost" className="h-8 gap-1 text-congo-blue" onClick={() => nav({ type: 'changelist', app: app.app_label, model: m.model_name, qs: '' })}>
                        {m.perms.change ? <><Edit2 className="h-3.5 w-3.5" /> Modifier</> : <><Eye className="h-3.5 w-3.5" /> Voir</>}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        ))}
      </div>
      <Panel className="h-fit">
        <PanelHeader title="Actions récentes" />
        <div className="p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Mes actions</p>
          {data.recent_actions.length === 0 ? <p className="text-sm text-muted-foreground">Aucune disponible</p> : (
            <ul className="space-y-3">
              {data.recent_actions.map((entry) => (
                <li key={entry.id} className="flex gap-3 text-sm">
                  <span className={cn('mt-1 h-2 w-2 shrink-0 rounded-full', entry.action === 'addition' ? 'bg-emerald-500' : entry.action === 'deletion' ? 'bg-congo-red' : 'bg-congo-yellow')} />
                  <div className="min-w-0">
                    {entry.is_deletion || !entry.app_label || !entry.object_id ? <span className="break-words">{entry.object_repr}</span> : (
                      <button type="button" className="break-words text-left font-medium text-congo-blue hover:underline" onClick={() => nav({ type: 'form', app: entry.app_label!, model: entry.model_name!, pk: entry.object_id })}>{entry.object_repr}</button>
                    )}
                    <p className="text-xs text-muted-foreground">{entry.content_type} · {actionLabel(entry)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Panel>
    </div>
  );
};

// ── deletion summary (shared by action + delete view) ──────────────────────

const NestedList = ({ items }: { items: unknown[] }) => (
  <ul className="ml-4 list-disc space-y-1 text-sm marker:text-congo-red">
    {items.map((item, index) => Array.isArray(item)
      ? <li key={index} className="list-none"><NestedList items={item} /></li>
      : <li key={index} className="break-words">{String(item)}</li>)}
  </ul>
);

const DeletionDetails = ({ summary }: { summary: AdminDeletionSummary }) => (
  <div className="space-y-4">
    {summary.perms_lacking.length > 0 && (
      <div className="rounded-xl border border-congo-red/30 bg-congo-red/5 p-4 text-sm">
        <p className="font-semibold text-congo-red">Votre compte n'a pas la permission de supprimer les types d'objets suivants :</p>
        <ul className="mt-2 list-disc pl-5">{summary.perms_lacking.map((p) => <li key={p}>{p}</li>)}</ul>
      </div>
    )}
    {summary.protected.length > 0 && (
      <div className="rounded-xl border border-congo-red/30 bg-congo-red/5 p-4 text-sm">
        <p className="font-semibold text-congo-red">La suppression nécessiterait la suppression des objets protégés suivants :</p>
        <NestedList items={summary.protected} />
      </div>
    )}
    {summary.model_count.length > 0 && (
      <div>
        <p className="mb-2 text-sm font-semibold">Résumé</p>
        <ul className="flex flex-wrap gap-2">{summary.model_count.map((m) => <li key={m.name}><Badge variant="outline">{m.name} : {m.count}</Badge></li>)}</ul>
      </div>
    )}
    <div>
      <p className="mb-2 text-sm font-semibold">Objets</p>
      <div className="max-h-72 overflow-y-auto rounded-xl bg-muted/30 p-3"><NestedList items={summary.deleted_objects} /></div>
    </div>
  </div>
);

// ── changelist ──────────────────────────────────────────────────────────────

const qsParams = (qs: string) => new URLSearchParams(qs.replace(/^\?/, ''));

const ChangeListScreen = ({ app, model, qs, nav, appName }: { app: string; model: string; qs: string; nav: Nav; appName: string }) => {
  const showMessages = useMessages();
  const { toast } = useToast();
  const [data, setData] = useState<AdminChangeList | null>(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(qsParams(qs).get('q') || '');
  const [selected, setSelected] = useState<string[]>([]);
  const [selectAcross, setSelectAcross] = useState(false);
  const [action, setAction] = useState('');
  const [edits, setEdits] = useState<Record<string, Record<string, unknown>>>({});
  const [editErrors, setEditErrors] = useState<Record<string, Record<string, string[]>>>({});
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<(AdminDeletionSummary & { count?: number }) | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const load = useCallback(() => {
    setError('');
    fetchAdminChangeList(app, model, qs)
      .then((res) => { setData(res); setSelected([]); setSelectAcross(false); setEdits({}); setEditErrors({}); })
      .catch((e) => setError(errorText(e)));
  }, [app, model, qs]);

  useEffect(() => { setData(null); setSearch(qsParams(qs).get('q') || ''); load(); }, [load, qs]);

  const go = (next: string) => nav({ type: 'changelist', app, model, qs: next.replace(/^\?/, '') });

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = qsParams(qs);
    params.delete('p');
    if (search.trim()) params.set('q', search.trim()); else params.delete('q');
    go(params.toString());
  };

  const goPage = (page: number | 'all') => {
    const params = qsParams(qs);
    if (page === 'all') { params.set('all', ''); params.delete('p'); } else { params.delete('all'); params.set('p', String(page)); }
    go(params.toString());
  };

  const execAction = async (confirm = false) => {
    if (!data || !action) {
      toast({ title: 'Aucune action choisie', description: 'Choisissez une action dans la liste.', variant: 'destructive' });
      return;
    }
    if (!selectAcross && selected.length === 0) {
      toast({ title: 'Aucun élément sélectionné', description: 'Des éléments doivent être sélectionnés afin d’appliquer les actions sur ceux-ci. Aucun élément n’a été modifié.', variant: 'destructive' });
      return;
    }
    setBusy(true);
    try {
      const res = await runAdminAction(app, model, { action, selected, select_across: selectAcross, confirm }, qs);
      if (res.confirmation_required) {
        setConfirmDelete(res as AdminDeletionSummary & { count?: number });
      } else {
        setConfirmDelete(null);
        showMessages(res.messages);
        load();
      }
    } catch (e) {
      toast({ title: 'Erreur', description: errorText(e), variant: 'destructive' });
    } finally { setBusy(false); }
  };

  const saveEdits = async () => {
    if (!data) return;
    const rows = Object.fromEntries(Object.entries(edits).filter(([, v]) => Object.keys(v).length));
    if (!Object.keys(rows).length) { toast({ title: 'Aucune modification', description: 'Aucun champ n’a été modifié.' }); return; }
    setBusy(true);
    try {
      const res = await saveAdminListEditable(app, model, rows, qs);
      showMessages(res.messages);
      load();
    } catch (e) {
      const errs = (e as { response?: { data?: { errors?: Record<string, Record<string, string[]>> } } }).response?.data?.errors;
      if (errs) { setEditErrors(errs); toast({ title: 'Erreur', description: 'Veuillez corriger les erreurs ci-dessous.', variant: 'destructive' }); }
      else toast({ title: 'Erreur', description: errorText(e), variant: 'destructive' });
    } finally { setBusy(false); }
  };

  if (error) return <Panel className="p-8 text-center text-sm text-congo-red">{error}</Panel>;
  if (!data) return <Spinner />;

  const editableNames = new Set(data.list_editable.map((f) => f.name));
  const editableByName = Object.fromEntries(data.list_editable.map((f) => [f.name, f]));
  const allOnPage = data.rows.length > 0 && selected.length === data.rows.length;
  const hasActions = data.actions.length > 0;
  const hasEditable = data.list_editable.length > 0;
  const page = data.page;
  const showAll = qsParams(qs).has('all');

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <Breadcrumbs items={[{ label: 'Accueil', onClick: () => nav({ type: 'index' }) }, { label: appName }, { label: data.verbose_name_plural }]} />
          <h2 className="font-heading text-2xl font-bold text-primary">Sélectionnez l’objet {data.verbose_name.toLowerCase()} à {data.perms.change ? 'changer' : 'afficher'}</h2>
        </div>
        {data.perms.add && <Button variant="hero" className="gap-2 self-start" onClick={() => nav({ type: 'form', app, model, pk: null })}><Plus className="h-4 w-4" /> Ajouter {data.verbose_name.toLowerCase()}</Button>}
      </div>

      {data.date_hierarchy && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-hero px-4 py-3 text-sm text-white">
          <Calendar className="h-4 w-4 text-congo-yellow" />
          {data.date_hierarchy.back && <button type="button" className="inline-flex items-center gap-1 font-semibold hover:text-congo-yellow" onClick={() => go(data.date_hierarchy!.back!.link)}><ChevronLeft className="h-4 w-4" />{data.date_hierarchy.back.title}</button>}
          {data.date_hierarchy.choices.map((c) => <button key={c.link} type="button" className="rounded-full bg-white/10 px-3 py-1 hover:bg-white/20" onClick={() => go(c.link)}>{c.title}</button>)}
        </div>
      )}

      <div className={cn('grid gap-5', data.filters.length > 0 && 'lg:grid-cols-[minmax(0,1fr)_240px]')}>
        <div className="min-w-0 space-y-4">
          {(data.search_enabled || data.filters.length > 0) && (
            <div className="flex flex-col gap-2 sm:flex-row">
              {data.search_enabled && (
                <form onSubmit={submitSearch} className="flex flex-1 gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher" className="pl-9" />
                  </div>
                  <Button type="submit" variant="default">Rechercher</Button>
                </form>
              )}
              {data.filters.length > 0 && <Button type="button" variant="outline" className="lg:hidden" onClick={() => setShowFilters((v) => !v)}>Filtres</Button>}
            </div>
          )}
          {data.search_help_text && <p className="text-xs text-muted-foreground">{data.search_help_text}</p>}
          {data.query && (
            <p className="text-sm text-muted-foreground">
              {data.result_count} résultat{data.result_count > 1 ? 's' : ''} ({data.full_result_count ?? '?'} au total){' '}
              <button type="button" className="font-medium text-congo-blue hover:underline" onClick={() => { const p = qsParams(qs); p.delete('q'); p.delete('p'); go(p.toString()); }}>Afficher tout</button>
            </p>
          )}

          {hasActions && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/60 bg-card px-3 py-2">
              <span className="text-sm font-medium">Action :</span>
              <select className={cn(selectClass, 'h-9 w-auto min-w-[14rem]')} value={action} onChange={(e) => setAction(e.target.value)}>
                <option value="">---------</option>
                {data.actions.map((a) => <option key={a.name} value={a.name}>{a.label}</option>)}
              </select>
              <Button size="sm" variant="default" disabled={busy} onClick={() => execAction(false)}>Envoyer</Button>
              {data.actions_selection_counter && (
                <span className="text-xs text-muted-foreground">
                  {selectAcross ? `${data.result_count} sur ${data.result_count} sélectionné(s)` : `${selected.length} sur ${data.rows.length} sélectionné(s)`}
                </span>
              )}
              {allOnPage && !selectAcross && data.result_count > data.rows.length && (
                <button type="button" className="text-xs font-semibold text-congo-blue hover:underline" onClick={() => setSelectAcross(true)}>Sélectionner tous les {data.result_count} objets</button>
              )}
              {selectAcross && <button type="button" className="text-xs font-semibold text-congo-red hover:underline" onClick={() => { setSelectAcross(false); setSelected([]); }}>Effacer la sélection</button>}
            </div>
          )}

          <Panel>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="bg-hero text-left text-xs uppercase tracking-wide text-white">
                  <tr>
                    {hasActions && (
                      <th className="w-10 px-3 py-3">
                        <input type="checkbox" aria-label="Tout sélectionner" className="h-4 w-4 accent-[hsl(var(--congo-yellow))]" checked={allOnPage}
                          onChange={(e) => { setSelected(e.target.checked ? data.rows.map((r) => r.pk) : []); if (!e.target.checked) setSelectAcross(false); }} />
                      </th>
                    )}
                    {data.columns.map((col) => (
                      <th key={col.name} className="whitespace-nowrap px-3 py-3 font-semibold">
                        {col.sortable && col.url_primary ? (
                          <span className="inline-flex items-center gap-1">
                            <button type="button" className="inline-flex items-center gap-1 hover:text-congo-yellow" onClick={() => go(col.url_primary!)}>
                              {col.label}
                              {col.sorted && (col.ascending ? <ArrowUp className="h-3.5 w-3.5 text-congo-yellow" /> : <ArrowDown className="h-3.5 w-3.5 text-congo-yellow" />)}
                            </button>
                            {col.sorted && col.sort_priority > 0 && <span className="text-[10px] text-white/70">{col.sort_priority}</span>}
                            {col.sorted && col.url_remove && <button type="button" title="Retirer du tri" className="text-white/70 hover:text-congo-red" onClick={() => go(col.url_remove!)}><X className="h-3 w-3" /></button>}
                          </span>
                        ) : col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {data.rows.length === 0 && <tr><td colSpan={data.columns.length + 1} className="px-4 py-10 text-center text-muted-foreground">0 {data.verbose_name_plural.toLowerCase()}</td></tr>}
                  {data.rows.map((row) => {
                    const isSelected = selectAcross || selected.includes(row.pk);
                    const rowErrors = editErrors[row.pk] || {};
                    return (
                      <tr key={row.pk} className={cn('align-top transition-colors hover:bg-muted/40', isSelected && 'bg-congo-yellow/10')}>
                        {hasActions && (
                          <td className="px-3 py-3">
                            <input type="checkbox" aria-label={`Sélectionner ${row.repr}`} className="h-4 w-4 accent-[hsl(var(--congo-blue))]" checked={isSelected}
                              onChange={(e) => { setSelectAcross(false); setSelected((cur) => e.target.checked ? [...cur, row.pk] : cur.filter((pk) => pk !== row.pk)); }} />
                          </td>
                        )}
                        {data.columns.map((col) => (
                          <td key={col.name} className="px-3 py-3">
                            {editableNames.has(col.name) && data.perms.change ? (
                              <div>
                                <FieldWidget compact idPrefix={`le-${row.pk}`} field={editableByName[col.name]}
                                  value={edits[row.pk]?.[col.name] ?? row.editable[col.name]}
                                  onChange={(v) => setEdits((cur) => ({ ...cur, [row.pk]: { ...(cur[row.pk] || {}), [col.name]: v } }))} />
                                <FieldErrors errors={rowErrors[col.name]} />
                              </div>
                            ) : col.is_link ? (
                              <button type="button" className="text-left font-semibold text-congo-blue hover:underline" onClick={() => nav({ type: 'form', app, model, pk: row.pk })}>
                                <CellView cell={row.cells[col.name]} />
                              </button>
                            ) : <CellView cell={row.cells[col.name]} />}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 px-4 py-3 text-sm">
              <div className="flex flex-wrap items-center gap-1">
                {data.num_pages > 1 && !showAll && Array.from({ length: data.num_pages }, (_, i) => i + 1)
                  .filter((n) => n === 1 || n === data.num_pages || Math.abs(n - page) <= 2)
                  .map((n, idx, arr) => (
                    <React.Fragment key={n}>
                      {idx > 0 && n - arr[idx - 1] > 1 && <span className="px-1 text-muted-foreground">…</span>}
                      <button type="button" onClick={() => goPage(n)} className={cn('h-8 min-w-8 rounded-md px-2 text-sm', n === page ? 'bg-primary font-semibold text-primary-foreground' : 'hover:bg-muted')}>{n}</button>
                    </React.Fragment>
                  ))}
                <span className="ml-2 text-muted-foreground">{data.result_count} {data.result_count > 1 ? data.verbose_name_plural.toLowerCase() : data.verbose_name.toLowerCase()}</span>
                {data.show_all_allowed && data.num_pages > 1 && !showAll && <button type="button" className="ml-2 font-medium text-congo-blue hover:underline" onClick={() => goPage('all')}>Tout afficher</button>}
              </div>
              {hasEditable && data.perms.change && data.rows.length > 0 && <Button variant="hero" size="sm" disabled={busy} onClick={saveEdits}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Enregistrer'}</Button>}
            </div>
          </Panel>
        </div>

        {data.filters.length > 0 && (
          <aside className={cn('space-y-4', !showFilters && 'hidden lg:block')}>
            <Panel>
              <PanelHeader title="Filtre" />
              <div className="space-y-4 p-4">
                {data.clear_filters_query !== null && (
                  <button type="button" className="inline-flex items-center gap-1 text-xs font-semibold text-congo-red hover:underline" onClick={() => go(data.clear_filters_query || '')}><X className="h-3 w-3" /> Effacer tous les filtres</button>
                )}
                {data.filters.map((f) => (
                  <div key={f.title}>
                    <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Par {f.title}</p>
                    <ul className="space-y-0.5">
                      {f.choices.map((c) => (
                        <li key={c.query_string + c.display}>
                          <button type="button" onClick={() => go(c.query_string)} className={cn('w-full rounded-md px-2 py-1 text-left text-sm transition-colors', c.selected ? 'bg-primary font-semibold text-primary-foreground' : 'hover:bg-muted')}>{c.display}</button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </Panel>
          </aside>
        )}
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-card shadow-2xl">
            <div className="congo-stripe" />
            <div className="space-y-4 p-6">
              <h3 className="flex items-center gap-2 font-heading text-xl font-bold text-primary"><AlertTriangle className="h-5 w-5 text-congo-red" /> Êtes-vous sûr ?</h3>
              {confirmDelete.perms_lacking.length || confirmDelete.protected.length ? (
                <p className="text-sm">La suppression des {data.verbose_name_plural.toLowerCase()} sélectionné(e)s entraînerait la suppression d’objets liés, mais votre compte n’a pas la permission de les supprimer ou ils sont protégés.</p>
              ) : (
                <p className="text-sm">Voulez-vous vraiment supprimer les {confirmDelete.count} objet(s) {data.verbose_name_plural.toLowerCase()} sélectionné(s) ? Tous les objets suivants et leurs éléments liés seront supprimés :</p>
              )}
              <DeletionDetails summary={confirmDelete} />
              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setConfirmDelete(null)}>Non, revenir en arrière</Button>
                {!confirmDelete.perms_lacking.length && !confirmDelete.protected.length && (
                  <Button className="bg-congo-red text-white hover:bg-congo-red/90" disabled={busy} onClick={() => execAction(true)}>Oui, je suis sûr</Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ── change / add form ───────────────────────────────────────────────────────

interface InlineRowState { key: string; pk?: string; values: Record<string, unknown>; delete: boolean; clear: string[]; files: Record<string, File | null> }

let rowKeySeed = 0;
const newKey = () => `new-${++rowKeySeed}`;

const ChangeFormScreen = ({ app, model, pk, nav, appName }: { app: string; model: string; pk: string | null; nav: Nav; appName: string }) => {
  const showMessages = useMessages();
  const { toast } = useToast();
  const [form, setForm] = useState<AdminForm | null>(null);
  const [error, setError] = useState('');
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [clear, setClear] = useState<string[]>([]);
  const [inlines, setInlines] = useState<Record<string, InlineRowState[]>>({});
  const [errors, setErrors] = useState<AdminFormErrors | null>(null);
  const [saving, setSaving] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<number, boolean>>({});

  useEffect(() => {
    let alive = true;
    setForm(null); setError(''); setErrors(null); setFiles({}); setClear([]);
    fetchAdminForm(app, model, pk).then((res) => {
      if (!alive) return;
      setForm(res);
      const initial: Record<string, unknown> = {};
      res.fieldsets.forEach((fs) => fs.rows.forEach((row) => row.forEach((f) => { if (f.kind !== 'readonly') initial[f.name] = f.value; })));
      setValues(initial);
      const inl: Record<string, InlineRowState[]> = {};
      res.inlines.forEach((inline) => {
        const existing = inline.rows.map((r) => ({ key: `pk-${r.pk}`, pk: r.pk, values: { ...r.values }, delete: false, clear: [], files: {} }));
        const extras = Array.from({ length: Math.max(0, inline.extra) }, () => ({ key: newKey(), values: { ...inline.defaults }, delete: false, clear: [], files: {} }));
        inl[inline.prefix] = [...existing, ...extras];
      });
      setInlines(inl);
      setCollapsed(Object.fromEntries(res.fieldsets.map((fs, i) => [i, fs.classes.includes('collapse')])));
    }).catch((e) => alive && setError(errorText(e)));
    return () => { alive = false; };
  }, [app, model, pk]);

  const readOnly = Boolean(form && form.pk && !form.perms.change);

  const save = async (then: 'list' | 'add' | 'continue') => {
    if (!form) return;
    setSaving(true); setErrors(null);
    const fileMap: Record<string, File> = {};
    Object.entries(files).forEach(([name, file]) => { if (file) fileMap[name] = file; });
    const inlinePayload: Record<string, AdminInlineRowPayload[]> = {};
    form.inlines.forEach((inline) => {
      const rows = inlines[inline.prefix] || [];
      const ordered = [...rows.filter((r) => r.pk), ...rows.filter((r) => !r.pk)];
      inlinePayload[inline.prefix] = ordered.map((row, index) => {
        Object.entries(row.files).forEach(([name, file]) => { if (file) fileMap[`${inline.prefix}-${index}-${name}`] = file; });
        const vals: Record<string, unknown> = {};
        inline.columns.forEach((c) => { if (c.kind !== 'readonly' && !['file', 'image'].includes(c.kind)) vals[c.name] = row.values[c.name]; });
        return { pk: row.pk, values: vals, delete: row.delete, clear: row.clear };
      });
    });
    try {
      const res = await saveAdminForm(app, model, form.pk, { fields: values, clear, inlines: inlinePayload }, fileMap);
      showMessages(res.messages);
      if (form.is_user_model && !form.pk) nav({ type: 'form', app, model, pk: res.pk });
      else if (then === 'list') nav({ type: 'changelist', app, model, qs: '' });
      else if (then === 'add') nav({ type: 'form', app, model, pk: null, nonce: Date.now() });
      else nav({ type: 'form', app, model, pk: res.pk, nonce: Date.now() });
    } catch (e) {
      const errs = (e as { response?: { data?: { errors?: AdminFormErrors } } }).response?.data?.errors;
      if (errs) {
        setErrors({ fields: errs.fields || {}, inlines: errs.inlines || {} });
        toast({ title: 'Erreur', description: 'Veuillez corriger les erreurs ci-dessous.', variant: 'destructive' });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else toast({ title: 'Erreur', description: errorText(e), variant: 'destructive' });
    } finally { setSaving(false); }
  };

  if (error) return <Panel className="p-8 text-center text-sm text-congo-red">{error}</Panel>;
  if (!form) return <Spinner />;

  const title = form.pk ? (readOnly ? `Afficher ${form.verbose_name.toLowerCase()}` : `Modification de ${form.verbose_name.toLowerCase()}`) : `Ajout de ${form.verbose_name.toLowerCase()}`;
  const nonFieldErrors = errors?.fields?.__all__;
  const errorCount = errors ? Object.keys(errors.fields).length + Object.keys(errors.inlines).length : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <Breadcrumbs items={[
            { label: 'Accueil', onClick: () => nav({ type: 'index' }) },
            { label: appName },
            { label: form.verbose_name_plural, onClick: () => nav({ type: 'changelist', app, model, qs: '' }) },
            { label: form.pk ? (form.repr || form.pk) : `Ajouter ${form.verbose_name.toLowerCase()}` },
          ]} />
          <h2 className="font-heading text-2xl font-bold text-primary">{title}</h2>
          {form.repr && <p className="text-sm text-muted-foreground">{form.repr}</p>}
        </div>
        {form.pk && (
          <Button variant="outline" size="sm" className="gap-2 self-start" onClick={() => nav({ type: 'history', app, model, pk: form.pk! })}><History className="h-4 w-4" /> Historique</Button>
        )}
      </div>

      {errorCount > 0 && (
        <div className="rounded-xl border border-congo-red/30 bg-congo-red/5 px-4 py-3 text-sm font-medium text-congo-red">
          {errorCount === 1 ? 'Veuillez corriger l’erreur ci-dessous.' : 'Veuillez corriger les erreurs ci-dessous.'}
          {nonFieldErrors && <ul className="mt-1 list-disc pl-5 font-normal">{nonFieldErrors.map((m) => <li key={m}>{m}</li>)}</ul>}
        </div>
      )}

      {form.fieldsets.map((fs, index) => {
        const visibleRows = fs.rows.map((row) => row.filter((f) => f.kind !== 'hidden')).filter((row) => row.length);
        if (!visibleRows.length) return null;
        return (
          <Panel key={index}>
            {fs.name ? (
              <PanelHeader title={fs.name}>
                {fs.classes.includes('collapse') && (
                  <button type="button" className="text-xs font-semibold text-congo-yellow hover:underline" onClick={() => setCollapsed((c) => ({ ...c, [index]: !c[index] }))}>{collapsed[index] ? 'Afficher' : 'Masquer'}</button>
                )}
              </PanelHeader>
            ) : <div className="congo-stripe" />}
            {!collapsed[index] && (
              <div className="divide-y divide-border/50">
                {fs.description && <p className="px-5 py-3 text-sm text-muted-foreground">{fs.description}</p>}
                {visibleRows.map((row, rIndex) => (
                  <div key={rIndex} className={cn('grid gap-5 px-5 py-4', row.length > 1 && 'md:grid-cols-2 xl:grid-cols-3')}>
                    {row.map((field) => {
                      const fieldErrors = errors?.fields?.[field.name];
                      return (
                        <div key={field.name} className={cn('grid gap-2', row.length === 1 && 'md:grid-cols-[220px_minmax(0,1fr)] md:items-start')}>
                          {field.kind !== 'checkbox' ? (
                            <label htmlFor={`f-${field.name}`} className={cn('pt-2 text-sm font-semibold', field.required ? 'text-primary' : 'text-muted-foreground')}>
                              {field.label}{field.required && field.kind !== 'readonly' ? ' *' : ''}
                            </label>
                          ) : <span className="hidden md:block" />}
                          <div className="min-w-0">
                            <FieldWidget field={field} value={values[field.name]} disabled={readOnly}
                              onChange={(v) => setValues((cur) => ({ ...cur, [field.name]: v }))}
                              file={files[field.name]} onFile={(f) => setFiles((cur) => ({ ...cur, [field.name]: f }))}
                              cleared={clear.includes(field.name)} onClear={(c) => setClear((cur) => c ? [...cur, field.name] : cur.filter((n) => n !== field.name))} />
                            {field.kind === 'password_hash' && form.is_user_model && form.pk && !readOnly && (
                              <Button type="button" variant="outline" size="sm" className="mt-2 gap-2" onClick={() => nav({ type: 'password', pk: form.pk!, repr: form.repr || undefined })}><KeyRound className="h-4 w-4" /> Modifier le mot de passe</Button>
                            )}
                            {field.help_text && <p className="mt-1 text-xs text-muted-foreground">{field.help_text}</p>}
                            <FieldErrors errors={fieldErrors} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </Panel>
        );
      })}

      {form.inlines.map((inline) => {
        const rows = inlines[inline.prefix] || [];
        const inlineErrors = errors?.inlines?.[inline.prefix];
        const ordered = [...rows.filter((r) => r.pk), ...rows.filter((r) => !r.pk)];
        const canAddMore = inline.can_add && !readOnly && ordered.length < inline.max_num;
        const updateRow = (key: string, patch: Partial<InlineRowState>) => setInlines((cur) => ({ ...cur, [inline.prefix]: (cur[inline.prefix] || []).map((r) => r.key === key ? { ...r, ...patch } : r) }));
        return (
          <Panel key={inline.prefix}>
            <PanelHeader title={inline.verbose_name_plural}><Badge className="bg-white/15 text-white hover:bg-white/20">{inline.rows.length}</Badge></PanelHeader>
            {inlineErrors?.non_form_errors?.length ? <div className="px-5 pt-3"><FieldErrors errors={inlineErrors.non_form_errors} /></div> : null}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    {inline.columns.filter((c) => c.kind !== 'hidden').map((c) => <th key={c.name} className="whitespace-nowrap px-3 py-2.5 font-semibold">{c.label}{c.required && c.kind !== 'readonly' ? ' *' : ''}</th>)}
                    {inline.can_delete && !readOnly && <th className="w-24 px-3 py-2.5 text-center font-semibold">Supprimer ?</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {ordered.length === 0 && <tr><td colSpan={inline.columns.length + 1} className="px-4 py-6 text-center text-muted-foreground">Aucun élément.</td></tr>}
                  {ordered.map((row, index) => {
                    const rowErrors = inlineErrors?.rows?.[index] || {};
                    const editable = !readOnly && (row.pk ? inline.can_change : true);
                    return (
                      <React.Fragment key={row.key}>
                        {rowErrors.__all__ && <tr><td colSpan={inline.columns.length + 1} className="px-3 pt-2"><FieldErrors errors={rowErrors.__all__} /></td></tr>}
                        <tr className={cn('align-top', row.delete && 'bg-congo-red/5 opacity-60')}>
                          {inline.columns.filter((c) => c.kind !== 'hidden').map((c) => (
                            <td key={c.name} className="px-3 py-2.5">
                              {c.kind === 'readonly' ? (row.pk ? <CellView cell={row.values[c.name] as AdminCell} /> : <span className="text-muted-foreground">-</span>) : (
                                <FieldWidget compact idPrefix={`${inline.prefix}-${row.key}`} field={c} disabled={!editable || row.delete} value={row.values[c.name]}
                                  onChange={(v) => updateRow(row.key, { values: { ...row.values, [c.name]: v } })}
                                  file={row.files[c.name]} onFile={(f) => updateRow(row.key, { files: { ...row.files, [c.name]: f } })}
                                  cleared={row.clear.includes(c.name)} onClear={(cl) => updateRow(row.key, { clear: cl ? [...row.clear, c.name] : row.clear.filter((n) => n !== c.name) })} />
                              )}
                              <FieldErrors errors={rowErrors[c.name]} />
                            </td>
                          ))}
                          {inline.can_delete && !readOnly && (
                            <td className="px-3 py-2.5 text-center">
                              {row.pk ? (
                                <input type="checkbox" aria-label="Supprimer" className="mt-2 h-4 w-4 accent-[hsl(var(--congo-red))]" checked={row.delete} onChange={(e) => updateRow(row.key, { delete: e.target.checked })} />
                              ) : (
                                <button type="button" aria-label="Retirer la ligne" className="mt-1 rounded-md p-1.5 text-congo-red hover:bg-congo-red/10" onClick={() => setInlines((cur) => ({ ...cur, [inline.prefix]: (cur[inline.prefix] || []).filter((r) => r.key !== row.key) }))}><X className="h-4 w-4" /></button>
                              )}
                            </td>
                          )}
                        </tr>
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {canAddMore && (
              <div className="border-t border-border/60 px-5 py-3">
                <button type="button" className="inline-flex items-center gap-1.5 text-sm font-semibold text-congo-blue hover:underline"
                  onClick={() => setInlines((cur) => ({ ...cur, [inline.prefix]: [...(cur[inline.prefix] || []), { key: newKey(), values: { ...inline.defaults }, delete: false, clear: [], files: {} }] }))}>
                  <Plus className="h-4 w-4" /> Ajouter un objet {inline.verbose_name} supplémentaire
                </button>
              </div>
            )}
          </Panel>
        );
      })}

      <div className="sticky bottom-0 z-10 -mx-1 flex flex-col-reverse gap-2 rounded-2xl border border-border/60 bg-card/95 p-3 shadow-[var(--shadow-lg)] backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <div>
          {form.pk && form.perms.delete && (
            <Button type="button" variant="outline" className="w-full gap-2 border-congo-red/40 text-congo-red hover:bg-congo-red/10 sm:w-auto" onClick={() => nav({ type: 'delete', app, model, pk: form.pk! })}><Trash2 className="h-4 w-4" /> Supprimer</Button>
          )}
        </div>
        {readOnly ? (
          <Button variant="outline" onClick={() => nav({ type: 'changelist', app, model, qs: '' })}>Fermer</Button>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
            {form.perms.add && <Button type="button" variant="outline" disabled={saving} onClick={() => save('add')}>Enregistrer et ajouter un nouveau</Button>}
            <Button type="button" variant="outline" disabled={saving} onClick={() => save('continue')}>Enregistrer et continuer les modifications</Button>
            <Button type="button" variant="hero" disabled={saving} onClick={() => save('list')}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Enregistrer'}</Button>
          </div>
        )}
      </div>
    </div>
  );
};

// ── delete / history / password ─────────────────────────────────────────────

const DeleteScreen = ({ app, model, pk, nav, appName }: { app: string; model: string; pk: string; nav: Nav; appName: string }) => {
  const showMessages = useMessages();
  const { toast } = useToast();
  const [summary, setSummary] = useState<(AdminDeletionSummary & { repr: string; verbose_name: string }) | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { fetchAdminDeleteSummary(app, model, pk).then(setSummary).catch((e) => setError(errorText(e))); }, [app, model, pk]);
  if (error) return <Panel className="p-8 text-center text-sm text-congo-red">{error}</Panel>;
  if (!summary) return <Spinner />;
  const blocked = summary.perms_lacking.length > 0 || summary.protected.length > 0;
  return (
    <div className="space-y-5">
      <Breadcrumbs items={[
        { label: 'Accueil', onClick: () => nav({ type: 'index' }) }, { label: appName },
        { label: summary.verbose_name, onClick: () => nav({ type: 'changelist', app, model, qs: '' }) },
        { label: summary.repr, onClick: () => nav({ type: 'form', app, model, pk }) }, { label: 'Supprimer' },
      ]} />
      <Panel>
        <div className="congo-stripe" />
        <div className="space-y-4 p-6">
          <h2 className="flex items-center gap-2 font-heading text-2xl font-bold text-primary"><AlertTriangle className="h-6 w-6 text-congo-red" /> Êtes-vous sûr ?</h2>
          <p className="text-sm">
            {blocked
              ? `Supprimer l’objet ${summary.verbose_name} « ${summary.repr} » provoquerait la suppression d’objets liés, mais votre compte n’a pas la permission de supprimer certains de ces objets, ou ils sont protégés.`
              : `Voulez-vous vraiment supprimer l’objet ${summary.verbose_name} « ${summary.repr} » ? Les éléments suivants sont liés à celui-ci et seront aussi supprimés :`}
          </p>
          <DeletionDetails summary={summary} />
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => nav({ type: 'form', app, model, pk })}>Non, revenir en arrière</Button>
            {!blocked && (
              <Button className="bg-congo-red text-white hover:bg-congo-red/90" disabled={busy} onClick={async () => {
                setBusy(true);
                try { const res = await deleteAdminObject(app, model, pk); showMessages(res.messages); nav({ type: 'changelist', app, model, qs: '' }); }
                catch (e) { toast({ title: 'Erreur', description: errorText(e), variant: 'destructive' }); }
                finally { setBusy(false); }
              }}>Oui, je suis sûr</Button>
            )}
          </div>
        </div>
      </Panel>
    </div>
  );
};

const HistoryScreen = ({ app, model, pk, nav, appName }: { app: string; model: string; pk: string; nav: Nav; appName: string }) => {
  const [data, setData] = useState<{ repr: string; entries: AdminLogEntry[] } | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { fetchAdminHistory(app, model, pk).then(setData).catch((e) => setError(errorText(e))); }, [app, model, pk]);
  if (error) return <Panel className="p-8 text-center text-sm text-congo-red">{error}</Panel>;
  if (!data) return <Spinner />;
  return (
    <div className="space-y-5">
      <Breadcrumbs items={[
        { label: 'Accueil', onClick: () => nav({ type: 'index' }) }, { label: appName },
        { label: model, onClick: () => nav({ type: 'changelist', app, model, qs: '' }) },
        { label: data.repr, onClick: () => nav({ type: 'form', app, model, pk }) }, { label: 'Historique' },
      ]} />
      <h2 className="font-heading text-2xl font-bold text-primary">Historique des changements : {data.repr}</h2>
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-hero text-left text-xs uppercase tracking-wide text-white">
              <tr><th className="px-4 py-3">Date/heure</th><th className="px-4 py-3">Utilisateur</th><th className="px-4 py-3">Action</th></tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {data.entries.length === 0 && <tr><td colSpan={3} className="px-4 py-8 text-center text-muted-foreground">Cet objet n’a pas d’historique de modification. Il n’a probablement pas été ajouté au moyen de ce site d’administration.</td></tr>}
              {data.entries.map((e) => (
                <tr key={e.id}>
                  <td className="whitespace-nowrap px-4 py-3"><Clock className="mr-1.5 inline h-3.5 w-3.5 text-muted-foreground" />{new Date(e.action_time).toLocaleString('fr-FR')}</td>
                  <td className="px-4 py-3">{e.user || '-'}</td>
                  <td className="px-4 py-3"><Badge variant="outline" className="mr-2">{actionLabel(e)}</Badge>{e.change_message || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
};

const PasswordScreen = ({ pk, repr, nav }: { pk: string; repr?: string; nav: Nav }) => {
  const showMessages = useMessages();
  const { toast } = useToast();
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [errs, setErrs] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErrs({});
    try { const res = await changeAdminUserPassword(pk, { password1: p1, password2: p2 }); showMessages(res.messages); nav({ type: 'form', app: 'auth', model: 'user', pk }); }
    catch (err) {
      const data = (err as { response?: { data?: { errors?: Record<string, string[]> } } }).response?.data?.errors;
      if (data) setErrs(data); else toast({ title: 'Erreur', description: errorText(err), variant: 'destructive' });
    } finally { setBusy(false); }
  };
  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ label: 'Accueil', onClick: () => nav({ type: 'index' }) }, { label: 'Utilisateurs', onClick: () => nav({ type: 'changelist', app: 'auth', model: 'user', qs: '' }) }, { label: repr || pk, onClick: () => nav({ type: 'form', app: 'auth', model: 'user', pk }) }, { label: 'Modifier le mot de passe' }]} />
      <h2 className="font-heading text-2xl font-bold text-primary">Modifier le mot de passe : {repr || pk}</h2>
      <Panel>
        <div className="congo-stripe" />
        <form onSubmit={submit} className="space-y-4 p-6">
          <p className="text-sm text-muted-foreground">Saisissez un nouveau mot de passe pour l’utilisateur <strong>{repr || pk}</strong>.</p>
          <FieldErrors errors={errs.__all__} />
          <div className="grid gap-2 md:grid-cols-[220px_minmax(0,1fr)]"><label htmlFor="pw1" className="pt-2 text-sm font-semibold">Mot de passe *</label><div><Input id="pw1" type="password" autoComplete="new-password" value={p1} onChange={(e) => setP1(e.target.value)} /><FieldErrors errors={errs.password1} /></div></div>
          <div className="grid gap-2 md:grid-cols-[220px_minmax(0,1fr)]"><label htmlFor="pw2" className="pt-2 text-sm font-semibold">Mot de passe (confirmation) *</label><div><Input id="pw2" type="password" autoComplete="new-password" value={p2} onChange={(e) => setP2(e.target.value)} /><p className="mt-1 text-xs text-muted-foreground">Saisissez le même mot de passe que précédemment, pour vérification.</p><FieldErrors errors={errs.password2} /></div></div>
          <div className="flex justify-end"><Button type="submit" variant="hero" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Modifier le mot de passe'}</Button></div>
        </form>
      </Panel>
    </div>
  );
};

// ── shell ───────────────────────────────────────────────────────────────────

export const AdminSite = () => {
  const [view, setView] = useState<View>({ type: 'index' });
  const [apps, setApps] = useState<Record<string, string>>({});
  useEffect(() => { fetchAdminIndex().then((d) => setApps(Object.fromEntries(d.app_list.map((a) => [a.app_label, a.name])))).catch(() => undefined); }, []);
  const nav = useCallback<Nav>((next) => { setView(next); window.scrollTo({ top: 0, behavior: 'smooth' }); }, []);
  const appName = useMemo(() => ('app' in view ? apps[view.app] || view.app : ''), [apps, view]);

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl bg-hero p-6 text-white shadow-[var(--shadow-xl)] md:p-8">
        <div className="absolute inset-x-0 top-0 congo-stripe" />
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-congo-yellow">Administration du site</p>
            <h1 className="mt-1 font-heading text-2xl font-bold md:text-3xl">Toutes les tables de l’administration Django</h1>
            <p className="mt-1 max-w-2xl text-sm text-white/75">Mêmes tables, colonnes, filtres, recherches, actions, formulaires et historique que l’administration Django — avec le design du site.</p>
          </div>
          {view.type !== 'index' && <Button variant="hero-outline" className="gap-2 self-start" onClick={() => nav({ type: 'index' })}><Database className="h-4 w-4" /> Toutes les tables</Button>}
        </div>
      </div>

      {view.type === 'index' && <IndexScreen nav={nav} />}
      {view.type === 'changelist' && <ChangeListScreen key={`${view.app}.${view.model}`} app={view.app} model={view.model} qs={view.qs} nav={nav} appName={appName} />}
      {view.type === 'form' && <ChangeFormScreen key={`${view.app}.${view.model}.${view.pk ?? 'add'}.${view.nonce ?? 0}`} app={view.app} model={view.model} pk={view.pk} nav={nav} appName={appName} />}
      {view.type === 'delete' && <DeleteScreen app={view.app} model={view.model} pk={view.pk} nav={nav} appName={appName} />}
      {view.type === 'history' && <HistoryScreen app={view.app} model={view.model} pk={view.pk} nav={nav} appName={appName} />}
      {view.type === 'password' && <PasswordScreen pk={view.pk} repr={view.repr} nav={nav} />}
      <p className="flex items-center gap-2 text-xs text-muted-foreground"><FileText className="h-3.5 w-3.5" /> Les modifications sont enregistrées dans l’historique de l’administration Django.</p>
    </div>
  );
};

export default AdminSite;
