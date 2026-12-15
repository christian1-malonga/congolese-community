import { Bus, CreditCard, GraduationCap, HeartPulse, Home, IdCard, Info, Landmark, Wallet, type LucideIcon } from 'lucide-react';
import type { ServiceGuide } from '@/api/api';

/** The icon chosen in the admin for each guide. */
export const GUIDE_ICONS: Record<ServiceGuide['icon'], LucideIcon> = {
  passport: IdCard, residence: Landmark, card: CreditCard, bus: Bus, health: HeartPulse, money: Wallet, home: Home, school: GraduationCap, info: Info,
};
