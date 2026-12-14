import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiSearch, HiAcademicCap } from 'react-icons/hi';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { getAlumni, getMediaUrl, AlumniMember } from '@/api/api';

const AlumniCard = ({ member }: { member: AlumniMember }) => {
  const { t } = useTranslation();
  const imageUrl = getMediaUrl(member.image_url || member.image);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="bg-card rounded-2xl shadow-lg border border-border/20 overflow-hidden hover:shadow-xl transition-all duration-300 group"
    >
      <div className="aspect-square overflow-hidden relative bg-muted">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={member.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground/20">
            <HiAcademicCap className="w-20 h-20" />
          </div>
        )}
        {member.bio && (
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-6">
            <p className="text-white text-sm italic">{member.bio}</p>
          </div>
        )}
      </div>
      <div className="p-6">
        <h3 className="text-xl font-bold font-heading mb-1">{member.name}</h3>
        <p className="text-congo-yellow font-medium text-sm mb-4">{member.role}</p>
        {member.academic_year && (
          <div className="flex items-center gap-2 text-muted-foreground text-xs">
            <HiAcademicCap className="w-4 h-4" />
            <span>{t('alumni.class_of', { year: member.academic_year })}</span>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export const AlumniPage = () => {
  const { t } = useTranslation();
  const [alumni, setAlumni] = useState<AlumniMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchAlumni = async () => {
      try {
        const data = await getAlumni();
        setAlumni(data);
      } catch (err) {
        console.error(err);
        setError(t('alumni.error'));
      } finally {
        setLoading(false);
      }
    };
    fetchAlumni();
  }, [t]);

  const filteredAlumni = alumni.filter((member) =>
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
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-card rounded-2xl h-80 animate-pulse border border-border/50" />
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-20">
              <p className="text-red-500 mb-4">{error}</p>
              <button onClick={() => window.location.reload()} className="px-6 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium">
                {t('common.try_again')}
              </button>
            </div>
          ) : (
            <>
              {alumni.length > 0 && (
                <div className="max-w-md mx-auto mb-12">
                  <div className="relative">
                    <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input
                      type="text"
                      placeholder={t('alumni.search')}
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
              )}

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
            </>
          )}
        </div>
      </section>
    </div>
  );
};
