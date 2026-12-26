import axios from 'axios';
import { Article, GalleryHighlight, Brand, PaginatedResponse, User, CensusData, Mandate, PassportAlert } from '@/types';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  xsrfCookieName: 'csrftoken',
  xsrfHeaderName: 'X-CSRFToken',
  withXSRFToken: true,
});

api.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toLowerCase();
  if (['post', 'put', 'patch', 'delete'].includes(method) && config.url !== '/api/auth/csrf/') {
    await api.get('/api/auth/csrf/');
  }
  return config;
});

// ── Interfaces ──────────────────────────────────────────────────────────────

export interface Faculty {
  id: number;
  name: string;
}

export interface Department {
  id: number;
  name: string;
  faculty: number;
}

export interface Candidate {
  id: number;
  name: string;
  platform: string;
  photo: string;
  votes_count?: number;
}

export interface Notification {
  id: number;
  kind: 'passport' | 'account' | 'community' | 'system';
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

export interface PendingAccount {
  id: number;
  profile_id: number;
  email: string;
  role: string;
  created_at: string;
  census_record: CensusData | null;
}

export interface Election {
  id: number;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  rules_document: string | null;
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  candidates: Candidate[];
  has_voted?: boolean;
  total_votes?: number;
}

export interface Vote {
  id: number;
  election: number;
  candidate: number;
  timestamp: string;
}

export interface MemberMandate {
  id: number;
  position: string;
  incumbent_name: string;
  start_date: string;
  end_date: string;
  description: string;
}

export interface Payment {
  id: number;
  amount: string;
  payment_date: string;
  receipt_number: string;
}

export interface MembershipPayment {
  id: number;
  amount: string;
  currency: string;
  paid_amount: string | null;
  payment_month: string;
  payment_date: string;
  note: string;
}

export type DuesStatus = 'paid' | 'partial' | 'late' | 'current' | 'not_due';

export interface DuesMonth {
  month: string;
  status: DuesStatus;
  missing: number | string;
}

export interface MembershipSummary {
  monthly_fee: number;
  currency: string;
  dues_start: string;
  months: DuesMonth[];
  paid_months: number;
  due_months: number;
  paid_amount: number | string;
  debt_amount: number | string;
  up_to_date: boolean;
  consecutive_unpaid_months: number;
  alert: boolean;
  payments: MembershipPayment[];
}

export interface DuesAccount {
  user_id: number;
  name: string;
  email: string;
  debt_amount: number | string;
  up_to_date: boolean;
  alert: boolean;
}

export interface Contribution {
  id: number;
  title: string;
  description: string;
  suggested_amount: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Document {
  id: number;
  title: string;
  description: string;
  file: string;
  file_url?: string;
  category: 'constitution' | 'regulations' | 'minutes' | 'letters' | 'notices' | 'other';
  other_category_name?: string;
  uploaded_at: string;
  file_size?: number | null;
  file_type?: string;
}

export interface Opportunity {
  id: number;
  title: string;
  company: string;
  location: string;
  description: string;
  opportunity_type: 'job' | 'internship' | 'scholarship' | 'project' | 'other';
  link: string;
  deadline: string | null;
  image: string | null;
  image_url?: string | null;
  is_active: boolean;
  created_at: string;
}

/** Photo or video of an event or news page. */
export interface PageMedia {
  id: number;
  url: string;
  poster_url: string | null;
  type: 'image' | 'video';
}

export interface Event {
  id: number;
  title: string;
  description: string;
  category: string;
  date: string;
  time: string | null;
  location: string;
  image: string | null;
  image_url?: string | null;
  capacity: number | null;
  registrations_count: number;
  is_full: boolean;
  is_active: boolean;
  created_at: string;
  /** Only sent for one page, not in the lists. */
  media?: PageMedia[];
  album?: { id: number; title: string } | null;
}

export interface EventRegistration {
  id: number;
  event: number;
  name: string;
  email: string;
  phone: string;
  user: number | null;
  created_at: string;
}

export interface EventRegistrationState {
  event: number;
  registrations_count: number;
  capacity: number | null;
  is_full: boolean;
  registered: boolean;
  registration: EventRegistration | null;
  detail?: string;
}

export interface NewsArticle {
  id: number;
  title: string;
  excerpt: string;
  content: string;
  image: string | null;
  image_url?: string | null;
  date: string;
  is_active: boolean;
  created_at: string;
  /** Only sent for one page, not in the lists. */
  media?: PageMedia[];
  album?: { id: number; title: string } | null;
}

export interface Member {
  id: number;
  mandate?: number;
  name: string;
  role: string;
  position: string;
  image: string | null;
  image_url?: string | null;
  bio: string;
  full_story: string;
  email: string;
  phone?: string;
  social: { whatsapp?: string; facebook?: string; instagram?: string; linkedin?: string };
  focus_position: string;
  academic_year: string;
  is_current: boolean;
  is_active: boolean;
  is_alumni?: boolean;
  order: number;
}

export interface Partner {
  id: number;
  name: string;
  partner_type: string;
  description: string;
  logo: string | null;
  logo_url?: string | null;
  website: string | null;
  is_active: boolean;
  order: number;
}

export interface AlumniMember {
  id: number;
  name: string;
  role: string;
  bio: string;
  image: string | null;
  image_url?: string | null;
  academic_year: string;
  graduation_date?: string | null;
  is_active: boolean;
  order: number;
}

export interface FAQ {
  id: number;
  question: string;
  answer: string;
  is_active: boolean;
  order: number;
}

// ── Media URL helper ──────────────────────────────────────────────────────────

export const getMediaUrl = (path: string | null | undefined): string => {
  if (!path) return '/placeholder.svg';
  if (path.startsWith('http')) return path;
  const normalizedPath = path.startsWith('/') ? path.substring(1) : path;
  if (normalizedPath.startsWith('media/')) {
    return `${API_BASE_URL}/${normalizedPath}`;
  }
  return `${API_BASE_URL}/media/${normalizedPath}`;
};

// ── Authentication API ────────────────────────────────────────────────────────

export const registerUser = async (email: string, password: string, census_id?: number) => {
  const response = await api.post('/api/auth/register/', { email, password, census_id });
  return response.data;
};

export const loginUser = async (email: string, password: string) => {
  const response = await api.post('/api/auth/login/', { email, password });
  return response.data;
};

export const requestPasswordReset = async (email: string) => {
  const response = await api.post('/api/auth/password-reset/', { email });
  return response.data as { message: string };
};

export const confirmPasswordReset = async (uid: string, token: string, password: string) => {
  const response = await api.post('/api/auth/password-reset/confirm/', { uid, token, password });
  return response.data as { message: string };
};

export const googleLoginUser = async (credential: string) => {
  const response = await api.post('/api/auth/google/', { credential });
  return response.data;
};

export const logoutUser = async () => {
  const response = await api.post('/api/auth/logout/');
  return response.data;
};

/** Who is signed in.  If the server does not answer (it is restarting, the connection dropped), ask again for
 * about 15 seconds instead of treating the person as signed out: a refresh must never log anyone out. */
export const fetchCurrentUser = async (): Promise<{ authenticated: boolean; user: User | null }> => {
  for (let attempt = 0; ; attempt += 1) {
    try {
      const response = await api.get('/api/auth/me/');
      return response.data;
    } catch (error) {
      const status = (error as { response?: { status?: number } }).response?.status;
      const serverDown = status === undefined || status >= 500;
      if (!serverDown || attempt >= 7) throw error;
      await new Promise((resolve) => setTimeout(resolve, Math.min(500 * 2 ** attempt, 3000)));
    }
  }
};

export const fetchNotifications = async (): Promise<Notification[]> => {
  const response = await api.get<Notification[]>('/api/notifications/');
  return response.data;
};

export const updateMyCensus = async (id: number, data: Partial<CensusData>): Promise<CensusData> => {
  const response = await api.patch<CensusData>(`/api/census-admin/${id}/`, data);
  return response.data;
};

/** Every answer of the census with the copy of the passport. Empty answers are left out. */
export const createCensus = async (answers: Record<string, string | number | boolean | null>, passport: File): Promise<CensusData> => {
  const form = new FormData();
  Object.entries(answers).forEach(([field, value]) => value !== null && form.append(field, String(value)));
  form.append('passport_file', passport);
  return (await api.post<CensusData>('/api/censusdata/', form)).data;
};

export const passportFileUrl = (censusId: number) => `/api/census-admin/${censusId}/passport/`;

export const sendMyPassport = async (censusId: number, passport: File): Promise<CensusData> => {
  const form = new FormData();
  form.append('passport_file', passport);
  return (await api.post<CensusData>(passportFileUrl(censusId), form)).data;
};

export const fetchMembershipSummary = async (userId?: number): Promise<MembershipSummary> => {
  const response = await api.get<MembershipSummary>('/api/membership/payments/', { params: userId ? { user_id: userId } : undefined });
  return response.data;
};

export const recordMembershipPayment = async (data: { user_id: number; payment_month: string; amount?: number; currency?: string; note?: string }): Promise<MembershipSummary> => {
  const response = await api.post<MembershipSummary>('/api/membership/payments/', data);
  return response.data;
};

export const updateDuesStart = async (userId: number, month: string): Promise<MembershipSummary> => {
  const response = await api.patch<MembershipSummary>("/api/membership/payments/", { user_id: userId, dues_start: month });
  return response.data;
};

export const deleteMembershipPayment = async (userId: number, month: string): Promise<MembershipSummary> => {
  const response = await api.delete<MembershipSummary>("/api/membership/payments/", { data: { user_id: userId, payment_month: month } });
  return response.data;
};

export interface Treasury {
  currency: string;
  total_collected: number | string;
  collected_this_month: number | string;
  collected_this_year: number | string;
  outstanding: number | string;
  members: number;
  members_up_to_date: number;
  months: { month: string; amount: number | string }[];
  latest: { id: number; member: string; amount: number | string; payment_month: string; payment_date: string; recorded_by: string }[];
}

export const fetchTreasury = async (): Promise<Treasury> => (await api.get<Treasury>('/api/membership/treasury/')).data;

export const removePresident = async (): Promise<{ message: string }> => (await api.post<{ message: string }>('/api/admin/remove-president/')).data;

export const fetchDuesOverview = async (): Promise<DuesAccount[]> => {
  const response = await api.get<DuesAccount[]>("/api/membership/payments/", { params: { overview: 1 } });
  return response.data;
};

// ── Dues paid by bank transfer ───────────────────────────────────────────────
export interface BankDetails {
  account_holder: string;
  bank_name: string;
  iban: string;
  iban_display: string;
  instructions: string;
  configured: boolean;
}

export type PaymentClaimStatus = 'pending' | 'confirmed' | 'rejected';

export interface PaymentClaim {
  id: number;
  user_id: number | null;
  member_name: string;
  email: string;
  months: { month: string; amount: string }[];
  amount: string;
  currency: string;
  symbol: string;
  paid_amount: string | null;
  note: string;
  status: PaymentClaimStatus;
  reason: string;
  created_at: string;
  reviewed_at: string | null;
  reviewed_by: string;
  receipt_url: string;
  receipt_is_pdf: boolean;
}

export interface PayableMonth {
  month: string;
  amount: string | number;
  status: 'late' | 'partial' | 'current' | 'ahead';
}

export interface MyPaymentClaims {
  claims: PaymentClaim[];
  payable_months: PayableMonth[];
  bank: BankDetails;
}

export const fetchBankDetails = async (): Promise<BankDetails> => (await api.get<BankDetails>('/api/membership/bank/')).data;

export const updateBankDetails = async (data: Pick<BankDetails, 'account_holder' | 'bank_name' | 'iban' | 'instructions'>): Promise<BankDetails> =>
  (await api.put<BankDetails>('/api/membership/bank/', data)).data;

export const fetchMyPaymentClaims = async (): Promise<MyPaymentClaims> => (await api.get<MyPaymentClaims>('/api/membership/claims/')).data;

export const fetchAllPaymentClaims = async (status?: PaymentClaimStatus): Promise<PaymentClaim[]> =>
  (await api.get<PaymentClaim[]>('/api/membership/claims/', { params: { all: 1, status } })).data;

export const sendPaymentClaim = async (months: string[], receipt: File, note: string, currency = 'TRY'): Promise<PaymentClaim> => {
  const form = new FormData();
  months.forEach((month) => form.append('months', month));
  form.append('currency', currency);
  form.append('receipt', receipt);
  form.append('note', note);
  return (await api.post<PaymentClaim>('/api/membership/claims/', form)).data;
};

export const reviewPaymentClaim = async (id: number, action: 'confirm' | 'reject', reason = ''): Promise<PaymentClaim> =>
  (await api.post<PaymentClaim>(`/api/membership/claims/${id}/review/`, { action, reason })).data;

/** Receipts are private: they are downloaded with the session cookie, then shown from memory. */
export const fetchReceiptBlob = async (url: string): Promise<Blob> => (await api.get<Blob>(url, { responseType: 'blob' })).data;

export const markNotificationsRead = async () => {
  await api.post("/api/notifications/");
};

export const markNotificationRead = async (id: number) => {
  await api.patch(`/api/notifications/${id}/`);
};

export const deleteNotification = async (id: number) => {
  await api.delete(`/api/notifications/${id}/`);
};

export const deleteAllNotifications = async () => {
  await api.delete('/api/notifications/');
};

// ── President & Admin Management API ─────────────────────────────────────────

export const fetchPendingAccounts = async () => {
  const response = await api.get('/api/admin/pending-accounts/');
  return response.data;
};

export const approveAccount = async (userId: number, action: 'approve' | 'reject') => {
  const response = await api.post(`/api/admin/approve-account/${userId}/`, { action });
  return response.data;
};

export const assignPresident = async (payload: { census_id?: number; user_id?: number }) => {
  const response = await api.post('/api/admin/assign-president/', payload);
  return response.data;
};

export const fetchMandates = async (): Promise<Mandate[]> => {
  const response = await api.get('/api/admin/mandates/');
  return response.data;
};

export const createNewMandate = async (data: { title: string; academic_year: string; president_name?: string; start_date?: string; end_date?: string; description?: string }) => {
  const response = await api.post('/api/admin/mandates/', data);
  return response.data;
};

export const updateMandate = async (id: number, data: { title: string; academic_year: string; start_date: string; end_date: string }): Promise<Mandate> => {
  const response = await api.patch<Mandate>(`/api/admin/mandates/${id}/`, data);
  return response.data;
};

export const deleteMandate = async (id: number) => {
  await api.delete(`/api/admin/mandates/${id}/`);
};

export const transferMemberToAlumni = async (memberId: number) => {
  const response = await api.post(`/api/admin/members/${memberId}/transfer-alumni/`);
  return response.data;
};

export const fetchPassportAlerts = async (): Promise<PassportAlert[]> => {
  const response = await api.get('/api/admin/passport-alerts/');
  return response.data;
};

export const fetchAdminCensusData = async (): Promise<CensusData[]> => {
  const response = await api.get('/api/census-admin/');
  const data = response.data;
  return Array.isArray(data) ? data : data.results ?? [];
};

export const updateAdminCensusData = async (id: number, data: Partial<CensusData>): Promise<CensusData> => {
  const response = await api.patch(`/api/census-admin/${id}/`, data);
  return response.data;
};

/** Form data for a record with a picture; empty answers are sent so they can be cleared. */
const recordFormData = (values: object, image?: File | null) => {
  const formData = new FormData();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined) formData.append(key, value === null ? '' : String(value));
  });
  if (image) formData.append('image', image);
  return formData;
};

