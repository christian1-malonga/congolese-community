import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  User as UserIcon,
  FileText,
  Briefcase,
  Bell,
  Clock,
  Shield,
  LogOut,
  Edit3,
  CheckCircle,
  AlertTriangle,
  ChevronRight,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  CreditCard,
  PieChart,
  Wallet
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { fetchCurrentUser, logoutUser, getOpportunities, getDocuments, fetchNotifications, updateMyCensus, fetchMembershipSummary, Opportunity, Document, User, CensusData, Notification, MembershipSummary } from '@/api/api';
import { cn } from '@/lib/utils';
import neuCaLogo from '@/assets/logo-NEUCA.jpeg';

const censusFields: Array<[keyof CensusData, string, string?]> = [
  ['first_name', 'Prénom'], ['last_name', 'Nom'], ['post_name', 'Post-nom'], ['gender', 'Genre'],
  ['place_of_birth', 'Lieu de naissance'], ['date_of_birth', 'Date de naissance', 'date'], ['status', 'Statut (étudiant / travailleur)'], ['other_status', 'Autre statut'],
  ['student_number', 'Numéro étudiant'], ['faculty', 'Faculté'], ['department', 'Département'], ['profession', 'Profession'],
  ['home_country_residence', 'Adresse dans le pays d’origine'], ['street_name', 'Avenue / rue'], ['building_name', 'Bâtiment'], ['apartment_number', 'Appartement'], ['door_number', 'Porte'], ['city_of_residence', 'Ville de résidence'], ['latitude', 'Latitude'], ['longitude', 'Longitude'],
  ['email', 'Email'], ['phone_number', 'Téléphone'], ['whatsapp_number', 'WhatsApp'], ['field_of_study', 'Domaine d’étude / profession'], ['level_of_study', 'Niveau d’étude / entreprise'], ['year_of_arrival', 'Année d’arrivée', 'date'],
  ['passport_number', 'Numéro du passeport'], ['passport_expiration_date', 'Expiration du passeport', 'date'], ['is_ill', 'Situation médicale'], ['illness_type', 'Type de maladie'], ['other_illness', 'Autre problème de santé'],
  ['father_name', 'Nom du père'], ['father_phone', 'Téléphone du père'], ['mother_name', 'Nom de la mère'], ['mother_phone', 'Téléphone de la mère'],
];

const demoMembership: MembershipSummary = {
  monthly_fee: 200,
  currency: 'TL',
  paid_months: 8,
  due_months: 4,
  paid_amount: '1600.00',
  debt_amount: 800,
  consecutive_unpaid_months: 1,
  alert: false,
  payments: [],
};

