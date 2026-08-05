import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiSearch, HiAcademicCap } from 'react-icons/hi';
import { useTranslation } from 'react-i18next';
import { alumniData } from '../data/alumniMembers';
import { Input } from '@/components/ui/input';

const AlumniCard = ({ member }: { member: any }) => (
  <motion.div
    layout
    initial={{ opacity: 0, scale: 0.9 }}
    animate={{ opacity: 1, scale: 1 }}
    exit={{ opacity: 0, scale: 0.9 }}
    className="bg-card rounded-2xl shadow-lg border border-border/20 overflow-hidden hover:shadow-xl transition-all duration-300 group"
  >
    <div className="aspect-square overflow-hidden relative">
      <img
        src={member.image}
        alt={member.name}
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-6">
        <p className="text-white text-sm italic">{member.bio}</p>
      </div>
    </div>
    <div className="p-6">
      <h3 className="text-xl font-bold font-heading mb-1">{member.name}</h3>
      <p className="text-congo-yellow font-medium text-sm mb-4">{member.role}</p>
      <div className="flex items-center gap-2 text-muted-foreground text-xs">
        <HiAcademicCap className="w-4 h-4" />
        <span>Class of {alumniData.academicYear}</span>
      </div>
    </div>
  </motion.div>
);

export const AlumniPage = () => {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredAlumni = alumniData.members.filter((member) =>
    member.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    member.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background">
      <section className="bg-hero py-20 lg:py-28">
        <div className="section-container text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="congo-stripe w-24 mx-auto mb-6 rounded-full" />
            <h1 className="text-4xl lg:text-5xl font-heading font-bold text-primary-foreground mb-4">
              {t('alumni.hero.title')}
            </h1>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              {t('alumni.hero.description')}
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-16 lg:py-24">
        <div className="section-container">
          <div className="max-w-md mx-auto mb-12">
            <div className="relative">
              <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search alumni..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <motion.div
            layout
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8"
          >
            <AnimatePresence mode="popLayout">
              {filteredAlumni.map((member) => (
                <AlumniCard key={member.id} member={member} />
              ))}
            </AnimatePresence>
          </motion.div>

          {filteredAlumni.length === 0 && (
            <div className="text-center py-20">
              <p className="text-muted-foreground">{t('alumni.no_alumni')}</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
