import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  BookOpen,
  Map as MapIcon,
  Megaphone,
  MessageSquareQuote,
  PhoneCall,
  PiggyBank,
  Vote,
  Briefcase,
  Building2,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  Lightbulb,
  CheckCircle,
  CreditCard,
  Database,
  FileText,
  HelpCircle,
  Images,
  Inbox,
  Bus,
  GraduationCap,
  Handshake,
  LifeBuoy,
  Eye,
  Pencil,
  BookOpenText,
  Edit2,
  LayoutDashboard,
  Mail,
  MapPin,
  Newspaper,
  Phone,
  Search,
  Send,
  Settings2,
  Shield,
  Store,
  Trash2,
  UserCheck,
  Users,
  XCircle
} from 'lucide-react';
import { CutText } from '@/components/CutText';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { CensusDetails } from '@/components/portal/CensusDetails';
import { PassportPanel } from '@/components/census/PassportFile';
import { CensusPdfButtons } from '@/components/portal/CensusPdfButtons';
import DatabaseExplorer from '@/components/presidency/DatabaseExplorer';
import AdminSite from '@/components/presidency/AdminSite';
import { BusinessManager } from '@/components/presidency/BusinessManager';
import { CommitteeManager } from '@/components/presidency/CommitteeManager';
import { AboutManager } from '@/components/presidency/AboutManager';
import { ApproveAccountDialog } from '@/components/presidency/ApproveAccountDialog';
import { DuesManager } from '@/components/presidency/DuesManager';
import { CashManager } from '@/components/presidency/CashManager';
import { ClassifiedsReview } from '@/components/presidency/ClassifiedsReview';
import { SiteToolsPanel } from '@/components/presidency/SiteToolsPanel';
import { StudyResourcesReview, TestimonialsReview } from '@/components/presidency/CommunityReviews';
import { BirthdaysCard } from '@/components/presidency/BirthdaysCard';
import { MessagesPanel } from '@/components/presidency/MessagesPanel';
import { MyDuesCard } from '@/components/presidency/TreasuryPanel';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { EventsManager, NewsManager } from '@/components/presidency/PublicationsManager';
import { PortalShell, type PortalNavGroup } from '@/components/portal/PortalShell';
import { EmptyPanel, IconTile, Panel, PanelTitle, Pill, PortalGate, QuickCard, StatCard } from '@/components/portal/PortalUI';
import { censusStatusLabels, formatDate, ofMonth, opportunityTypeLabels } from '@/components/portal/labels';
import {
  fetchCurrentUser,
  logoutUser,
  fetchNotifications,
  fetchPendingAccounts,
  approveAccount,
  assignPresident,
  removePresident,
  fetchMandates,
  fetchPassportAlerts,
  fetchAdminCensusData,
  getMembers,
  Member,
  Opportunity,
  Notification,
  PendingAccount,
  getOpportunities,
  createOpportunity,
  updateOpportunity,
  deleteOpportunity,
  markNotificationsRead
} from '@/api/api';
import type { CensusData, Mandate, PassportAlert, User } from '@/types';
import { NotificationsList } from '@/components/portal/NotificationsList';
import { useTabAddress } from '@/components/portal/useTabAddress';

type Tab = 'pending' | 'committee' | 'opportunities' | 'census' | 'passports' | 'alumni' | 'notifications' | 'payments' | 'events' | 'news' | 'business' | 'about' | 'messages' | 'gallery' | 'faq' | 'partners' | 'documents' | 'services' | 'shuttles' | 'faculties' | 'database' | 'admin' | 'cash' | 'guide' | 'emergency' | 'testimonials' | 'classifieds' | 'polls' | 'courses' | 'calendar' | 'ideas' | 'outbox';

/** The name of each section in the address: /president#caisse. */
const TAB_NAMES: Record<Tab, string> = {
  pending: 'comptes', committee: 'comite', opportunities: 'opportunites', census: 'recensement', passports: 'passeports', alumni: 'diplomes',
  notifications: 'notifications', payments: 'cotisations', events: 'evenements', news: 'actualites', business: 'business', about: 'a-propos',
  messages: 'messages-recus', gallery: 'galerie', faq: 'questions', partners: 'partenaires', documents: 'documents', services: 'services',
  shuttles: 'navettes', faculties: 'facultes', database: 'base-de-donnees', admin: 'administration', cash: 'caisse', guide: 'guide',
  emergency: 'urgences', testimonials: 'temoignages', classifieds: 'annonces', polls: 'votes', courses: 'cours', calendar: 'calendrier',
  ideas: 'idees', outbox: 'messages',
};

/** Parts of the site edited directly on their own table of the administration. */
const TABLE_TABS: Partial<Record<Tab, { app: string; model: string }>> = {
  alumni: { app: 'content', model: 'alumni' },
  messages: { app: 'communications', model: 'message' },
  gallery: { app: 'gallery', model: 'galleryhighlight' },
  documents: { app: 'content', model: 'document' },
  services: { app: 'content', model: 'service' },
  shuttles: { app: 'content', model: 'shuttleline' },
  faculties: { app: 'content', model: 'faculty' },
  partners: { app: 'content', model: 'partner' },
  faq: { app: 'content', model: 'faq' },
  guide: { app: 'community', model: 'guidestep' },
  emergency: { app: 'community', model: 'emergencycontact' },
  calendar: { app: 'community', model: 'academicdate' },
  ideas: { app: 'community', model: 'suggestion' },
  polls: { app: 'community', model: 'poll' },
};

