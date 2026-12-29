import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Lock, Sparkles } from 'lucide-react';
import { fetchCurrentUser } from '@/api/api';
import { Button } from '@/components/ui/button';
import { ContactBand, PageIntro } from '@/components/community/PageIntro';
import { OPPORTUNITY_KINDS } from '@/components/community/opportunityKinds';
import { KeepNames } from '@/components/KeepNames';

/**
 * The public page never lists the opportunities: they are private to the
 * Congolese students of NEU and live in the member space (portal).
 */
const OpportunitiesPage = () => {
  const { t } = useTranslation();
  const [member, setMember] = useState(false);

  useEffect(() => {
    fetchCurrentUser()
      .then((session) => setMember(Boolean(session.authenticated && session.user?.approval_status === 'approved')))
      .catch(() => setMember(false));
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <PageIntro eyebrow={t('community_pages.opportunities.eyebrow')} title={t('community_pages.opportunities.title')} description={t('community_pages.opportunities.description')} />

      <section className="section-container py-12 md:py-16">
        <div className="mx-auto max-w-3xl overflow-hidden rounded-3xl bg-card shadow-[var(--shadow-card)]">
          <div className="grid md:grid-cols-[1fr_1.2fr]">
            <div className="flex flex-col justify-center bg-hero p-8 text-primary-foreground">
              <Lock className="h-10 w-10 text-congo-yellow" aria-hidden="true" />
              <h2 className="mt-4 text-2xl text-primary-foreground"><KeepNames>{t('community_pages.opportunities.members_title')}</KeepNames></h2>
              <p className="mt-2 leading-relaxed text-primary-foreground/80">{t(member ? 'community_pages.opportunities.portal_text' : 'community_pages.opportunities.members_text')}</p>
            </div>
            <div className="p-8">
              <p className="font-semibold">{t('community_pages.opportunities.what_title')}</p>
              <ul className="mt-4 space-y-3">
                {OPPORTUNITY_KINDS.slice(0, 4).map(({ key, icon: Icon }) => (
                  <li key={key} className="flex items-center gap-3 text-sm"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-congo-blue/10 text-congo-blue"><Icon className="h-4 w-4" aria-hidden="true" /></span>{t(`community_pages.opportunities.kinds_long.${key}`)}</li>
                ))}
              </ul>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                {member ? (
                  <Button asChild variant="hero"><Link to="/portal#opportunites">{t('community_pages.opportunities.open_portal')}</Link></Button>
                ) : (
                  <>
                    <Button asChild variant="hero"><Link to="/login">{t('community_pages.opportunities.login')}</Link></Button>
                    <Button asChild variant="outline"><Link to="/census">{t('community_pages.opportunities.census')}</Link></Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <ContactBand
        icon={<Sparkles className="h-8 w-8" />}
        title={t('community_pages.opportunities.cta_title')}
        text={t('community_pages.opportunities.cta_text')}
        action={<Button asChild variant="hero" size="lg"><Link to="/contact">{t('community_pages.contact_committee')}</Link></Button>}
      />
    </div>
  );
};

export default OpportunitiesPage;
