import type { ReactNode } from 'react';
import { KeepNames } from '@/components/KeepNames';
import { frenchSpaces } from '@/lib/typography';

/** The dark top of the community pages: a small label, a title, a sentence and optional figures. */
export const PageIntro = ({ eyebrow, title, description, stats, children }: {
  eyebrow: string;
  title: string;
  description: string;
  stats?: { value: string | number; label: string }[];
  children?: ReactNode;
}) => (
  <section className="relative overflow-hidden bg-hero text-primary-foreground">
    <div className="section-container relative py-16 text-center md:py-20 lg:py-24">
      <div className="congo-stripe mx-auto mb-6 w-24 rounded-full" />
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary-foreground/70"><KeepNames>{eyebrow}</KeepNames></p>
      <h1 className="mx-auto mt-3 max-w-3xl text-balance font-heading text-4xl font-bold leading-tight lg:text-5xl"><KeepNames>{frenchSpaces(title)}</KeepNames></h1>
      <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-primary-foreground/85 md:text-lg"><KeepNames>{frenchSpaces(description)}</KeepNames></p>
      {stats && stats.length > 0 && (
        <dl className="mx-auto mt-8 flex max-w-2xl flex-wrap justify-center gap-3">
          {stats.map(({ value, label }) => (
            <div key={label} className="min-w-28 rounded-2xl border border-white/15 bg-white/10 px-5 py-3 backdrop-blur">
              <dt className="sr-only">{label}</dt>
              <dd className="font-heading text-2xl font-bold">{value}</dd>
              <dd className="text-xs font-semibold uppercase tracking-wider text-primary-foreground/70">{label}</dd>
            </div>
          ))}
        </dl>
      )}
      {children}
    </div>
  </section>
);

/** A light closing block that points to the committee. */
export const ContactBand = ({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action: ReactNode }) => (
  <section className="section-container pb-20">
    <div className="flex flex-col items-center gap-6 rounded-3xl border border-congo-blue/20 bg-congo-blue/5 px-6 py-10 text-center md:flex-row md:px-12 md:text-left">
      <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-congo-blue text-white" aria-hidden="true">{icon}</span>
      <div className="min-w-0 flex-1">
        <h2 className="text-2xl md:text-3xl"><KeepNames>{frenchSpaces(title)}</KeepNames></h2>
        <p className="mt-2 max-w-2xl leading-relaxed text-muted-foreground"><KeepNames>{frenchSpaces(text)}</KeepNames></p>
      </div>
      <div className="shrink-0">{action}</div>
    </div>
  </section>
);
