import { useEffect, useRef, useState } from 'react';
import { isAxiosError } from 'axios';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  Briefcase,
  CalendarClock,
  CheckCircle,
  CreditCard,
  Edit3,
  ExternalLink,
  FileText,
  LayoutDashboard,
  Lightbulb,
  Megaphone,
  PiggyBank,
  User as UserIcon,
  Vote,
  Wallet,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PortalShell, type PortalNavGroup } from '@/components/portal/PortalShell';
import { DuesCalendar, EmptyPanel, IconTile, Panel, PanelTitle, Pill, PortalGate, QuickCard, StatCard, type Tone } from '@/components/portal/PortalUI';
import { CensusDetails } from '@/components/portal/CensusDetails';
import { FacultyPicker } from '@/components/census/FacultyPicker';
import { PassportPanel } from '@/components/census/PassportFile';
import { CensusPdfButtons } from '@/components/portal/CensusPdfButtons';
import { BankTransferPanel } from '@/components/portal/BankTransferPanel';
import { ClassifiedsPanel } from '@/components/portal/ClassifiedsPanel';
import { FinancialReportPanel } from '@/components/portal/FinancialReportPanel';
import { PollsPanel } from '@/components/portal/PollsPanel';
import { StudyPanel } from '@/components/portal/StudyPanel';
import { SuggestionsPanel } from '@/components/portal/SuggestionsPanel';
import { CalendarCard } from '@/components/portal/CalendarCard';
import { TestimonialForm } from '@/components/portal/TestimonialForm';
import { PassportCountdown } from '@/components/portal/PassportCountdown';
import { censusChoices, censusQuestions, passportDaysLeft } from '@/components/portal/censusFields';
import { OpportunityBoard } from '@/components/community/OpportunityBoard';
import { censusStatusLabels, formatAmount, formatDate, formatMonth } from '@/components/portal/labels';
import { useToast } from '@/hooks/use-toast';
import { fetchCurrentUser, logoutUser, getOpportunities, getDocuments, fetchNotifications, updateMyCensus, fetchMembershipSummary, markNotificationsRead, Opportunity, Document, Notification, MembershipSummary } from '@/api/api';
import type { CensusData, User } from '@/types';
import { cn } from '@/lib/utils';
import { NotificationsList } from '@/components/portal/NotificationsList';

type Tab = 'dashboard' | 'profile' | 'documents' | 'opportunities' | 'notifications' | 'account' | 'classifieds' | 'polls' | 'finances' | 'courses' | 'ideas';

const HASH_TABS: Record<string, Tab> = {
  '#recensement': 'profile', '#opportunites': 'opportunities', '#cotisations': 'account',
  '#annonces': 'classifieds', '#votes': 'polls', '#finances': 'finances',
  '#cours': 'courses', '#idees': 'ideas',
};

const roleLabels: Record<string, string> = { president: 'Président', admin: 'Administrateur' };

