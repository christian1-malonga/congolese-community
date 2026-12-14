import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  Shield,
  CheckCircle,
  XCircle,
  Clock,
  Briefcase,
  Award,
  AlertTriangle,
  Bell,
  Plus,
  Edit2,
  Trash2,
  Send,
  UserCheck,
  History,
  Search,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
  CreditCard,
  ChevronRight,
  Database,
  Settings2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import DatabaseExplorer from '@/components/presidency/DatabaseExplorer';
import AdminSite from '@/components/presidency/AdminSite';
import neuCaLogo from '@/assets/logo-NEUCA.jpeg';
import {
  fetchCurrentUser,
  fetchNotifications,
  fetchPendingAccounts,
  approveAccount,
  assignPresident,
  fetchMandates,
  createNewMandate,
  transferMemberToAlumni,
  fetchPassportAlerts,
  fetchAdminCensusData,
  getMembers,
  getAlumni,
  Mandate,
  Member,
  AlumniMember,
  CensusData,
  PassportAlert,
  User,
  Opportunity,
  Notification,
  PendingAccount,
  MembershipSummary,
  createCommitteeMember,
  updateCommitteeMember,
  deleteCommitteeMember,
  getOpportunities,
  createOpportunity,
  updateOpportunity,
  deleteOpportunity,
  fetchMembershipSummary,
  recordMembershipPayment
} from '@/api/api';

