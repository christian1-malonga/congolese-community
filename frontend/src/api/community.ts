import api from './api';

// ── Public pages ───────────────────────────────────────────────────────────

export interface GuideStep {
  id: number;
  phase: 'before' | 'arrival' | 'first_month' | 'daily';
  phase_label: string;
  title: string;
  description: string;
  link_url: string;
  link_label: string;
}

export interface EmergencyContact {
  id: number;
  category: string;
  category_label: string;
  name: string;
  phone: string;
  note: string;
}

export interface Testimonial {
  id: number;
  name: string;
  role: string;
  quote: string;
  photo: string | null;
}

export const fetchGuide = async () => (await api.get<GuideStep[]>('/api/community/guide/')).data;
export const fetchEmergencyContacts = async () => (await api.get<EmergencyContact[]>('/api/community/emergency/')).data;
export const fetchTestimonials = async () => (await api.get<Testimonial[]>('/api/community/testimonials/')).data;

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface MyTestimonial extends Testimonial {
  status: ReviewStatus;
  status_label: string;
  reason: string;
  created_at: string;
}

export const sendTestimonial = async (data: { name: string; role: string; quote: string; photo: File | null }) => {
  const form = new FormData();
  form.append('name', data.name);
  form.append('role', data.role);
  form.append('quote', data.quote);
  if (data.photo) form.append('photo', data.photo);
  return (await api.post<MyTestimonial>('/api/community/testimonials/', form)).data;
};

export const fetchMyTestimonials = async () => (await api.get<MyTestimonial[]>('/api/community/testimonials/', { params: { mine: 1 } })).data;
export const fetchTestimonialsToReview = async (status: ReviewStatus) =>
  (await api.get<MyTestimonial[]>('/api/community/testimonials/', { params: { review: 1, status } })).data;
export const reviewTestimonial = async (id: number, action: 'approve' | 'reject', reason = '') =>
  (await api.post<MyTestimonial>(`/api/community/testimonials/${id}/review/`, { action, reason })).data;
export const deleteTestimonial = async (id: number) => {
  await api.delete(`/api/community/testimonials/${id}/`);
};

// ── Classifieds ────────────────────────────────────────────────────────────

export type ClassifiedStatus = 'pending' | 'approved' | 'rejected';

export type ClassifiedCategory = 'sale' | 'housing' | 'ride' | 'lost' | 'service' | 'other';

export interface Classified {
  id: number;
  category: ClassifiedCategory;
  category_label: string;
  title: string;
  description: string;
  price: string | null;
  currency: string;
  symbol: string;
  contact: string;
  image: string | null;
  author_name: string;
  is_closed: boolean;
  created_at: string;
  expires_on: string;
  status: ClassifiedStatus;
  status_label: string;
  reason: string;
  is_mine: boolean;
  can_remove: boolean;
}

export const fetchClassifieds = async () => (await api.get<Classified[]>('/api/community/classifieds/')).data;

export const fetchClassifiedsToReview = async (status: ClassifiedStatus) =>
  (await api.get<Classified[]>('/api/community/classifieds/', { params: { review: 1, status } })).data;

export const reviewClassified = async (id: number, action: 'approve' | 'reject', reason = '') =>
  (await api.post<Classified>(`/api/community/classifieds/${id}/review/`, { action, reason })).data;

export const createClassified = async (data: { category: ClassifiedCategory; title: string; description: string; price: string; currency: string; contact: string; image: File | null }) => {
  const form = new FormData();
  Object.entries(data).forEach(([key, value]) => {
    if (value instanceof File) form.append(key, value);
    else if (value !== null) form.append(key, value);
  });
  return (await api.post<Classified>('/api/community/classifieds/', form)).data;
};

export const setClassifiedClosed = async (id: number, isClosed: boolean) =>
  (await api.patch<Classified>(`/api/community/classifieds/${id}/`, { is_closed: isClosed })).data;

export const deleteClassified = async (id: number) => {
  await api.delete(`/api/community/classifieds/${id}/`);
};

// ── Votes ──────────────────────────────────────────────────────────────────

export interface PollOption {
  id: number;
  label: string;
  description: string;
  votes: number | null;
}

export interface Poll {
  id: number;
  kind: 'poll' | 'election';
  kind_label: string;
  title: string;
  description: string;
  opens_at: string;
  closes_at: string;
  state: 'upcoming' | 'open' | 'closed';
  has_voted: boolean;
  participants: number;
  results_visible: boolean;
  total_votes: number | null;
  options: PollOption[];
}

export const fetchPolls = async () => (await api.get<Poll[]>('/api/community/polls/')).data;
export const votePoll = async (pollId: number, optionId: number) => (await api.post<Poll>(`/api/community/polls/${pollId}/vote/`, { option: optionId })).data;

// ── Cash box and financial report ──────────────────────────────────────────

export type CashDirection = 'in' | 'out';

