import { useState } from 'react';
import { isAxiosError } from 'axios';
import { BookOpen, Download, MessageSquareQuote } from 'lucide-react';
import { getMediaUrl } from '@/api/api';
import {
  deleteStudyResource, deleteTestimonial, fetchStudyResourcesToReview, fetchTestimonialsToReview, openStudyFile,
  reviewStudyResource, reviewTestimonial, type StudyResource,
} from '@/api/community';
import { CutText } from '@/components/CutText';
import { Button } from '@/components/ui/button';
import { Pill } from '@/components/portal/PortalUI';
import { formatDate, formatFileSize } from '@/components/portal/labels';
import { ModerationBoard } from '@/components/presidency/ModerationBoard';
import { useToast } from '@/hooks/use-toast';

/** Testimonials appear on the site only after the bureau validates them. */
export const TestimonialsReview = () => (
  <ModerationBoard
    noun="le témoignage"
    icon={MessageSquareQuote}
    filters={{ pending: 'À valider', approved: 'Publiés', rejected: 'Refusés ou retirés' }}
    reasons={['Contenu vulgaire ou insultant', 'Ne respecte pas les règles de la communauté', 'Texte trop court ou incompréhensible', 'Retiré à la demande du membre']}
    fetchItems={fetchTestimonialsToReview}
    review={reviewTestimonial}
    remove={deleteTestimonial}
    emptyText="Quand un membre enverra un témoignage, il arrivera ici et vous recevrez une notification."
    render={(item) => (
      <div className="flex gap-4">
        {item.photo && <img src={getMediaUrl(item.photo)} alt="" className="h-16 w-16 shrink-0 rounded-full object-cover" loading="lazy" />}
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-heading text-lg font-bold leading-snug">{item.name}</h3>
          <p className="truncate text-sm text-congo-blue">{item.role || 'Fonction non précisée'}</p>
          <div className="mt-2"><CutText lines={3} name={item.name} text={item.quote} subtitle={item.role} className="text-sm leading-relaxed text-muted-foreground" /></div>
          <p className="mt-2 text-xs text-muted-foreground">Envoyé le {formatDate(item.created_at.slice(0, 10))}</p>
        </div>
      </div>
    )}
  />
);

const StudyCard = ({ item }: { item: StudyResource }) => {
  const { toast } = useToast();
  const [opening, setOpening] = useState(false);
  const open = async () => {
    setOpening(true);
    try {
      await openStudyFile(item, false);
    } catch (error) {
      const message = isAxiosError(error) ? 'Le fichier n’a pas pu être ouvert.' : 'Réessayez dans un instant.';
      toast({ variant: 'destructive', title: 'Fichier indisponible', description: message });
    } finally {
      setOpening(false);
    }
  };
  const course = [item.course, item.course_code, item.academic_year].filter(Boolean).join(' · ');
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Pill tone="blue">{item.kind_label}</Pill>
        {item.faculty && <Pill tone="yellow">{item.faculty}</Pill>}
      </div>
      <p className="mb-1 mt-2 truncate text-sm font-semibold text-congo-blue">{course}</p>
      <CutText lines={3} name={item.title} text={item.description || 'Aucune précision donnée.'} subtitle={course} heading={<h3 className="mb-1 font-heading text-lg font-bold leading-snug text-foreground">{item.title}</h3>} className="text-sm leading-relaxed text-muted-foreground" />
      <p className="mt-2 text-xs text-muted-foreground">
        {item.file_type.toUpperCase()} · {formatFileSize(item.file_size)} · envoyé par {item.author_name} le {formatDate(item.created_at.slice(0, 10))}
        {item.status === 'approved' && ` · ${item.downloads} téléchargement${item.downloads > 1 ? 's' : ''}`}
      </p>
      <Button size="sm" variant="outline" className="relative z-10 mt-3" disabled={opening} onClick={open}><Download className="mr-1 h-4 w-4" aria-hidden="true" />{opening ? 'Ouverture…' : 'Ouvrir le fichier'}</Button>
    </div>
  );
};

/** Courses and old exams shared by members: the bureau opens the file and checks it before members see it. */
export const StudyResourcesReview = () => (
  <ModerationBoard
    noun="le document"
    icon={BookOpen}
    filters={{ pending: 'À valider', approved: 'En ligne', rejected: 'Refusés ou retirés' }}
    reasons={['Fichier illisible ou vide', 'Document en double', 'Contenu sans rapport avec les cours', 'Document protégé : ne peut pas être partagé']}
    fetchItems={fetchStudyResourcesToReview}
    review={reviewStudyResource}
    remove={deleteStudyResource}
    emptyText="Quand un membre partagera un cours ou un examen, il arrivera ici et vous recevrez une notification."
    render={(item) => <StudyCard item={item} />}
  />
);
