import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { ChevronDown, Mail, MessageCircle, Quote, Users } from 'lucide-react';
import { FaFacebookF, FaInstagram, FaLinkedinIn, FaWhatsapp } from 'react-icons/fa';
import { getMediaUrl, getMembers, type Member } from '@/api/api';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { ContactBand, PageIntro } from '@/components/community/PageIntro';
import { cn } from '@/lib/utils';

const BUREAU = ['presidency', 'secretariat', 'treasury'];
const DEPARTMENTS = ['social', 'culture', 'media', 'sport'];
const DEPARTMENT_TONES: Record<string, string> = {
  social: 'from-rose-500 to-orange-400',
  culture: 'from-violet-600 to-fuchsia-500',
  media: 'from-sky-600 to-cyan-400',
  sport: 'from-emerald-600 to-lime-500',
  other: 'from-slate-600 to-slate-400',
};

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5 },
};

const photoOf = (member: Member) => (member.image_url || member.image ? getMediaUrl(member.image_url || member.image) : '');
const initials = (name: string) => name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase();

const Portrait = ({ member, className }: { member: Member; className?: string }) => {
  const photo = photoOf(member);
  return photo ? (
    <img src={photo} alt={member.name} loading="lazy" className={cn('h-full w-full object-cover', className)} style={{ objectPosition: member.focus_position || '50% 15%' }} />
  ) : (
    <div className={cn('flex h-full w-full items-center justify-center bg-gradient-to-br from-congo-blue to-sky-700 font-heading text-4xl font-bold text-white', className)} aria-hidden="true">
      {initials(member.name)}
    </div>
  );
};

