import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, GraduationCap, HandHeart, HeartHandshake, Landmark, PartyPopper } from 'lucide-react';
import { fetchSupportAccount, type SupportAccount } from '@/api/community';
import { Button } from '@/components/ui/button';
import { ContactBand, PageIntro } from '@/components/community/PageIntro';

const USES = [
  { icon: HeartHandshake, title: 'L’entraide', text: 'Aider un membre malade, endeuillé ou en grande difficulté.' },
  { icon: PartyPopper, title: 'La culture', text: 'Faire vivre la culture congolaise : fêtes, journées culturelles, sport.' },
  { icon: GraduationCap, title: 'Les études', text: 'Accueillir les nouveaux étudiants et accompagner les projets des membres.' },
];

/** Donations from alumni, families and friends, by bank transfer to the association's account. */
export const SupportPage = () => {
  const [account, setAccount] = useState<SupportAccount | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchSupportAccount().then(setAccount).catch(() => setAccount({ configured: false }));
  }, []);

  const copy = async () => {
    if (!account?.iban) return;
    try {
      await navigator.clipboard.writeText(account.iban);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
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

        <div className="mx-auto mt-12 max-w-2xl rounded-3xl bg-hero p-6 text-primary-foreground shadow-xl sm:p-10">
          <div className="flex items-center gap-3">
            <Landmark className="h-7 w-7 text-congo-yellow" aria-hidden="true" />
            <h2 className="text-2xl">Faire un virement</h2>
          </div>
          {account === null ? (
            <div className="mt-6 h-24 animate-pulse rounded-2xl bg-white/10" />
          ) : account.configured ? (
            <>
              <dl className="mt-6 space-y-4">
                {account.account_holder && <div><dt className="text-xs font-bold uppercase tracking-wider text-primary-foreground/60">Titulaire</dt><dd className="text-lg font-semibold">{account.account_holder}</dd></div>}
                {account.bank_name && <div><dt className="text-xs font-bold uppercase tracking-wider text-primary-foreground/60">Banque</dt><dd className="text-lg font-semibold">{account.bank_name}</dd></div>}
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wider text-primary-foreground/60">IBAN</dt>
                  <dd className="mt-1 flex flex-wrap items-center gap-3">
                    <span className="break-all font-mono text-lg font-bold sm:text-xl">{account.iban_display}</span>
                    <Button type="button" size="sm" variant="secondary" onClick={copy}>
                      {copied ? <Check className="mr-1 h-4 w-4" aria-hidden="true" /> : <Copy className="mr-1 h-4 w-4" aria-hidden="true" />}
                      {copied ? 'Copié' : 'Copier'}
                    </Button>
                  </dd>
                </div>
              </dl>
              <p className="mt-6 rounded-2xl bg-white/10 p-4 text-sm leading-relaxed">
                Comme motif du virement, écrivez : <strong>Don NEUCA – votre nom</strong>. Ensuite, prévenez-nous par la page Contact pour que le bureau puisse vous remercier.
              </p>
            </>
          ) : (
            <p className="mt-6 leading-relaxed text-primary-foreground/85">Le compte de l’association sera bientôt affiché ici. En attendant, écrivez au bureau : il vous expliquera comment faire votre don.</p>
          )}
        </div>
      </section>

      <ContactBand
        icon={<HandHeart className="h-8 w-8" />}
        title="Une autre façon d’aider ?"
        text="Matériel, stage, emploi, partenariat : vous pouvez aussi aider la communauté autrement. Parlons-en."
        action={<Button asChild variant="hero" size="lg"><Link to="/contact">Écrire au bureau</Link></Button>}
      />
    </div>
  );
};

export default SupportPage;
