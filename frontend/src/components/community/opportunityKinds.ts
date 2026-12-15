import { Briefcase, GraduationCap, Lightbulb, Sparkles, Users, type LucideIcon } from 'lucide-react';
import type { Opportunity } from '@/api/api';

/** The kinds of opportunity, in the order members see them. */
export const OPPORTUNITY_KINDS: { key: Opportunity['opportunity_type']; icon: LucideIcon }[] = [
  { key: 'scholarship', icon: GraduationCap },
  { key: 'internship', icon: Users },
  { key: 'job', icon: Briefcase },
  { key: 'project', icon: Lightbulb },
  { key: 'other', icon: Sparkles },
];