/** Creates the record, or updates it when it already has an id. */
const saveRecord = async <T>(url: string, id: number | null, values: object, image?: File | null): Promise<T> => {
  const data = recordFormData(values, image);
  const response = id ? await api.patch<T>(`${url}${id}/`, data) : await api.post<T>(url, data);
  return response.data;
};

export type EventDraft = Pick<Event, 'title' | 'description' | 'category' | 'date' | 'time' | 'location' | 'is_active'> & { capacity: string };
export const saveEvent = (id: number | null, values: Partial<EventDraft>, image?: File | null) => saveRecord<Event>('/api/events/', id, values, image);
export const deleteEvent = (id: number) => api.delete(`/api/events/${id}/`);
export const getEventParticipants = async (id: number): Promise<EventRegistration[]> => (await api.get<EventRegistration[]>(`/api/events/${id}/registrations/`)).data;

export type NewsDraft = Pick<NewsArticle, 'title' | 'excerpt' | 'content' | 'is_active'>;
export const saveNews = (id: number | null, values: Partial<NewsDraft>, image?: File | null) => saveRecord<NewsArticle>('/api/news/', id, values, image);
export const deleteNews = (id: number) => api.delete(`/api/news/${id}/`);

export type BrandDraft = Required<Omit<Brand, 'id' | 'image' | 'image_url' | 'articles'>>;
export const saveBrand = (id: number | null, values: BrandDraft, image?: File | null) => saveRecord<Brand>('/api/marketplace/brands/', id, values, image);
export const deleteBrand = (id: number) => api.delete(`/api/marketplace/brands/${id}/`);

