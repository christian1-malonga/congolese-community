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
  is_staff: boolean;
}

export interface Article {
  id: number;
  name: string;
  short_description: string;
  price: string;
  image: string;
  image_url?: string;
}

export type Product = Article;

export interface Brand {
  id: number;
  name: string;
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
}

export interface GalleryHighlight {
  id: number;
  title: string;
  description: string;
  cover_image: string;
  cover_image_url: string;
  images: GalleryImage[];
  created_at: string;
}

export interface CensusData {
  id?: number;
  first_name: string;
  last_name: string;
  gender: string;
  place_of_birth: string;
  date_of_birth: string;
  status: string;
  other_status?: string;
  student_number?: string;
  home_country_residence: string;
  street_name?: string;
  building_name?: string;
  apartment_number?: string;
  city_of_residence: string;
  email: string;
  phone_number?: string;
  whatsapp_number?: string;
  field_of_study: string;
  level_of_study?: string;
  year_of_arrival?: string;
  passport_number?: string;
  passport_expiration_date?: string;
  is_ill: boolean;
  illness_type?: string;
  other_illness?: string;
  father_name: string;
  father_phone: string;
  mother_name: string;
  mother_phone: string;
  submitted_at?: string;
}
