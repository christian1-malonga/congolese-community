import { HeartHandshake } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Shown above every form where members write: complaints yes, insults no. */
export const RespectNotice = ({ className, complaint = false }: { className?: string; complaint?: boolean }) => (
  <div className={cn('flex items-start gap-3 rounded-xl border border-congo-yellow/40 bg-congo-yellow/10 p-4 text-sm', className)}>
    <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-congo-red" aria-hidden="true" />
    <p>
      <strong>Restons respectueux.</strong>{' '}
      {complaint
        ? 'Une plainte ou une critique est la bienvenue, mais jamais avec des insultes : décrivez le problème calmement, et le bureau pourra vraiment y répondre.'
        : 'Pas d’insulte ni de moquerie envers qui que ce soit.'}{' '}
      Un message injurieux est refusé automatiquement.
    </p>
  </div>
);
