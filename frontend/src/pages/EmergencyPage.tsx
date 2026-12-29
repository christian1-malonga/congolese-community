import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, GraduationCap, HeartPulse, Landmark, Phone, PhoneCall, ShieldAlert, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { fetchEmergencyContacts, type EmergencyContact } from '@/api/community';
import { Button } from '@/components/ui/button';
import { ContactBand, PageIntro } from '@/components/community/PageIntro';

const CATEGORY: Record<string, { icon: LucideIcon; tone: string }> = {
  emergency: { icon: ShieldAlert, tone: 'bg-congo-red text-white' },
  health: { icon: HeartPulse, tone: 'bg-rose-100 text-rose-700' },
  university: { icon: GraduationCap, tone: 'bg-congo-blue/10 text-congo-blue' },
  embassy: { icon: Landmark, tone: 'bg-amber-100 text-amber-700' },
  association: { icon: Users, tone: 'bg-congo-blue/10 text-congo-blue' },
  other: { icon: Building2, tone: 'bg-muted text-foreground' },
};

const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;

/** Useful numbers, one tap to call on a phone. */
export const EmergencyPage = () => {
  const [contacts, setContacts] = useState<EmergencyContact[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetchEmergencyContacts().then(setContacts).catch(() => setFailed(true));
  }, []);

  const urgent = (contacts ?? []).filter((contact) => contact.category === 'emergency');
  const others = (contacts ?? []).filter((contact) => contact.category !== 'emergency');
  const groups = others.reduce<Record<string, EmergencyContact[]>>((all, contact) => {
    (all[contact.category_label] ||= []).push(contact);
    return all;
  }, {});

  return (
    <div className="min-h-screen bg-background">
      <PageIntro
        eyebrow="Gardez cette page"
        title="Numéros d’urgence"
        description="Les numéros à connaître à Chypre du Nord et les contacts de la communauté. Sur téléphone, touchez un numéro pour appeler."
      />

      <section className="section-container py-12 md:py-16">
        {contacts === null ? (
          failed ? <p className="py-16 text-center text-muted-foreground">Les numéros n’ont pas pu être chargés. Réessayez dans un instant.</p> : (
            <div className="grid gap-4 md:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-36 animate-pulse rounded-3xl bg-muted" />)}</div>
          )
        ) : (
          <div className="space-y-12">
            {urgent.length > 0 && (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {urgent.map((contact) => (
                  <li key={contact.id}>
                    <a href={telHref(contact.phone)} className="group flex h-full items-center gap-5 rounded-3xl bg-gradient-to-br from-congo-red to-rose-600 p-6 text-white shadow-lg transition hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-congo-red/40 motion-reduce:hover:translate-y-0">
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15"><PhoneCall className="h-7 w-7" aria-hidden="true" /></span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold uppercase tracking-wider text-white/80">{contact.name}</span>
                        <span className="block font-heading text-4xl font-bold leading-tight">{contact.phone}</span>
                        {contact.note && <span className="mt-1 block text-sm text-white/85">{contact.note}</span>}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            )}

            {Object.entries(groups).map(([label, items]) => (
              <div key={label}>
                <h2 className="mb-4 text-2xl">{label}</h2>
                <ul className="grid gap-4 md:grid-cols-2">
                  {items.map((contact) => {
                    const { icon: Icon, tone } = CATEGORY[contact.category] ?? CATEGORY.other;
                    return (
                      <li key={contact.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
                        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon className="h-6 w-6" aria-hidden="true" /></span>
                        <div className="min-w-0 flex-1">
                          <p className="font-heading font-bold leading-snug">{contact.name}</p>
                          {contact.note && <p className="text-sm text-muted-foreground">{contact.note}</p>}
                        </div>
                        <a href={telHref(contact.phone)} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-congo-blue px-4 py-2 text-base font-bold max-sm:w-full sm:text-sm text-white hover:bg-congo-blue/90">
                          <Phone className="h-4 w-4" aria-hidden="true" /> {contact.phone}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}

            {contacts.length === 0 && <p className="py-10 text-center text-muted-foreground">Aucun numéro pour le moment.</p>}
          </div>
        )}
      </section>

      <ContactBand
        icon={<Users className="h-8 w-8" />}
        title="Un membre a un problème ?"
        text="En cas d’accident, d’hospitalisation ou d’arrestation d’un membre, prévenez aussi le bureau : la communauté peut aider."
        action={<Button asChild variant="hero" size="lg"><Link to="/contact">Contacter le bureau</Link></Button>}
      />
    </div>
  );
};

export default EmergencyPage;