export const PresidentDashboardPage = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useTabAddress<Tab>(TAB_NAMES, 'pending');
  // The census form opened from the census list, and whether it is being edited.
  const [servicePart, setServicePart] = useState<'guides' | 'bus'>('guides');
  const [openCensus, setOpenCensus] = useState<{ record: CensusData; edit: boolean } | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);

  const [pendingAccounts, setPendingAccounts] = useState<PendingAccount[]>([]);
  const [approving, setApproving] = useState<PendingAccount | null>(null);
  const [savingAccount, setSavingAccount] = useState(false);
  const [committeeMembers, setCommitteeMembers] = useState<Member[]>([]);
  const [mandates, setMandates] = useState<Mandate[]>([]);
  const [censusList, setCensusList] = useState<CensusData[]>([]);
  const [passportAlerts, setPassportAlerts] = useState<PassportAlert[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notificationsSeen, setNotificationsSeen] = useState(false);
  const [offline, setOffline] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmDesignation, setConfirmDesignation] = useState<CensusData | null>(null);
  const [confirmRemoval, setConfirmRemoval] = useState(false);
  const [editingOpportunityId, setEditingOpportunityId] = useState<number | null>(null);
  const [opportunityDraft, setOpportunityDraft] = useState<Partial<Opportunity>>({
    title: '', company: '', location: '', description: '', opportunity_type: 'job', link: '', deadline: null, is_active: true,
  });

  const { toast } = useToast();

  const loadData = async () => {
    try {
      const userRes = await fetchCurrentUser();
      setOffline(false);
      if (userRes.authenticated && userRes.user) {
        setCurrentUser(userRes.user);
      }
      setLoading(false); // show the space at once; the lists below fill in as they arrive
      const [pending, members, mand, censusData, passports, opportunityData, notificationData] = await Promise.all([
        fetchPendingAccounts().catch(() => []),
        getMembers().catch(() => []),
        fetchMandates().catch(() => []),
        fetchAdminCensusData().catch(() => []),
        fetchPassportAlerts().catch(() => []),
        getOpportunities().catch(() => []),
        fetchNotifications().catch(() => []),
      ]);
      setPendingAccounts(pending);
      setCommitteeMembers(members);
      setMandates(mand);
      setCensusList(censusData);
      setPassportAlerts(passports);
      setOpportunities(opportunityData);
      setNotifications(notificationData);
    } catch (e) {
      console.error(e);
      setOffline(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Opening the list counts as reading it; the « Nouveau » labels stay until the next visit.
  useEffect(() => {
    if (activeTab === 'notifications') markNotificationsRead().then(() => setNotificationsSeen(true)).catch(() => undefined);
  }, [activeTab]);

  const handleApprove = async (userId: number, action: 'approve' | 'reject', duesStart?: string) => {
    setSavingAccount(true);
    try {
      await approveAccount(userId, action, duesStart);
      toast({
        title: action === 'approve' ? 'Compte approuvé' : 'Compte refusé',
        description: duesStart ? `Ses cotisations sont comptées à partir ${ofMonth(duesStart)}.` : `L'action a été enregistrée.`,
      });
      setApproving(null);
      loadData();
    } catch (e) {
      toast({ title: 'Erreur', description: 'Impossible de modifier le compte.', variant: 'destructive' });
    } finally {
      setSavingAccount(false);
    }
  };

  const handleDesignatePresident = async (censusId: number) => {
    try {
      await assignPresident({ census_id: censusId });
      toast({ title: 'Nouveau président nommé', description: 'L’ancien président redevient membre et perd l’accès à cet espace.' });
      loadData();
    } catch (e) {
      toast({ title: 'Erreur', description: 'Seul un administrateur système peut nommer le président.', variant: 'destructive' });
    }
  };

  const handleRemovePresident = async () => {
    try {
      const response = await removePresident();
      toast({ title: 'Rôle de président retiré', description: response.message });
      loadData();
    } catch {
      toast({ title: 'Erreur', description: 'Le rôle n’a pas pu être retiré.', variant: 'destructive' });
    }
  };

  const resetOpportunityDraft = () => {
    setEditingOpportunityId(null);
    setOpportunityDraft({ title: '', company: '', location: '', description: '', opportunity_type: 'job', link: '', deadline: null, is_active: true });
  };

  const handleSaveOpportunity = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!opportunityDraft.title?.trim() || !opportunityDraft.description?.trim()) {
      toast({ title: 'Informations manquantes', description: 'Le titre et la description sont obligatoires.', variant: 'destructive' });
      return;
    }
    const payload = { ...opportunityDraft, link: opportunityDraft.link || null, deadline: opportunityDraft.deadline || null };
    try {
      if (editingOpportunityId) {
        await updateOpportunity(editingOpportunityId, payload);
      } else {
        await createOpportunity(payload);
      }
      toast({ title: editingOpportunityId ? 'Opportunité modifiée' : 'Opportunité publiée', description: 'Le contenu réservé aux membres a été mis à jour.' });
      resetOpportunityDraft();
      await loadData();
    } catch (error) {
      console.error(error);
      toast({ title: 'Erreur', description: 'Impossible d’enregistrer cette opportunité.', variant: 'destructive' });
    }
  };

  const handleEditOpportunity = (opportunity: Opportunity) => {
    setEditingOpportunityId(opportunity.id);
    setOpportunityDraft({
      title: opportunity.title,
      company: opportunity.company || '',
      location: opportunity.location || '',
      description: opportunity.description,
      opportunity_type: opportunity.opportunity_type,
      link: opportunity.link || '',
      deadline: opportunity.deadline,
      is_active: opportunity.is_active,
    });
  };

  const handleDeleteOpportunity = async (opportunity: Opportunity) => {
    try {
      await deleteOpportunity(opportunity.id);
      toast({ title: 'Opportunité retirée', description: `${opportunity.title} n’est plus visible par les membres.` });
      await loadData();
    } catch (error) {
      console.error(error);
      toast({ title: 'Erreur', description: 'Impossible de retirer cette opportunité.', variant: 'destructive' });
    }
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
      window.location.href = '/login';
    } catch (error) {
      console.error(error);
      toast({ title: 'Erreur', description: 'La déconnexion a échoué.', variant: 'destructive' });
    }
  };

  const scrollToForm = () => editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });

  if (loading) return <PortalGate loading title="Chargement de l’espace président…" />;

  if (offline && !currentUser) {
    return (
      <PortalGate title="Le site ne répond pas" description="Vous êtes toujours connecté. Le serveur redémarre ou la connexion est coupée : réessayez dans quelques secondes.">
        <Button variant="hero" size="lg" className="w-full" onClick={() => { setLoading(true); void loadData(); }}>Réessayer</Button>
      </PortalGate>
    );
  }

  if (!currentUser || (currentUser.role !== 'president' && currentUser.role !== 'admin' && !currentUser.is_superuser)) {
    return (
      <PortalGate title="Accès réservé à la présidence" description="Cet espace de gestion est réservé au président de la communauté et aux administrateurs autorisés.">
        <Button variant="hero" size="lg" className="w-full" onClick={() => (window.location.href = '/login')}>Se connecter</Button>
      </PortalGate>
    );
  }

  const search = searchTerm.trim().toLowerCase();
  const filteredCensus = censusList.filter((c) =>
    [c.first_name, c.last_name, c.email, c.city_of_residence].some((value) => value?.toLowerCase().includes(search))
  );
  const unread = notificationsSeen ? 0 : notifications.filter((notification) => !notification.is_read).length;
  const isSystemAdmin = Boolean(currentUser.is_superuser) || currentUser.role === 'admin';
  const userName = currentUser.census_record ? `${currentUser.census_record.first_name} ${currentUser.census_record.last_name}` : currentUser.username.split('@')[0];

  const groups: PortalNavGroup<Tab>[] = [
    { title: 'Pilotage', items: [
      { id: 'pending', label: 'Tableau de bord', icon: LayoutDashboard, count: pendingAccounts.length },
      { id: 'notifications', label: 'Notifications', icon: Bell, count: unread },
      { id: 'outbox', label: 'Messages aux membres', icon: Send },
    ] },
    { title: 'Membres', items: [
      { id: 'census', label: 'Recensement', icon: Users },
      { id: 'payments', label: 'Cotisations', icon: CreditCard },
      { id: 'cash', label: 'Caisse et dépenses', icon: PiggyBank },
      { id: 'passports', label: 'Passeports', icon: CalendarClock, count: passportAlerts.length },
      { id: 'alumni', label: 'Diplômés', icon: Award },
      { id: 'messages', label: 'Messages reçus', icon: Inbox },
    ] },
    { title: 'Vie de la communauté', items: [
      { id: 'polls', label: 'Votes en ligne', icon: Vote },
      { id: 'classifieds', label: 'Petites annonces', icon: Megaphone },
      { id: 'testimonials', label: 'Témoignages', icon: MessageSquareQuote },
      { id: 'courses', label: 'Cours et examens', icon: BookOpen },
      { id: 'ideas', label: 'Boîte à idées', icon: Lightbulb },
    ] },
    { title: 'Bureau', items: [
      { id: 'committee', label: 'Comités et mandats', icon: Shield },
      { id: 'opportunities', label: 'Opportunités', icon: Briefcase },
    ] },
    { title: 'Contenu du site', items: [
      { id: 'events', label: 'Événements', icon: CalendarDays },
      { id: 'news', label: 'Actualités', icon: Newspaper },
      { id: 'business', label: 'Business', icon: Store },
      { id: 'about', label: 'Page À propos', icon: BookOpenText },
      { id: 'gallery', label: 'Galerie', icon: Images },
      { id: 'documents', label: 'Documents', icon: FileText },
      { id: 'services', label: 'Services', icon: LifeBuoy },
      { id: 'faculties', label: 'Facultés', icon: GraduationCap },
      { id: 'partners', label: 'Partenaires', icon: Handshake },
      { id: 'calendar', label: 'Calendrier universitaire', icon: CalendarRange },
      { id: 'guide', label: 'Guide du nouvel arrivant', icon: MapIcon },
      { id: 'emergency', label: 'Numéros d’urgence', icon: PhoneCall },
      { id: 'faq', label: 'FAQ', icon: HelpCircle },
    ] },
    { title: 'Système', items: [
      { id: 'admin', label: 'Administration', icon: Settings2 },
      { id: 'database', label: 'Base de données', icon: Database },
    ] },
  ];

  const heroes: Record<Tab, { title: string; description: string }> = {
    pending: { title: 'Espace président', description: 'Pilotez la communauté, ses membres et ses services depuis un seul endroit.' },
    notifications: { title: 'Notifications', description: 'Nouveaux comptes, rappels de passeport et alertes de la communauté.' },
    census: { title: 'Recensement', description: 'Consultez et recherchez l’ensemble des membres recensés.' },
    payments: { title: 'Cotisations', description: 'Enregistrez les versements et choisissez à partir de quand chaque membre cotise.' },
    passports: { title: 'Passeports à surveiller', description: 'Les membres dont le passeport expire dans six mois ou moins.' },
    alumni: { title: 'Diplômés NEUCA', description: 'Les diplômés congolais de Near East University, promotion par promotion.' },
    committee: { title: 'Comités et mandats', description: 'Choisissez un mandat pour voir et gérer uniquement son comité.' },
    opportunities: { title: 'Opportunités', description: 'Publiez les emplois, stages, bourses et projets réservés aux membres approuvés.' },
    events: { title: 'Événements', description: 'Annoncez les activités de la communauté et suivez les inscriptions.' },
    news: { title: 'Actualités', description: 'Publiez les nouvelles qui apparaissent sur le site.' },
    business: { title: 'Business', description: 'Présentez les marques de la communauté et leurs articles.' },
    outbox: { title: 'Messages aux membres', description: 'Écrivez aux membres (sur le site, par e-mail, par WhatsApp), validez les rappels d’événements et retrouvez tout ce que le site a envoyé.' },
    messages: { title: 'Messages reçus', description: 'Les messages envoyés depuis la page Contact. Ouvrez-en un pour le lire et le marquer comme lu.' },
    gallery: { title: 'Galerie', description: 'Les albums photo du site : titre, date, couverture et photos.' },
    documents: { title: 'Documents', description: 'Les documents publics et réservés aux membres, comme les statuts.' },
    services: { title: 'Services', description: 'Tout ce qui apparaît sur la page Services : les guides pratiques et les lignes de bus de l’université avec leurs horaires.' },
    shuttles: { title: 'Navettes NEU', description: 'Les lignes de bus de l’université et leurs horaires.' },
    faculties: { title: 'Facultés', description: 'Les facultés de NEU, leurs départements, langues et durées.' },
    partners: { title: 'Partenaires', description: 'Les partenaires affichés sur le site.' },
    faq: { title: 'FAQ', description: 'Les questions fréquentes et leurs réponses.' },
    about: { title: 'Page À propos', description: 'Modifiez la présentation de la communauté, sa mission, ses valeurs, son histoire et son conseiller.' },
    admin: { title: 'Administration du site', description: 'Toutes les tables du site, avec leurs filtres, actions, formulaires et historique.' },
    database: { title: 'Base de données', description: 'Les tables installées dans Django et les commandes autorisées.' },
    cash: { title: 'Caisse et dépenses', description: 'Notez l’argent déjà en caisse, les dépenses avec leur facture et les dons reçus. Les membres voient le rapport dans leur portail.' },
    guide: { title: 'Guide du nouvel arrivant', description: 'Les étapes de la page /guide : ajoutez, modifiez ou changez l’ordre.' },
    emergency: { title: 'Numéros d’urgence', description: 'Les numéros de la page /urgences. Ajoutez l’hôpital, l’ambassade et les contacts du bureau.' },
    testimonials: { title: 'Témoignages', description: 'Un témoignage n’apparaît sur le site qu’après votre validation. Refusez-le avec une raison, ou retirez-le plus tard.' },
    courses: { title: 'Cours et examens', description: 'Les documents partagés par les membres. Ouvrez le fichier, puis validez-le ou refusez-le : les membres ne le voient qu’après.' },
    calendar: { title: 'Calendrier universitaire', description: 'Les dates de la page /calendrier : examens, vacances, inscriptions. Les membres reçoivent un rappel avant chaque date.' },
    ideas: { title: 'Boîte à idées', description: 'Les messages anonymes des membres. Changez le suivi, écrivez une réponse et cochez « Montrer aux membres » pour la partager.' },
    classifieds: { title: 'Petites annonces', description: 'Une annonce n’est visible par les membres qu’après votre validation. Refusez celles qui ne respectent pas les règles.' },
    polls: { title: 'Votes en ligne', description: 'Créez une élection ou un sondage avec ses choix, ses dates d’ouverture et de clôture. Les résultats s’affichent ici.' },
  };

  return (
    <PortalShell<Tab>
      spaceName="Espace président"
      groups={groups}
      activeTab={activeTab}
      onSelect={(tab) => { setOpenCensus(null); setActiveTab(tab); }}
      userName={userName}
      userRole={currentUser.role === 'president' ? 'Président' : 'Administrateur'}
      unreadCount={unread}
      onOpenNotifications={() => setActiveTab('notifications')}
      otherSpace={{ label: 'Espace membre', to: '/portal' }}
      onLogout={handleLogout}
      wide={activeTab === 'admin' || activeTab === 'database' || Boolean(TABLE_TABS[activeTab])}
      hero={{
        ...heroes[activeTab],
        large: activeTab === 'pending',
        actions: activeTab === 'pending' ? (
          <>
            <Button variant="hero" size="lg" onClick={() => setActiveTab('payments')}>Enregistrer une cotisation</Button>
            <Button variant="hero-outline" size="lg" onClick={() => setActiveTab('census')}>Voir le recensement</Button>
          </>
        ) : undefined,
      }}
    >
      {activeTab === 'pending' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatCard label="Membres recensés" value={censusList.length} icon={Users} tone="blue" onClick={() => setActiveTab('census')} />
            <StatCard label={mandates.length > 1 ? 'Mandats' : 'Mandat'} value={mandates.length} icon={Shield} tone="yellow" onClick={() => setActiveTab('committee')} />
            <StatCard label="Passeports à surveiller" value={passportAlerts.length} icon={AlertTriangle} tone="red" onClick={() => setActiveTab('passports')} />
            <StatCard label="Opportunités en ligne" value={opportunities.length} icon={Briefcase} tone="blue" onClick={() => setActiveTab('opportunities')} />
          </div>

          {currentUser.role === 'president' && <MyDuesCard />}

          <Panel className="overflow-hidden">
            <PanelTitle
              title="Comptes à approuver"
              description="Un compte approuvé donne accès à l’espace membre."
              action={pendingAccounts.length > 0 && <Pill tone="red">{pendingAccounts.length} en attente</Pill>}
            />
            {pendingAccounts.length === 0 ? (
              <div className="flex items-center gap-4 border-t border-border px-5 py-6 md:px-6">
                <IconTile icon={CheckCircle} tone="green" />
                <div><p className="font-heading font-bold">Aucun compte en attente</p><p className="text-sm text-muted-foreground">Tous les comptes récents ont été examinés.</p></div>
              </div>
            ) : (
              <ul className="divide-y divide-border border-t border-border">
                {pendingAccounts.map((acc) => (
                  <li key={acc.id} className="flex flex-col gap-4 px-5 py-5 md:flex-row md:items-center md:justify-between md:px-6">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="break-words text-base">{acc.census_record ? `${acc.census_record.first_name} ${acc.census_record.last_name}` : acc.email}</h3>
                        {acc.census_record ? <Pill>{censusStatusLabels[acc.census_record.status] ?? acc.census_record.status}</Pill> : <Pill tone="yellow">Sans fiche de recensement</Pill>}
                      </div>
                      <p className="mt-1 break-words text-sm text-muted-foreground">
                        {acc.census_record ? [acc.email, acc.census_record.city_of_residence, acc.census_record.phone_number].filter(Boolean).join(' · ') : `Inscription le ${formatDate(acc.created_at)}`}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Button variant="outline" className="flex-1 text-congo-red hover:text-congo-red" onClick={() => handleApprove(acc.id, 'reject')}><XCircle className="h-4 w-4" /> Refuser</Button>
                      <Button variant="hero" className="flex-1" onClick={() => setApproving(acc)}><UserCheck className="h-4 w-4" /> Approuver</Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <ApproveAccountDialog account={approving} saving={savingAccount} onClose={() => setApproving(null)} onApprove={(duesStart) => approving && void handleApprove(approving.id, 'approve', duesStart)} />

          <div>
            <h2 className="mb-4 text-xl md:text-2xl">Accès rapide</h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <QuickCard title="Cotisations" description="Enregistrer un versement et voir les mois impayés." icon={CreditCard} tone="blue" onClick={() => setActiveTab('payments')} />
              <QuickCard title="Comités et mandats" description="Voir chaque comité et ouvrir un nouveau mandat." icon={Shield} tone="yellow" onClick={() => setActiveTab('committee')} />
              <QuickCard title="Opportunités" description="Publier un emploi, un stage ou une bourse." icon={Briefcase} tone="red" onClick={() => setActiveTab('opportunities')} />
              <QuickCard title="Recensement" description="Retrouver la fiche et les contacts d’un membre." icon={Users} tone="blue" onClick={() => setActiveTab('census')} />
              <QuickCard title="Passeports" description="Envoyer un rappel avant l’expiration." icon={CalendarClock} tone="yellow" onClick={() => setActiveTab('passports')} />
              <QuickCard title="Événements" description="Annoncer une activité et voir les inscrits." icon={CalendarDays} tone="red" onClick={() => setActiveTab('events')} />
              <QuickCard title="Actualités" description="Publier une annonce ou une nouvelle." icon={Newspaper} tone="blue" onClick={() => setActiveTab('news')} />
              <QuickCard title="Business" description="Ajouter une marque et ses articles." icon={Store} tone="yellow" onClick={() => setActiveTab('business')} />
              <QuickCard title="Administration" description="Gérer la galerie et tout le reste du contenu." icon={Settings2} tone="red" onClick={() => setActiveTab('admin')} />
              <QuickCard title="Caisse et dépenses" description="Noter une dépense avec sa facture." icon={PiggyBank} tone="blue" onClick={() => setActiveTab('cash')} />
              <QuickCard title="Votes en ligne" description="Ouvrir une élection ou un sondage." icon={Vote} tone="yellow" onClick={() => setActiveTab('polls')} />
              <QuickCard title="Témoignages" description="Valider ou refuser les témoignages." icon={MessageSquareQuote} tone="red" onClick={() => setActiveTab('testimonials')} />
              <QuickCard title="Cours et examens" description="Vérifier les documents partagés." icon={BookOpen} tone="blue" onClick={() => setActiveTab('courses')} />
              <QuickCard title="Calendrier universitaire" description="Ajouter les examens et les vacances." icon={CalendarRange} tone="yellow" onClick={() => setActiveTab('calendar')} />
              <QuickCard title="Boîte à idées" description="Lire les messages anonymes." icon={Lightbulb} tone="red" onClick={() => setActiveTab('ideas')} />
              <QuickCard title="Messages aux membres" description="Écrire à tous ou à quelques membres." icon={Send} tone="blue" onClick={() => setActiveTab('outbox')} />
            </div>
          </div>

          <BirthdaysCard />

          <div>
            <h2 className="mb-4 text-xl md:text-2xl">Outils du site</h2>
            <SiteToolsPanel />
          </div>
        </div>
      )}

      {activeTab === 'notifications' && (
        <NotificationsList notifications={notifications} onChange={setNotifications} emptyText="Les nouveaux comptes et les alertes de la communauté apparaîtront ici." />
      )}

      {activeTab === 'payments' && <DuesManager />}
      {activeTab === 'cash' && <CashManager />}
      {activeTab === 'classifieds' && <ClassifiedsReview />}
      {activeTab === 'testimonials' && <TestimonialsReview />}
      {activeTab === 'courses' && <StudyResourcesReview />}
      {activeTab === 'outbox' && <MessagesPanel />}
      {activeTab === 'events' && <EventsManager />}
      {activeTab === 'news' && <NewsManager />}
      {activeTab === 'business' && <BusinessManager />}
      {activeTab === 'about' && <AboutManager />}
      {activeTab === 'services' && (
        // The Services page has two parts: the practical guides and the NEU bus lines.
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Partie de la page Services">
          {([['guides', 'Guides pratiques', LifeBuoy], ['bus', 'Bus de l’université (navettes)', Bus]] as const).map(([id, label, Icon]) => (
            <button key={id} type="button" role="tab" aria-selected={servicePart === id} onClick={() => setServicePart(id)} className={cn('inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors', servicePart === id ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground hover:bg-accent')}>
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>
      )}
      {activeTab === 'services'
        ? <AdminSite key={`services-${servicePart}`} table={servicePart === 'bus' ? TABLE_TABS.shuttles : TABLE_TABS.services} />
        : TABLE_TABS[activeTab] && <AdminSite key={activeTab} table={TABLE_TABS[activeTab]} />}
      {activeTab === 'committee' && <CommitteeManager mandates={mandates} members={committeeMembers} onChanged={loadData} />}

      {activeTab === 'opportunities' && (
        <div className="space-y-6">
          <div ref={editorRef}>
            <Panel>
              <PanelTitle title={editingOpportunityId ? 'Modifier l’opportunité' : 'Publier une opportunité'} description="Le titre et la description sont obligatoires." />
              <form onSubmit={handleSaveOpportunity} className="grid gap-5 px-5 pb-6 sm:grid-cols-2 md:px-6">
                <div className="space-y-2"><Label htmlFor="opportunityTitle">Titre *</Label><Input id="opportunityTitle" value={opportunityDraft.title || ''} onChange={(event) => setOpportunityDraft((draft) => ({ ...draft, title: event.target.value }))} /></div>
                <div className="space-y-2"><Label htmlFor="opportunityCompany">Organisation</Label><Input id="opportunityCompany" value={opportunityDraft.company || ''} onChange={(event) => setOpportunityDraft((draft) => ({ ...draft, company: event.target.value }))} /></div>
                <div className="space-y-2"><Label htmlFor="opportunityLocation">Lieu</Label><Input id="opportunityLocation" value={opportunityDraft.location || ''} onChange={(event) => setOpportunityDraft((draft) => ({ ...draft, location: event.target.value }))} /></div>
                <div className="space-y-2">
                  <Label htmlFor="opportunityType">Type</Label>
                  <Select value={opportunityDraft.opportunity_type || 'job'} onValueChange={(value) => setOpportunityDraft((draft) => ({ ...draft, opportunity_type: value as Opportunity['opportunity_type'] }))}>
                    <SelectTrigger id="opportunityType"><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.entries(opportunityTypeLabels).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label htmlFor="opportunityDeadline">Date limite</Label><Input id="opportunityDeadline" type="date" value={opportunityDraft.deadline || ''} onChange={(event) => setOpportunityDraft((draft) => ({ ...draft, deadline: event.target.value }))} /></div>
                <div className="space-y-2"><Label htmlFor="opportunityLink">Lien de candidature</Label><Input id="opportunityLink" type="url" value={opportunityDraft.link || ''} onChange={(event) => setOpportunityDraft((draft) => ({ ...draft, link: event.target.value }))} placeholder="https://..." /></div>
                <div className="space-y-2 sm:col-span-2"><Label htmlFor="opportunityDescription">Description *</Label><Textarea id="opportunityDescription" rows={5} value={opportunityDraft.description || ''} onChange={(event) => setOpportunityDraft((draft) => ({ ...draft, description: event.target.value }))} /></div>
                <div className="flex justify-end gap-3 sm:col-span-2">
                  {editingOpportunityId && <Button type="button" variant="outline" onClick={resetOpportunityDraft}>Annuler</Button>}
                  <Button type="submit" variant="hero">{editingOpportunityId ? 'Enregistrer' : 'Publier'}</Button>
                </div>
              </form>
            </Panel>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {opportunities.map((opportunity) => (
              <Panel key={opportunity.id} className="card-hover relative flex min-w-0 flex-col p-5 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Pill>{opportunityTypeLabels[opportunity.opportunity_type] ?? opportunity.opportunity_type}</Pill>
                  {opportunity.deadline && <span className="text-sm text-muted-foreground">Jusqu’au {formatDate(opportunity.deadline)}</span>}
                </div>
                <p className="mb-2 mt-4 flex items-center gap-1.5 text-sm text-muted-foreground"><Building2 className="h-4 w-4 shrink-0 text-congo-blue" /><span className="min-w-0 truncate">{opportunity.company || 'Communauté NEUCA'}</span></p>
                <CutText lines={4} name={opportunity.title} text={opportunity.description} subtitle={opportunity.company || undefined} heading={<h2 className="mb-1 text-xl leading-snug text-foreground">{opportunity.title}</h2>} className="text-sm leading-relaxed text-muted-foreground" />
                <div className="relative z-10 mt-auto flex w-fit gap-2 pt-5">
                  <Button variant="outline" size="sm" onClick={() => { handleEditOpportunity(opportunity); scrollToForm(); }}><Edit2 className="h-3.5 w-3.5" /> Modifier</Button>
                  <Button variant="outline" size="sm" className="text-congo-red hover:text-congo-red" onClick={() => handleDeleteOpportunity(opportunity)}><Trash2 className="h-3.5 w-3.5" /> Retirer</Button>
                </div>
              </Panel>
            ))}
          </div>
          {opportunities.length === 0 && <EmptyPanel icon={Briefcase} title="Aucune opportunité publiée" description="Remplissez le formulaire ci-dessus pour publier la première." />}
        </div>
      )}

      {activeTab === 'census' && openCensus && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" onClick={() => { setOpenCensus(null); if (openCensus.edit) loadData(); }}>← Retour à la liste</Button>
            {!openCensus.edit && <Button variant="outline" onClick={() => setOpenCensus({ ...openCensus, edit: true })}><Pencil className="h-4 w-4" /> Modifier la fiche</Button>}
            {!openCensus.edit && <CensusPdfButtons census={openCensus.record} />}
          </div>
          <h2 className="font-heading text-2xl font-bold text-primary">{openCensus.record.first_name} {openCensus.record.last_name} {openCensus.record.post_name || ''}</h2>
          {openCensus.edit
            ? <AdminSite table={{ app: 'census', model: 'censusdata' }} record={String(openCensus.record.id)} />
            : <><PassportPanel census={openCensus.record} /><CensusDetails census={openCensus.record} /></>}
        </div>
      )}

      {activeTab === 'census' && !openCensus && (
        <Panel className="overflow-hidden">
          <PanelTitle
            title={`${filteredCensus.length} ${filteredCensus.length > 1 ? 'membres' : 'membre'}`}
            action={(
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input type="search" aria-label="Rechercher un membre" placeholder="Nom, email ou ville" className="pl-9" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
              </div>
            )}
          />
          <ul className="divide-y divide-border border-t border-border">
            {filteredCensus.map((c) => (
              <li key={c.id} className="flex flex-col gap-4 px-5 py-5 transition-colors hover:bg-accent/50 md:flex-row md:items-center md:px-6">
                <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary font-heading text-sm font-bold text-primary-foreground sm:flex">{c.first_name[0]}{c.last_name[0]}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><h3 className="text-base">{c.first_name} {c.last_name} {c.post_name || ''}</h3><Pill tone={c.status === 'student' ? 'blue' : 'yellow'}>{censusStatusLabels[c.status] ?? c.status}</Pill>{c.president_designated_at && <Pill tone="yellow"><Award className="mr-1 inline h-3.5 w-3.5" />Président</Pill>}</div>
                  <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
                    <span className="flex min-w-0 items-center gap-1.5"><Mail className="h-4 w-4 shrink-0 text-congo-blue" /><span className="break-all">{c.email}</span></span>
                    {c.phone_number && <span className="flex items-center gap-1.5"><Phone className="h-4 w-4 text-congo-blue" />{c.phone_number}</span>}
                    <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-congo-blue" />{c.city_of_residence}</span>
                    <span className="flex items-center gap-1.5"><CalendarClock className="h-4 w-4 shrink-0 text-congo-blue" />Passeport {c.passport_number || 'non renseigné'}{c.passport_expiration_date ? `, expire le ${formatDate(c.passport_expiration_date)}` : ''}, {c.has_passport_file ? 'copie envoyée' : 'copie manquante'}</span>
                  </div>
                </div>
                <Button variant="outline" size="sm" className="self-start md:self-center" onClick={() => setOpenCensus({ record: c, edit: false })}><Eye className="h-3.5 w-3.5" /> Voir la fiche</Button>
                {isSystemAdmin && (c.president_designated_at
                  ? <Button variant="outline" size="sm" className="self-start text-congo-red hover:text-congo-red md:self-center" onClick={() => setConfirmRemoval(true)}><XCircle className="h-3.5 w-3.5" /> Retirer le rôle</Button>
                  : <Button variant="outline" size="sm" className="self-start md:self-center" onClick={() => setConfirmDesignation(c)}><Award className="h-3.5 w-3.5" /> Nommer président</Button>)}
              </li>
            ))}
            {filteredCensus.length === 0 && <li className="px-6 py-12 text-center text-sm text-muted-foreground">{search ? `Aucun membre ne correspond à « ${searchTerm} ».` : 'Aucun membre recensé pour le moment.'}</li>}
          </ul>
        </Panel>
      )}

      {activeTab === 'passports' && (passportAlerts.length === 0 ? (
        <EmptyPanel icon={CheckCircle} tone="green" title="Aucun passeport à surveiller" description="Tous les passeports enregistrés sont valides pour plus de six mois." />
      ) : (
        <Panel className="divide-y divide-border overflow-hidden">
          {passportAlerts.map((p) => {
            const waNumber = (p.whatsapp_number || p.phone_number || '').replace(/[^0-9]/g, '');
            const waText = encodeURIComponent(`Bonjour ${p.first_name}, la Communauté Congolaise NEUCA vous informe que votre passeport (${p.passport_number || ''}) arrive à expiration le ${p.passport_expiration_date}. Pensez à débuter le renouvellement.`);
            const expired = p.is_expired || p.days_remaining <= 0;
            const urgent = expired || p.days_remaining <= 30;
            return (
              <div key={p.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center md:p-6">
                <div className={cn('flex h-20 w-24 shrink-0 flex-col items-center justify-center rounded-xl', urgent ? 'bg-congo-red/10 text-congo-red' : 'bg-congo-yellow/15 text-amber-700')}>
                  {expired ? <span className="font-heading text-lg font-bold">Expiré</span> : <><span className="font-heading text-3xl font-bold leading-none">{p.days_remaining}</span><span className="mt-1 text-xs font-medium">{p.days_remaining === 1 ? 'jour' : 'jours'}</span></>}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg">{p.first_name} {p.last_name}</h2>
                  <p className="mt-1 text-sm">{expired ? 'A expiré' : 'Expire'} le {formatDate(p.passport_expiration_date)}</p>
                  <p className="mt-1 break-words text-sm text-muted-foreground">{[p.passport_number && `Passeport ${p.passport_number}`, p.email, p.whatsapp_number].filter(Boolean).join(' · ')}</p>
                </div>
                {waNumber && <Button variant="outline" className="self-start text-emerald-700 hover:text-emerald-800 sm:self-center" onClick={() => window.open(`https://wa.me/${waNumber}?text=${waText}`, '_blank')}><Send className="h-4 w-4" /> Rappel WhatsApp</Button>}
              </div>
            );
          })}
        </Panel>
      ))}

      {activeTab === 'database' && <DatabaseExplorer />}
      {activeTab === 'admin' && <AdminSite />}
      <AlertDialog open={Boolean(confirmDesignation)} onOpenChange={(open) => !open && setConfirmDesignation(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Nommer {confirmDesignation?.first_name} {confirmDesignation?.last_name} président ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette personne aura accès à l’espace de la présidence, avec tout l’historique : cotisations, recensement, documents et publications. Le président actuel redevient simple membre et il est déconnecté de cet espace. Si la personne n’a pas encore de compte, elle devra le créer avec l’e-mail de son recensement.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (confirmDesignation?.id) void handleDesignatePresident(confirmDesignation.id); setConfirmDesignation(null); }}>Nommer président</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmRemoval} onOpenChange={setConfirmRemoval}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Retirer le rôle de président ?</AlertDialogTitle>
            <AlertDialogDescription>
              Le président redevient simple membre et il est déconnecté de cet espace. Rien n’est effacé : l’historique reste pour le prochain président. La communauté n’aura pas de président tant que vous n’en nommez pas un nouveau.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction className="bg-congo-red hover:bg-congo-red/90" onClick={() => { void handleRemovePresident(); setConfirmRemoval(false); }}>Retirer le rôle</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PortalShell>
  );
};

export default PresidentDashboardPage;