export const PresidentDashboardPage = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'pending' | 'committee' | 'opportunities' | 'mandates' | 'census' | 'passports' | 'alumni' | 'notifications' | 'payments' | 'database' | 'admin'>('pending');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const [pendingAccounts, setPendingAccounts] = useState<PendingAccount[]>([]);
  const [committeeMembers, setCommitteeMembers] = useState<Member[]>([]);
  const [mandates, setMandates] = useState<Mandate[]>([]);
  const [censusList, setCensusList] = useState<CensusData[]>([]);
  const [passportAlerts, setPassportAlerts] = useState<PassportAlert[]>([]);
  const [alumniList, setAlumniList] = useState<AlumniMember[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [selectedPaymentUser, setSelectedPaymentUser] = useState<number | null>(null);
  const [paymentSummary, setPaymentSummary] = useState<MembershipSummary | null>(null);
  const [paymentMonth, setPaymentMonth] = useState(new Date().toISOString().slice(0, 7) + '-01');
  const [paymentAmount, setPaymentAmount] = useState('200');

  const [searchTerm, setSearchTerm] = useState('');
  const [newMandateYear, setNewMandateYear] = useState('2026 - 2027');
  const [newMandateTitle, setNewMandateTitle] = useState('Mandat Exécutif 2026-2027');
  const [newMandateStartDate, setNewMandateStartDate] = useState('2026-09-01');
  const [newMandateEndDate, setNewMandateEndDate] = useState('2027-08-31');
  const [editingMemberId, setEditingMemberId] = useState<number | null>(null);
  const [memberDraft, setMemberDraft] = useState<Partial<Member>>({ name: '', role: '', position: 'presidency', order: 0 });
  const [memberImageFile, setMemberImageFile] = useState<File | null>(null);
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

  const handleCreateMandate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createNewMandate({
        title: newMandateTitle,
        academic_year: newMandateYear,
        start_date: newMandateStartDate,
        end_date: newMandateEndDate,
        description: 'Nouveau mandat de la présidence et du bureau exécutif.',
      });
      toast({ title: 'Nouveau Mandat Créé', description: 'L\'ancien mandat a été automatiquement archivé en historique.' });
      loadData();
    } catch (e) {
      toast({ title: 'Erreur', description: 'Échec de la création du mandat.', variant: 'destructive' });
    }
  };

  const handleTransferToAlumni = async (memberId: number) => {
    try {
      await transferMemberToAlumni(memberId);
      toast({ title: 'Membre Transféré', description: 'Le membre a été déplacé dans la catégorie Anciens étudiants / membres.' });
      loadData();
    } catch (e) {
      toast({ title: 'Erreur', description: 'Impossible de transférer le membre.', variant: 'destructive' });
    }
  };

  const handleDesignatePresident = async (censusId: number) => {
    try {
      await assignPresident({ census_id: censusId });
      toast({ title: 'Nouveau Président Désigné', description: 'Le rôle de Président a été attribué avec succès.' });
      loadData();
    } catch (e) {
      toast({ title: 'Erreur', description: 'Seul un administrateur système peut nommer le président.', variant: 'destructive' });
    }
  };

  const resetMemberDraft = () => {
    setEditingMemberId(null);
    setMemberDraft({ name: '', role: '', position: 'presidency', order: 0 });
    setMemberImageFile(null);
  };

  const handleSaveMember = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!memberDraft.name?.trim() || !memberDraft.role?.trim()) {
      toast({ title: 'Informations manquantes', description: 'Le nom et la fonction du membre sont obligatoires.', variant: 'destructive' });
      return;
    }
    try {
      if (editingMemberId) {
        await updateCommitteeMember(editingMemberId, memberDraft, memberImageFile);
      } else {
        await createCommitteeMember(memberDraft, memberImageFile);
      }
      toast({ title: editingMemberId ? 'Membre modifié' : 'Membre ajouté', description: 'La composition du comité a été mise à jour.' });
      resetMemberDraft();
      await loadData();
    } catch (error) {
      console.error(error);
      toast({ title: 'Erreur', description: 'Impossible d’enregistrer ce membre.', variant: 'destructive' });
    }
  };

  const handleEditMember = (member: Member) => {
    setEditingMemberId(member.id);
    setMemberDraft({ name: member.name, role: member.role, position: member.position, order: member.order });
    setMemberImageFile(null);
  };

  const handleDeleteMember = async (member: Member) => {
    try {
      await deleteCommitteeMember(member.id);
      toast({ title: 'Membre retiré', description: `${member.name} ne figure plus dans le comité actif.` });
      await loadData();
    } catch (error) {
      console.error(error);
      toast({ title: 'Erreur', description: 'Impossible de retirer ce membre.', variant: 'destructive' });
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

  const loadPaymentSummary = async (userId: number) => {
    try {
      setSelectedPaymentUser(userId);
      setPaymentSummary(await fetchMembershipSummary(userId));
    } catch {
      toast({ title: 'Erreur', description: 'Impossible de charger le compte de cotisation.', variant: 'destructive' });
    }
  };

  const handleRecordPayment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedPaymentUser) return;
    try {
      const summary = await recordMembershipPayment({ user_id: selectedPaymentUser, payment_month: paymentMonth, amount: Number(paymentAmount) || 200 });
      setPaymentSummary(summary);
      toast({ title: 'Paiement enregistré', description: 'Le compte du membre a été mis à jour.' });
    } catch {
      toast({ title: 'Erreur', description: 'Impossible d’enregistrer le paiement.', variant: 'destructive' });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-muted-foreground">Chargement de l'espace présidentiel...</p>
        </div>
      </div>
    );
  }

  if (!currentUser || (currentUser.role !== 'president' && currentUser.role !== 'admin' && !currentUser.is_superuser)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center p-8 border-congo-red/30">
          <Shield className="w-16 h-16 text-congo-red mx-auto mb-4" />
          <h2 className="text-2xl font-bold font-heading mb-2">Accès Présidence Restreint</h2>
          <p className="text-muted-foreground text-sm mb-6">
            Cet espace de gestion est réservé au Président de la communauté et aux Administrateurs autorisés.
          </p>
          <Button className="w-full" onClick={() => (window.location.href = '/login')}>
            Se Connecter
          </Button>
        </Card>
      </div>
    );
  }

  const filteredCensus = censusList.filter(
    (c) =>
      c.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.city_of_residence.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className={cn('relative flex w-full shrink-0 flex-col justify-between overflow-hidden border-r border-white/10 bg-hero text-white shadow-xl transition-all duration-300 md:sticky md:top-0 md:h-screen md:overflow-y-auto', isSidebarOpen ? 'p-6 md:w-64' : 'max-h-20 p-3 md:w-[76px] md:p-3')}>
        <div className="space-y-6">
          <div className="congo-stripe -mx-6 -mt-6 mb-2 w-auto rounded-none" />
          <div className={cn('flex items-center gap-3', isSidebarOpen ? 'px-2' : 'justify-center')}>
            <img src={neuCaLogo} alt="NEUCA" className="h-10 w-10 shrink-0 rounded-full bg-white object-contain p-0.5" />
            <div className={cn(!isSidebarOpen && 'md:hidden')}>
              <h3 className="font-bold text-sm">Espace Président</h3>
              <p className="text-xs text-congo-yellow">Gestion Communautaire</p>
            </div>
            <button type="button" onClick={() => setIsSidebarOpen((open) => !open)} aria-label={isSidebarOpen ? 'Réduire le menu' : 'Ouvrir le menu'} className={cn('rounded-lg p-2 text-white/70 transition-colors hover:bg-white/10 hover:text-white', isSidebarOpen ? 'ml-auto' : 'absolute right-3 top-3')}>
              {isSidebarOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
            </button>
          </div>

          <nav className="space-y-1.5 pt-4 border-t border-white/10">
            <button
              onClick={() => setActiveTab('pending')}
              className={cn(
                'w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all',
                activeTab === 'pending' ? 'bg-white text-primary font-semibold shadow-md' : 'text-white/75 hover:bg-white/10 hover:text-white'
              )}
            >
                <span className="flex items-center gap-3">
                <UserCheck className="w-4 h-4 shrink-0" /><span className={cn(!isSidebarOpen && 'md:hidden')}>Approbations</span>
              </span>
              {pendingAccounts.length > 0 && (
                <Badge variant="destructive" className="ml-auto text-xs px-2">
                  {pendingAccounts.length}
                </Badge>
              )}
            </button>

            <button
              onClick={() => setActiveTab('committee')}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all',
                activeTab === 'committee' ? 'bg-white text-primary font-semibold shadow-md' : 'text-white/75 hover:bg-white/10 hover:text-white'
              )}
            >
              <Users className="w-4 h-4 shrink-0" /><span className={cn(!isSidebarOpen && 'md:hidden')}>Comité & Membres</span>
            </button>

            <button
              onClick={() => setActiveTab('notifications')}
              className={cn(
                'w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all',
                activeTab === 'notifications' ? 'bg-white text-primary font-semibold shadow-md' : 'text-white/75 hover:bg-white/10 hover:text-white'
              )}
            >
              <span className="flex items-center gap-3"><Bell className="w-4 h-4 shrink-0" /><span className={cn(!isSidebarOpen && 'md:hidden')}>Notifications</span></span>
              {notifications.filter((notification) => !notification.is_read).length > 0 && <Badge variant="destructive">{notifications.filter((notification) => !notification.is_read).length}</Badge>}
            </button>

            <button
              onClick={() => setActiveTab('payments')}
              className={cn(
                'w-full flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all',
                activeTab === 'payments' ? 'bg-white text-primary font-semibold shadow-md' : 'text-white/75 hover:bg-white/10 hover:text-white'
              )}
            >
              <CreditCard className="w-4 h-4 shrink-0" /><span className={cn(!isSidebarOpen && 'md:hidden')}>Cotisations membres</span>
            </button>

            <button
              onClick={() => setActiveTab('opportunities')}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all',
                activeTab === 'opportunities' ? 'bg-white text-primary font-semibold shadow-md' : 'text-white/75 hover:bg-white/10 hover:text-white'
              )}
            >
              <Briefcase className="w-4 h-4 shrink-0" /><span className={cn(!isSidebarOpen && 'md:hidden')}>Opportunités</span>
            </button>

            <button
              onClick={() => setActiveTab('mandates')}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all',
                activeTab === 'mandates' ? 'bg-white text-primary font-semibold shadow-md' : 'text-white/75 hover:bg-white/10 hover:text-white'
              )}
            >
              <History className="w-4 h-4 shrink-0" /><span className={cn(!isSidebarOpen && 'md:hidden')}>Mandats & Historique</span>
            </button>

            <button
              onClick={() => setActiveTab('census')}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all',
                activeTab === 'census' ? 'bg-white text-primary font-semibold shadow-md' : 'text-white/75 hover:bg-white/10 hover:text-white'
              )}
            >
              <Shield className="w-4 h-4 shrink-0" /><span className={cn(!isSidebarOpen && 'md:hidden')}>Base du Recensement</span>
            </button>

            <button
              onClick={() => setActiveTab('passports')}
              className={cn(
                'w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all',
                activeTab === 'passports' ? 'bg-white text-primary font-semibold shadow-md' : 'text-white/75 hover:bg-white/10 hover:text-white'
              )}
            >
              <span className="flex items-center gap-3">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-congo-yellow" /><span className={cn(!isSidebarOpen && 'md:hidden')}>Rappels Passeports</span>
              </span>
              {passportAlerts.length > 0 && (
                <Badge className="bg-congo-yellow text-white text-xs px-2">
                  {passportAlerts.length}
                </Badge>
              )}
            </button>

            <button
              onClick={() => setActiveTab('alumni')}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all',
                activeTab === 'alumni' ? 'bg-white text-primary font-semibold shadow-md' : 'text-white/75 hover:bg-white/10 hover:text-white'
              )}
            >
              <Award className="w-4 h-4 shrink-0" /><span className={cn(!isSidebarOpen && 'md:hidden')}>Anciens Membres</span>
            </button>

            <button
              onClick={() => setActiveTab('database')}
              className={cn(
                'w-full flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all',
                activeTab === 'database' ? 'bg-white text-primary font-semibold shadow-md' : 'text-white/75 hover:bg-white/10 hover:text-white'
              )}
            >
              <Database className="w-4 h-4 shrink-0" /><span className={cn(!isSidebarOpen && 'md:hidden')}>Tables & commandes</span>
            </button>

            <button
              onClick={() => setActiveTab('admin')}
              className={cn(
                'w-full flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all',
                activeTab === 'admin' ? 'bg-white text-primary font-semibold shadow-md' : 'text-white/75 hover:bg-white/10 hover:text-white'
              )}
            >
              <Settings2 className="w-4 h-4 shrink-0 text-congo-yellow" /><span className={cn(!isSidebarOpen && 'md:hidden')}>Administration</span>
            </button>
          </nav>
        </div>
      </aside>

      {/* Content Area */}
      <main className="flex-1 overflow-y-auto p-4 md:p-7">
        {/* PENDING APPROVALS TAB */}
        {activeTab === 'pending' && (
          <div className="space-y-6 max-w-5xl">
            <div className="relative overflow-hidden rounded-3xl bg-hero p-6 text-white shadow-xl md:p-8">
              <div className="absolute inset-x-0 top-0 congo-stripe" />
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-congo-yellow">Espace présidentiel</p>
              <h1 className="mt-1 text-2xl font-heading font-bold md:text-3xl">Bonjour, espace présidentiel</h1>
              <p className="mt-1 text-sm text-white/75">
                Pilotez la communauté, les membres et les services depuis ce tableau de bord.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                ['Comptes à examiner', pendingAccounts.length, UserCheck],
                ['Membres recensés', censusList.length, Users],
                ['Comité actif', committeeMembers.length, Shield],
                ['Alertes passeport', passportAlerts.length, AlertTriangle],
              ].map(([label, value, Icon]) => <Card key={String(label)} className="card-hover border-border/60 border-t-4 border-t-congo-blue p-4 shadow-[var(--shadow-card)]"><div className="mb-3 flex items-center justify-between"><Icon className="h-5 w-5 text-primary" /><span className="text-2xl font-heading font-bold">{String(value)}</span></div><p className="text-xs font-semibold text-muted-foreground">{label}</p></Card>)}
            </div>

            <Card className="border-primary/20 bg-primary/[0.04] p-5"><div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Centre de pilotage NEUCA</p><h2 className="mt-1 text-xl font-bold">Les espaces de gestion sont prêts.</h2><p className="mt-1 text-sm text-muted-foreground">Utilisez le menu latéral pour administrer le comité, les mandats, les opportunités, les cotisations et les alertes.</p></div><div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => setActiveTab('census')}>Voir le recensement</Button><Button size="sm" variant="hero" onClick={() => setActiveTab('payments')}>Gérer les cotisations</Button><Button size="sm" variant="default" onClick={() => setActiveTab('admin')}>Administration</Button></div></div></Card>

            {pendingAccounts.length === 0 ? (
              <Card className="p-12 text-center border-border/50">
                <CheckCircle className="w-16 h-16 text-congo-green/30 mx-auto mb-4" />
                <h3 className="text-xl font-bold mb-1">Aucun compte en attente</h3>
                <p className="text-muted-foreground text-sm">Tous les comptes récents ont été examinés.</p>
              </Card>
            ) : (
              <div className="space-y-4">
                {pendingAccounts.map((acc) => (
                  <Card key={acc.id} className="p-6 border-border/60 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <h4 className="font-bold text-lg">
                          {acc.census_record ? `${acc.census_record.first_name} ${acc.census_record.last_name}` : acc.email}
                        </h4>
                        <Badge variant="outline">{acc.census_record?.status || 'Inscrit'}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{acc.email}</p>
                      {acc.census_record && (
                        <p className="text-xs text-muted-foreground">
                          Ville : <span className="font-medium text-foreground">{acc.census_record.city_of_residence}</span> | Tél :{' '}
                          <span className="font-medium text-foreground">{acc.census_record.phone_number || 'N/A'}</span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <Button variant="outline" size="sm" className="text-red-500 border-red-500/30 hover:bg-red-50" onClick={() => handleApprove(acc.id, 'reject')}>
                        <XCircle className="w-4 h-4 mr-1" /> Refuser
                      </Button>
                      <Button variant="hero" size="sm" onClick={() => handleApprove(acc.id, 'approve')}>
                        <CheckCircle className="w-4 h-4 mr-1" /> Approuver le Compte
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* NOTIFICATIONS TAB */}
        {activeTab === 'notifications' && (
          <div className="space-y-6 max-w-5xl">
            <div><h2 className="text-2xl font-heading font-bold text-primary">Notifications importantes</h2><p className="text-muted-foreground text-sm">Suivez les nouveaux comptes, les rappels de passeport et les alertes communautaires.</p></div>
            <div className="space-y-4">
              {notifications.length === 0 ? <Card className="p-12 text-center"><Bell className="mx-auto mb-4 h-12 w-12 text-muted-foreground/30" /><p className="text-muted-foreground">Aucune notification pour le moment.</p></Card> : notifications.map((notification) => (
                <Card key={notification.id} className={cn('p-5 border-border/60 flex items-start gap-3', !notification.is_read && 'border-congo-yellow/50 bg-congo-yellow/5')}>
                  <Bell className="mt-0.5 h-5 w-5 shrink-0 text-congo-yellow" /><div><h4 className="font-bold">{notification.title}</h4><p className="mt-1 text-sm text-muted-foreground">{notification.body}</p><p className="mt-2 text-xs text-muted-foreground">{new Date(notification.created_at).toLocaleString('fr-FR')}</p></div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* MEMBERSHIP PAYMENTS TAB */}
        {activeTab === 'payments' && (
          <div className="max-w-6xl space-y-6">
            <div><h2 className="text-2xl font-heading font-bold text-primary">Cotisations des membres</h2><p className="text-sm text-muted-foreground">Enregistrez les versements mensuels de 200 TL et suivez les dettes.</p></div>
            <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
              <Card className="overflow-hidden border-border/60"><div className="border-b border-border/60 px-5 py-4"><h3 className="font-bold">Membres recensés</h3></div><div className="max-h-[520px] overflow-y-auto">{censusList.filter((census) => census.user).map((census) => <button key={census.id} type="button" onClick={() => census.user && loadPaymentSummary(census.user)} className={cn('flex w-full items-center justify-between border-b border-border/50 px-5 py-3 text-left transition-colors hover:bg-muted/50', selectedPaymentUser === census.user && 'bg-primary/5')}><span><span className="block text-sm font-semibold">{census.first_name} {census.last_name}</span><span className="text-xs text-muted-foreground">{census.email}</span></span><ChevronRight className="h-4 w-4 text-muted-foreground" /></button>)}{censusList.filter((census) => census.user).length === 0 && <p className="p-6 text-sm text-muted-foreground">Aucun compte rattaché à un recensement.</p>}</div></Card>
              <div className="space-y-5">{selectedPaymentUser && paymentSummary ? <><Card className="border-border/60 p-5"><div className="mb-4 flex items-center justify-between"><div><p className="text-xs uppercase tracking-wide text-muted-foreground">Compte sélectionné</p><h3 className="text-xl font-bold">{paymentSummary.paid_months} mois réglés · {paymentSummary.debt_amount} TL dus</h3></div><div className="relative h-20 w-20 rounded-full" style={{ background: `conic-gradient(#123b68 ${Math.min(100, (paymentSummary.paid_months / 12) * 100)}%, #c94d4d 0)` }}><div className="absolute inset-2 flex items-center justify-center rounded-full bg-card text-sm font-bold">{Math.round((paymentSummary.paid_months / 12) * 100)}%</div></div></div><form onSubmit={handleRecordPayment} className="grid gap-3 sm:grid-cols-[1fr_140px_auto]"><Input type="month" value={paymentMonth.slice(0, 7)} onChange={(event) => setPaymentMonth(`${event.target.value}-01`)} /><Input type="number" min="0" value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} /><Button type="submit" variant="hero">Enregistrer</Button></form></Card><Card className="overflow-hidden border-border/60"><div className="border-b border-border/60 px-5 py-4 font-bold">Historique des paiements</div><div className="divide-y divide-border/50">{paymentSummary.payments.map((payment) => <div key={payment.id} className="flex items-center justify-between px-5 py-3 text-sm"><span>{new Date(payment.payment_month).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</span><span className="font-semibold text-congo-green">{payment.amount} TL</span></div>)}</div></Card></> : <Card className="flex min-h-[260px] items-center justify-center border-dashed border-border/70 p-8 text-center"><div><CreditCard className="mx-auto mb-3 h-10 w-10 text-primary/40" /><p className="font-semibold">Sélectionnez un membre</p><p className="mt-1 text-sm text-muted-foreground">Son historique et son bouton de mise à jour apparaîtront ici.</p></div></Card>}</div>
            </div>
          </div>
        )}

        {/* COMMITTEE MANAGEMENT TAB */}
        {activeTab === 'committee' && (
          <div className="space-y-6 max-w-5xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-heading font-bold text-primary">Gestion du Comité Exécutif</h2>
                <p className="text-muted-foreground text-sm">Ajoutez, modifiez ou réorganisez les membres du bureau actuel.</p>
              </div>
            </div>

            <Card className="p-6 border-border/60">
              <form onSubmit={handleSaveMember} className="grid grid-cols-1 items-end gap-4 md:grid-cols-5">
                <div className="space-y-2">
                  <Label htmlFor="memberName">Nom complet</Label>
                  <Input id="memberName" value={memberDraft.name || ''} onChange={(event) => setMemberDraft((draft) => ({ ...draft, name: event.target.value }))} placeholder="Nom du membre" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="memberRole">Fonction</Label>
                  <Input id="memberRole" value={memberDraft.role || ''} onChange={(event) => setMemberDraft((draft) => ({ ...draft, role: event.target.value }))} placeholder="Président, Secrétaire…" />
                </div>
                <div className="space-y-2">
                  <Label>Poste</Label>
                  <Select value={memberDraft.position || 'presidency'} onValueChange={(value) => setMemberDraft((draft) => ({ ...draft, position: value }))}>
                    <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                    <SelectContent>
                      {['presidency', 'secretariat', 'treasury', 'social', 'culture', 'media', 'sport'].map((position) => <SelectItem key={position} value={position}>{position}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="memberPhoto">Photo du membre</Label>
                  <Input
                    id="memberPhoto"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-2 file:py-1 file:text-xs file:font-semibold file:text-primary-foreground"
                    onChange={(event) => setMemberImageFile(event.target.files?.[0] || null)}
                  />
                  <p className="text-xs text-muted-foreground">JPG, PNG ou WebP. Laissez vide pour conserver la photo actuelle.</p>
                </div>
                <div className="flex gap-2">
                  <Button type="submit" variant="hero" className="flex-1">{editingMemberId ? 'Enregistrer' : 'Ajouter'}</Button>
                  {editingMemberId && <Button type="button" variant="outline" onClick={resetMemberDraft}>Annuler</Button>}
                </div>
              </form>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {committeeMembers.map((member) => (
                <Card key={member.id} className="p-6 border-border/60 flex items-start gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-muted shrink-0 overflow-hidden">
                    {member.image_url ? (
                      <img src={member.image_url} alt={member.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-bold text-lg bg-primary/10 text-primary">
                        {member.name.substring(0, 2)}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-bold text-lg">{member.name}</h4>
                        <p className="text-xs font-semibold text-congo-blue">{member.role}</p>
                      </div>
                      <Badge variant="outline" className="capitalize text-[10px]">{member.position}</Badge>
                    </div>

                    <div className="pt-2 flex items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => handleEditMember(member)} className="text-xs gap-1">
                        <Edit2 className="w-3.5 h-3.5" /> Modifier
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleDeleteMember(member)} className="text-xs gap-1 text-congo-red border-congo-red/30 hover:bg-congo-red/10">
                        <Trash2 className="w-3.5 h-3.5" /> Retirer
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleTransferToAlumni(member.id)} className="text-xs gap-1">
                        <Award className="w-3.5 h-3.5" /> Transférer vers Anciens
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* OPPORTUNITIES MANAGEMENT TAB */}
        {activeTab === 'opportunities' && (
          <div className="space-y-6 max-w-5xl">
            <div>
              <h2 className="text-2xl font-heading font-bold text-primary">Gestion des Opportunités</h2>
              <p className="text-muted-foreground text-sm">Publiez et maintenez les emplois, stages, bourses et projets accessibles aux membres approuvés.</p>
            </div>

            <Card className="p-6 border-border/60">
              <form onSubmit={handleSaveOpportunity} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2"><Label htmlFor="opportunityTitle">Titre *</Label><Input id="opportunityTitle" value={opportunityDraft.title || ''} onChange={(event) => setOpportunityDraft((draft) => ({ ...draft, title: event.target.value }))} /></div>
                <div className="space-y-2"><Label htmlFor="opportunityCompany">Organisation</Label><Input id="opportunityCompany" value={opportunityDraft.company || ''} onChange={(event) => setOpportunityDraft((draft) => ({ ...draft, company: event.target.value }))} /></div>
                <div className="space-y-2"><Label htmlFor="opportunityLocation">Lieu</Label><Input id="opportunityLocation" value={opportunityDraft.location || ''} onChange={(event) => setOpportunityDraft((draft) => ({ ...draft, location: event.target.value }))} /></div>
                <div className="space-y-2"><Label>Type</Label><Select value={opportunityDraft.opportunity_type || 'job'} onValueChange={(value) => setOpportunityDraft((draft) => ({ ...draft, opportunity_type: value as Opportunity['opportunity_type'] }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{['job', 'internship', 'scholarship', 'project', 'other'].map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}</SelectContent></Select></div>
                <div className="space-y-2"><Label htmlFor="opportunityDeadline">Date limite</Label><Input id="opportunityDeadline" type="date" value={opportunityDraft.deadline || ''} onChange={(event) => setOpportunityDraft((draft) => ({ ...draft, deadline: event.target.value }))} /></div>
                <div className="space-y-2"><Label htmlFor="opportunityLink">Lien de candidature</Label><Input id="opportunityLink" type="url" value={opportunityDraft.link || ''} onChange={(event) => setOpportunityDraft((draft) => ({ ...draft, link: event.target.value }))} placeholder="https://..." /></div>
                <div className="space-y-2 md:col-span-2"><Label htmlFor="opportunityDescription">Description *</Label><Textarea id="opportunityDescription" rows={5} value={opportunityDraft.description || ''} onChange={(event) => setOpportunityDraft((draft) => ({ ...draft, description: event.target.value }))} /></div>
                <div className="md:col-span-2 flex justify-end gap-3"><Button type="submit" variant="hero">{editingOpportunityId ? 'Enregistrer les modifications' : 'Publier l’opportunité'}</Button>{editingOpportunityId && <Button type="button" variant="outline" onClick={resetOpportunityDraft}>Annuler</Button>}</div>
              </form>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {opportunities.map((opportunity) => (
                <Card key={opportunity.id} className="p-6 border-border/60 flex flex-col gap-4">
                  <div className="flex items-start justify-between gap-3"><Badge className="capitalize">{opportunity.opportunity_type}</Badge>{opportunity.deadline && <span className="text-xs text-muted-foreground">Jusqu’au {opportunity.deadline}</span>}</div>
                  <div><h4 className="font-bold text-lg">{opportunity.title}</h4><p className="text-sm text-congo-blue">{opportunity.company || 'Communauté NEUCA'}</p><p className="mt-2 text-sm text-muted-foreground line-clamp-3">{opportunity.description}</p></div>
                  <div className="mt-auto flex gap-2"><Button variant="outline" size="sm" onClick={() => handleEditOpportunity(opportunity)} className="gap-1"><Edit2 className="w-3.5 h-3.5" /> Modifier</Button><Button variant="outline" size="sm" onClick={() => handleDeleteOpportunity(opportunity)} className="gap-1 text-congo-red border-congo-red/30"><Trash2 className="w-3.5 h-3.5" /> Retirer</Button></div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* MANDATES HISTORY TAB */}
        {activeTab === 'mandates' && (
          <div className="space-y-6 max-w-5xl">
            <div>
              <h2 className="text-2xl font-heading font-bold text-primary">Gestion des Mandats & Historique</h2>
              <p className="text-muted-foreground text-sm">
                Lors de la création d'un nouveau mandat, l'équipe actuelle est automatiquement archivée en mandat historique sans perte de données.
              </p>
            </div>

            <Card className="p-6 border-border/60 bg-card/50">
              <h3 className="text-lg font-bold mb-4">Créer un Nouveau Mandat</h3>
              <form onSubmit={handleCreateMandate} className="grid grid-cols-1 items-end gap-4 md:grid-cols-5">
                <div className="space-y-2">
                  <Label htmlFor="mandateTitle">Titre du Mandat</Label>
                  <Input id="mandateTitle" value={newMandateTitle} onChange={(e) => setNewMandateTitle(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mandateYear">Année Académique</Label>
                  <Input id="mandateYear" value={newMandateYear} onChange={(e) => setNewMandateYear(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mandateStartDate">Début du mandat</Label>
                  <Input id="mandateStartDate" type="date" value={newMandateStartDate} onChange={(e) => setNewMandateStartDate(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mandateEndDate">Fin du mandat</Label>
                  <Input id="mandateEndDate" type="date" value={newMandateEndDate} onChange={(e) => setNewMandateEndDate(e.target.value)} required />
                </div>
                <Button type="submit" variant="hero" className="gap-2">
                  <Plus className="w-4 h-4" /> Démarrer le Nouveau Mandat
                </Button>
              </form>
            </Card>

            <div className="space-y-4">
              <h3 className="text-xl font-bold font-heading">Historique des Mandats</h3>
              {mandates.map((m) => (
                <Card key={m.id} className="p-6 border-border/50 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-3">
                      <h4 className="font-bold text-lg">{m.title}</h4>
                      {m.is_current ? (
                        <Badge className="bg-congo-green text-white">Mandat Actuel</Badge>
                      ) : (
                        <Badge variant="outline">Mandat Historique</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">Année Académique : {m.academic_year}</p>
                    <p className="text-sm text-muted-foreground">
                      Période : {m.start_date || 'Non définie'} → {m.end_date || 'En cours'}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* CENSUS DATABASE TAB */}
        {activeTab === 'census' && (
          <div className="space-y-6 max-w-5xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-heading font-bold text-primary">Base Générale du Recensement</h2>
                <p className="text-muted-foreground text-sm">Consultez, recherchez et gérez l'ensemble des membres recensés.</p>
              </div>
              <div className="relative max-w-xs">
                <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                <Input placeholder="Rechercher par nom, ville..." className="pl-9" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
              </div>
            </div>

            <div className="space-y-4">
              {filteredCensus.map((c) => (
                <Card key={c.id} className="p-6 border-border/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <h4 className="font-bold text-lg">{c.first_name} {c.last_name} {c.post_name || ''}</h4>
                      <Badge variant="outline" className="capitalize">{c.status}</Badge>
                      <Badge className="bg-primary/10 text-primary">{c.city_of_residence}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      Email : <span className="text-foreground">{c.email}</span> | Tél : <span className="text-foreground">{c.phone_number || 'N/A'}</span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Passeport : {c.passport_number || 'N/A'} (Exp : {c.passport_expiration_date || 'N/A'})
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {(currentUser.is_superuser || currentUser.role === 'admin') && (
                      <Button variant="outline" size="sm" onClick={() => handleDesignatePresident(c.id!)} className="text-xs gap-1 border-congo-yellow text-congo-yellow hover:bg-congo-yellow/10">
                        <Award className="w-3.5 h-3.5" /> Nommer Président
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* PASSPORT ALERTS TAB */}
        {activeTab === 'passports' && (
          <div className="space-y-6 max-w-5xl">
            <div>
              <h2 className="text-2xl font-heading font-bold text-congo-yellow flex items-center gap-2">
                <AlertTriangle className="w-7 h-7" /> Suivi Automatique des Passeports (6 Mois)
              </h2>
              <p className="text-muted-foreground text-sm mt-1">
                Membres dont le passeport arrive à expiration dans 6 mois ou moins. Envoyez un rappel direct par WhatsApp ou Email.
              </p>
            </div>

            {passportAlerts.length === 0 ? (
              <Card className="p-12 text-center border-border/50">
                <CheckCircle className="w-16 h-16 text-congo-green/30 mx-auto mb-4" />
                <h3 className="text-xl font-bold mb-1">Aucun passeport expirant sous 6 mois</h3>
                <p className="text-muted-foreground text-sm">Tous les passeports enregistrés sont valides au-delà de 183 jours.</p>
              </Card>
            ) : (
              <div className="space-y-4">
                {passportAlerts.map((p) => {
                  const waNumber = (p.whatsapp_number || p.phone_number || '').replace(/[^0-9]/g, '');
                  const waText = encodeURIComponent(`Bonjour ${p.first_name}, la Communauté Congolaise NEUCA vous informe que votre passeport (${p.passport_number || ''}) arrive à expiration le ${p.passport_expiration_date}. Pensez à débuter le renouvellement.`);
                  const waLink = `https://wa.me/${waNumber}?text=${waText}`;

                  return (
                    <Card key={p.id} className="p-6 border-border/60 flex flex-col md:flex-row items-center justify-between gap-6">
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <h4 className="font-bold text-lg">{p.first_name} {p.last_name}</h4>
                          <Badge className={cn('px-2 py-0.5 text-xs', p.days_remaining <= 30 ? 'bg-congo-red text-white' : 'bg-congo-yellow text-white')}>
                            Expire dans {p.days_remaining} jours
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Date d'expiration : <span className="font-bold text-foreground">{p.passport_expiration_date}</span> | Passeport : {p.passport_number || 'N/A'}
                        </p>
                        <p className="text-xs text-muted-foreground">Email : {p.email} | WhatsApp : {p.whatsapp_number || 'N/A'}</p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {waNumber && (
                          <Button variant="outline" size="sm" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/20 gap-1.5" onClick={() => window.open(waLink, '_blank')}>
                            <Send className="w-4 h-4" /> Rappel WhatsApp
                          </Button>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ALUMNI TAB */}
        {activeTab === 'alumni' && (
          <div className="space-y-6 max-w-5xl">
            <div>
              <h2 className="text-2xl font-heading font-bold text-primary">Anciens Étudiants & Membres</h2>
              <p className="text-muted-foreground text-sm">Consultez l'historique des anciens membres de la communauté.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {alumniList.map((a) => (
                <Card key={a.id} className="p-6 border-border/50 flex items-start gap-4">
                  <div className="w-14 h-14 rounded-full bg-congo-yellow/10 flex items-center justify-center font-bold text-congo-yellow shrink-0">
                    {a.name.substring(0, 2)}
                  </div>
                  <div>
                    <h4 className="font-bold text-lg">{a.name}</h4>
                    <p className="text-xs font-semibold text-congo-blue">{a.role}</p>
                    <p className="text-xs text-muted-foreground mt-2">{a.bio}</p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'database' && <DatabaseExplorer />}

        {activeTab === 'admin' && <div className="max-w-7xl"><AdminSite /></div>}
      </main>
    </div>
  );
};

export default PresidentDashboardPage;
