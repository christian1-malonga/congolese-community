import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquareQuote } from 'lucide-react';
import { fetchTestimonials, type Testimonial } from '@/api/community';
import { Button } from '@/components/ui/button';
import { ContactBand, PageIntro } from '@/components/community/PageIntro';
import { TestimonialCard } from '@/components/community/TestimonialCard';

export const TestimonialsPage = () => {
  const [items, setItems] = useState<Testimonial[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetchTestimonials().then(setItems).catch(() => setFailed(true));
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <PageIntro
        eyebrow="Ils racontent"
        title="Témoignages"
        description="Des membres et des diplômés racontent leur parcours à Near East University et ce que la communauté leur a apporté."
      />

      <section className="section-container py-12 md:py-16">
        {items === null ? (
          failed ? <p className="py-16 text-center text-muted-foreground">Les témoignages n’ont pas pu être chargés.</p> : (
            <div className="grid gap-6 md:grid-cols-2">{[1, 2].map((item) => <div key={item} className="h-64 animate-pulse rounded-3xl bg-muted" />)}</div>
          )
        ) : items.length === 0 ? (
          <div className="rounded-3xl bg-card px-6 py-14 text-center shadow-[var(--shadow-card)]">
            <MessageSquareQuote className="mx-auto h-12 w-12 text-congo-blue/50" aria-hidden="true" />
            <p className="mt-4 text-muted-foreground">Les premiers témoignages arrivent bientôt. Et si c’était le vôtre ?</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {items.map((item, index) => <TestimonialCard key={item.id} item={item} index={index} />)}
          </div>
        )}
      </section>

      <ContactBand
        icon={<MessageSquareQuote className="h-8 w-8" />}
        title="Partagez votre histoire"
        text="Vous êtes membre ? Écrivez votre témoignage depuis votre portail. Le président ou un admin le valide avant de le publier."
        action={<Button asChild variant="hero" size="lg"><Link to="/portal#temoignage">Écrire mon témoignage</Link></Button>}
      />
    </div>
  );
};

export default TestimonialsPage;
