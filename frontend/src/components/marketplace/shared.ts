import { Camera, Laptop, Shirt, Sparkles, Store, UtensilsCrossed, Wrench, type LucideIcon } from 'lucide-react';
import { getMediaUrl } from '@/api/api';
import type { BrandCategory } from '@/types';

/** The categories a business can belong to, in the order visitors see them. */
export const BRAND_CATEGORIES: { key: BrandCategory; icon: LucideIcon }[] = [
  { key: 'food', icon: UtensilsCrossed },
  { key: 'fashion', icon: Shirt },
  { key: 'beauty', icon: Sparkles },
  { key: 'services', icon: Wrench },
  { key: 'tech', icon: Laptop },
  { key: 'events', icon: Camera },
  { key: 'other', icon: Store },
];

export const categoryIcon = (key?: BrandCategory) => BRAND_CATEGORIES.find((category) => category.key === key)?.icon ?? Store;

/** wa.me only accepts digits: no « + », spaces or dashes. */
export const whatsappLink = (phone: string, message?: string) =>
  `https://wa.me/${phone.replace(/\D/g, '').replace(/^00/, '')}${message ? `?text=${encodeURIComponent(message)}` : ''}`;

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join('').toUpperCase();

export const picture = (item: { image_url?: string; image: string }) => getMediaUrl(item.image_url || item.image);