export interface CashEntry {
  id: number;
  direction: CashDirection;
  direction_label: string;
  category: string;
  category_label: string;
  label: string;
  amount: string;
  currency: string;
  symbol: string;
  amount_try: string;
  date: string;
  note?: string;
  has_receipt: boolean;
  receipt_url?: string | null;
  recorded_by?: string;
}

export interface FinancialReport {
  currency: string;
  year: number;
  years: number[];
  dues: string;
  other_income: string;
  expenses: string;
  balance: string;
  opening: string;
  balances: { currency: string; symbol: string; amount: string }[];
  months: { month: string; label: string; dues: string; other_income: string; expenses: string }[];
  expenses_by_category: { category: string; amount: string }[];
  entries: CashEntry[];
}

export const CASH_CATEGORIES: { value: string; label: string; direction: CashDirection | 'both' }[] = [
  { value: 'event', label: 'Événement', direction: 'out' },
  { value: 'equipment', label: 'Matériel', direction: 'out' },
  { value: 'social', label: 'Aide sociale', direction: 'out' },
  { value: 'communication', label: 'Communication', direction: 'out' },
  { value: 'transport', label: 'Transport', direction: 'out' },
  { value: 'donation', label: 'Don reçu', direction: 'in' },
  { value: 'sponsor', label: 'Partenaire ou sponsor', direction: 'in' },
  { value: 'other', label: 'Autre', direction: 'both' },
];

export const fetchFinancialReport = async (year?: number) =>
  (await api.get<FinancialReport>('/api/membership/report/', { params: { year } })).data;

export const fetchCashEntries = async (year: number) => (await api.get<CashEntry[]>('/api/membership/cash/', { params: { year } })).data;

export const createCashEntry = async (data: { direction: CashDirection; category: string; label: string; amount: string; currency: string; date: string; note: string; receipt: File | null }) => {
  const form = new FormData();
  Object.entries(data).forEach(([key, value]) => {
    if (value instanceof File) form.append(key, value);
    else if (value !== null) form.append(key, value);
  });
  return (await api.post<CashEntry>('/api/membership/cash/', form)).data;
};

export const deleteCashEntry = async (id: number) => {
  await api.delete(`/api/membership/cash/${id}/`);
};

/** The money collected before the site, currency by currency, without any name. */
export interface OpeningFund {
  amounts: { currency: string; symbol: string; amount: string; amount_try: string }[];
  date: string | null;
  note: string;
  recorded_by: string;
}

export const fetchOpeningFund = async () => (await api.get<OpeningFund>('/api/membership/cash/opening/')).data;
export const saveOpeningFund = async (data: { amounts: Record<string, string>; date: string; note: string }) => (await api.put<OpeningFund>('/api/membership/cash/opening/', data)).data;

// ── Presidency tools ───────────────────────────────────────────────────────

export const fetchEmailStatus = async () =>
  (await api.get<{ configured: boolean; sender: string; recipient: string }>('/api/admin/email-test/')).data;
export const sendTestEmail = async () => (await api.post<{ sent_to: string }>('/api/admin/email-test/')).data;

export interface EventReminder {
  id: number;
  title: string;
  date: string;
  time: string;
  count: number;
}

/** Tomorrow's event reminders: not automatic, the bureau accepts or refuses them. */
export const fetchExchangeRates = async () => (await api.get<import('@/lib/currency').ExchangeRates>('/api/exchange-rates/')).data;
export const setExchangeRate = async (currency: string, rate: string | null) =>
  (await api.put<import('@/lib/currency').ExchangeRates>('/api/exchange-rates/', rate === null ? { currency, auto: true } : { currency, rate })).data;

export const fetchEventReminders = async () => (await api.get<{ count: number; events: EventReminder[] }>('/api/admin/event-reminders/')).data;
export const decideEventReminder = async (event: number, action: 'send' | 'refuse') =>
  (await api.post<{ sent: number; refused?: boolean }>('/api/admin/event-reminders/', { event, action })).data;

// ── Course bank ────────────────────────────────────────────────────────────

export type StudyKind = 'course' | 'summary' | 'exam' | 'exercises' | 'other';

export const STUDY_KINDS: { value: StudyKind; label: string }[] = [
  { value: 'course', label: 'Cours' },
  { value: 'summary', label: 'Résumé ou fiche' },
  { value: 'exam', label: 'Ancien examen' },
  { value: 'exercises', label: 'Exercices et corrigés' },
  { value: 'other', label: 'Autre' },
];

export interface StudyResource {
  id: number;
  kind: StudyKind;
  kind_label: string;
  title: string;
  course: string;
  course_code: string;
  description: string;
  academic_year: string;
  faculty_id: number | null;
  faculty: string;
  file_name: string;
  file_size: number;
  file_type: string;
  download_url: string;
  author_name: string;
  created_at: string;
  downloads: number;
  status: ReviewStatus;
  status_label: string;
  reason: string;
  is_mine: boolean;
  can_remove: boolean;
}

