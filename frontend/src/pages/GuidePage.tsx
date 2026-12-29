import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ExternalLink, Plane, RotateCcw } from 'lucide-react';
import { fetchGuide, type GuideStep } from '@/api/community';
import { Button } from '@/components/ui/button';
import { ContactBand, PageIntro } from '@/components/community/PageIntro';
import { frenchSpaces } from '@/lib/typography';
import { cn } from '@/lib/utils';

const PHASES: { key: GuideStep['phase']; title: string; text: string }[] = [
  { key: 'before', title: 'Avant le départ', text: 'Ce qu’il faut préparer avant de prendre l’avion.' },
  { key: 'arrival', title: 'Les premiers jours', text: 'Vos premières démarches en arrivant.' },
  { key: 'first_month', title: 'Le premier mois', text: 'Les papiers et l’installation.' },
  { key: 'daily', title: 'La vie de tous les jours', text: 'Les bons réflexes pour toute l’année.' },
];

const STORAGE_KEY = 'neuca-guide-done';

const readDone = (): number[] => {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(value) ? value.filter((item) => typeof item === 'number') : [];
  } catch {
    return [];
  }
};

const StepLink = ({ step }: { step: GuideStep }) => {
  if (!step.link_url) return null;
  const label = step.link_label || 'En savoir plus';
  const className = 'mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-congo-blue hover:underline';
  return step.link_url.startsWith('/')
    ? <Link to={step.link_url} className={className}>{label}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
    : <a href={step.link_url} target="_blank" rel="noopener noreferrer" className={className}>{label}<ExternalLink className="h-4 w-4" aria-hidden="true" /></a>;
};

/** The newcomer's guide: steps edited by the bureau, ticked off on this device. */
export const GuidePage = () => {
  const [steps, setSteps] = useState<GuideStep[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState<number[]>(readDone);

  useEffect(() => {
    fetchGuide().then(setSteps).catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(done));
  }, [done]);

  const toggle = (id: number) => setDone((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));
  const doneCount = useMemo(() => (steps ?? []).filter((step) => done.includes(step.id)).length, [steps, done]);
  const total = steps?.length ?? 0;
  const percent = total ? Math.round((doneCount / total) * 100) : 0;

  return (
    <div className="min-h-screen bg-background">
      <PageIntro
        eyebrow="Bienvenue à Chypre du Nord"
        title="Guide du nouvel arrivant"
        description="Toutes les étapes pour bien commencer, du départ jusqu’à la vie de tous les jours. Cochez ce que vous avez déjà fait."
      />

      <section className="section-container py-12 md:py-16">
        {steps === null ? (
          failed ? <p className="py-16 text-center text-muted-foreground">Le guide n’a pas pu être chargé. Réessayez dans un instant.</p> : (
            <div className="space-y-4">{[1, 2, 3].map((item) => <div key={item} className="h-32 animate-pulse rounded-3xl bg-muted" />)}</div>
          )
        ) : (
          <>
            <div className="sticky top-20 z-10 mx-auto mb-10 max-w-3xl rounded-2xl border border-border bg-card/95 p-4 shadow-[var(--shadow-card)] backdrop-blur lg:top-24">
              <div className="flex items-center justify-between gap-4 text-sm font-semibold">
                <span>{`${doneCount} étape${doneCount > 1 ? 's' : ''} terminée${doneCount > 1 ? 's' : ''} sur ${total}`}</span>
                <span className="flex items-center gap-3">
                  <span className="text-congo-blue">{`${percent}\u00a0%`}</span>
                  {doneCount > 0 && (
                    <button type="button" onClick={() => setDone([])} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Recommencer
                    </button>
                  )}
                </span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label="Avancement du guide">
                <div className="h-full rounded-full bg-gradient-to-r from-congo-blue to-emerald-500 transition-all" style={{ width: `${percent}%` }} />
              </div>
            </div>

            <div className="mx-auto max-w-3xl space-y-12">
              {PHASES.map((phase, phaseIndex) => {
                const phaseSteps = steps.filter((step) => step.phase === phase.key);
                if (phaseSteps.length === 0) return null;
                return (
                  <div key={phase.key}>
                    <div className="mb-5 flex items-center gap-4">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-congo-blue font-heading text-xl font-bold text-white">{phaseIndex + 1}</span>
                      <div>
                        <h2 className="text-2xl md:text-3xl">{phase.title}</h2>
                        <p className="text-sm text-muted-foreground">{phase.text}</p>
                      </div>
                    </div>
                    <ol className="space-y-3 border-l-2 border-congo-blue/20 pl-5 md:ml-6 md:pl-8">
                      {phaseSteps.map((step) => {
                        const checked = done.includes(step.id);
                        return (
                          <li key={step.id} className={cn('relative rounded-2xl border bg-card p-5 shadow-[var(--shadow-card)] transition-colors', checked ? 'border-emerald-500/40 bg-emerald-50/60 dark:bg-emerald-950/20' : 'border-border')}>
                            <span className={cn('absolute -left-[1.85rem] top-6 h-3 w-3 rounded-full ring-4 ring-background md:-left-[2.6rem]', checked ? 'bg-emerald-500' : 'bg-congo-blue')} aria-hidden="true" />
                            <div className="flex items-start gap-4">
                              <button
                                type="button"
                                onClick={() => toggle(step.id)}
                                aria-pressed={checked}
                                aria-label={checked ? `Marquer « ${step.title} » comme à faire` : `Marquer « ${step.title} » comme fait`}
                                className={cn('relative mt-0.5 flex h-7 w-7 shrink-0 after:absolute after:-inset-2 after:content-[""] items-center justify-center rounded-lg border-2 transition-colors', checked ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-muted-foreground/40 hover:border-congo-blue')}
                              >
                                {checked && <Check className="h-4 w-4" aria-hidden="true" />}
                              </button>
                              <div className="min-w-0">
                                <h3 className={cn('font-heading text-lg font-bold leading-snug', checked && 'text-muted-foreground line-through decoration-emerald-500/60')}>{step.title}</h3>
                                <p className="mt-1.5 leading-relaxed text-muted-foreground">{frenchSpaces(step.description)}</p>
                                <StepLink step={step} />
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      <ContactBand
        icon={<Plane className="h-8 w-8" />}
        title="Vous arrivez bientôt ?"
        text="Prévenez le bureau de votre date d’arrivée. Un membre de la communauté peut vous conseiller dès vos premiers jours."
        action={<Button asChild variant="hero" size="lg"><Link to="/contact">Écrire au bureau</Link></Button>}
      />
    </div>
  );
};

export default GuidePage;