export type ArticleDraft = { brand: number; name: string; price: string; currency: string; short_description: string };
export const saveArticle = (id: number | null, values: ArticleDraft, image?: File | null) => saveRecord<Article>('/api/marketplace/articles/', id, values, image);
export const deleteArticle = (id: number) => api.delete(`/api/marketplace/articles/${id}/`);

const committeeMemberFormData = (data: Partial<Member>, imageFile?: File | null) => {
  const formData = new FormData();
  Object.entries(data).forEach(([key, value]) => {
    if (key !== 'image' && key !== 'image_url' && value !== undefined && value !== null) {
      formData.append(key, typeof value === 'object' ? JSON.stringify(value) : String(value));
    }
  });
  if (imageFile) formData.append('image', imageFile);
  return formData;
};

export const createCommitteeMember = async (data: Partial<Member>, imageFile?: File | null): Promise<Member> => {
  const response = await api.post<Member>('/api/members/', committeeMemberFormData(data, imageFile));
  return response.data;
};

export const updateCommitteeMember = async (id: number, data: Partial<Member>, imageFile?: File | null): Promise<Member> => {
  const response = await api.patch<Member>(`/api/members/${id}/`, committeeMemberFormData(data, imageFile));
  return response.data;
};

export const deleteCommitteeMember = async (id: number) => {
  await api.delete(`/api/members/${id}/`);
};

