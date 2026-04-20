import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiSearch, HiCalendar, HiUserGroup } from 'react-icons/hi';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { committeeData } from '../data/committeeMembers';
import { MemberCard } from '@/components/ui/MemberCard';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

// Placeholder for older mandates (Improved abstract design)
const PlaceholderMemberCard = () => (
  <div className="p-4 bg-card rounded-xl shadow-sm border border-border h-full flex flex-col items-center text-center opacity-60">
    <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-3">
      <HiUserGroup className="w-8 h-8 text-muted-foreground/30" />
    </div>
    <div className="h-4 bg-muted w-3/4 rounded mb-2" />
    <div className="h-3 bg-muted w-1/2 rounded" />
  </div>
);

const mandatesByYear = [
  { year: '2024 - 2025', isCurrent: false, placeholderCount: 4 },
  { year: '2023 - 2024', isCurrent: false, placeholderCount: 4 },
  { year: '2022 - 2023', isCurrent: false, placeholderCount: 4 },
  { year: '2021 - 2022', isCurrent: false, placeholderCount: 4 },
  { year: '2020 - 2021', isCurrent: false, placeholderCount: 4 },
  { year: '2019 - 2020', isCurrent: false, placeholderCount: 4 },
];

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

export const CommitteePage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPosition, setSelectedPosition] = useState('all');

  const filteredMembers = committeeData.members.filter((member) => {
    const matchesSearch = member.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.role.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesPosition = selectedPosition === 'all' || member.position === selectedPosition;
    return matchesSearch && matchesPosition;
  });

  return (
    <div className="min-h-screen bg-background">
      <section className="bg-hero py-20 lg:py-28">
        <div className="section-container text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="congo-stripe w-24 mx-auto mb-6 rounded-full" />
            <h1 className="text-4xl lg:text-5xl font-heading font-bold text-primary-foreground mb-4">Our Committee</h1>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              Meet the leadership team dedicated to serving and uniting the Congolese community.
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
              2025 - 2026 (Current Committee)
            </div>
            <h2 className="text-3xl lg:text-4xl font-heading font-bold text-foreground mb-4">
              Community Leadership
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              The dedicated members working for the well-being and growth of our community.
            </p>
          </motion.div>

          <div className="sticky top-20 z-30 py-6 bg-background/80 backdrop-blur-md border-y border-border mb-12">
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="relative w-full md:w-80">
                <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input type="text" placeholder="Search by name or role..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10 h-11" />
              </div>
              <div className="flex gap-2 flex-wrap justify-center">
                {positions.map((position) => (
                  <Button key={position.value} variant={selectedPosition === position.value ? 'default' : 'outline'} size="sm" onClick={() => setSelectedPosition(position.value)} className="rounded-full">
                    {position.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <motion.div variants={containerVariants} initial="hidden" animate="visible" className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
            <AnimatePresence mode="popLayout">
              {filteredMembers.map((member) => (
                <MemberCard key={member.id} member={member} />
              ))}
            </AnimatePresence>
          </motion.div>

          {filteredMembers.length === 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20 bg-muted/20 rounded-2xl border-2 border-dashed border-border">
              <p className="text-muted-foreground text-lg">No committee members found matching your search.</p>
              <Button variant="link" onClick={() => { setSearchTerm(''); setSelectedPosition('all'); }} className="mt-2">
                Clear all filters
              </Button>
            </motion.div>
          )}
        </div>
      </section>

      {/* Historical Mandates Section */}
      <section className="py-16 lg:py-24 bg-secondary/20">
        <div className="section-container max-w-4xl">
          <div className="flex items-center gap-4 mb-12">
            <div className="w-12 h-12 rounded-xl bg-congo-blue/10 flex items-center justify-center">
              <HiCalendar className="w-6 h-6 text-congo-blue" />
            </div>
            <div>
              <h2 className="text-3xl font-heading font-bold text-foreground">Historical Mandates</h2>
              <p className="text-muted-foreground">Previous leadership committees and their contributions.</p>
            </div>
          </div>

          <Accordion type="single" collapsible className="w-full space-y-4">
            {mandatesByYear.map((mandate) => (
              <AccordionItem key={mandate.year} value={mandate.year} className="border border-border bg-card rounded-xl px-6">
                <AccordionTrigger className="hover:no-underline py-6">
                  <span className="text-xl font-bold font-heading">{mandate.year} Mandate</span>
                </AccordionTrigger>
                <AccordionContent className="pb-8">
                  <div className="text-center mb-8 p-4 bg-muted/30 rounded-lg border border-border/50">
                    <p className="text-muted-foreground italic text-sm">
                      Details for this mandate are currently being archived and will be available soon.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {Array.from({ length: mandate.placeholderCount }).map((_, i) => (
                      <PlaceholderMemberCard key={i} />
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>
    </div>
  );
};