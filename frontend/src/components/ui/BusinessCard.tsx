import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { HiPhone, HiMail } from 'react-icons/hi';
import { FaInstagram, FaWhatsapp, FaGlobe } from 'react-icons/fa';
import { API_BASE_URL } from '@/api/api';
import { Business } from '@/pages/BusinessPage';

interface BusinessProps {
  business: Business;
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const truncateWords = (text: string, wordLimit: number) => {
  if (!text) return '';
  const words = text.split(' ');
  if (words.length <= wordLimit) {
    return text;
  }
  return words.slice(0, wordLimit).join(' ') + '...';
};

export const BusinessCard = ({ business }: BusinessProps) => {
  const imageUrl = business.image
    ? `${API_BASE_URL}${business.image}`
    : '/placeholder.svg';
    
  const shortDescription = truncateWords(business.short_description, 43);

  return (
    <Link to={`/business/${business.id}`} className="block">
      <motion.div
        variants={itemVariants}
        className="bg-card rounded-xl shadow-card border border-border overflow-hidden h-full flex flex-col transform transition-transform duration-300 hover:-translate-y-1"
      >
        <div className="h-48 overflow-hidden">
          <img src={imageUrl} alt={business.name} className="w-full h-full object-cover" />
        </div>
        <div className="p-6 flex flex-col flex-grow">
          <h3 className="text-xl font-bold font-heading mt-1 mb-2 text-foreground">{business.name}</h3>
          <p className="text-sm text-muted-foreground mb-4 flex-grow">{shortDescription}</p>
          
          <div className="border-t border-border pt-4">
            <p className="text-sm font-semibold text-foreground mb-2">Propriétaire: {business.owner}</p>
            <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
                <HiPhone size={20} />
                <HiMail size={20} />
                <FaWhatsapp size={20} />
                <FaInstagram size={20} />
                <FaGlobe size={20} />
            </div>
          </div>
        </div>
      </motion.div>
    </Link>
  );
};