export const fetchStudyResources = async () => (await api.get<StudyResource[]>('/api/community/study/')).data;
export const fetchStudyResourcesToReview = async (status: ReviewStatus) =>
  (await api.get<StudyResource[]>('/api/community/study/', { params: { review: 1, status } })).data;
export const reviewStudyResource = async (id: number, action: 'approve' | 'reject', reason = '') =>
  (await api.post<StudyResource>(`/api/community/study/${id}/review/`, { action, reason })).data;
export const deleteStudyResource = async (id: number) => {
  await api.delete(`/api/community/study/${id}/`);
};
export const shareStudyResource = async (data: { kind: StudyKind; title: string; course: string; course_code: string; faculty: string; academic_year: string; description: string; file: File }) => {
  const form = new FormData();
  Object.entries(data).forEach(([key, value]) => form.append(key, value));
  return (await api.post<StudyResource>('/api/community/study/', form)).data;
};

/** Files are members-only: fetch them with the session, then open them from memory. */
export const openStudyFile = async (item: StudyResource, count = true) => {
  const inline = ['pdf', 'jpg', 'jpeg', 'png'].includes(item.file_type);
  // Open the tab during the click, or the browser blocks it as a pop-up.
  const tab = inline ? window.open('', '_blank') : null;
  try {
    const response = await api.get<Blob>(item.download_url, { params: count ? undefined : { count: 0 }, responseType: 'blob' });
    const url = URL.createObjectURL(response.data);
    if (tab) {
      tab.location.href = url;
    } else {
      const link = document.createElement('a');
      link.href = url;
      link.download = item.file_name || `document.${item.file_type}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error) {
    tab?.close();
    throw error;
  }
};

// ── Academic calendar ──────────────────────────────────────────────────────

export interface AcademicDate {
  id: number;
  title: string;
  kind: 'classes' | 'exam' | 'registration' | 'deadline' | 'holiday' | 'other';
  kind_label: string;
  start_date: string;
  end_date: string | null;
  note: string;
  link_url: string;
}

export const fetchAcademicCalendar = async () => (await api.get<AcademicDate[]>('/api/community/calendar/')).data;

// ── Suggestion box ─────────────────────────────────────────────────────────

export type SuggestionCategory = 'idea' | 'complaint' | 'question' | 'other';

export interface Suggestion {
  id: number;
  category: SuggestionCategory;
  category_label: string;
  message: string;
  answer: string;
  created_on: string;
  status: string;
  status_label: string;
}

export const fetchSuggestions = async () => (await api.get<Suggestion[]>('/api/community/suggestions/')).data;
export const sendSuggestion = async (category: SuggestionCategory, message: string) => {
  await api.post('/api/community/suggestions/', { category, message });
};

// ── Birthdays ──────────────────────────────────────────────────────────────

export interface Birthday {
  name: string;
  day: number;
  month: number;
  in_days: number;
  wished: boolean;
}

/** For the bureau only. */
export const fetchBirthdays = async () => (await api.get<{ people: Birthday[] }>('/api/community/birthdays/')).data.people;

// ── Messages sent by the site ──────────────────────────────────────────────

export type MessageChannel = 'site' | 'email' | 'whatsapp';
export type ChannelStatus = 'sent' | 'failed' | 'missing' | 'not_set' | 'off';
export type MessageKind = 'birthday' | 'passport' | 'dues' | 'calendar' | 'event' | 'manual';

export interface SentMessage {
  id: number;
  kind: MessageKind;
  kind_label: string;
  recipient: string;
  subject: string;
  body: string;
  site: ChannelStatus;
  email: ChannelStatus;
  whatsapp: ChannelStatus;
  whatsapp_link: string;
  sent_by: string;
  created_at: string;
}

export interface MessageRecipient {
  id: number;
  name: string;
  has_email: boolean;
  has_whatsapp: boolean;
}

export interface MessagesData {
  channels: Record<MessageChannel, boolean>;
  members: MessageRecipient[];
  messages: SentMessage[];
}

export const fetchMessages = async (kind?: MessageKind) =>
  (await api.get<MessagesData>('/api/community/messages/', { params: kind ? { kind } : undefined })).data;
export const sendMessage = async (payload: { recipients: 'all' | number[]; subject: string; body: string; channels: MessageChannel[] }) =>
  (await api.post<{ count: number; sent: Record<MessageChannel, number> }>('/api/community/messages/', payload)).data;

// ── Daily jobs ─────────────────────────────────────────────────────────────

export type DailyJob = 'birthdays' | 'passports' | 'calendar' | 'dues';

export interface DailyTasks {
  autorun: boolean;
  hour_utc: number;
  labels: Record<DailyJob, string>;
  pending: Record<DailyJob, number | null>;
  last_run: { day: string; finished_at: string; results: Partial<Record<DailyJob, number | null>> } | null;
}

export const fetchDailyTasks = async () => (await api.get<DailyTasks>('/api/community/daily/')).data;
export const runDailyTasks = async () => (await api.post<{ sent: Record<DailyJob, number | null> }>('/api/community/daily/')).data;
