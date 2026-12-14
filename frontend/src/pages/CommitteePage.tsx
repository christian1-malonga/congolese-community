import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { HiCalendar, HiUserGroup } from 'react-icons/hi';
import { Button } from '@/components/ui/button';
import { MemberCard } from '@/components/ui/MemberCard';
import { getMembers, getMediaUrl, Member as MemberApi } from '@/api/api';
import { Member as MemberCardType } from '@/components/ui/MemberCard';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const positions = [
  { value: 'all', label: 'All Positions' },
  { value: 'presidency', label: 'Presidency' },
  { value: 'secretariat', label: 'Secretariat' },
  { value: 'treasury', label: 'Treasury' },
  { value: 'social', label: 'Social Department' },
  { value: 'culture', label: 'Culture Department' },
  { value: 'media', label: 'Media Department' },
  { value: 'sport', label: 'Sport Department' },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const toCardMember = (member: MemberApi): MemberCardType => ({
  id: member.id,
  name: member.name,
  role: member.role,
  position: member.position,
  image: getMediaUrl(member.image_url || member.image),
  bio: member.bio,
  fullStory: member.full_story,
  email: member.email,
  social: member.social || {},
  focusPosition: member.focus_position,
});

export const CommitteePage = () => {
  const { t } = useTranslation();
  const [members, setMembers] = useState<MemberApi[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMembers = async () => {
      try {
        const data = await getMembers();
        setMembers(data);
      } catch (err) {
        console.error(err);
        setError(t('committee.error'));
      } finally {
        setLoading(false);
      }
    };
    fetchMembers();
  }, [t]);

  const currentMembers = members.filter((m) => m.is_current);
  const historicalMembers = members.filter((m) => !m.is_current);
  const historicalGroups = historicalMembers.reduce<Record<string, { year: string; members: MemberApi[] }>>((acc, member) => {
    const year = member.academic_year || t('committee.historical.previous_mandate');
    const key = member.mandate ? `mandate-${member.mandate}` : year;
    (acc[key] ??= { year, members: [] }).members.push(member);
    return acc;
  }, {});
  const historicalMandates = Object.entries(historicalGroups).sort(([, a], [, b]) => b.year.localeCompare(a.year));

  return (
    <div className="min-h-screen bg-background">
      <section className="bg-hero py-20 lg:py-28">
        <div className="section-container text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="congo-stripe w-24 mx-auto mb-6 rounded-full" />
            <h1 className="text-4xl lg:text-5xl font-heading font-bold text-primary-foreground mb-4">{t('committee.hero.title')}</h1>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              {t('committee.hero.description')}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Current Mandate Section */}
      <section className="py-16 lg:py-24">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-bold mb-4">
              <span className="w-2 h-2 rounded-full bg-congo-green animate-pulse" />
              {currentMembers[0]?.academic_year || t('committee.current_badge')} ({t('committee.current_committee')})
            </div>
            <h2 className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-4">
              {t('committee.section.title')}
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {t('committee.section.description')}
            </p>
          </motion.div>

          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="bg-card rounded-2xl h-64 animate-pulse border border-border/50" />
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-20 bg-muted/20 rounded-2xl border border-border">
              <p className="text-red-500 mb-4">{error}</p>
              <Button onClick={() => window.location.reload()}>{t('common.try_again')}</Button>
            </div>
          ) : currentMembers.length > 0 ? (
            <motion.div variants={containerVariants} initial="hidden" animate="visible" className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
              <AnimatePresence mode="popLayout">
                {currentMembers.map((member) => (
                  <MemberCard key={member.id} member={toCardMember(member)} />
                ))}
              </AnimatePresence>
            </motion.div>
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20 bg-muted/20 rounded-2xl border-2 border-dashed border-border">
              <HiUserGroup className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground text-lg">{t('committee.empty')}</p>
            </motion.div>
          )}
        </div>
      </section>

      {/* Historical Mandates Section */}
      {historicalMandates.length > 0 && (
        <section className="py-16 lg:py-24 bg-secondary/20">
          <div className="section-container max-w-4xl">
            <div className="flex items-center gap-4 mb-12">
              <div className="w-12 h-12 rounded-xl bg-congo-blue/10 flex items-center justify-center">
                <HiCalendar className="w-6 h-6 text-congo-blue" />
              </div>
              <div>
                <h2 className="text-3xl font-heading font-bold text-foreground">{t('committee.historical.title')}</h2>
                <p className="text-muted-foreground">{t('committee.historical.description')}</p>
              </div>
            </div>

            <Accordion type="single" collapsible className="w-full space-y-4">
              {historicalMandates.map(([key, { year, members: groupMembers }]) => (
                <AccordionItem key={key} value={key} className="border border-border bg-card rounded-xl px-6">
                  <AccordionTrigger className="hover:no-underline py-6">
                    <span className="text-xl font-bold font-heading">{t('committee.historical.mandate', { year })}</span>
                  </AccordionTrigger>
                  <AccordionContent className="pb-8">
                    <ul className="divide-y divide-border">
                      {groupMembers.map((member) => (
                        <li key={member.id} className="py-4 flex items-center justify-between gap-4">
                          <div className="flex items-center gap-4">
                            {member.image_url || member.image ? (
                              <img
                                src={getMediaUrl(member.image_url || member.image)}
                                alt={member.name}
                                className="w-12 h-12 rounded-full object-cover object-top shrink-0"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center shrink-0">
                                <span className="font-bold text-muted-foreground">{member.name.charAt(0)}</span>
                              </div>
                            )}
                            <span className="font-semibold text-foreground">{member.name}</span>
                          </div>
                          <span className="text-sm font-medium text-congo-yellow">{member.role}</span>
                        </li>
                      ))}
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
      )}
    </div>
  );
};
