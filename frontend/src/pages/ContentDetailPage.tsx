import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { HiArrowLeft, HiCalendar, HiClock, HiLocationMarker, HiShare, HiClipboardCopy } from "react-icons/hi";
import { useTranslation } from "react-i18next";
import { isAxiosError } from "axios";
import { getEventById, getEventRegistration, getMediaUrl, getNewsArticleById, registerForEvent, unregisterFromEvent, type Event, type EventRegistrationState, type NewsArticle } from "@/api/api";

export type ContentDetailKind = "news" | "event";
type Props = { kind: ContentDetailKind };
type Content = Event | NewsArticle;

const formatDate = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(date);
};

const getRequestError = (error: unknown) =>
  isAxiosError<{ detail?: string; email?: string[] }>(error) ? error.response?.data : undefined;

export default function ContentDetailPage({ kind }: Props) {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const [content, setContent] = useState<Content | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [registration, setRegistration] = useState<EventRegistrationState | null>(null);
  const [registrationOpen, setRegistrationOpen] = useState(false);
  const [registrationForm, setRegistrationForm] = useState({ name: "", email: "", phone: "" });
  const [registrationMessage, setRegistrationMessage] = useState("");
  const [registrationLoading, setRegistrationLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const numericId = Number(id);
    if (!Number.isFinite(numericId)) { setError(true); setLoading(false); return () => { active = false; }; }
    (kind === "news" ? getNewsArticleById(numericId) : getEventById(numericId))
      .then(result => { if (active) setContent(result); })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, kind]);

  useEffect(() => {
    if (kind !== "event" || !id || !Number.isFinite(Number(id))) return;
    getEventRegistration(Number(id)).then(setRegistration).catch(() => setRegistration(null));
  }, [id, kind]);

  const shareUrl = typeof window !== "undefined" ? window.location.href : "";
  const shareText = content?.title ? `${content.title} — Communauté congolaise de NEU` : "Communauté congolaise de NEU";

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setRegistrationMessage("Lien copié dans le presse-papiers.");
    } catch {
      setRegistrationMessage("Impossible de copier le lien automatiquement.");
    }
  };

  const submitRegistration = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id) return;
    setRegistrationLoading(true);
    setRegistrationMessage("");
    try {
      const result = await registerForEvent(Number(id), registrationForm);
      setRegistration(result);
      setRegistrationOpen(false);
      setRegistrationMessage(result.detail || "Votre inscription est enregistrée. Merci !");
    } catch (requestError: unknown) {
      const data = getRequestError(requestError);
      const detail = data?.detail || data?.email?.[0] || "L'inscription n'a pas pu être enregistrée.";
      setRegistrationMessage(detail);
    } finally {
      setRegistrationLoading(false);
    }
  };

  const cancelRegistration = async () => {
    if (!id) return;
    setRegistrationLoading(true);
    try {
      const result = await unregisterFromEvent(Number(id));
      setRegistration(result);
      setRegistrationMessage("Votre inscription a été annulée.");
    } catch (requestError: unknown) {
      setRegistrationMessage(getRequestError(requestError)?.detail || "Connectez-vous pour annuler votre inscription.");
    } finally {
      setRegistrationLoading(false);
    }
  };

  if (loading) return <main className="min-h-screen bg-[#f7f9fc]"><div className="mx-auto max-w-7xl px-5 py-32 text-center text-[#5d6573]">Chargement…</div></main>;

  const article = kind === "news" && content ? content as NewsArticle : null;
  const event = kind === "event" && content ? content as Event : null;
  const title = content?.title?.trim() || "";
  const description = kind === "news"
    ? "Stay informed about the life and progress of our community."
    : "Discover the meetings and activities that bring our community together.";
  const body = article?.content || event?.description || "";
  const source = content && (content.image_url || content.image);
  const image = source ? getMediaUrl(source) : null;
  const backPath = kind === "news" ? "/news" : "/events";
  const backText = kind === "news" ? "Retour aux actualités" : "Retour aux événements";

  if (error || !content || !title) return <main className="min-h-screen bg-[#f7f9fc]"><section className="bg-[#1b2d50] px-5 py-24 text-center text-white"><div className="mx-auto mb-7 flex h-1 w-24 overflow-hidden rounded-full"><span className="w-1/3 bg-[#5374bd]" /><span className="w-1/3 bg-[#f2c51d]" /><span className="w-1/3 bg-[#e5262e]" /></div><h1 className="font-heading text-5xl font-bold">{t("content_detail.not_found", "Contenu introuvable")}</h1></section></main>;

  return (
    <main className="min-h-screen bg-[#f7f9fc] text-[#182338]">
      <section className="bg-[#1b2d50] text-white">
        <div className="mx-auto max-w-5xl px-5 py-20 text-center sm:px-8 lg:py-28">
          <div className="mx-auto mb-7 flex h-1 w-24 overflow-hidden rounded-full"><span className="w-1/3 bg-[#5374bd]" /><span className="w-1/3 bg-[#f2c51d]" /><span className="w-1/3 bg-[#e5262e]" /></div>
          <p className="mb-5 text-xs font-bold uppercase tracking-[0.25em] text-white/65">{kind === "news" ? "Actualité" : "Événement"}</p>
          <h1 className="font-heading text-4xl font-bold uppercase leading-tight tracking-tight md:text-6xl">{title}</h1>
          {description && <p className="mx-auto mt-7 max-w-3xl text-lg italic leading-8 text-white/80 md:text-xl">{description}</p>}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:px-10 lg:py-20">
        <Link to={backPath} className="mb-10 inline-flex items-center gap-2 text-sm font-semibold text-[#315ca8] hover:underline"><HiArrowLeft />{backText}</Link>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_290px] lg:items-start">
          <article className="overflow-hidden rounded-[1.75rem] border border-[#e1ded6] bg-white shadow-sm">
            {image && <img src={image} alt={title} className="block h-auto max-h-[32rem] w-full object-contain" />}
            <div className="prose prose-slate max-w-none p-7 md:p-12">{body ? <ReactMarkdown>{body}</ReactMarkdown> : <p>{t("content_detail.no_description", "Aucune description détaillée n’est disponible pour le moment.")}</p>}</div>
          </article>
          <aside className="rounded-[1.75rem] border border-[#e1ded6] bg-white p-7 shadow-sm">
            <h2 className="mb-6 font-heading text-xl font-bold">{t("content_detail.information", "Informations")}</h2>
            <div className="space-y-5 text-sm">
              <p className="flex gap-3"><HiCalendar className="mt-0.5 shrink-0 text-xl text-[#315ca8]" /><span><strong className="block text-xs uppercase tracking-wider text-[#5d6573]">Date</strong>{formatDate(content.date || content.created_at)}</span></p>
              {event?.time && <p className="flex gap-3"><HiClock className="mt-0.5 shrink-0 text-xl text-[#315ca8]" /><span><strong className="block text-xs uppercase tracking-wider text-[#5d6573]">Heure</strong>{event.time}</span></p>}
              {event?.location && <p className="flex gap-3"><HiLocationMarker className="mt-0.5 shrink-0 text-xl text-[#315ca8]" /><span><strong className="block text-xs uppercase tracking-wider text-[#5d6573]">Lieu</strong>{event.location}</span></p>}
            </div>
            <div className="mt-8 border-t border-[#ece9e3] pt-6">
              <h3 className="mb-3 font-heading text-lg font-bold">Partager</h3>
              <div className="flex flex-wrap gap-2">
                <a href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#25d366] px-3 py-2 text-xs font-bold text-white">WhatsApp</a>
                <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#1877f2] px-3 py-2 text-xs font-bold text-white"><HiShare />Facebook</a>
                <button type="button" onClick={copyLink} className="inline-flex items-center gap-2 rounded-full bg-[#eef3fb] px-3 py-2 text-xs font-bold text-[#315ca8]"><HiClipboardCopy />Copier le lien</button>
              </div>
            </div>
            {event && (
              <div className="mt-8 border-t border-[#ece9e3] pt-6">
                <h3 className="font-heading text-lg font-bold">Je participe</h3>
                <p className="mt-2 text-sm text-[#5d6573]">{registration?.registrations_count ?? event.registrations_count} inscrit{(registration?.registrations_count ?? event.registrations_count) > 1 ? "s" : ""}{event.capacity ? ` sur ${event.capacity}` : ""}.</p>
                {registration?.is_full && !registration.registered ? (
                  <p className="mt-3 rounded-xl bg-[#fff4d6] p-3 text-sm font-semibold text-[#795d00]">Cet événement est complet.</p>
                ) : registration?.registered ? (
                  <div className="mt-3 space-y-3">
                    <p className="rounded-xl bg-[#e8f7ee] p-3 text-sm font-semibold text-[#176b3a]">Vous êtes inscrit(e) à cet événement.</p>
                    <button type="button" onClick={cancelRegistration} disabled={registrationLoading} className="text-sm font-semibold text-[#b4232d] underline disabled:opacity-50">Annuler mon inscription</button>
                  </div>
                ) : (
                  <>
                    <button type="button" onClick={() => setRegistrationOpen(value => !value)} className="mt-4 w-full rounded-xl bg-[#315ca8] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#264b8c]">{registrationOpen ? "Fermer" : "S'inscrire à l'événement"}</button>
                    {registrationOpen && <form onSubmit={submitRegistration} className="mt-4 space-y-3">
                      <input required value={registrationForm.name} onChange={e => setRegistrationForm({ ...registrationForm, name: e.target.value })} placeholder="Nom complet" className="w-full rounded-lg border border-[#d9dfe8] px-3 py-2 text-sm outline-none focus:border-[#315ca8]" />
                      <input required type="email" value={registrationForm.email} onChange={e => setRegistrationForm({ ...registrationForm, email: e.target.value })} placeholder="Adresse e-mail" className="w-full rounded-lg border border-[#d9dfe8] px-3 py-2 text-sm outline-none focus:border-[#315ca8]" />
                      <input value={registrationForm.phone} onChange={e => setRegistrationForm({ ...registrationForm, phone: e.target.value })} placeholder="Téléphone (facultatif)" className="w-full rounded-lg border border-[#d9dfe8] px-3 py-2 text-sm outline-none focus:border-[#315ca8]" />
                      <button type="submit" disabled={registrationLoading} className="w-full rounded-lg bg-[#e5262e] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{registrationLoading ? "Enregistrement…" : "Confirmer ma participation"}</button>
                    </form>}
                  </>
                )}
              </div>
            )}
            {registrationMessage && <p className="mt-4 text-xs font-semibold text-[#315ca8]">{registrationMessage}</p>}
          </aside>
        </div>
      </section>
    </main>
  );
}
