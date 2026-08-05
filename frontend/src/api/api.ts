import axios from 'axios';
import { GalleryHighlight, Brand, PaginatedResponse } from '@/types';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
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
  is_active: boolean;
  created_at: string;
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

// ── API calls ────────────────────────────────────────────────────────────────

export const getOpportunities = async (): Promise<Opportunity[]> => {
  const response = await api.get('/api/opportunities/');
  const data = response.data;
  return Array.isArray(data) ? data : data.results ?? [];
};

export const getEvents = async (): Promise<Event[]> => {
  const response = await api.get('/api/events/');
  const data = response.data;
  return Array.isArray(data) ? data : data.results ?? [];
};

export const getNews = async (): Promise<NewsArticle[]> => {
  const response = await api.get('/api/news/');
  const data = response.data;
  return Array.isArray(data) ? data : data.results ?? [];
};

export const getDocuments = async (): Promise<Document[]> => {
  const response = await api.get('/api/documents/');
  const data = response.data;
  return Array.isArray(data) ? data : data.results ?? [];
};

export const getContributions = async (): Promise<Contribution[]> => {
  const response = await api.get('/api/contributions/');
  return response.data;
};

export const getElections = async (): Promise<Election[]> => {
  const response = await api.get('/api/elections/');
  return response.data;
};

export const getElectionById = async (id: number): Promise<Election> => {
  const response = await api.get(`/api/elections/${id}/`);
  return response.data;
};

export const castVote = async (electionId: number, candidateId: number): Promise<Vote> => {
  const response = await api.post('/api/votes/', { election: electionId, candidate: candidateId });
  return response.data;
};

export const getMyMandates = async (): Promise<MemberMandate[]> => {
  const response = await api.get('/api/mandates/');
  return response.data;
};

export const getMyPayments = async (): Promise<Payment[]> => {
  const response = await api.get('/api/membership-payments/');
  return response.data;
};

export const getMyPrivateDocuments = async (): Promise<Document[]> => {
  const response = await api.get('/api/private-documents/');
  return response.data;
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
