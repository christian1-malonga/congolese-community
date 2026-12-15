import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  Briefcase,
  Building2,
  CalendarClock,
  CalendarDays,
  CheckCircle,
  CreditCard,
  Database,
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
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import DatabaseExplorer from '@/components/presidency/DatabaseExplorer';
import AdminSite from '@/components/presidency/AdminSite';
import { BusinessManager } from '@/components/presidency/BusinessManager';
import { CommitteeManager } from '@/components/presidency/CommitteeManager';
import { DuesManager } from '@/components/presidency/DuesManager';
import { MyDuesCard } from '@/components/presidency/TreasuryPanel';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { EventsManager, NewsManager } from '@/components/presidency/PublicationsManager';
import { PortalShell, type PortalNavGroup } from '@/components/portal/PortalShell';
import { EmptyPanel, IconTile, Panel, PanelTitle, Pill, PortalGate, QuickCard, StatCard } from '@/components/portal/PortalUI';
import { censusStatusLabels, formatDate, opportunityTypeLabels } from '@/components/portal/labels';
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
  getAlumni,
  Member,
  AlumniMember,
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

type Tab = 'pending' | 'committee' | 'opportunities' | 'census' | 'passports' | 'alumni' | 'notifications' | 'payments' | 'events' | 'news' | 'business' | 'database' | 'admin';