export const UserPortalPage = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'profile' | 'documents' | 'opportunities' | 'notifications' | 'account'>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [membership, setMembership] = useState<MembershipSummary | null>(null);
  const [isEditingCensus, setIsEditingCensus] = useState(false);
  const [isSavingCensus, setIsSavingCensus] = useState(false);
  const [editForm, setEditForm] = useState<Partial<CensusData>>({});

  const { toast } = useToast();

  useEffect(() => {
    const init = async () => {
      try {
        const res = await fetchCurrentUser();
        if (res.authenticated && res.user) {
          setCurrentUser(res.user);
        }
        const [opps, docs, userNotifications, membershipSummary] = await Promise.all([
          res.authenticated && res.user?.approval_status === 'approved' ? getOpportunities().catch(() => []) : Promise.resolve([]),
          getDocuments().catch(() => []),
          res.authenticated ? fetchNotifications().catch(() => []) : Promise.resolve([]),
          res.authenticated ? fetchMembershipSummary().catch(() => (import.meta.env.DEV ? demoMembership : null)) : Promise.resolve(null),
        ]);
        setOpportunities(opps);
        setDocuments(docs);
        setNotifications(userNotifications);
        setMembership(membershipSummary);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const handleLogout = async () => {
    try {
      await logoutUser();
      toast({ title: 'Déconnexion', description: 'Vous avez été déconnecté avec succès.' });
      window.location.href = '/login';
    } catch (e) {
      console.error(e);
    }
  };

  const census = currentUser?.census_record;

  const startEditingCensus = () => {
    if (!census?.id) return;
    setEditForm({ ...census });
    setIsEditingCensus(true);
  };

  const saveCensus = async () => {
    if (!census?.id) return;
    setIsSavingCensus(true);
    try {
      const updated = await updateMyCensus(census.id, editForm);
      setCurrentUser((previous) => previous ? { ...previous, census_record: updated } : previous);
      setIsEditingCensus(false);
      toast({ title: 'Informations mises à jour', description: 'Votre fiche de recensement a été enregistrée.' });
    } catch (error) {
      console.error(error);
      toast({ title: 'Erreur', description: 'Impossible d’enregistrer vos modifications.', variant: 'destructive' });
    } finally {
      setIsSavingCensus(false);
    }
  };

  // Passport expiration calculation
  const getPassportStatus = () => {
    if (!census?.passport_expiration_date) {
      return { daysLeft: null, status: 'unknown', text: 'Non renseigné' };
    }
    const today = new Date();
    const expDate = new Date(census.passport_expiration_date);
    const diffTime = expDate.getTime() - today.getTime();
    const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (daysLeft <= 0) {
      return { daysLeft: 0, status: 'expired', text: 'Passeport Expiré !' };
    } else if (daysLeft <= 183) {
      return { daysLeft, status: 'warning', text: `Expire dans ${daysLeft} jours` };
    } else {
      return { daysLeft, status: 'valid', text: `Expire dans ${daysLeft} jours` };
    }
  };

  const passportStatus = getPassportStatus();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-muted-foreground">Chargement de votre espace personnel...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center p-8">
          <Shield className="w-16 h-16 text-congo-yellow mx-auto mb-4" />
          <h2 className="text-2xl font-bold font-heading mb-2">Espace Réserve aux Membres</h2>
          <p className="text-muted-foreground text-sm mb-6">
            Vous devez être connecté et avoir un compte approuvé pour accéder au portail utilisateur.
          </p>
          <div className="space-y-3">
            <Button className="w-full" onClick={() => (window.location.href = '/login')}>
              Se Connecter
            </Button>
            <Button variant="outline" className="w-full" onClick={() => (window.location.href = '/census')}>
              Faire mon Recensement d'abord
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Sidebar Navigation */}
      <aside className={cn('relative flex w-full shrink-0 flex-col overflow-hidden border-r border-white/10 bg-hero text-primary-foreground transition-all duration-300 md:min-h-screen', isSidebarOpen ? 'p-6 md:w-64' : 'max-h-20 p-3 md:w-[76px] md:p-3')}>
        <div className="space-y-6">
          <div className={cn('flex items-center gap-3', isSidebarOpen ? 'px-2' : 'justify-center')}>
            <img src={neuCaLogo} alt="Logo NEUCA" className="h-11 w-11 rounded-full bg-white object-contain p-1 shadow-md" />
            <div className={cn('overflow-hidden', !isSidebarOpen && 'md:hidden')}>
              <h3 className="truncate text-sm font-bold text-primary-foreground">NEUCA</h3>
              <p className="truncate text-[10px] uppercase tracking-[0.16em] text-white/65">Espace membre</p>
              <Badge variant="outline" className="capitalize border-white/20 bg-white/10 text-[10px] text-primary-foreground">
                {currentUser.role === 'president' ? 'Président' : currentUser.role === 'admin' ? 'Administrateur' : 'Membre Recensé'}
              </Badge>
            </div>
            <button type="button" onClick={() => setIsSidebarOpen((open) => !open)} aria-label={isSidebarOpen ? 'Réduire le menu' : 'Ouvrir le menu'} className={cn('rounded-lg p-2 text-primary-foreground/70 transition-colors hover:bg-white/10 hover:text-white', isSidebarOpen ? 'ml-auto' : 'absolute right-3 top-3')}>
              {isSidebarOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
            </button>
          </div>
          {isSidebarOpen && <div className="flex h-1 overflow-hidden rounded-full"><span className="w-1/3 bg-[#5374bd]" /><span className="w-1/3 bg-[#f2c51d]" /><span className="w-1/3 bg-[#e5262e]" /></div>}

          <nav className="space-y-1.5 border-t border-white/10 pt-4">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all',
                activeTab === 'dashboard' ? 'bg-white/10 font-semibold text-white shadow-sm' : 'text-primary-foreground/70 hover:bg-white/10 hover:text-white'
              )}
            >
              <Clock className="w-4 h-4 shrink-0" /><span className={cn(!isSidebarOpen && 'md:hidden')}>Tableau de Bord</span>
            </button>
            <button
              onClick={() => setActiveTab('profile')}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all',
                activeTab === 'profile' ? 'bg-white/10 font-semibold text-white shadow-sm' : 'text-primary-foreground/70 hover:bg-white/10 hover:text-white'
              )}
            >
              <UserIcon className="w-4 h-4 shrink-0" /><span className={cn(!isSidebarOpen && 'md:hidden')}>Mon Recensement</span>
            </button>
            <button
              onClick={() => setActiveTab('documents')}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all',
                activeTab === 'documents' ? 'bg-white/10 font-semibold text-white shadow-sm' : 'text-primary-foreground/70 hover:bg-white/10 hover:text-white'
              )}
            >
              <FileText className="w-4 h-4 shrink-0" /><span className={cn(!isSidebarOpen && 'md:hidden')}>Mes Documents</span>
            </button>
            <button
              onClick={() => setActiveTab('opportunities')}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all',
                activeTab === 'opportunities' ? 'bg-white/10 font-semibold text-white shadow-sm' : 'text-primary-foreground/70 hover:bg-white/10 hover:text-white'
              )}
            >
              <Briefcase className="w-4 h-4 shrink-0" /><span className={cn(!isSidebarOpen && 'md:hidden')}>Opportunités Privées</span>
            </button>
            <button
              onClick={() => setActiveTab('notifications')}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all',
                activeTab === 'notifications' ? 'bg-white/10 font-semibold text-white shadow-sm' : 'text-primary-foreground/70 hover:bg-white/10 hover:text-white'
              )}
            >
              <Bell className="w-4 h-4 shrink-0" /><span className={cn(!isSidebarOpen && 'md:hidden')}>Notifications</span>
            </button>
            <button
              onClick={() => setActiveTab('account')}
              className={cn(
                'w-full flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all',
                activeTab === 'account' ? 'bg-white/10 font-semibold text-white shadow-sm' : 'text-primary-foreground/70 hover:bg-white/10 hover:text-white'
              )}
            >
              <CreditCard className="w-4 h-4 shrink-0" /><span className={cn(!isSidebarOpen && 'md:hidden')}>Mon compte & cotisations</span>
            </button>
          </nav>
        </div>

        <div className="mt-6 border-t border-white/10 pt-6">
          <Button variant="ghost" className={cn('w-full gap-2 text-red-300 hover:bg-red-500/10 hover:text-red-200', isSidebarOpen ? 'justify-start' : 'justify-center')} onClick={handleLogout}>
            <LogOut className="w-4 h-4 shrink-0" /><span className={cn(!isSidebarOpen && 'md:hidden')}>Se Déconnecter</span>
          </Button>
        </div>
      </aside>

      {/* Main Portal Content */}
      <main className="flex-1 overflow-y-auto p-4 md:p-7">
        <header className="mb-5 flex items-center justify-end border-b border-border/60 pb-4">
          <div className="relative flex items-center gap-2">
            <button type="button" onClick={() => setActiveTab('notifications')} aria-label="Ouvrir les notifications" className="relative rounded-xl border border-border bg-card p-2.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
              <Bell className="h-5 w-5" />
              {notifications.length > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-congo-red px-1 text-[10px] font-bold text-white">{Math.min(notifications.length, 9)}</span>}
            </button>
            <button type="button" onClick={() => setIsProfileMenuOpen((open) => !open)} className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-right transition-colors hover:bg-muted">
              <div className="hidden sm:block"><p className="text-xs text-muted-foreground">Mon espace</p><p className="text-sm font-bold text-foreground">{census?.first_name || currentUser.username} {census?.last_name || ''}</p></div>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">{(census?.first_name || currentUser.username).slice(0, 1).toUpperCase()}</div>
              <ChevronDown className={cn('h-4 w-4 text-muted-foreground transition-transform', isProfileMenuOpen && 'rotate-180')} />
            </button>
            {isProfileMenuOpen && (
              <div className="absolute right-0 top-full z-30 mt-2 w-48 rounded-2xl border border-border bg-card p-2 shadow-xl">
                <button type="button" onClick={() => { setActiveTab('account'); setIsProfileMenuOpen(false); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-foreground transition-colors hover:bg-muted"><CreditCard className="h-4 w-4 text-primary" />Paramètres</button>
                <button type="button" onClick={handleLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-congo-red transition-colors hover:bg-congo-red/10"><LogOut className="h-4 w-4" />Déconnexion</button>
              </div>
            )}
          </div>
        </header>
        {/* DASHBOARD TAB */}
        {activeTab === 'dashboard' && (
          <div className="max-w-6xl space-y-5">
            <div>
              <h1 className="text-3xl font-heading font-bold text-foreground">
                Bonjour, {census?.first_name || currentUser.username}
              </h1>
              <p className="text-muted-foreground text-sm mt-1">
                Bienvenue dans votre portail membre de la Communauté Congolaise NEUCA.
              </p>
            </div>

            {/* PASSPORT COUNTDOWN WIDGET */}
            <Card className="overflow-hidden border-border/60 shadow-card">
              <div className="h-2 bg-gradient-to-r from-congo-green via-congo-yellow to-congo-red" />
              <CardContent className="flex flex-col items-center justify-between gap-4 p-5 md:flex-row">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge
                      className={cn(
                        'px-3 py-1 text-xs font-semibold uppercase',
                        passportStatus.status === 'valid'
                          ? 'bg-congo-green/10 text-congo-green border-congo-green/30'
                          : passportStatus.status === 'warning'
                          ? 'bg-congo-yellow/10 text-congo-yellow border-congo-yellow/30'
                          : 'bg-congo-red/10 text-congo-red border-congo-red/30'
                      )}
                    >
                      Passeport
                    </Badge>
                    {passportStatus.status === 'warning' && (
                      <span className="text-xs text-congo-yellow font-medium flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> Renouvellement Recommandé
                      </span>
                    )}
                  </div>
                  <h3 className="text-2xl md:text-3xl font-heading font-bold">{passportStatus.text}</h3>
                  <p className="text-sm text-muted-foreground">
                    Date d'expiration enregistrée :{' '}
                    <span className="font-semibold text-foreground">
                      {census?.passport_expiration_date || 'Non renseignée'}
                    </span>
                  </p>
                </div>

                <div className="flex flex-col items-center justify-center p-6 bg-muted/40 rounded-2xl border border-border/60 min-w-[200px] text-center">
                  <Clock className="w-8 h-8 text-congo-yellow mb-2 animate-pulse" />
                  <span className="text-3xl font-heading font-bold text-foreground">
                    {passportStatus.daysLeft !== null ? passportStatus.daysLeft : '—'}
                  </span>
                  <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Jours Restants</span>
                </div>
              </CardContent>
            </Card>

            {/* Quick Overview Cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Card className="p-6 border-border/50 bg-card">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-congo-blue/10 flex items-center justify-center text-congo-blue font-bold">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase font-semibold">Statut Recensement</p>
                    <p className="text-lg font-bold text-foreground capitalize">{census ? (census.status || 'Validé') : 'Non renseigné'}</p>
                  </div>
                </div>
              </Card>

              <Card className="p-6 border-border/50 bg-card">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-congo-green/10 flex items-center justify-center text-congo-green font-bold">
                    <Briefcase className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase font-semibold">Opportunités Visibles</p>
                    <p className="text-lg font-bold text-foreground">{opportunities.length || (import.meta.env.DEV ? 3 : 0)} Disponibles</p>
                  </div>
                </div>
              </Card>

              <Card className="p-6 border-border/50 bg-card">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-congo-yellow/10 flex items-center justify-center text-congo-yellow font-bold">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase font-semibold">Documents Officiels</p>
                    <p className="text-lg font-bold text-foreground">{documents.length || (import.meta.env.DEV ? 4 : 0)} Téléchargeables</p>
                  </div>
                </div>
              </Card>
            </div>
            {membership && (
              <Card className={cn('border-border/60 p-5 shadow-sm', membership.alert && 'border-congo-red/40 bg-congo-red/[0.03]')}>
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <div className="mb-1 flex items-center gap-2"><Wallet className="h-4 w-4 text-primary" /><p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Cotisation mensuelle</p></div>
                    <h3 className="text-2xl font-heading font-bold">{membership.monthly_fee} {membership.currency} <span className="text-sm font-medium text-muted-foreground">par mois</span></h3>
                    <p className={cn('mt-1 text-sm', membership.alert ? 'font-semibold text-congo-red' : 'text-muted-foreground')}>{membership.alert ? `Attention : ${membership.consecutive_unpaid_months} mois sans paiement.` : `${membership.paid_months} mois réglés sur les 12 derniers mois.`}</p>
                  </div>
                  <div className="flex items-center gap-5">
                    <div className="relative h-28 w-28 shrink-0 rounded-full" style={{ background: `conic-gradient(#123b68 ${Math.min(100, (membership.paid_months / 12) * 100)}%, #c94d4d 0)` }}><div className="absolute inset-3 flex flex-col items-center justify-center rounded-full bg-card"><PieChart className="mb-1 h-4 w-4 text-primary" /><span className="text-lg font-bold">{Math.round((membership.paid_months / 12) * 100)}%</span></div></div>
                    <div className="space-y-1.5 text-xs"><p className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#123b68]" /> Payé : {membership.paid_amount} TL</p><p className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#c94d4d]" /> Dette : {membership.debt_amount} TL</p><Button variant="outline" size="sm" onClick={() => setActiveTab('account')} className="mt-2">Voir le détail</Button></div>
                  </div>
                </div>
              </Card>
            )}
            <div className="grid gap-4 md:grid-cols-2">
              <Card className="border-border/60 p-5"><div className="mb-4 flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">À découvrir</p><h3 className="mt-1 text-lg font-bold">Votre espace communautaire</h3></div><Shield className="h-5 w-5 text-primary" /></div><div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setActiveTab('profile')} className="rounded-xl bg-primary/5 p-3 text-left text-sm font-semibold text-primary transition-colors hover:bg-primary/10">Compléter mon recensement</button><button type="button" onClick={() => setActiveTab('opportunities')} className="rounded-xl bg-congo-green/5 p-3 text-left text-sm font-semibold text-congo-green transition-colors hover:bg-congo-green/10">Voir les opportunités</button><button type="button" onClick={() => setActiveTab('documents')} className="rounded-xl bg-congo-yellow/10 p-3 text-left text-sm font-semibold text-foreground transition-colors hover:bg-congo-yellow/20">Ouvrir mes documents</button><button type="button" onClick={() => setActiveTab('notifications')} className="rounded-xl bg-muted p-3 text-left text-sm font-semibold text-foreground transition-colors hover:bg-muted/80">Consulter les alertes</button></div></Card>
              <Card className="border-border/60 p-5"><div className="mb-4 flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Activité récente</p><h3 className="mt-1 text-lg font-bold">Suivi de votre compte</h3></div><Clock className="h-5 w-5 text-primary" /></div><div className="space-y-3"><div className="flex items-start gap-3"><span className="mt-1 h-2.5 w-2.5 rounded-full bg-congo-green" /><div><p className="text-sm font-semibold">Compte membre actif</p><p className="text-xs text-muted-foreground">Votre accès aux services NEUCA est disponible.</p></div></div><div className="flex items-start gap-3"><span className="mt-1 h-2.5 w-2.5 rounded-full bg-primary" /><div><p className="text-sm font-semibold">Cotisation suivie</p><p className="text-xs text-muted-foreground">Le bureau met à jour votre historique chaque mois.</p></div></div><div className="flex items-start gap-3"><span className="mt-1 h-2.5 w-2.5 rounded-full bg-congo-yellow" /><div><p className="text-sm font-semibold">Passeport surveillé</p><p className="text-xs text-muted-foreground">Vous recevrez une alerte six mois avant expiration.</p></div></div></div></Card>
            </div>
          </div>
        )}

        {/* PROFILE & CENSUS EDIT TAB */}
        {activeTab === 'profile' && (
          <div className="space-y-6 max-w-4xl">
            <div>
              <h2 className="text-2xl font-heading font-bold">Mes Informations de Recensement</h2>
              <p className="text-muted-foreground text-sm">Consultez et modifiez les données transmises à la communauté.</p>
            </div>

            {census ? (
              <Card className="p-6 border-border/60 space-y-6">
                {!isEditingCensus ? (
                  <>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Fiche recensée</p>
                        <h3 className="text-xl font-bold">{census.first_name} {census.last_name} {census.post_name || ''}</h3>
                      </div>
                      <Button variant="outline" size="sm" onClick={startEditingCensus} className="gap-2">
                        <Edit3 className="w-4 h-4" /> Modifier
                      </Button>
                    </div>
                    <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2 lg:grid-cols-3">
                      {censusFields.map(([field, label]) => <div key={field} className="rounded-xl bg-muted/40 p-3"><Label className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</Label><p className="mt-1 break-words text-sm font-semibold text-foreground">{field === 'is_ill' ? (census[field] ? 'Oui' : 'Non') : String(census[field] || 'Non renseigné')}</p></div>)}
                    </div>
                  </>
                ) : (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {censusFields.map(([field, label, type = 'text']) => (
                        <div key={field} className="space-y-2">
                          <Label htmlFor={`edit-${field}`}>{label}</Label>
                          {field === 'is_ill' ? <label className="flex h-10 items-center gap-3 rounded-lg border border-border px-3 text-sm"><input id={`edit-${field}`} type="checkbox" checked={Boolean(editForm[field])} onChange={(event) => setEditForm((previous) => ({ ...previous, [field]: event.target.checked }))} /> Oui, je suis concerné(e)</label> : <Input id={`edit-${field}`} type={type} value={String(editForm[field] ?? '')} onChange={(event) => setEditForm((previous) => ({ ...previous, [field]: event.target.value }))} />}
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-end gap-3">
                      <Button variant="outline" onClick={() => setIsEditingCensus(false)}>Annuler</Button>
                      <Button variant="hero" onClick={saveCensus} disabled={isSavingCensus}>{isSavingCensus ? 'Enregistrement…' : 'Enregistrer les modifications'}</Button>
                    </div>
                  </div>
                )}
              </Card>
            ) : (
              <p className="text-muted-foreground">Aucune fiche de recensement rattachée.</p>
            )}
          </div>
        )}

        {/* DOCUMENTS TAB */}
        {activeTab === 'documents' && (
          <div className="space-y-6 max-w-5xl">
            <div>
              <h2 className="text-2xl font-heading font-bold">Mes Documents Téléchargeables</h2>
              <p className="text-muted-foreground text-sm">Consultez les statuts, règlements et PV officiels.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {documents.map((doc) => (
                <Card key={doc.id} className="p-6 border-border/60 hover:shadow-md transition-all flex flex-col justify-between">
                  <div>
                    <FileText className="w-8 h-8 text-congo-blue mb-3" />
                    <h4 className="font-bold text-lg mb-1">{doc.title}</h4>
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-4">{doc.description}</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => window.open(doc.file_url || doc.file, '_blank')} className="gap-2">
                    <ExternalLink className="w-4 h-4" /> Consulter le fichier
                  </Button>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* OPPORTUNITIES TAB */}
        {activeTab === 'opportunities' && (
          <div className="space-y-6 max-w-5xl">
            <div>
              <h2 className="text-2xl font-heading font-bold">Opportunités Exclusives Membres</h2>
              <p className="text-muted-foreground text-sm">Emplois, stages et bourses réservés à la communauté.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {opportunities.map((opp) => (
                <Card key={opp.id} className="p-6 border-border/60 hover:shadow-md transition-all cursor-pointer" onClick={() => setSelectedOpp(opp)}>
                  <div className="flex items-start justify-between mb-4">
                    <Badge className="capitalize">{opp.opportunity_type}</Badge>
                    <span className="text-xs text-muted-foreground">{opp.location || 'Chypre du Nord'}</span>
                  </div>
                  <h4 className="font-bold text-xl mb-2">{opp.title}</h4>
                  <p className="text-sm font-medium text-congo-blue mb-3">{opp.company}</p>
                  <p className="text-xs text-muted-foreground line-clamp-3 mb-4">{opp.description}</p>
                  <Button variant="hero" size="sm" className="w-full">
                    Voir les Détails <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* MEMBERSHIP ACCOUNT TAB */}
        {activeTab === 'account' && membership && (
          <div className="max-w-5xl space-y-5">
            <div><h2 className="text-2xl font-heading font-bold">Mon compte & mes cotisations</h2><p className="text-sm text-muted-foreground">La cotisation communautaire est de {membership.monthly_fee} {membership.currency} par mois.</p></div>
            {membership.alert && <div className="flex items-start gap-3 rounded-2xl border border-congo-red/30 bg-congo-red/10 p-4 text-congo-red"><AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" /><div><p className="font-bold">Régularisation nécessaire</p><p className="text-sm">Vous avez {membership.consecutive_unpaid_months} mois consécutifs impayés. Un rappel a été envoyé par email et sera renouvelé régulièrement.</p></div></div>}
            <div className="grid gap-4 md:grid-cols-[220px_1fr]">
              <Card className="flex flex-col items-center justify-center border-border/60 p-5"><div className="relative h-36 w-36 rounded-full" style={{ background: `conic-gradient(#123b68 ${Math.min(100, (membership.paid_months / 12) * 100)}%, #c94d4d 0)` }}><div className="absolute inset-4 flex flex-col items-center justify-center rounded-full bg-card"><PieChart className="mb-1 h-5 w-5 text-primary" /><span className="text-2xl font-bold">{Math.round((membership.paid_months / 12) * 100)}%</span><span className="text-[10px] text-muted-foreground">réglé</span></div></div><div className="mt-4 space-y-1 text-xs"><p className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#123b68]" /> Payé : {membership.paid_amount} TL</p><p className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#c94d4d]" /> Dette : {membership.debt_amount} TL</p></div></Card>
              <Card className="overflow-hidden border-border/60"><div className="flex items-center gap-2 border-b border-border/60 px-5 py-4"><CreditCard className="h-4 w-4 text-primary" /><h3 className="font-bold">Historique des versements</h3></div><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-muted/50 text-xs uppercase text-muted-foreground"><tr><th className="px-5 py-3">Mois</th><th className="px-5 py-3">Montant</th><th className="px-5 py-3">Date enregistrée</th><th className="px-5 py-3">Statut</th></tr></thead><tbody>{membership.payments.map((payment) => <tr key={payment.id} className="border-t border-border/50"><td className="px-5 py-3 font-medium">{new Date(payment.payment_month).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</td><td className="px-5 py-3">{payment.amount} TL</td><td className="px-5 py-3 text-muted-foreground">{new Date(payment.payment_date).toLocaleDateString('fr-FR')}</td><td className="px-5 py-3"><Badge className="bg-congo-green/10 text-congo-green">Payé</Badge></td></tr>)}</tbody></table>{membership.payments.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">Aucun versement enregistré pour le moment.</p>}</div></Card>
            </div>
          </div>
        )}

        {/* NOTIFICATIONS TAB */}
        {activeTab === 'notifications' && (
          <div className="space-y-6 max-w-4xl">
            <div>
              <h2 className="text-2xl font-heading font-bold">Centre de Notifications</h2>
              <p className="text-muted-foreground text-sm">Rappels importants de l'association.</p>
            </div>

            <Card className="p-6 border-border/60 space-y-4">
              {notifications.map((notification) => (
                <div key={notification.id} className="p-4 bg-congo-blue/10 rounded-xl border border-congo-blue/30 flex items-start gap-3">
                  <Bell className="w-5 h-5 text-congo-blue shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-sm text-foreground">{notification.title}</h5>
                    <p className="text-xs text-muted-foreground mt-1">{notification.body}</p>
                  </div>
                </div>
              ))}
              {passportStatus.status === 'warning' && (
                <div className="p-4 bg-congo-yellow/10 rounded-xl border border-congo-yellow/30 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-congo-yellow shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-sm text-foreground">Rappel Renouvellement Passeport</h5>
                    <p className="text-xs text-muted-foreground mt-1">
                      Votre passeport expire dans moins de 6 mois ({passportStatus.daysLeft} jours). Pensez à débuter les démarches de renouvellement.
                    </p>
                  </div>
                </div>
              )}
              <div className="p-4 bg-congo-green/10 rounded-xl border border-congo-green/30 flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-congo-blue shrink-0 mt-0.5" />
                <div>
                  <h5 className="font-bold text-sm text-foreground">Compte Vérifié & Validé</h5>
                  <p className="text-xs text-muted-foreground mt-1">
                    Votre recensement a été validé par le bureau exécutif de la communauté.
                  </p>
                </div>
              </div>
            </Card>
          </div>
        )}
      </main>

      {/* Opportunity Detail Modal */}
      {selectedOpp && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="max-w-lg w-full p-6 space-y-4 bg-card">
            <div className="flex items-center justify-between">
              <Badge className="capitalize">{selectedOpp.opportunity_type}</Badge>
              <Button variant="ghost" size="sm" onClick={() => setSelectedOpp(null)}>✕</Button>
            </div>
            <h3 className="text-2xl font-bold font-heading">{selectedOpp.title}</h3>
            <p className="text-sm font-semibold text-congo-blue">{selectedOpp.company} — {selectedOpp.location}</p>
            <div className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
              {selectedOpp.description}
            </div>
            {selectedOpp.link && (
              <Button className="w-full gap-2" onClick={() => window.open(selectedOpp.link, '_blank')}>
                Postuler / Voir le lien <ExternalLink className="w-4 h-4" />
              </Button>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};

export default UserPortalPage;
