import React from 'react';
import { motion, type Variants } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { HiMail } from 'react-icons/hi';
import { FaWhatsapp, FaFacebookF, FaInstagram, FaLinkedinIn } from 'react-icons/fa';
import { Button } from '@/components/ui/button';

export interface Member {
  id: number;
  name: string;
  role: string;
  position: string;
  image: string;
  bio: string;
  fullStory: string;
  email: string;
  social: {
    whatsapp?: string;
    facebook?: string;
    instagram?: string;
    linkedin?: string;
  };
  focusPosition?: string;
}

interface MemberCardProps {
  member: Member;
}

const itemVariants: Variants = {
    initial: { opacity: 0, y: 20, scale: 0.98 },
    animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.4, ease: 'easeOut' } },
    exit: { opacity: 0, y: -10, scale: 0.98, transition: { duration: 0.3, ease: 'easeIn' } },
  };
  

export const MemberCard = React.forwardRef<HTMLDivElement, MemberCardProps>(({ member }, ref) => {
  const { t } = useTranslation();
  return (
    <motion.div
        ref={ref}
        layout
        variants={itemVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        className="group relative bg-card rounded-2xl shadow-lg border border-border/20 overflow-hidden transition-all duration-300 hover:shadow-xl hover:border-congo-yellow/30"
    >
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-congo-blue via-congo-yellow to-congo-red opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      
      <div className="grid grid-cols-1 md:grid-cols-3 items-start">
        <div className="md:col-span-1 p-6">
          <div className="aspect-portrait rounded-xl overflow-hidden shadow-md transition-all duration-300 group-hover:shadow-lg group-hover:scale-105">
            <img src={member.image} alt={member.name} className="w-full h-full object-cover" style={{ objectPosition: member.focusPosition || 'top' }} />
          </div>
        </div>
        
        <div className="md:col-span-2 p-6 pt-0 md:pt-6 flex flex-col h-full">
          <div>
            <h3 className="text-2xl font-bold font-heading text-foreground mb-1">{member.name}</h3>
            <p className="font-medium text-congo-yellow mb-4">{member.role}</p>
          </div>

          <div className="text-sm text-muted-foreground leading-relaxed space-y-2 my-4 flex-grow">
            <p>{member.bio}</p>
          </div>

          <div className="mt-auto pt-4 border-t border-border/20">
             <div className="flex justify-between items-center">
                <div className="flex gap-2">
                    {member.social && member.social.whatsapp && (
                        <a href={member.social.whatsapp} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-muted-foreground hover:bg-congo-green hover:text-primary-foreground transition-colors"><FaWhatsapp className="w-4 h-4" /></a>
                    )}
                    {member.social && member.social.facebook && (
                        <a href={member.social.facebook} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-muted-foreground hover:bg-congo-blue hover:text-primary-foreground transition-colors"><FaFacebookF className="w-4 h-4" /></a>
                    )}
                    {member.social && member.social.instagram && (
                        <a href={member.social.instagram} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-muted-foreground hover:bg-congo-blue hover:text-primary-foreground transition-colors"><FaInstagram className="w-4 h-4" /></a>
                    )}
                    {member.social && member.social.linkedin && (
                        <a href={member.social.linkedin} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-muted-foreground hover:bg-congo-blue hover:text-primary-foreground transition-colors"><FaLinkedinIn className="w-4 h-4" /></a>
                    )}
                </div>
                <Button asChild variant="ghost" size="sm" className="text-congo-blue hover:text-congo-blue">
                   <a href={`mailto:${member.email}`} className="flex items-center gap-2">
                        <HiMail /> {t('committee.contact')}
                   </a>
                </Button>
             </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
});
