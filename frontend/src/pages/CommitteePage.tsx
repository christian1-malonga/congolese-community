import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiSearch } from 'react-icons/hi';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { committeeData } from '../data/committeeMembers';
import { MemberCard } from '@/components/ui/MemberCard';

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
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg mb-2">
              Meet the dedicated members who work for the well-being of our community
            </p>
            <p className="text-primary-foreground/90 font-semibold max-w-2xl mx-auto text-xl">
              {committeeData.academicYear}
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-8 bg-secondary/30 border-b border-border sticky top-20 z-30">
        <div className="section-container">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative w-full md:w-80">
              <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input type="text" placeholder="Search for a member..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" />
            </div>
            <div className="flex gap-2 flex-wrap justify-center">
              {positions.map((position) => (
                <Button key={position.value} variant={selectedPosition === position.value ? 'hero' : 'outline'} size="sm" onClick={() => setSelectedPosition(position.value)}>
                  {position.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24">
        <div className="section-container">
          <motion.div variants={containerVariants} initial="hidden" animate="visible" className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
            <AnimatePresence>
              {filteredMembers.map((member) => (
                <MemberCard key={member.id} member={member} />
              ))}
            </AnimatePresence>
          </motion.div>

          {filteredMembers.length === 0 && (
            <div className="text-center py-16">
              <p className="text-muted-foreground text-lg">No members found for this search.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};