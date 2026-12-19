import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { ArrowLeft, CheckCircle2, KeyRound, Loader2, MailCheck } from 'lucide-react';
import { confirmPasswordReset, requestPasswordReset } from '@/api/api';

const inputClass = 'h-12 w-full rounded-xl border border-white/10 bg-[#0b1930] px-4 text-sm text-white outline-none transition-colors placeholder:text-[#687b98] focus:border-[#5579ad] focus:ring-2 focus:ring-[#5579ad]/20';
const buttonClass = 'flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#e8b94f] px-4 text-sm font-bold text-[#071326] transition-colors hover:bg-[#f2ca69] disabled:cursor-not-allowed disabled:opacity-50';

const errorText = (error: unknown) => {
  if (isAxiosError(error)) {
    if (error.response?.status === 429) return 'Trop de demandes. Réessayez dans une heure.';
    if (!error.response) return 'Le serveur ne répond pas. Vérifiez votre connexion et réessayez.';
    return error.response.data?.error || 'Une erreur est survenue. Veuillez réessayer.';
  }
  return 'Une erreur est survenue. Veuillez réessayer.';
};

/** The dark card of the login page, shared by both password pages. */
const AuthCard = ({ icon: Icon, title, text, children }: { icon: typeof KeyRound; title: string; text: string; children: React.ReactNode }) => (
  <main className="flex min-h-screen items-center justify-center bg-[#071326] px-4 py-12 text-white">
    <div className="w-full max-w-[480px] overflow-hidden rounded-2xl border border-white/10 bg-[#10213d] shadow-2xl shadow-black/30">
      <div className="h-1 bg-gradient-to-r from-[#496fae] via-[#e8b94f] to-[#d55c4f]" />
      <div className="p-6 sm:p-8">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#193762] text-[#e8b94f]"><Icon className="h-6 w-6" /></div>
        <h1 className="font-heading text-2xl font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-[#aebbd0]">{text}</p>
        <div className="mt-7">{children}</div>
        <Link to="/login" className="mt-7 flex items-center justify-center gap-2 border-t border-white/10 pt-6 text-sm font-semibold text-[#dce7f5] transition-colors hover:text-[#e8b94f]"><ArrowLeft className="h-4 w-4" /> Retour à la connexion</Link>
      </div>
    </div>
  </main>
);

const Problem = ({ text }: { text: string }) => text ? <p role="alert" className="rounded-xl border border-[#d55c4f]/40 bg-[#d55c4f]/10 px-4 py-3 text-sm text-[#ffb4aa]">{text}</p> : null;

/** Step 1: the member gives the email of the account and receives a link. */
export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState('');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true); setProblem('');
    try { await requestPasswordReset(email.trim()); setSent(true); }
    catch (error) { setProblem(errorText(error)); }
    finally { setBusy(false); }
  };

  if (sent) {
    return (
      <AuthCard icon={MailCheck} title="Regardez vos emails" text={`Si un compte existe avec l’adresse ${email.trim()}, vous allez recevoir un email avec un lien pour choisir un nouveau mot de passe. Pensez à regarder dans les spams.`}>
        <button type="button" onClick={() => setSent(false)} className="w-full text-sm font-semibold text-[#aebbd0] hover:text-white">Je n’ai rien reçu, recommencer</button>
      </AuthCard>
    );
  }
  return (
    <AuthCard icon={KeyRound} title="Mot de passe oublié" text="Indiquez l’adresse email de votre compte. Nous vous enverrons un lien pour choisir un nouveau mot de passe.">
      <form onSubmit={submit} className="space-y-4">
        <Problem text={problem} />
        <div className="space-y-2"><label htmlFor="email" className="text-sm font-medium text-[#d9e2f0]">Adresse email</label><input id="email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="vous@exemple.com" className={inputClass} /></div>
        <button type="submit" disabled={busy} className={buttonClass}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Recevoir le lien'}</button>
      </form>
    </AuthCard>
  );
};

/** Step 2: from the link of the email, the member chooses the new password. */
export const ResetPasswordPage = () => {
  const { uid = '', token = '' } = useParams();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [problem, setProblem] = useState('');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (password !== confirmation) { setProblem('Les deux mots de passe ne sont pas identiques.'); return; }
    setBusy(true); setProblem('');
    try { await confirmPasswordReset(uid, token, password); setDone(true); }
    catch (error) { setProblem(errorText(error)); }
    finally { setBusy(false); }
  };

  if (done) {
    return (
      <AuthCard icon={CheckCircle2} title="Mot de passe changé" text="Votre nouveau mot de passe est enregistré. Vous pouvez maintenant vous connecter avec.">
        <Link to="/login" className={buttonClass}>Se connecter</Link>
      </AuthCard>
    );
  }
  return (
    <AuthCard icon={KeyRound} title="Choisir un nouveau mot de passe" text="12 caractères minimum. Évitez un mot de passe trop simple ou déjà utilisé ailleurs.">
      <form onSubmit={submit} className="space-y-4">
        <Problem text={problem} />
        {problem.includes('plus valable') && <Link to="/mot-de-passe-oublie" className="block text-center text-sm font-semibold text-[#e8b94f] hover:underline">Demander un nouveau lien</Link>}
        <div className="space-y-2"><label htmlFor="password" className="text-sm font-medium text-[#d9e2f0]">Nouveau mot de passe</label><input id="password" type="password" autoComplete="new-password" required minLength={12} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••" className={`${inputClass} tracking-widest`} /></div>
        <div className="space-y-2"><label htmlFor="password-confirmation" className="text-sm font-medium text-[#d9e2f0]">Confirmer le mot de passe</label><input id="password-confirmation" type="password" autoComplete="new-password" required minLength={12} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} placeholder="••••••••" className={`${inputClass} tracking-widest`} /></div>
        <button type="submit" disabled={busy} className={buttonClass}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Enregistrer le mot de passe'}</button>
      </form>
    </AuthCard>
  );
};
