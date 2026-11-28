import { motion } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import { FaInstagram, FaWhatsapp, FaTiktok } from 'react-icons/fa';
import { HiBadgeCheck } from 'react-icons/hi';
import { getMediaUrl } from '@/api/api';
import { Brand } from '@/types';
import { cleanText } from '@/lib/utils';

interface BusinessProps {
  business: Brand;
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

export const BusinessCard = ({ business }: BusinessProps) => {
  const navigate = useNavigate();
  // Prefer image_url from serializer (cropped) over original image
  const imageUrl = getMediaUrl(business.image_url || business.image);

  const tagline = cleanText(business.short_tagline, 20);

  const handleCardClick = () => {
    navigate(`/marketplace/${business.id}`);
  };

  const handleLinkClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  return (
    <motion.div
      variants={itemVariants}
      onClick={handleCardClick}
      className="group cursor-pointer"
    >
      <div className="relative aspect-[4/5] overflow-hidden rounded-sm mb-6 bg-muted">
        <img 
            src={imageUrl} 
            alt={business.name} 
            className="w-full h-full object-cover transition-transform duration-1000 ease-out group-hover:scale-105" 
        />
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-500" />
      </div>

      <div className="space-y-2 px-1">
        <div className="flex justify-between items-baseline">
            <h3 className="text-xl font-heading font-bold tracking-tight text-foreground group-hover:text-congo-blue transition-colors">
                {business.name}
            </h3>
        </div>
        <p className="text-sm text-muted-foreground/70 font-light leading-relaxed italic line-clamp-1">
            {tagline}
        </p>
        
        <div className="pt-4 flex items-center justify-between border-t border-border/40 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
            <span className="text-[10px] font-bold tracking-[0.1em] text-foreground uppercase">
                {business.owner_name}
            </span>
            <div className="flex gap-3">
                {business.whatsapp_number && <FaWhatsapp size={14} className="text-muted-foreground hover:text-congo-green transition-colors" />}
                {business.instagram_link && <FaInstagram size={14} className="text-muted-foreground hover:text-pink-600 transition-colors" />}
                {business.tiktok_link && <FaTiktok size={13} className="text-muted-foreground hover:text-foreground transition-colors" />}
            </div>
        </div>
      </div>
    </motion.div>
  );
};