export const PresidentDashboardPage = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>('pending');
  const editorRef = useRef<HTMLDivElement>(null);

  const [pendingAccounts, setPendingAccounts] = useState<PendingAccount[]>([]);
  const [committeeMembers, setCommitteeMembers] = useState<Member[]>([]);
  const [mandates, setMandates] = useState<Mandate[]>([]);
  const [censusList, setCensusList] = useState<CensusData[]>([]);
  const [passportAlerts, setPassportAlerts] = useState<PassportAlert[]>([]);
  const [alumniList, setAlumniList] = useState<AlumniMember[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notificationsSeen, setNotificationsSeen] = useState(false);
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
      if (userRes.authenticated && userRes.user) {
        setCurrentUser(userRes.user);
      }
      const [pending, members, mand, censusData, passports, alumni, opportunityData, notificationData] = await Promise.all([
        fetchPendingAccounts().catch(() => []),
        getMembers().catch(() => []),
        fetchMandates().catch(() => []),
        fetchAdminCensusData().catch(() => []),
        fetchPassportAlerts().catch(() => []),
        getAlumni().catch(() => []),
        getOpportunities().catch(() => []),
        fetchNotifications().catch(() => []),
      ]);
      setPendingAccounts(pending);
      setCommitteeMembers(members);
      setMandates(mand);
      setCensusList(censusData);
      setPassportAlerts(passports);
      setAlumniList(alumni);
      setOpportunities(opportunityData);
      setNotifications(notificationData);
    } catch (e) {
      console.error(e);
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

  const handleApprove = async (userId: number, action: 'approve' | 'reject') => {
    try {
      await approveAccount(userId, action);
      toast({
        title: action === 'approve' ? 'Compte Approuvé' : 'Compte Refusé',
        description: `L'action a été enregistrée.`,
      });
      loadData();
    } catch (e) {
      toast({ title: 'Erreur', description: 'Impossible de modifier le compte.', variant: 'destructive' });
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
    ] },
    { title: 'Membres', items: [
      { id: 'census', label: 'Recensement', icon: Users },
      { id: 'payments', label: 'Cotisations', icon: CreditCard },
      { id: 'passports', label: 'Passeports', icon: CalendarClock, count: passportAlerts.length },
      { id: 'alumni', label: 'Anciens membres', icon: Award },
    ] },
    { title: 'Bureau', items: [
      { id: 'committee', label: 'Comités et mandats', icon: Shield },
      { id: 'opportunities', label: 'Opportunités', icon: Briefcase },
    ] },
    { title: 'Contenu du site', items: [
      { id: 'events', label: 'Événements', icon: CalendarDays },
      { id: 'news', label: 'Actualités', icon: Newspaper },
      { id: 'business', label: 'Business', icon: Store },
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
    alumni: { title: 'Anciens membres', description: 'Celles et ceux qui ont construit la communauté avant nous.' },
    committee: { title: 'Comités et mandats', description: 'Choisissez un mandat pour voir et gérer uniquement son comité.' },
    opportunities: { title: 'Opportunités', description: 'Publiez les emplois, stages, bourses et projets réservés aux membres approuvés.' },
    events: { title: 'Événements', description: 'Annoncez les activités de la communauté et suivez les inscriptions.' },
    news: { title: 'Actualités', description: 'Publiez les nouvelles qui apparaissent sur le site.' },
    business: { title: 'Business', description: 'Présentez les marques de la communauté et leurs articles.' },
    admin: { title: 'Administration du site', description: 'Toutes les tables du site, avec leurs filtres, actions, formulaires et historique.' },
    database: { title: 'Base de données', description: 'Les tables installées dans Django et les commandes autorisées.' },
  };

  return (
    <PortalShell<Tab>
      spaceName="Espace président"
      groups={groups}
      activeTab={activeTab}
      onSelect={setActiveTab}
      userName={userName}
      userRole={currentUser.role === 'president' ? 'Président' : 'Administrateur'}
      unreadCount={unread}
      onOpenNotifications={() => setActiveTab('notifications')}
      otherSpace={{ label: 'Espace membre', to: '/portal' }}
      onLogout={handleLogout}
      wide={activeTab === 'admin' || activeTab === 'database'}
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
                      <Button variant="hero" className="flex-1" onClick={() => handleApprove(acc.id, 'approve')}><UserCheck className="h-4 w-4" /> Approuver</Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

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
            </div>
          </div>
        </div>
      )}

      {activeTab === 'notifications' && (notifications.length === 0 ? (
        <EmptyPanel icon={Bell} title="Aucune notification" description="Les nouveaux comptes et les alertes de la communauté apparaîtront ici." />
      ) : (
        <Panel className="divide-y divide-border overflow-hidden">
          {notifications.map((notification) => (
            <div key={notification.id} className="flex items-start gap-4 p-5 md:p-6">
              <IconTile icon={Bell} tone={notification.is_read ? 'blue' : 'yellow'} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><h2 className="text-base">{notification.title}</h2>{!notification.is_read && <Pill tone="red">Nouveau</Pill>}</div>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{notification.body}</p>
                <p className="mt-2 text-xs text-muted-foreground">{new Date(notification.created_at).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}</p>
              </div>
            </div>
          ))}
        </Panel>
      ))}

      {activeTab === 'payments' && <DuesManager />}
      {activeTab === 'events' && <EventsManager />}
      {activeTab === 'news' && <NewsManager />}
      {activeTab === 'business' && <BusinessManager />}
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
              <Panel key={opportunity.id} className="card-hover flex flex-col p-5 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Pill>{opportunityTypeLabels[opportunity.opportunity_type] ?? opportunity.opportunity_type}</Pill>
                  {opportunity.deadline && <span className="text-sm text-muted-foreground">Jusqu’au {formatDate(opportunity.deadline)}</span>}
                </div>
                <h2 className="mt-4 text-xl">{opportunity.title}</h2>
                <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground"><Building2 className="h-4 w-4 text-congo-blue" />{opportunity.company || 'Communauté NEUCA'}</p>
                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{opportunity.description}</p>
                <div className="mt-auto flex gap-2 pt-5">
                  <Button variant="outline" size="sm" onClick={() => { handleEditOpportunity(opportunity); scrollToForm(); }}><Edit2 className="h-3.5 w-3.5" /> Modifier</Button>
                  <Button variant="outline" size="sm" className="text-congo-red hover:text-congo-red" onClick={() => handleDeleteOpportunity(opportunity)}><Trash2 className="h-3.5 w-3.5" /> Retirer</Button>
                </div>
              </Panel>
            ))}
          </div>
          {opportunities.length === 0 && <EmptyPanel icon={Briefcase} title="Aucune opportunité publiée" description="Remplissez le formulaire ci-dessus pour publier la première." />}
        </div>
      )}

      {activeTab === 'census' && (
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
                    <span className="flex items-center gap-1.5"><CalendarClock className="h-4 w-4 shrink-0 text-congo-blue" />Passeport {c.passport_number || 'non renseigné'}{c.passport_expiration_date ? `, expire le ${formatDate(c.passport_expiration_date)}` : ''}</span>
                  </div>
                </div>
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

      {activeTab === 'alumni' && (alumniList.length === 0 ? (
        <EmptyPanel icon={Award} tone="yellow" title="Aucun ancien membre" description="Depuis « Comités et mandats », le bouton « Passer en ancien membre » archive une personne ici." />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {alumniList.map((a) => (
            <Panel key={a.id} className="card-hover flex items-start gap-4 p-5 md:p-6">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-congo-yellow/15 font-heading font-bold text-amber-700">{a.name.substring(0, 2).toUpperCase()}</span>
              <div className="min-w-0"><h2 className="text-lg leading-snug">{a.name}</h2><p className="mt-1 text-sm font-medium text-congo-blue">{a.role}</p>{a.bio && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{a.bio}</p>}</div>
            </Panel>
          ))}
        </div>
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
