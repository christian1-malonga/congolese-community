import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { HiDocumentText, HiDownload, HiSearch } from 'react-icons/hi';
import { getDocuments, Document, getMediaUrl } from '@/api/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

const categoryLabels: Record<string, string> = {
  constitution: 'Constitution',
  regulations: 'Regulations',
  minutes: 'Meeting Minutes',
  letters: 'Letters',
  notices: 'Notices',
  other: 'Other',
};

const DocumentCard = ({ doc }: { doc: Document }) => {
  const fileUrl = getMediaUrl(doc.file);
  const categoryLabel = doc.category === 'other' && doc.other_category_name 
    ? doc.other_category_name 
    : (categoryLabels[doc.category] || doc.category);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="bg-card rounded-2xl p-6 border border-border/50 hover:shadow-lg transition-all flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="p-3 bg-congo-blue/10 rounded-xl text-congo-blue">
            <HiDocumentText className="w-8 h-8" />
          </div>
          <Badge variant="outline" className="capitalize">
            {categoryLabel}
          </Badge>
        </div>
        <h3 className="text-xl font-bold font-heading mb-2">{doc.title}</h3>
        <p className="text-muted-foreground text-sm mb-6 line-clamp-2">
          {doc.description || 'Official community document.'}
        </p>
      </div>
      
      <div className="flex items-center justify-between pt-4 border-t border-border/50">
        <span className="text-xs text-muted-foreground">
          {new Date(doc.uploaded_at).toLocaleDateString()}
        </span>
        <Button 
          variant="hero" 
          size="sm" 
          onClick={() => window.open(fileUrl, '_blank')}
          className="gap-2"
        >
          <HiDownload /> Download
        </Button>
      </div>
    </motion.div>
  );
};

export const DocumentsPage = () => {
  const { t } = useTranslation();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const items = await getDocuments();
        setDocuments(items);
      } catch (err) {
        console.error(err);
        setError('Unable to load documents at the moment.');
      } finally {
        setLoading(false);
      }
    };
    fetchDocs();
  }, []);

  const filteredDocs = documents.filter(doc => 
    doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (doc.description && doc.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <section className="bg-hero py-20 lg:py-28">
        <div className="section-container text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="congo-stripe w-24 mx-auto mb-6 rounded-full" />
            <h1 className="text-4xl lg:text-5xl font-heading font-bold text-primary-foreground mb-4">
              {t('documents.hero.title', 'Official Documents')}
            </h1>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              {t('documents.hero.description', 'Access community constitutions, meeting minutes, and other important resources.')}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Search Bar */}
      <section className="py-8 bg-secondary/30 border-b border-border sticky top-20 z-30 backdrop-blur-md">
        <div className="section-container">
          <div className="relative max-w-md mx-auto">
            <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
            <Input
              type="text"
              placeholder="Search documents..."
              className="pl-10 bg-background"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-16 lg:py-24">
        <div className="section-container">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-card rounded-2xl h-48 animate-pulse border border-border/50" />
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-20">
              <p className="text-red-500 mb-4">{error}</p>
              <Button onClick={() => window.location.reload()}>Try Again</Button>
            </div>
          ) : filteredDocs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredDocs.map((doc) => (
                <DocumentCard key={doc.id} doc={doc} />
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-card rounded-2xl border border-border/50">
              <HiDocumentText className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
              <p className="text-muted-foreground text-lg font-medium mb-2">
                {searchTerm ? t('documents.no_matches', 'No documents match your search') : t('documents.no_documents', 'No documents available yet')}
              </p>
              <p className="text-muted-foreground/60 text-sm">
                {t('documents.check_back', 'Check back soon for official updates.')}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default DocumentsPage;