export interface ChatDocument {
  name: string;
  text: string;
  truncated: boolean;
}

/** Reads the text of a file before it is joined to a question. The server does not keep it. */
export const readChatDocument = async (file: File, signal?: AbortSignal): Promise<ChatDocument> => {
  const data = new FormData();
  data.append('file', file);
  return (await api.post<ChatDocument>('/api/chatbot/document/', data, { signal })).data;
};

/** Asks Nika a question, with the last messages so that she can follow the conversation. */
export const askChatbot = async (
  question: { message: string; document?: ChatDocument; history: { role: 'user' | 'assistant'; content: string; document?: ChatDocument }[] },
  signal?: AbortSignal,
): Promise<string> => (await api.post<{ reply?: string }>('/api/chatbot/', question, { signal })).data.reply ?? '';

// ── General Public & Content API calls ─────────────────────────────────────────

export const getOpportunities = async (): Promise<Opportunity[]> => {
  const response = await api.get('/api/opportunities/');
  const data = response.data;
  return Array.isArray(data) ? data : data.results ?? [];
};

export const createOpportunity = async (data: Partial<Opportunity>): Promise<Opportunity> => {
  const response = await api.post<Opportunity>('/api/opportunities/', data);
  return response.data;
};

export const updateOpportunity = async (id: number, data: Partial<Opportunity>): Promise<Opportunity> => {
  const response = await api.patch<Opportunity>(`/api/opportunities/${id}/`, data);
  return response.data;
};

