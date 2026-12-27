import { Link } from 'react-router-dom';
import { GraduationCap, HandHeart, HeartHandshake, PartyPopper } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ContactBand, PageIntro } from '@/components/community/PageIntro';

const USES = [
  { icon: HeartHandshake, title: 'L’entraide', text: 'Aider un membre malade, endeuillé ou en grande difficulté.' },
  { icon: PartyPopper, title: 'La culture', text: 'Faire vivre la culture congolaise : fêtes, journées culturelles, sport.' },
  { icon: GraduationCap, title: 'Les études', text: 'Accueillir les nouveaux étudiants et accompagner les projets des membres.' },
];

/** Donations from alumni, families and friends: the bureau explains how to give. */
export const SupportPage = () => (
  <div className="min-h-screen bg-background">
    <PageIntro
      eyebrow="Diplômés, familles, amis"
      title="Soutenir la NEUCA"
      description="Votre don aide la communauté congolaise de l’Université du Proche-Orient à accueillir, à aider et à rassembler ses membres."
    />

    <section className="section-container py-12 md:py-16">
      <h2 className="text-center text-2xl md:text-3xl">À quoi sert votre don ?</h2>
      <ul className="mt-8 grid gap-4 md:grid-cols-3">
        {USES.map(({ icon: Icon, title, text }) => (
          <li key={title} className="rounded-3xl border border-border bg-card p-6 text-center shadow-[var(--shadow-card)]">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-congo-blue/10 text-congo-blue"><Icon className="h-7 w-7" aria-hidden="true" /></span>
            <h3 className="mt-4 font-heading text-lg font-bold">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>
    </section>

    <ContactBand
      icon={<HandHeart className="h-8 w-8" />}
      title="Vous voulez donner ?"
      text="Écrivez au bureau : il vous expliquera comment lui remettre votre don. Matériel, stage, emploi, partenariat : vous pouvez aussi aider autrement."
      action={<Button asChild variant="hero" size="lg"><Link to="/contact">Écrire au bureau</Link></Button>}
    />
  </div>
);

export default SupportPage;
