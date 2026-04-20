import axios from 'axios';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  // withCredentials: true, // Not needed for token authentication
});

// Interfaces
export interface Faculty {
  id: number;
  name: string;
}

export interface Department {
  id: number;
  name: string;
  faculty: number; // Assuming the faculty ID is stored here
}

export interface Candidate {
  id: number;
  name: string;
  platform: string;
  photo: string;
  votes_count?: number; // Added vote count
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
  has_voted?: boolean; // Added has_voted
  total_votes?: number; // Added total_votes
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

// API Calls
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
  is_active: boolean;
  created_at: string;
}

// API Calls
export const getOpportunities = async (): Promise<Opportunity[]> => {
  const response = await api.get('/api/opportunities/');
  return response.data;
};

export const getDocuments = async (): Promise<Document[]> => {
  const response = await api.get('/api/documents/');
  return response.data;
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

export const getMediaUrl = (path: string | null | undefined) => {
  if (!path) return '/placeholder.svg';
  if (path.startsWith('http')) return path;
  
  const normalizedPath = path.startsWith('/') ? path.substring(1) : path;
  
  if (normalizedPath.startsWith('media/')) {
    return `${API_BASE_URL}/${normalizedPath}`;
  }
  
  return `${API_BASE_URL}/media/${normalizedPath}`;
};

export default api;