export const deleteOpportunity = async (id: number) => {
  await api.delete(`/api/opportunities/${id}/`);
};

export const getEvents = async (): Promise<Event[]> => {
  const response = await api.get('/api/events/');
  const data = response.data;
  return Array.isArray(data) ? data : data.results ?? [];
};

export const getEventById = async (id: number): Promise<Event> => {
  const response = await api.get<Event>(`/api/events/${id}/`);
  return response.data;
};

export const getEventRegistration = async (id: number): Promise<EventRegistrationState> => {
  const response = await api.get<EventRegistrationState>(`/api/events/${id}/registration/`);
  return response.data;
};

export const registerForEvent = async (id: number, data: { name: string; email: string; phone?: string }): Promise<EventRegistrationState> => {
  const response = await api.post<EventRegistrationState>(`/api/events/${id}/registration/`, data);
  return response.data;
};

export const unregisterFromEvent = async (id: number): Promise<EventRegistrationState> => {
  const response = await api.delete<EventRegistrationState>(`/api/events/${id}/registration/`);
  return response.data;
};

export const getNewsArticleById = async (id: number): Promise<NewsArticle> => {
  const response = await api.get<NewsArticle>(`/api/news/${id}/`);
  return response.data;
};

export const getNews = async (): Promise<NewsArticle[]> => {
  const response = await api.get('/api/news/');
  const data = response.data;
  return Array.isArray(data) ? data : data.results ?? [];
};