/** Email and social links of a member, shown only when filled in. */
const Contacts = ({ member, light }: { member: Member; light?: boolean }) => {
  const { t } = useTranslation();
  const links = [
    member.email && { href: `mailto:${member.email}`, label: t('committee_page.write', { name: member.name }), icon: Mail },
    member.social?.whatsapp && { href: member.social.whatsapp, label: 'WhatsApp', icon: FaWhatsapp },
    member.social?.instagram && { href: member.social.instagram, label: 'Instagram', icon: FaInstagram },
    member.social?.linkedin && { href: member.social.linkedin, label: 'LinkedIn', icon: FaLinkedinIn },
    member.social?.facebook && { href: member.social.facebook, label: 'Facebook', icon: FaFacebookF },
  ].filter(Boolean) as { href: string; label: string; icon: typeof Mail }[];
  if (!links.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {links.map(({ href, label, icon: Icon }) => (
        <a
          key={label}
          href={href}
          target={href.startsWith('mailto:') ? undefined : '_blank'}
          rel="noopener noreferrer"
          aria-label={label}
          title={label}
          className={cn(
            'flex h-9 w-9 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-yellow',
            light ? 'bg-white/15 text-white hover:bg-white hover:text-congo-blue' : 'bg-muted text-muted-foreground hover:bg-congo-blue hover:text-white',
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </a>
      ))}
    </div>
  );
};

/** The president, in large. */
const PresidentCard = ({ member, onOpen }: { member: Member; onOpen: () => void }) => {
  const { t } = useTranslation();
  return (
    <motion.article {...reveal} className="relative overflow-hidden rounded-[2rem] bg-[#0b2447] text-white shadow-2xl">
      <div className="relative grid items-stretch md:grid-cols-[minmax(0,22rem)_1fr]">
        <div className="aspect-[4/5] md:aspect-auto md:min-h-[26rem]">
          <Portrait member={member} />
        </div>
        <div className="flex flex-col justify-center gap-5 p-8 md:p-12">
          <p className="text-sm font-bold uppercase tracking-[0.25em] text-congo-yellow">{t('committee_page.president_label')}</p>
          <div>
            <h2 className="font-heading text-4xl font-bold leading-tight text-white md:text-5xl">{member.name}</h2>
            <p className="mt-2 text-lg text-white/70">{member.role} · {member.academic_year}</p>
          </div>
          {member.bio && (
            <p className="flex gap-3 text-lg leading-relaxed text-white/90">
              <Quote className="h-6 w-6 shrink-0 text-congo-yellow" aria-hidden="true" />
              {member.bio}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-4">
            <Contacts member={member} light />
            {member.full_story && (
              <Button variant="hero-outline" size="sm" onClick={onOpen}>{t('committee_page.read_more')}</Button>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
};

/** A member card with a portrait, used for the bureau and the departments. */
const MemberTile = ({ member, onOpen, index }: { member: Member; onOpen: () => void; index: number }) => {
  const { t } = useTranslation();
  return (
    <motion.article {...reveal} transition={{ duration: 0.5, delay: (index % 4) * 0.07 }} className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition-shadow hover:shadow-xl">
      <div className="relative aspect-[4/5] overflow-hidden bg-muted">
        <Portrait member={member} className="transition-transform duration-700 group-hover:scale-105" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-5 pb-4 pt-16">
          <h3 className="font-heading text-xl font-bold leading-tight text-white">{member.name}</h3>
          <p className="mt-1 text-sm font-semibold text-congo-yellow">{member.role}</p>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-4 p-5">
        {member.bio && <p className="text-sm leading-relaxed text-muted-foreground">{member.bio}</p>}
        <div className="mt-auto flex items-center justify-between gap-3">
          <Contacts member={member} />
          {member.full_story && (
            <button type="button" onClick={onOpen} className="text-sm font-semibold text-congo-blue hover:underline">
              {t('committee_page.read_more')}
            </button>
          )}
        </div>
      </div>
    </motion.article>
  );
};

export const CommitteePage = () => {
  const { t } = useTranslation();
  const [members, setMembers] = useState<Member[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [opened, setOpened] = useState<Member | null>(null);
  const [openYear, setOpenYear] = useState<string | null>(null);

  const load = () => {
    setFailed(false);
    getMembers().then(setMembers).catch(() => setFailed(true));
  };
  useEffect(load, []);

  const { president, bureau, departments, others, history, year } = useMemo(() => {
    const current = (members ?? []).filter((member) => member.is_current).sort((a, b) => a.order - b.order);
    const president = current.find((member) => member.position === 'presidency' && /pr[ée]sident/i.test(member.role) && !/vice/i.test(member.role)) ?? null;
    const rest = current.filter((member) => member !== president);
    const byYear = new Map<string, Member[]>();
    for (const member of (members ?? []).filter((item) => !item.is_current)) {
      const key = member.academic_year || '—';
      byYear.set(key, [...(byYear.get(key) ?? []), member]);
    }
    return {
      president,
      bureau: rest.filter((member) => BUREAU.includes(member.position)),
      departments: DEPARTMENTS.map((key) => ({ key, people: rest.filter((member) => member.position === key) })).filter((group) => group.people.length),
      others: rest.filter((member) => !BUREAU.includes(member.position) && !DEPARTMENTS.includes(member.position)),
      history: [...byYear.entries()].sort(([a], [b]) => b.localeCompare(a)).map(([key, people]) => ({ year: key, people: people.sort((a, b) => a.order - b.order) })),
      year: current[0]?.academic_year ?? '',
    };
  }, [members]);

  const currentCount = (members ?? []).filter((member) => member.is_current).length;

  return (
    <div className="min-h-screen bg-background">
      <PageIntro
        eyebrow={t('committee_page.eyebrow')}
        title={t('committee_page.title')}
        description={t('committee_page.description')}
        stats={members && currentCount ? [
          { value: currentCount, label: t('committee_page.stats.members', { count: currentCount }) },
          { value: departments.length, label: t('committee_page.stats.departments', { count: departments.length }) },
          ...(year ? [{ value: year.replace(/\s/g, ''), label: t('committee_page.stats.mandate') }] : []),
        ] : undefined}
      />

      {failed && (
        <div className="section-container py-20 text-center">
          <p className="text-muted-foreground">{t('committee_page.error')}</p>
          <Button className="mt-4" onClick={load}>{t('committee_page.retry')}</Button>
        </div>
      )}
      {!members && !failed && (
        <div className="section-container grid gap-6 py-16 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => <div key={index} className="aspect-[4/5] animate-pulse rounded-3xl bg-muted" />)}
        </div>
      )}
      {members && currentCount === 0 && (
        <div className="section-container py-20 text-center text-muted-foreground">
          <Users className="mx-auto h-12 w-12 opacity-30" aria-hidden="true" />
          <p className="mt-4">{t('committee_page.empty')}</p>
        </div>
      )}

      {members && currentCount > 0 && (
        <>
          <section className="section-container py-14 md:py-20">
            {year && (
              <p className="mb-6 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-sm font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" aria-hidden="true" />
                {t('committee_page.current')} · {t('committee_page.mandate', { year })}
              </p>
            )}
            {president && <PresidentCard member={president} onOpen={() => setOpened(president)} />}

            {bureau.length > 0 && (
              <div className="mt-16">
                <h2 className="text-3xl md:text-4xl">{t('committee_page.bureau_title')}</h2>
                <p className="mt-2 text-muted-foreground">{t('committee_page.bureau_text')}</p>
                <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {bureau.map((member, index) => <MemberTile key={member.id} member={member} index={index} onOpen={() => setOpened(member)} />)}
                </div>
              </div>
            )}
          </section>

          {(departments.length > 0 || others.length > 0) && (
            <section className="bg-muted/40 py-14 md:py-20">
              <div className="section-container">
                <h2 className="text-3xl md:text-4xl">{t('committee_page.departments_title')}</h2>
                <p className="mt-2 text-muted-foreground">{t('committee_page.departments_text')}</p>
                <div className="mt-10 space-y-14">
                  {[...departments, ...(others.length ? [{ key: 'other', people: others }] : [])].map(({ key, people }) => (
                    <div key={key}>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <span className={cn('inline-flex w-fit items-center rounded-full bg-gradient-to-r px-4 py-1.5 text-sm font-bold text-white shadow', DEPARTMENT_TONES[key])}>
                          {t(`committee_page.positions.${key}`)}
                        </span>
                        {key !== 'other' && <p className="text-sm text-muted-foreground">{t(`committee_page.position_texts.${key}`)}</p>}
                      </div>
                      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                        {people.map((member, index) => <MemberTile key={member.id} member={member} index={index} onOpen={() => setOpened(member)} />)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {history.length > 0 && (
        <section className="section-container py-14 md:py-20">
          <h2 className="text-3xl md:text-4xl">{t('committee_page.history_title')}</h2>
          <p className="mt-2 text-muted-foreground">{t('committee_page.history_text')}</p>
          <ol className="mt-8 space-y-4 border-l-2 border-congo-blue/20 pl-6">
            {history.map(({ year: mandateYear, people }) => {
              const open = openYear === mandateYear;
              return (
                <li key={mandateYear} className="relative">
                  <span className="absolute -left-[1.95rem] top-6 h-4 w-4 rounded-full border-4 border-background bg-congo-blue" aria-hidden="true" />
                  <div className="rounded-2xl border border-border bg-card">
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenYear(open ? null : mandateYear)}
                      className="flex w-full items-center gap-4 rounded-2xl p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-heading text-xl font-bold">{t('committee_page.mandate', { year: mandateYear })}</p>
                        <p className="text-sm text-muted-foreground">{t('committee_page.members_count', { count: people.length })}</p>
                      </div>
                      <div className="hidden -space-x-3 sm:flex" aria-hidden="true">
                        {people.slice(0, 5).map((member) => (
                          <span key={member.id} className="h-10 w-10 overflow-hidden rounded-full border-2 border-card bg-muted text-sm"><Portrait member={member} className="text-sm" /></span>
                        ))}
                      </div>
                      <ChevronDown className={cn('h-5 w-5 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} aria-hidden="true" />
                    </button>
                    {open && (
                      <ul className="grid gap-3 border-t border-border p-5 sm:grid-cols-2 lg:grid-cols-3">
                        {people.map((member) => (
                          <li key={member.id} className="flex items-center gap-3">
                            <span className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-muted"><Portrait member={member} className="text-base" /></span>
                            <span className="min-w-0">
                              <span className="block truncate font-semibold text-foreground">{member.name}</span>
                              <span className="block truncate text-sm text-muted-foreground">{member.role}</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <ContactBand
        icon={<MessageCircle className="h-8 w-8" />}
        title={t('committee_page.join_title')}
        text={t('committee_page.join_text')}
        action={<Button asChild variant="hero" size="lg"><Link to="/contact">{t('committee_page.join_action')}</Link></Button>}
      />

      <Dialog open={!!opened} onOpenChange={(open) => !open && setOpened(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto p-0">
          {opened && (
            <>
              <div className="grid sm:grid-cols-[12rem_1fr]">
                <div className="aspect-[4/5] sm:aspect-auto"><Portrait member={opened} /></div>
                <div className="p-6">
                  <DialogTitle className="font-heading text-2xl">{opened.name}</DialogTitle>
                  <DialogDescription className="mt-1 font-semibold text-congo-blue">{opened.role} · {opened.academic_year}</DialogDescription>
                  {opened.bio && <p className="mt-4 text-muted-foreground">{opened.bio}</p>}
                  <div className="mt-4"><Contacts member={opened} /></div>
                </div>
              </div>
              {opened.full_story && <p className="whitespace-pre-line border-t border-border p-6 leading-relaxed text-foreground">{opened.full_story}</p>}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CommitteePage;
