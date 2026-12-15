import {
  BookOpen, Building2, Clapperboard, Cog, Cpu, Dumbbell, FlaskConical, GraduationCap, HeartPulse, Languages, Leaf,
  Palette, PawPrint, Pill, Plane, Scale, Smile, Sprout, Stethoscope, TrendingUp, Users, type LucideIcon,
} from 'lucide-react';
import type { Faculty } from '@/api/api';

export type Area = Faculty['area'];

/** The icon chosen in the admin for each faculty. */
export const FACULTY_ICONS: Record<string, LucideIcon> = {
  education: GraduationCap, health: HeartPulse, social: Users, art: Palette, law: Scale, business: TrendingUp,
  engineering: Cog, media: Clapperboard, architecture: Building2, computer: Cpu, environment: Leaf,
  science: FlaskConical, language: Languages, sport: Dumbbell, medicine: Stethoscope, tourism: Plane,
  agriculture: Sprout, veterinary: PawPrint, theology: BookOpen, pharmacy: Pill, dentistry: Smile,
};

export const AREAS: Area[] = ['health', 'technology', 'business', 'sciences', 'social', 'humanities', 'arts'];

/** Colours of each area: the icon tile and the small badge. */
export const AREA_TONES: Record<Area, { tile: string; badge: string }> = {
  health: { tile: 'bg-rose-100 text-rose-700', badge: 'bg-rose-50 text-rose-700 ring-rose-200' },
  technology: { tile: 'bg-sky-100 text-sky-700', badge: 'bg-sky-50 text-sky-700 ring-sky-200' },
  business: { tile: 'bg-amber-100 text-amber-800', badge: 'bg-amber-50 text-amber-800 ring-amber-200' },
  sciences: { tile: 'bg-emerald-100 text-emerald-700', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  social: { tile: 'bg-violet-100 text-violet-700', badge: 'bg-violet-50 text-violet-700 ring-violet-200' },
  humanities: { tile: 'bg-indigo-100 text-indigo-700', badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200' },
  arts: { tile: 'bg-fuchsia-100 text-fuchsia-700', badge: 'bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-200' },
};

export const NEU_WEBSITE = 'https://neu.edu.tr/?lang=en';

export const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
