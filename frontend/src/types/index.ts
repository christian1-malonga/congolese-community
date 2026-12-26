export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ContentPage {
  id?: number;
  title: string;
  content: string;
  created_at?: string;
  updated_at?: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  role: 'visitor' | 'member' | 'user' | 'president' | 'admin';
  approval_status: 'pending' | 'approved' | 'rejected';
  is_superuser?: boolean;
  census_record?: CensusData | null;
}

export interface Article {
  id: number;
  name: string;
  short_description: string;
  price: string;
  currency?: string;
  image: string;
  image_url?: string;
}

export type Product = Article;

export type BrandCategory = 'food' | 'fashion' | 'beauty' | 'services' | 'tech' | 'events' | 'other';

export interface Brand {
  id: number;
  name: string;
  category: BrandCategory;
  short_tagline: string;
  full_description: string;
  owner_position: string;
  owner_name: string;
  whatsapp_number: string;
  instagram_link?: string;
  tiktok_link?: string;
  image: string;
  image_url?: string;
  articles?: Article[];
}

export type Business = Brand;

export interface GalleryImage {
  id: number;
  highlight: number;
  image: string;
  image_url: string;
  caption?: string;
  likes_count: number;
  saves_count: number;
  uploaded_at: string;
  media_type?: 'image' | 'video';
  poster_url?: string | null;
}

export interface GalleryHighlight {
  id: number;
  title: string;
  description: string;
  cover_image: string;
  cover_image_url: string;
  images: GalleryImage[];
  event_date?: string | null;
  created_at: string;
}

export interface CensusData {
  id?: number;
  user?: number | null;
  first_name: string;
  last_name: string;
  post_name?: string;
  gender: string;
  place_of_birth: string;
  date_of_birth: string;
  status: 'student' | 'worker';
  other_status?: string;
  student_number?: string;
  faculty?: string;
  department?: string;
  profession?: string;
  home_country_residence: string;
  street_name?: string; // Avenue name
  building_name?: string;
  apartment_number?: string;
  door_number?: string;
  city_of_residence: string; // Lefkoşa, Girne, Lefke, Mağusa, Güzelyurt
  latitude?: number | null;
  longitude?: number | null;
  email: string;
  phone_number?: string;
  whatsapp_number?: string;
  level_of_study?: string;
  year_of_arrival?: string;
  passport_number?: string;
  passport_expiration_date?: string;
  has_passport_file?: boolean;
  is_ill: boolean;
  illness_type?: string;
  other_illness?: string;
  father_name?: string;
  father_phone?: string;
  mother_name?: string;
  mother_phone?: string;
  submitted_at?: string;
  president_designated_at?: string;
}

export interface Mandate {
  id: number;
  title: string;
  academic_year: string;
  president_name?: string;
  start_date?: string;
  end_date?: string;
  is_current: boolean;
  description?: string;
  created_at: string;
}

export interface PassportAlert {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone_number?: string;
  whatsapp_number?: string;
  passport_number?: string;
  passport_expiration_date: string;
  days_remaining: number;
  is_expired: boolean;
}