export const getMembers = async (): Promise<Member[]> => {
  const response = await api.get('/api/members/');
  const data = response.data;
  return Array.isArray(data) ? data : data.results ?? [];
};

export const getPartners = async (): Promise<Partner[]> => {
  const response = await api.get('/api/partners/');
  const data = response.data;
  return Array.isArray(data) ? data : data.results ?? [];
};

export const getAlumni = async (): Promise<AlumniMember[]> => {
  const response = await api.get('/api/alumni/');
  const data = response.data;
  return Array.isArray(data) ? data : data.results ?? [];
};

export interface ServiceGuide {
  id: number;
  title: string;
  summary: string;
  icon: 'passport' | 'residence' | 'card' | 'bus' | 'health' | 'money' | 'home' | 'school' | 'info';
  steps: { id: number; title: string; points: string[]; order: number }[];
  documents: string[];
  notes: string[];
  order: number;
  updated_at: string;
}

export interface ShuttleLine {
  id: number;
  name: string;
  area: string;
  kind: 'circular' | 'city';
  stops: string[];
  weekday: string;
  saturday: string;
  sunday: string;
  city_to_campus: string;
  order: number;
}

export interface FacultyDepartment {
  id: number;
  name: string;
  description: string;
  teaching_language: string;
  duration: string;
  head: string;
  official_url: string;
}

export interface Faculty {
  id: number;
  name: string;
  area: 'sciences' | 'technology' | 'business' | 'humanities' | 'social' | 'arts' | 'health';
  icon: string;
  description: string;
  teaching_language: string;
  duration: string;
  dean: string;
  official_url: string;
  departments: FacultyDepartment[];
  congolese_students: number;
}

export const getFaculties = async (): Promise<Faculty[]> => (await api.get<Faculty[]>('/api/faculties/')).data;
export const getServiceGuides = async (): Promise<ServiceGuide[]> => (await api.get<ServiceGuide[]>('/api/services/')).data;
export const getShuttleLines = async (): Promise<ShuttleLine[]> => (await api.get<ShuttleLine[]>('/api/shuttle-lines/')).data;

export const getFAQs = async (): Promise<FAQ[]> => {
  const response = await api.get('/api/faqs/');
  const data = response.data;
  return Array.isArray(data) ? data : data.results ?? [];
};

export const getDocuments = async (): Promise<Document[]> => {
  const response = await api.get('/api/documents/');
  const data = response.data;
  return Array.isArray(data) ? data : data.results ?? [];
};

export const getGalleryHighlights = async (): Promise<GalleryHighlight[]> => {
  const response = await api.get<PaginatedResponse<GalleryHighlight> | GalleryHighlight[]>('/api/gallery/highlights/');
  const data = response.data;
  return Array.isArray(data) ? data : data.results ?? [];
};

export const getBrands = async (): Promise<Brand[]> => {
  const response = await api.get<PaginatedResponse<Brand> | Brand[]>('/api/marketplace/brands/');
  const data = response.data;
  return Array.isArray(data) ? data : data.results ?? [];
};

export default api;


// ── Presidency live database console ─────────────────────────────────────────

export interface DatabaseField {
  name: string;
  column: string | null;
  label: string;
  type: string;
  null: boolean;
  blank: boolean;
  primary_key: boolean;
  editable: boolean;
  required: boolean;
  max_length: number | null;
  choices: Array<{ value: string; label: string }>;
  relation: string | null;
  sensitive: boolean;
  help_text: string;
}

export interface DatabaseTable {
  table: string;
  model: string | null;
  model_slug: string | null;
  app: string | null;
  label: string;
  category: 'application' | 'framework-internal' | 'database-internal';
  operations: string[];
  fields: DatabaseField[];
}

export interface DatabaseSchema {
  engine: string;
  tables: DatabaseTable[];
  application_models: number;
  security_note: string;
}

