import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ExternalLink, Handshake } from 'lucide-react';
import { getMediaUrl, getPartners, type Partner } from '@/api/api';
import { CutText } from '@/components/CutText';
import { Button } from '@/components/ui/button';
import { ContactBand, PageIntro } from '@/components/community/PageIntro';
import { initials } from '@/components/marketplace/shared';

const TONES = ['from-congo-blue to-sky-500', 'from-congo-red to-orange-500', 'from-emerald-600 to-teal-400', 'from-amber-500 to-congo-yellow', 'from-indigo-700 to-violet-500'];

export const PartnersPage = () => {
  const { t } = useTranslation();
  const [partners, setPartners] = useState<Partner[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getPartners().then(setPartners).catch(() => setFailed(true));
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <PageIntro eyebrow={t('community_pages.partners.eyebrow')} title={t('community_pages.partners.title')} description={t('community_pages.partners.description')} />

      <section className="section-container py-12 md:py-16">
        {partners === null ? (
          failed ? <p className="py-16 text-center text-muted-foreground">{t('community_pages.load_error')}</p> : (
            <div className="grid gap-6 md:grid-cols-2">{[1, 2, 3, 4].map((item) => <div key={item} className="h-56 animate-pulse rounded-3xl bg-muted" />)}</div>
          )
        ) : partners.length === 0 ? (
          <div className="rounded-3xl bg-card px-6 py-14 text-center shadow-[var(--shadow-card)]">
            <Handshake className="mx-auto h-12 w-12 text-congo-blue/50" aria-hidden="true" />
            <p className="mt-4 text-muted-foreground">{t('community_pages.partners.empty')}</p>
          </div>
        ) : (
          <ul className="grid gap-6 md:grid-cols-2">
            {partners.map((partner, index) => {
              const logo = partner.logo_url || partner.logo;
              return (
                <li key={partner.id} className="relative flex min-w-0 flex-col rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)] transition-shadow hover:shadow-xl sm:p-8">
                  <div className="flex items-center gap-4">
                    {logo ? (
                      <img src={getMediaUrl(logo)} alt="" className="h-16 w-16 shrink-0 rounded-2xl bg-white object-contain p-1 ring-1 ring-border" />
                    ) : (
                      <span className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${TONES[index % TONES.length]} font-heading text-xl font-bold text-white`} aria-hidden="true">{initials(partner.name.replace(/^(les?|la|l')\s+/i, ''))}</span>
                    )}
                    <div className="min-w-0">
                      <span className="inline-block rounded-full bg-congo-blue/10 px-3 py-1 text-xs font-bold text-congo-blue">{partner.partner_type}</span>
                      <h2 className="mt-2 line-clamp-2 break-words text-xl leading-snug">{partner.name}</h2>
                    </div>
                  </div>
                  {partner.description && <div className="mt-5"><CutText lines={3} name={partner.name} text={partner.description} subtitle={partner.partner_type} className="leading-relaxed text-muted-foreground" /></div>}
                  {partner.website && (
                    <a href={partner.website} target="_blank" rel="noopener noreferrer" className="relative z-10 mt-auto inline-flex w-fit items-center gap-2 pt-5 text-sm font-bold text-congo-blue hover:underline">
                      {partner.website.includes('instagram.com') ? t('community_pages.partners.instagram') : t('community_pages.partners.website')} <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ContactBand
        icon={<Handshake className="h-8 w-8" />}
        title={t('community_pages.partners.cta_title')}
        text={t('community_pages.partners.cta_text')}
        action={<Button asChild variant="hero" size="lg"><Link to="/contact">{t('community_pages.contact_committee')}</Link></Button>}
      />
    </div>
  );
};

export default PartnersPage;
