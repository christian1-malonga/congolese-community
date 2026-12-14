import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, LockKeyhole, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import { GoogleLogin, GoogleOAuthProvider, type CredentialResponse } from '@react-oauth/google';
import { useToast } from '@/hooks/use-toast';
import { isAxiosError } from 'axios';
import { fetchAuthProviderConfig, googleLoginUser, loginUser, registerUser } from '@/api/api';

// Local development only: filled by `manage.py create_test_accounts`, removed from production builds.
const testLogins = import.meta.env.DEV
  ? [
      { label: 'Membre', value: import.meta.env.VITE_TEST_MEMBER },
      { label: 'Président', value: import.meta.env.VITE_TEST_PRESIDENT },
    ].flatMap(({ label, value }) => {
      const [email, password] = String(value ?? '').split(':');
      return email && password ? [{ label, email, password }] : [];
    })
  : [];

type AuthResponse = { user: { role: string }; message?: string };

export const LoginPage = () => {
  const [isRegister, setIsRegister] = useState(() => window.location.hash === '#inscription');
  const [googleClientId, setGoogleClientId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchAuthProviderConfig().then((config) => setGoogleClientId(config.google_enabled ? config.google_client_id : '')).catch(() => setGoogleClientId(''));
  }, []);

  const redirectAfterAuth = (response: AuthResponse) => {
    toast({ title: 'Connexion réussie', description: response.message || 'Bienvenue dans votre espace.' });
    window.location.href = response.user.role === 'president' || response.user.role === 'admin' ? '/president' : '/portal';
  };

  const getErrorMessage = (error: unknown) => isAxiosError(error)
    ? error.response?.data?.error || 'Une erreur est survenue. Veuillez réessayer.'
    : 'Une erreur est survenue. Veuillez réessayer.';

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      toast({ title: 'Informations manquantes', description: 'Saisissez votre adresse email et votre mot de passe.', variant: 'destructive' });
      return;
    }
    if (isRegister && password !== passwordConfirmation) {
      toast({ title: 'Mots de passe différents', description: 'Les deux mots de passe doivent être identiques.', variant: 'destructive' });
      return;
    }
    setLoading(true);
    try {
      if (isRegister) {
        const response = await registerUser(email.trim(), password);
        toast({ title: 'Compte créé', description: response.message || 'Votre compte est en attente d’approbation.' });
        setIsRegister(false);
        setPassword('');
        setPasswordConfirmation('');
      } else {
        redirectAfterAuth(await loginUser(email.trim(), password));
      }
    } catch (error) {
      toast({ title: 'Authentification impossible', description: getErrorMessage(error), variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleTestLogin = async (testEmail: string, testPassword: string) => {
    setLoading(true);
    try {
      redirectAfterAuth(await loginUser(testEmail, testPassword));
    } catch (error) {
      toast({ title: 'Authentification impossible', description: getErrorMessage(error), variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (response: CredentialResponse) => {
    if (!response.credential) {
      toast({ title: 'Connexion Google impossible', description: 'Google n’a pas retourné de justificatif de connexion.', variant: 'destructive' });
      return;
    }
    setLoading(true);
    try {
      redirectAfterAuth(await googleLoginUser(response.credential));
    } catch (error) {
      toast({ title: 'Connexion Google impossible', description: getErrorMessage(error), variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#071326] px-4 py-12 text-white sm:px-6 lg:px-10 lg:py-16">
      <div className="pointer-events-none absolute -left-40 top-0 h-[520px] w-[520px] rounded-full bg-[#173969]/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-48 right-0 h-[560px] w-[560px] rounded-full bg-[#0d2445]/70 blur-3xl" />
      <div className="relative mx-auto grid min-h-[calc(100vh-6rem)] max-w-6xl items-center gap-12 lg:grid-cols-[1fr_480px]">
        <motion.section initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.45 }} className="hidden lg:block">
          <div className="mb-8 flex items-center gap-3"><div className="h-1 w-20 rounded-full bg-gradient-to-r from-[#496fae] via-[#e8b94f] to-[#d55c4f]" /><span className="text-xs font-bold uppercase tracking-[0.22em] text-[#a9b8d0]">NEUCA</span></div>
          <h1 className="max-w-xl font-heading text-5xl font-bold leading-[1.08] tracking-[-0.04em]">Un espace sécurisé pour la communauté.</h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-[#aebbd0]">Connectez-vous pour accéder à votre portail personnel ou à l’espace de gestion présidentiel.</p>
          <div className="mt-10 grid max-w-lg gap-4 sm:grid-cols-2">
            {['Recensement rattaché au compte', 'Accès protégé par approbation', 'Portail personnel et notifications', 'Gestion présidentielle dédiée'].map((item) => <div key={item} className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-4 text-sm text-[#d9e2f0]"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#e8b94f]" />{item}</div>)}
          </div>
        </motion.section>

        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.08 }} className="mx-auto w-full max-w-[480px]">
          <div className="mb-5 flex items-center gap-3 lg:hidden"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 font-heading font-bold text-[#e8b94f]">N</div><div><p className="font-heading font-bold">NEUCA</p><p className="text-xs text-[#aebbd0]">Communauté congolaise</p></div></div>
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#10213d] shadow-2xl shadow-black/30">
            <div className="h-1 bg-gradient-to-r from-[#496fae] via-[#e8b94f] to-[#d55c4f]" />
            <div className="p-6 sm:p-8">
              <div className="mb-8"><div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#193762] text-[#e8b94f]"><ShieldCheck className="h-6 w-6" /></div><h2 className="font-heading text-2xl font-bold tracking-tight">{isRegister ? 'Créer votre compte' : 'Bienvenue dans votre espace'}</h2><p className="mt-2 text-sm leading-6 text-[#aebbd0]">{isRegister ? 'Votre recensement doit être complété avec cette même adresse email avant l’inscription.' : 'Connectez-vous à votre portail membre ou à votre espace présidentiel.'}</p></div>

              {testLogins.length > 0 && !isRegister && (
                <div className="mb-6 rounded-xl border border-dashed border-[#e8b94f]/50 p-4">
                  <p className="text-sm font-semibold text-[#e8b94f]">Comptes de test (site local uniquement)</p>
                  <div className="mt-3 space-y-3">
                    {testLogins.map((account) => (
                      <div key={account.email} className="flex items-center justify-between gap-3">
                        <p className="min-w-0 break-words text-sm text-[#d9e2f0]">{account.email}<br /><span className="text-[#aebbd0]">{account.password}</span></p>
                        <button type="button" disabled={loading} onClick={() => handleTestLogin(account.email, account.password)} className="h-11 shrink-0 rounded-lg bg-[#244875] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2f5a91] disabled:opacity-50">{account.label}</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mb-6 grid grid-cols-2 rounded-xl bg-[#0b1930] p-1">
                <button type="button" onClick={() => setIsRegister(false)} className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${!isRegister ? 'bg-[#244875] text-white shadow-sm' : 'text-[#91a3bf] hover:text-white'}`}>Se connecter</button>
                <button type="button" onClick={() => setIsRegister(true)} className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${isRegister ? 'bg-[#244875] text-white shadow-sm' : 'text-[#91a3bf] hover:text-white'}`}>Créer un compte</button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2"><label htmlFor="email" className="text-sm font-medium text-[#d9e2f0]">Adresse email</label><input id="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="vous@exemple.com" required className="h-12 w-full rounded-xl border border-white/10 bg-[#0b1930] px-4 text-sm text-white outline-none transition-colors placeholder:text-[#687b98] focus:border-[#5579ad] focus:ring-2 focus:ring-[#5579ad]/20" /></div>
                <div className="space-y-2"><div className="flex items-center justify-between"><label htmlFor="password" className="text-sm font-medium text-[#d9e2f0]">Mot de passe</label>{isRegister && <span className="text-xs text-[#8194b0]">12 caractères minimum</span>}</div><input id="password" type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••" required minLength={isRegister ? 12 : undefined} className="h-12 w-full rounded-xl border border-white/10 bg-[#0b1930] px-4 text-sm tracking-widest text-white outline-none transition-colors placeholder:text-[#687b98] focus:border-[#5579ad] focus:ring-2 focus:ring-[#5579ad]/20" /></div>
                {isRegister && <div className="space-y-2"><label htmlFor="password-confirmation" className="text-sm font-medium text-[#d9e2f0]">Confirmer le mot de passe</label><input id="password-confirmation" type="password" autoComplete="new-password" value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} placeholder="••••••••" required minLength={12} className="h-12 w-full rounded-xl border border-white/10 bg-[#0b1930] px-4 text-sm tracking-widest text-white outline-none transition-colors placeholder:text-[#687b98] focus:border-[#5579ad] focus:ring-2 focus:ring-[#5579ad]/20" /></div>}
                <button key={isRegister ? 'register-submit' : 'login-submit'} type="submit" disabled={loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#e8b94f] px-4 text-sm font-bold text-[#071326] transition-colors hover:bg-[#f2ca69] disabled:cursor-not-allowed disabled:opacity-50">{isRegister ? <><UserPlus className="h-4 w-4" /> Créer mon compte</> : <><LogIn className="h-4 w-4" /> Se connecter</>}</button>
              </form>

              {googleClientId && <><div className="my-6 flex items-center gap-3 text-xs text-[#7186a4]"><span className="h-px flex-1 bg-white/10" /><span>ou continuer avec</span><span className="h-px flex-1 bg-white/10" /></div><div className="flex justify-center rounded-xl bg-white p-1"><GoogleOAuthProvider clientId={googleClientId}><GoogleLogin onSuccess={handleGoogleSuccess} onError={() => toast({ title: 'Connexion Google impossible', description: 'Veuillez réessayer.', variant: 'destructive' })} theme="outline" size="large" width="360" text={isRegister ? 'signup_with' : 'signin_with'} /></GoogleOAuthProvider></div></>}

              <div className="mt-7 space-y-4 border-t border-white/10 pt-6"><div className="flex items-start gap-3 text-xs leading-5 text-[#91a3bf]"><LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-[#e8b94f]" /><span>Le compte est activé après vérification du recensement et approbation du président.</span></div><a href="/census" className="flex items-center justify-center gap-2 text-sm font-semibold text-[#dce7f5] transition-colors hover:text-[#e8b94f]">Pas encore recensé ? Commencer le recensement <ArrowRight className="h-4 w-4" /></a></div>
            </div>
          </div>
          <p className="mt-5 text-center text-xs text-[#7488a4]">Les comptes présidentiels sont désignés par l’administrateur à partir du recensement.</p>
        </motion.section>
      </div>
    </main>
  );
};

export default LoginPage;