export interface DatabaseRecordPage {
  results: Array<Record<string, unknown>>;
  count: number;
  page: number;
  page_size: number;
  model: string;
}

export interface PassportReminderResult {
  command: string;
  action: 'preview' | 'send';
  output: string;
}

export const fetchDatabaseSchema = async (): Promise<DatabaseSchema> => {
  const response = await api.get<DatabaseSchema>('/api/admin/database/');
  return response.data;
};

export const fetchDatabaseRecords = async (model: string, page = 1, query = ''): Promise<DatabaseRecordPage> => {
  const response = await api.get<DatabaseRecordPage>(`/api/admin/database/${encodeURIComponent(model)}/`, {
    params: { page, page_size: 25, ...(query ? { q: query } : {}) },
  });
  return response.data;
};

export const createDatabaseRecord = async (model: string, data: FormData | Record<string, unknown>) => {
  const response = await api.post(`/api/admin/database/${encodeURIComponent(model)}/`, data);
  return response.data;
};

export const updateDatabaseRecord = async (model: string, id: number | string, data: FormData | Record<string, unknown>) => {
  const response = await api.patch(`/api/admin/database/${encodeURIComponent(model)}/${encodeURIComponent(String(id))}/`, data);
  return response.data;
};

export const deleteDatabaseRecord = async (model: string, id: number | string) => {
  await api.delete(`/api/admin/database/${encodeURIComponent(model)}/${encodeURIComponent(String(id))}/`);
};

export const markDatabaseMessageRead = async (id: number | string) => {
  const response = await api.patch(`/api/admin/database/communications_message/${encodeURIComponent(String(id))}/`, { is_read: true });
  return response.data;
};

export const runPassportReminderCommand = async (action: 'preview' | 'send', confirmed = false): Promise<PassportReminderResult> => {
  const response = await api.post<PassportReminderResult>('/api/admin/database/commands/passport-reminders/', { action, confirmed });
  return response.data;
};


export const fetchAuthProviderConfig = async (): Promise<{ google_enabled: boolean; google_client_id: string }> => {
  const response = await api.get('/api/auth/providers/');
  return response.data;
};

export interface AboutItem { title: string; text: string }
export interface AboutActivity extends AboutItem { link: string }
export interface AboutMilestone extends AboutItem { year: string }

export interface AboutContent {
  title: string;
  intro: string;
  hero_image: string | null;
  mission_title: string;
  mission_text: string;
  mission_points: string[];
  mission_quote: string;
  activities: AboutActivity[];
  values: AboutItem[];
  president_quote: string;
  advisor_name: string;
  advisor_role: string;
  advisor_text: string;
  advisor_photo: string | null;
  history: AboutMilestone[];
  cta_title: string;
  cta_text: string;
  updated_at: string;
}

export const getAboutContent = async (): Promise<AboutContent> => (await api.get<AboutContent>('/api/about/')).data;

/** Saves the About page. Pictures go in a form; lists are then sent as JSON text. */
export const updateAboutContent = async (
  content: Partial<AboutContent>,
  pictures: { hero_image?: File | null; advisor_photo?: File | null; remove_hero_image?: boolean; remove_advisor_photo?: boolean } = {},
): Promise<AboutContent> => {
  const { hero_image: _hero, advisor_photo: _advisor, updated_at: _updated, ...texts } = content;
  const hasFiles = Boolean(pictures.hero_image || pictures.advisor_photo);
  if (!hasFiles) {
    const body = { ...texts, remove_hero_image: pictures.remove_hero_image, remove_advisor_photo: pictures.remove_advisor_photo };
    return (await api.patch<AboutContent>('/api/about/', body)).data;
  }
  const form = new FormData();
  Object.entries(texts).forEach(([key, value]) => form.append(key, typeof value === 'string' ? value : JSON.stringify(value)));
  if (pictures.hero_image) form.append('hero_image', pictures.hero_image);
  if (pictures.advisor_photo) form.append('advisor_photo', pictures.advisor_photo);
  if (pictures.remove_hero_image) form.append('remove_hero_image', 'true');
  if (pictures.remove_advisor_photo) form.append('remove_advisor_photo', 'true');
  return (await api.patch<AboutContent>('/api/about/', form)).data;
};