export const UserPortalPage = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>(() => HASH_TABS[window.location.hash] ?? 'dashboard');

  // A link to /portal#cours while the portal is already open only changes the hash.
  useEffect(() => {
    const onHash = () => {
      const tab = HASH_TABS[window.location.hash];
      if (tab) setActiveTab(tab);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [membership, setMembership] = useState<MembershipSummary | null>(null);
  const [notificationsSeen, setNotificationsSeen] = useState(false);
  const [isEditingCensus, setIsEditingCensus] = useState(false);
  const [isSavingCensus, setIsSavingCensus] = useState(false);
  const [editForm, setEditForm] = useState<Partial<CensusData>>({});
  const [censusErrors, setCensusErrors] = useState<Record<string, string>>({});

  const { toast } = useToast();

  useEffect(() => {
    const init = async () => {
      try {
        const res = await fetchCurrentUser();
        if (res.authenticated && res.user) {
          setCurrentUser(res.user);
        }
        setLoading(false); // show the space at once; the lists below fill in as they arrive
        const [opps, docs, userNotifications, membershipSummary] = await Promise.all([
          res.authenticated && res.user?.approval_status === 'approved' ? getOpportunities().catch(() => []) : Promise.resolve([]),
          getDocuments().catch(() => []),
          res.authenticated ? fetchNotifications().catch(() => []) : Promise.resolve([]),
          res.authenticated ? fetchMembershipSummary().catch(() => null) : Promise.resolve(null),
        ]);
        setOpportunities(opps);
        setDocuments(docs);
        setNotifications(userNotifications);
        setMembership(membershipSummary);
      } catch (e) {
        console.error(e);
        setOffline(true);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  // What the bureau records (payments, messages) appears here without reloading the page.
  const userId = currentUser?.id;
  const lastRefresh = useRef(Date.now());
  useEffect(() => {
    if (!userId) return;
    const refresh = async () => {
      if (document.hidden || Date.now() - lastRefresh.current < 5000) return;
      lastRefresh.current = Date.now();
      const [summary, messages] = await Promise.all([fetchMembershipSummary().catch(() => null), fetchNotifications().catch(() => null)]);
      if (summary) setMembership(summary);
      if (messages) {
        setNotifications((previous) => {
          if (messages.some((message) => !previous.some((item) => item.id === message.id))) setNotificationsSeen(false);
          return messages;
        });
      }
    };
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [userId]);

  // Opening the list counts as reading it; the « Nouveau » labels stay until the next refresh.
  useEffect(() => {
    if (activeTab === 'notifications') markNotificationsRead().then(() => setNotificationsSeen(true)).catch(() => undefined);
  }, [activeTab]);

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
    setCensusErrors({});
    setIsEditingCensus(true);
  };

  const saveCensus = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!census?.id) return;
    setIsSavingCensus(true);
    setCensusErrors({});
    try {
      const updated = await updateMyCensus(census.id, Object.fromEntries(Object.entries(editForm).map(([field, value]) => [field, value === '' ? null : value])));
      setCurrentUser((previous) => previous ? { ...previous, census_record: updated } : previous);
      setIsEditingCensus(false);
      toast({ title: 'Informations mises à jour', description: 'Votre fiche de recensement a été enregistrée.' });
    } catch (error) {
      console.error(error);
      const data: unknown = isAxiosError(error) && error.response?.status === 400 ? error.response.data : null;
      const errors = data && typeof data === 'object'
        ? Object.fromEntries(Object.entries(data).map(([field, message]) => [field, Array.isArray(message) ? message.join(' ') : String(message)]))
        : {};
      setCensusErrors(errors);
      const count = Object.keys(errors).length;
      toast({
        title: 'Modifications non enregistrées',
        description: count ? `${count} ${count > 1 ? 'champs sont' : 'champ est'} à corriger, en rouge dans la fiche.` : 'Le serveur n’a pas répondu. Réessayez dans un instant.',
        variant: 'destructive',
      });
      const first = document.getElementById(`edit-${Object.keys(errors)[0]}`);
      first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      first?.focus({ preventScroll: true });
    } finally {
      setIsSavingCensus(false);
    }
  };

  if (loading) return <PortalGate loading title="Chargement de votre espace…" />;

  if (offline && !currentUser) {
    return (
      <PortalGate title="Le site ne répond pas" description="Vous êtes toujours connecté. Le serveur redémarre ou la connexion est coupée : réessayez dans quelques secondes.">
        <Button variant="hero" size="lg" className="w-full" onClick={() => window.location.reload()}>Réessayer</Button>
      </PortalGate>
    );
  }

  if (!currentUser) {
    return (
      <PortalGate title="Espace réservé aux membres" description="Connectez-vous avec un compte approuvé pour accéder à votre espace personnel.">
        <Button variant="hero" size="lg" className="w-full" onClick={() => (window.location.href = '/login')}>Se connecter</Button>
        <Button variant="outline" size="lg" className="w-full" onClick={() => (window.location.href = '/census')}>Faire d’abord mon recensement</Button>
      </PortalGate>
    );
  }

  const passport = ((): { daysLeft: number | null; tone: Tone; title: string; advice: string } => {
    const daysLeft = passportDaysLeft(census?.passport_expiration_date);
    if (!census || daysLeft === null) {
      return { daysLeft: null, tone: 'blue', title: census ? 'Date non renseignée' : 'Recensement à faire', advice: census ? 'Ajoutez la date d’expiration à votre fiche pour recevoir un rappel six mois avant.' : 'Remplissez le formulaire de recensement pour suivre l’expiration de votre passeport ici.' };
    }
    const date = formatDate(census.passport_expiration_date);
    if (daysLeft <= 0) return { daysLeft: 0, tone: 'red', title: 'Passeport expiré', advice: `Il a expiré le ${date}. Commencez le renouvellement dès maintenant.` };
    if (daysLeft <= 183) return { daysLeft, tone: 'yellow', title: 'Renouvellement recommandé', advice: `Il expire le ${date}. Commencez les démarches dès maintenant.` };
    return { daysLeft, tone: 'green', title: 'Passeport valide', advice: `Il expire le ${date}. Vous recevrez un rappel six mois avant.` };
  })();

  const firstName = census?.first_name || currentUser.username.split('@')[0];
  const fullName = census ? `${census.first_name} ${census.last_name}` : firstName;
  const isManager = currentUser.role === 'president' || currentUser.role === 'admin' || Boolean(currentUser.is_superuser);
  const unread = notificationsSeen ? 0 : notifications.filter((notification) => !notification.is_read).length;
  const isApproved = currentUser.approval_status === 'approved' && (Boolean(census) || isManager);

  const groups: PortalNavGroup<Tab>[] = [
    { title: 'Mon espace', items: [
      { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
      { id: 'profile', label: 'Mon recensement', icon: UserIcon },
      { id: 'account', label: 'Mes cotisations', icon: CreditCard, count: membership?.alert ? membership.consecutive_unpaid_months : 0 },
    ] },
    { title: 'Communauté', items: [
      ...(isApproved ? [
        { id: 'courses' as Tab, label: 'Cours et examens', icon: BookOpen },
        { id: 'classifieds' as Tab, label: 'Petites annonces', icon: Megaphone },
        { id: 'polls' as Tab, label: 'Votes', icon: Vote },
        { id: 'finances' as Tab, label: 'Finances', icon: PiggyBank },
        { id: 'ideas' as Tab, label: 'Boîte à idées', icon: Lightbulb },
      ] : []),
      { id: 'opportunities', label: 'Opportunités', icon: Briefcase },
      { id: 'documents', label: 'Documents', icon: FileText },
      { id: 'notifications', label: 'Notifications', icon: Bell, count: unread },
    ] },
  ];

  const heroes: Record<Tab, { title: string; description: string }> = {
    dashboard: { title: `Bonjour, ${firstName}`, description: 'Votre recensement, vos cotisations et les services de la communauté, au même endroit.' },
    profile: { title: 'Mon recensement', description: 'Les informations que vous avez transmises à la communauté.' },
    account: { title: 'Mes cotisations', description: membership ? `La cotisation communautaire est de ${membership.monthly_fee} ${membership.currency} par mois.` : 'Le suivi de vos versements mensuels.' },
    opportunities: { title: 'Opportunités', description: 'Emplois, stages et bourses réservés aux membres.' },
    documents: { title: 'Documents', description: 'Les statuts, règlements et procès-verbaux officiels.' },
    notifications: { title: 'Notifications', description: 'Les rappels et les nouvelles du bureau.' },
    classifieds: { title: 'Petites annonces', description: 'Vente, logement, covoiturage, objets perdus : entre membres.' },
    polls: { title: 'Votes', description: 'Élections et sondages de la communauté. Une personne, une voix, vote secret.' },
    finances: { title: 'Finances de la communauté', description: 'Ce qui entre et ce qui sort de la caisse, en toute transparence.' },
    courses: { title: 'Cours et anciens examens', description: 'Les cours, résumés et sujets partagés par les membres, classés par faculté et par matière.' },
    ideas: { title: 'Boîte à idées', description: 'Écrivez au bureau sans donner votre nom : une idée, une plainte ou une question.' },
  };

  const duesPanel = membership && (
    <Panel>
      <PanelTitle
        title={membership.up_to_date ? 'Vous êtes à jour' : `Il vous reste ${formatAmount(membership.debt_amount)} ${membership.currency} à régler`}
        description={`Vous avez versé ${formatAmount(membership.paid_amount)} ${membership.currency} au total. Cotisations comptées depuis ${formatMonth(membership.dues_start)}.`}
        action={activeTab === 'dashboard'
          ? <Button variant="outline" size="sm" onClick={() => setActiveTab('account')}>Voir l’historique</Button>
          : membership.up_to_date ? <Pill tone="green">À jour</Pill> : <Pill tone="red">Pas à jour</Pill>}
      />
      <div className="px-5 pb-6 md:px-6"><DuesCalendar months={membership.months} /></div>
    </Panel>
  );

  const duesAlert = membership?.alert && (
    <div role="alert" className="dues-alert mb-6 flex flex-col gap-4 rounded-xl p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center">
      <AlertTriangle className="h-8 w-8 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-heading text-lg font-bold">Cotisation en retard de {membership.consecutive_unpaid_months} mois</p>
        <p className="mt-1 text-sm">Vous devez {formatAmount(membership.debt_amount)} {membership.currency}. Réglez vos frais auprès de la trésorerie.</p>
      </div>
      {activeTab !== 'account' && <Button className="shrink-0 bg-primary text-primary-foreground hover:bg-primary/90" onClick={() => setActiveTab('account')}>Voir mes cotisations</Button>}
    </div>
  );

  return (
    <PortalShell<Tab>
      spaceName="Espace membre"
      groups={groups}
      activeTab={activeTab}
      onSelect={setActiveTab}
      userName={fullName}
      userRole={roleLabels[currentUser.role] ?? 'Membre'}
      unreadCount={unread}
      onOpenNotifications={() => setActiveTab('notifications')}
      otherSpace={isManager ? { label: 'Espace président', to: '/president' } : undefined}
      menuItems={[
        { label: 'Mon recensement', icon: UserIcon, onSelect: () => setActiveTab('profile') },
        { label: 'Mes cotisations', icon: CreditCard, onSelect: () => setActiveTab('account') },
      ]}
      onLogout={handleLogout}
      hero={{
        ...heroes[activeTab],
        large: activeTab === 'dashboard',
        actions: activeTab === 'dashboard' ? (
          <>
            <Button variant="hero" size="lg" onClick={() => setActiveTab('opportunities')}>Voir les opportunités</Button>
            <Button variant="hero-outline" size="lg" onClick={() => setActiveTab('profile')}>Ma fiche de recensement</Button>
          </>
        ) : undefined,
      }}
    >
      {duesAlert}

      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatCard label="Recensement" value={census ? 'Fait' : 'À faire'} icon={CheckCircle} tone="blue" onClick={() => setActiveTab('profile')} />
            <StatCard label="Cotisations" value={!membership ? '—' : membership.up_to_date ? 'À jour' : `${formatAmount(membership.debt_amount)} ${membership.currency}`} icon={Wallet} tone="yellow" onClick={() => setActiveTab('account')} />
            <StatCard label="Opportunités" value={opportunities.length} icon={Briefcase} tone="red" onClick={() => setActiveTab('opportunities')} />
            <StatCard label="Documents" value={documents.length} icon={FileText} tone="blue" onClick={() => setActiveTab('documents')} />
          </div>

          <Panel className="flex flex-col gap-5 p-5 md:flex-row md:items-center md:p-6">
            {census?.passport_expiration_date && <PassportCountdown expiration={census.passport_expiration_date} className="w-full shrink-0 md:w-[22rem]" />}
            <div className="min-w-0 flex-1">
              <Pill tone={passport.tone}><CalendarClock className="h-3.5 w-3.5" /> Mon passeport</Pill>
              <h2 className="mt-2 text-xl md:text-2xl">{passport.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{passport.advice}</p>
            </div>
            {census
              ? <Button variant="outline" onClick={() => setActiveTab('profile')}>Voir ma fiche</Button>
              : <Button variant="hero" onClick={() => (window.location.href = '/census')}>Faire mon recensement</Button>}
          </Panel>

          {duesPanel}

          <CalendarCard />

          <div>
            <h2 className="mb-4 text-xl md:text-2xl">Accès rapide</h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <QuickCard title="Opportunités" description="Emplois, stages et bourses publiés par le bureau." icon={Briefcase} tone="blue" onClick={() => setActiveTab('opportunities')} />
              <QuickCard title="Documents" description="Consultez les statuts et règlements officiels." icon={FileText} tone="yellow" onClick={() => setActiveTab('documents')} />
              <QuickCard title="Notifications" description="Les rappels et les nouvelles qui vous concernent." icon={Bell} tone="red" onClick={() => setActiveTab('notifications')} />
              {isApproved && (
                <>
                  <QuickCard title="Petites annonces" description="Vendre, louer, partager un trajet." icon={Megaphone} tone="yellow" onClick={() => setActiveTab('classifieds')} />
                  <QuickCard title="Votes" description="Élections et sondages en ligne." icon={Vote} tone="red" onClick={() => setActiveTab('polls')} />
                  <QuickCard title="Cours et examens" description="Partager et retrouver des cours et d’anciens sujets." icon={BookOpen} tone="blue" onClick={() => setActiveTab('courses')} />
                  <QuickCard title="Boîte à idées" description="Écrire au bureau, sans donner son nom." icon={Lightbulb} tone="yellow" onClick={() => setActiveTab('ideas')} />
                </>
              )}
            </div>
          </div>

          {isApproved && <TestimonialForm memberName={fullName} startOpen={window.location.hash === '#temoignage'} />}
        </div>
      )}

      {activeTab === 'profile' && (!census ? (
        <EmptyPanel
          icon={UserIcon}
          title="Aucune fiche de recensement"
          description="Votre compte n’est pas encore rattaché à une fiche. Remplissez le recensement pour que la communauté puisse vous accompagner."
          action={<Button variant="hero" onClick={() => (window.location.href = '/census')}>Faire mon recensement</Button>}
        />
      ) : !isEditingCensus ? (
        <div className="space-y-6">
          <Panel className="flex flex-wrap items-center gap-4 p-5 md:p-6">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary font-heading text-xl font-bold text-primary-foreground">{census.first_name[0]}{census.last_name[0]}</span>
            <div className="min-w-0 flex-1 basis-40">
              <h2 className="break-words text-xl md:text-2xl">{census.first_name} {census.last_name} {census.post_name || ''}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{censusStatusLabels[census.status] ?? census.status}, {census.city_of_residence}</p>
            </div>
            <Button variant="outline" onClick={startEditingCensus}><Edit3 className="h-4 w-4" /> Modifier</Button>
            <div className="w-full border-t border-border pt-4">
              <p className="mb-3 text-sm text-muted-foreground">Gardez votre fiche sur votre téléphone ou imprimez-la.</p>
              <CensusPdfButtons census={census} />
            </div>
          </Panel>
          {census.passport_expiration_date && (
            <Panel className="p-5 md:p-6">
              <h2 className="text-lg md:text-xl">Expiration du passeport</h2>
              <p className="mb-4 mt-1 text-sm text-muted-foreground">{passport.advice}</p>
              <PassportCountdown expiration={census.passport_expiration_date} className="max-w-xl" />
            </Panel>
          )}
          <PassportPanel census={census} onSaved={(updated) => setCurrentUser((previous) => previous ? { ...previous, census_record: updated } : previous)} />
          <CensusDetails census={census} />
        </div>
      ) : (
        <form onSubmit={saveCensus} className="space-y-6">
          {censusQuestions(editForm).map((section) => (
            <Panel key={section.title}>
              <PanelTitle title={section.title} />
              <div className="grid gap-5 px-5 pb-6 sm:grid-cols-2 md:px-6">
                {section.fields.map(([field, label, type = 'text']) => {
                  // Both answers come from the same lists as in the census.
                  if (field === 'department') return null;
                  if (field === 'faculty') {
                    return <FacultyPicker key={field} faculty={editForm.faculty ?? ''} department={editForm.department ?? ''} onChange={(value) => setEditForm((previous) => ({ ...previous, ...value }))} />;
                  }
                  const id = `edit-${field}`;
                  const choices = censusChoices[field];
                  const error = censusErrors[field];
                  const invalid = { 'aria-invalid': Boolean(error), 'aria-describedby': error ? `${id}-error` : undefined };
                  const setValue = (value: string | boolean) => setEditForm((previous) => ({ ...previous, [field]: value }));
                  return (
                    <div key={field} className="space-y-2">
                      <Label htmlFor={id}>{label}</Label>
                      {field === 'is_ill' ? (
                        <label className="flex h-10 items-center gap-3 rounded-md border border-input px-3 text-sm"><input id={id} type="checkbox" className="h-4 w-4 accent-primary" checked={Boolean(editForm[field])} onChange={(event) => setValue(event.target.checked)} /> Oui, je suis concerné(e)</label>
                      ) : choices ? (
                        <select id={id} {...invalid} value={String(editForm[field] ?? '')} onChange={(event) => setValue(event.target.value)} className={cn('h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2', error && 'border-congo-red')}>
                          {!(String(editForm[field] ?? '') in choices) && <option value={String(editForm[field] ?? '')}>{String(editForm[field] ?? '') || 'Choisir…'}</option>}
                          {Object.entries(choices).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
                        </select>
                      ) : (
                        <Input id={id} {...invalid} className={cn(error && 'border-congo-red')} type={type} value={String(editForm[field] ?? '')} onChange={(event) => setValue(event.target.value)} />
                      )}
                      {error && <p id={`${id}-error`} className="text-sm text-congo-red">{error}</p>}
                    </div>
                  );
                })}
              </div>
            </Panel>
          ))}
          <div className="sticky bottom-4 z-10 flex flex-wrap justify-end gap-3 rounded-xl bg-card/95 p-3 pr-20 shadow-xl backdrop-blur">
            <Button type="button" variant="outline" onClick={() => setIsEditingCensus(false)}>Annuler</Button>
            <Button type="submit" variant="hero" disabled={isSavingCensus}>{isSavingCensus ? 'Enregistrement…' : 'Enregistrer'}</Button>
          </div>
        </form>
      ))}

      {activeTab === 'documents' && (documents.length === 0 ? (
        <EmptyPanel icon={FileText} tone="yellow" title="Aucun document publié" description="Les statuts, règlements et procès-verbaux apparaîtront ici dès que le bureau les publiera." />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {documents.map((doc, index) => (
            <Panel key={doc.id} className="card-hover flex flex-col p-5 md:p-6">
              <IconTile icon={FileText} tone={(['blue', 'yellow', 'red'] as const)[index % 3]} />
              <h2 className="mt-4 text-lg">{doc.title}</h2>
              <p className="mb-5 mt-1 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{doc.description}</p>
              <Button variant="outline" className="mt-auto w-full" onClick={() => window.open(doc.file_url || doc.file, '_blank')}><ExternalLink className="h-4 w-4" /> Ouvrir le document</Button>
            </Panel>
          ))}
        </div>
      ))}

      {activeTab === 'opportunities' && (opportunities.length === 0 ? (
        <EmptyPanel icon={Briefcase} title="Aucune opportunité pour le moment" description="Les emplois, stages et bourses publiés par le bureau apparaîtront ici." />
      ) : <OpportunityBoard opportunities={opportunities} />)}

      {activeTab === 'account' && (!membership ? (
        <EmptyPanel icon={CreditCard} title="Cotisations indisponibles" description="Le suivi de vos cotisations n’a pas pu être chargé. Rechargez la page pour réessayer." />
      ) : (
        <div className="space-y-6">
          {duesPanel}
          <BankTransferPanel memberName={fullName} onChanged={() => fetchMembershipSummary().then(setMembership).catch(() => undefined)} />
          <Panel className="overflow-hidden">
            <PanelTitle title="Historique des versements" />
            {membership.payments.length === 0 ? <p className="px-6 pb-8 text-sm text-muted-foreground">Aucun versement enregistré pour le moment.</p> : (
              <ul className="divide-y divide-border border-t border-border">
                {membership.payments.map((payment) => (
                  <li key={payment.id} className="flex items-center justify-between gap-4 px-5 py-4 md:px-6">
                    <div>
                      <p className="font-semibold first-letter:uppercase">{formatMonth(payment.payment_month)}</p>
                      <p className="text-sm text-muted-foreground">Enregistré le {formatDate(payment.payment_date)}</p>
                    </div>
                    <div className="flex items-center gap-3"><span className="font-heading font-bold">{formatAmount(payment.amount)} {membership.currency}</span><Pill tone="green">Reçu</Pill></div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      ))}

      {activeTab === 'classifieds' && <ClassifiedsPanel />}
      {activeTab === 'polls' && <PollsPanel />}
      {activeTab === 'finances' && <FinancialReportPanel />}
      {activeTab === 'courses' && <StudyPanel />}
      {activeTab === 'ideas' && <SuggestionsPanel />}

      {activeTab === 'notifications' && (
        <NotificationsList
          notifications={notifications}
          onChange={setNotifications}
          emptyText="Les rappels de cotisation, de passeport, les votes et les nouvelles du bureau apparaîtront ici."
          before={(passport.tone === 'yellow' || passport.tone === 'red') ? (
            <div className="flex items-start gap-4 p-5 md:p-6">
              <IconTile icon={AlertTriangle} tone={passport.tone} />
              <div><h2 className="text-base">{passport.title}</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{passport.advice}</p></div>
            </div>
          ) : undefined}
        />
      )}

    </PortalShell>
  );
};

export default UserPortalPage;
