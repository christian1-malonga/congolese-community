import api from '@/api/api';

/* Client for /api/admin-site/ — a JSON mirror of the Django admin (/admin/). */

export interface AdminPerms { add: boolean; change: boolean; delete: boolean; view: boolean }
export interface AdminMessage { level: string; message: string }

export interface AdminModelEntry { name: string; object_name: string; model_name: string; perms: AdminPerms }
export interface AdminApp { name: string; app_label: string; models: AdminModelEntry[] }

export interface AdminLogEntry {
  id: number;
  action_time: string;
  user: string | null;
  action_flag: number;
  action: 'addition' | 'change' | 'deletion';
  object_repr: string;
  object_id: string | null;
  content_type: string | null;
  app_label: string | null;
  model_name: string | null;
  change_message: string;
  is_deletion: boolean;
}

export interface AdminIndex {
  site_header: string;
  site_title: string;
  index_title: string;
  user: { username: string; is_superuser: boolean };
  app_list: AdminApp[];
  recent_actions: AdminLogEntry[];
}

export type AdminCell =
  | { type: 'text'; value: string }
  | { type: 'bool'; value: boolean | null }
  | { type: 'file'; value: { name: string; url: string | null } | null };

export interface AdminChoice { value: string; label: string }

export type AdminFieldKind =
  | 'text' | 'textarea' | 'email' | 'url' | 'number' | 'password' | 'date' | 'time' | 'datetime'
  | 'checkbox' | 'select' | 'multiselect' | 'file' | 'image' | 'json' | 'hidden' | 'password_hash' | 'readonly';

export interface AdminFieldSchema {
  name: string;
  label: string;
  kind: AdminFieldKind;
  required?: boolean;
  help_text?: string;
  choices?: AdminChoice[];
  max_length?: number | null;
  disabled?: boolean;
  value?: unknown;
  display?: AdminCell | string;
}

export interface AdminColumn {
  name: string;
  label: string;
  sortable: boolean;
  sorted: boolean;
  ascending: boolean;
  sort_priority: number;
  url_primary: string | null;
  url_remove: string | null;
  url_toggle: string | null;
  is_link: boolean;
}

export interface AdminRow { pk: string; repr: string; cells: Record<string, AdminCell>; editable: Record<string, unknown> }

export interface AdminFilter { title: string; choices: { display: string; selected: boolean; query_string: string }[] }

export interface AdminChangeList {
  app_label: string;
  model_name: string;
  verbose_name: string;
  verbose_name_plural: string;
  columns: AdminColumn[];
  rows: AdminRow[];
  result_count: number;
  full_result_count: number | null;
  page: number;
  num_pages: number;
  per_page: number;
  show_all_allowed: boolean;
  search_enabled: boolean;
  search_help_text: string;
  query: string;
  filters: AdminFilter[];
  clear_filters_query: string | null;
  date_hierarchy: null | { field: string; back: { link: string; title: string } | null; choices: { link: string; title: string }[] };
  list_editable: AdminFieldSchema[];
  actions: { name: string; label: string }[];
  actions_selection_counter: boolean;
  perms: AdminPerms;
}

export interface AdminFieldset { name: string | null; description: string; classes: string[]; rows: AdminFieldSchema[][] }

export interface AdminInline {
  prefix: string;
  verbose_name: string;
  verbose_name_plural: string;
  tabular: boolean;
  columns: AdminFieldSchema[];
  rows: { pk: string; label: string; values: Record<string, unknown> }[];
  defaults: Record<string, unknown>;
  extra: number;
  max_num: number;
  min_num: number;
  can_delete: boolean;
  can_add: boolean;
  can_change: boolean;
}

export interface AdminForm {
  app_label: string;
  model_name: string;
  verbose_name: string;
  verbose_name_plural: string;
  pk: string | null;
  repr: string | null;
  is_user_model: boolean;
  has_file_field: boolean;
  fieldsets: AdminFieldset[];
  inlines: AdminInline[];
  perms: { change: boolean; delete: boolean; add: boolean };
  save_as: boolean;
}

export interface AdminFormErrors {
  fields: Record<string, string[]>;
  inlines: Record<string, { rows: Record<string, string[]>[]; non_form_errors: string[] }>;
}

export interface AdminDeletionSummary {
  deleted_objects: unknown[];
  model_count: { name: string; count: number }[];
  perms_lacking: string[];
  protected: unknown[];
}

export interface AdminInlineRowPayload {
  pk?: string;
  values: Record<string, unknown>;
  delete?: boolean;
  clear?: string[];
}

export interface AdminSavePayload {
  fields: Record<string, unknown>;
  clear: string[];
  inlines: Record<string, AdminInlineRowPayload[]>;
}

const base = (app: string, model: string) => `/api/admin-site/${encodeURIComponent(app)}/${encodeURIComponent(model)}`;
const withQuery = (url: string, qs: string) => (qs ? `${url}?${qs.replace(/^\?/, '')}` : url);

export const fetchAdminIndex = async (): Promise<AdminIndex> => (await api.get('/api/admin-site/')).data;

export const fetchAdminChangeList = async (app: string, model: string, qs = ''): Promise<AdminChangeList> =>
  (await api.get(withQuery(`${base(app, model)}/`, qs))).data;

export const saveAdminListEditable = async (app: string, model: string, rows: Record<string, Record<string, unknown>>, qs = '') =>
  (await api.post(withQuery(`${base(app, model)}/`, qs), { rows })).data as { saved: number; messages: AdminMessage[] };

export const runAdminAction = async (
  app: string, model: string, body: { action: string; selected: string[]; select_across?: boolean; confirm?: boolean }, qs = '',
) => (await api.post(withQuery(`${base(app, model)}/action/`, qs), body)).data as
  ({ messages?: AdminMessage[] } & Partial<AdminDeletionSummary> & { confirmation_required?: boolean; count?: number });

export const fetchAdminForm = async (app: string, model: string, pk?: string | null): Promise<AdminForm> =>
  (await api.get(pk ? `${base(app, model)}/${encodeURIComponent(pk)}/change/` : `${base(app, model)}/add/`)).data;

export const saveAdminForm = async (app: string, model: string, pk: string | null, payload: AdminSavePayload, files: Record<string, File>) => {
  const data = new FormData();
  data.append('payload', JSON.stringify(payload));
  Object.entries(files).forEach(([key, file]) => data.append(key, file));
  const url = pk ? `${base(app, model)}/${encodeURIComponent(pk)}/change/` : `${base(app, model)}/add/`;
  return (await api.post(url, data)).data as { pk: string; repr: string; messages: AdminMessage[] };
};

export const fetchAdminDeleteSummary = async (app: string, model: string, pk: string) =>
  (await api.get(`${base(app, model)}/${encodeURIComponent(pk)}/delete/`)).data as AdminDeletionSummary & { repr: string; verbose_name: string };

export const deleteAdminObject = async (app: string, model: string, pk: string) =>
  (await api.post(`${base(app, model)}/${encodeURIComponent(pk)}/delete/`)).data as { messages: AdminMessage[] };

export const fetchAdminHistory = async (app: string, model: string, pk: string) =>
  (await api.get(`${base(app, model)}/${encodeURIComponent(pk)}/history/`)).data as { repr: string; entries: AdminLogEntry[] };

export const changeAdminUserPassword = async (pk: string, body: { password1: string; password2: string; usable_password?: string }) =>
  (await api.post(`/api/admin-site/auth/user/${encodeURIComponent(pk)}/password/`, body)).data as { messages: AdminMessage[] };
