import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, HandHeart, Map as MapIcon, PhoneCall } from 'lucide-react';
import { fetchTestimonials, type Testimonial } from '@/api/community';
import { TestimonialCard } from '@/components/community/TestimonialCard';

const SHORTCUTS = [
  { to: '/guide', icon: MapIcon, title: 'Nouveau à Chypre ?', text: 'Le guide du nouvel arrivant, étape par étape.', tone: 'bg-congo-blue/10 text-congo-blue' },
  { to: '/urgences', icon: PhoneCall, title: 'Numéros d’urgence', text: 'Police, ambulance, pompiers et le bureau.', tone: 'bg-congo-red/10 text-congo-red' },
  { to: '/soutenir', icon: HandHeart, title: 'Soutenir la NEUCA', text: 'Diplômés et familles : aidez la communauté.', tone: 'bg-amber-100 text-amber-700' },
];

/** Home page: three shortcuts, then the latest published testimonials (hidden when there are none). */
export const HomeCommunity = () => {
  const [items, setItems] = useState<Testimonial[]>([]);

  useEffect(() => {
    fetchTestimonials().then(setItems).catch(() => setItems([]));
  }, []);

  return (
    <section className="bg-muted/40 py-16 lg:py-20">
      <div className="section-container">
        <ul className="grid gap-4 md:grid-cols-3">
          {SHORTCUTS.map(({ to, icon: Icon, title, text, tone }) => (
            <li key={to}>
              <Link to={to} className="group flex h-full items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-card)] transition hover:-translate-y-1 hover:shadow-xl motion-reduce:hover:translate-y-0">
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tone}`}><Icon className="h-6 w-6" aria-hidden="true" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block font-heading font-bold">{title}</span>
                  <span className="block text-sm text-muted-foreground">{text}</span>
                </span>
                <ArrowRight className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>

        {items.length > 0 && (
          <div className="mt-16">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-3xl lg:text-4xl">Ils racontent la NEUCA</h2>
              <Link to="/temoignages" className="inline-flex items-center gap-1.5 font-bold text-congo-blue hover:underline">Tous les témoignages <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </div>
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {items.slice(0, 3).map((item, index) => <TestimonialCard key={item.id} item={item} index={index} />)}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
