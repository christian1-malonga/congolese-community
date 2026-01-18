import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiSearch } from 'react-icons/hi';
import { Input } from '@/components/ui/input';
import { BusinessCard } from '@/components/ui/BusinessCard';
import api from '../api/api'; // Import the axios instance

// Define and export the Business type
export interface Business {
    id: number;
    name: string;
    short_description: string;
    full_description: string;
    image: string;
    owner: string;
    images: { id: number; image: string }[];
    videos: { id: number; video: string }[];
}


const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const BusinessPage = () => {
  const [businessesData, setBusinessesData] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchBusinesses = async () => {
      try {
        setLoading(true);
        const response = await api.get<Business[]>('/api/businesses/');
        setBusinessesData(response.data);
      } catch (err) {
        console.error("Failed to fetch businesses:", err);
        setError("Unable to load businesses. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchBusinesses();
  }, []); // Empty dependency array means this runs once on mount

  const filteredBusinesses = businessesData.filter((business) => {
    const ownerName = business.owner ? business.owner.toLowerCase() : '';
    const shortDescription = business.short_description ? business.short_description.toLowerCase() : '';
    const matchesSearch =
      business.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ownerName.includes(searchTerm.toLowerCase()) ||
      shortDescription.includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-lg text-muted-foreground">Loading businesses...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-lg text-red-500">{error}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <section className="bg-hero py-20 lg:py-28">
        <div className="section-container text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="congo-stripe w-24 mx-auto mb-6 rounded-full" />
            <h1 className="text-4xl lg:text-5xl font-heading font-bold text-primary-foreground mb-4">Business Directory</h1>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              Support the entrepreneurs of our community. Discover their services and products.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-8 bg-secondary/30 border-b border-border sticky top-20 z-30">
        <div className="section-container">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative w-full">
              <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search for a business..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 lg:py-24">
        <div className="section-container">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          >
            <AnimatePresence>
              {filteredBusinesses.map((business) => (
                <BusinessCard key={business.id} business={business} />
              ))}
            </AnimatePresence>
          </motion.div>

          {filteredBusinesses.length === 0 && (
            <div className="text-center py-16">
              No businesses found for this search.
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default BusinessPage;