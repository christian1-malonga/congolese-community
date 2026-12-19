import { useEffect, useState, type ReactNode } from 'react';
import { isAxiosError } from 'axios';
import { ArrowDown, ArrowUp, ExternalLink, ImagePlus, Plus, Save, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Panel, PanelTitle } from '@/components/portal/PortalUI';
import { ListSkeleton, LoadFailed } from '@/components/presidency/ManagerKit';
import { getAboutContent, getMediaUrl, updateAboutContent, type AboutContent } from '@/api/api';

type Texts = Omit<AboutContent, 'hero_image' | 'advisor_photo' | 'updated_at'>;
type Picture = { file: File | null; remove: boolean };

const TextField = ({ id, label, value, onChange, long, max, hint }: {
  id: string; label: string; value: string; onChange: (value: string) => void; long?: boolean; max?: number; hint?: string;
}) => (
  <div className="min-w-0 space-y-2">
    <Label htmlFor={id}>{label}</Label>
    {long
      ? <Textarea id={id} value={value} rows={3} onChange={(event) => onChange(event.target.value)} />
      : <Input id={id} value={value} maxLength={max ?? 200} onChange={(event) => onChange(event.target.value)} />}
    {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
  </div>
);

const Section = ({ title, description, children }: { title: string; description?: string; children: ReactNode }) => (
  <Panel>
    <PanelTitle title={title} description={description} />
    <div className="grid min-w-0 gap-4 px-5 pb-6 md:px-6">{children}</div>
  </Panel>
);

/** A photo choice with its preview, and a way to go back to no photo. */
const PictureChoice = ({ id, label, current, picture, onChange, hint }: {
  id: string; label: string; current: string | null; picture: Picture; onChange: (picture: Picture) => void; hint: string;
}) => {
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => {
    if (!picture.file) { setPreview(null); return undefined; }
    const url = URL.createObjectURL(picture.file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [picture.file]);
  const shown = preview ?? (picture.remove || !current ? null : getMediaUrl(current));
  return (
    <div className="min-w-0 space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex min-w-0 flex-wrap items-center gap-4">
        <span className="flex h-24 w-32 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground">
          {shown ? <img src={shown} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-6 w-6" />}
        </span>
        <div className="min-w-0 flex-1 space-y-2">
          <Input id={id} type="file" accept="image/jpeg,image/png,image/webp" className="min-w-0 cursor-pointer" onChange={(event) => onChange({ file: event.target.files?.[0] || null, remove: false })} />
          {(current && !picture.remove) && (
            <Button type="button" variant="outline" size="sm" onClick={() => onChange({ file: null, remove: true })}>
              <Trash2 className="mr-2 h-4 w-4" />Retirer la photo
            </Button>
          )}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );
};

/** Buttons to move or remove one item of a list. */
const ItemTools = ({ index, count, onMove, onRemove }: { index: number; count: number; onMove: (to: number) => void; onRemove: () => void }) => (
  <div className="flex shrink-0 gap-1">
    <Button type="button" variant="ghost" size="icon" aria-label="Monter" disabled={index === 0} onClick={() => onMove(index - 1)}><ArrowUp className="h-4 w-4" /></Button>
    <Button type="button" variant="ghost" size="icon" aria-label="Descendre" disabled={index === count - 1} onClick={() => onMove(index + 1)}><ArrowDown className="h-4 w-4" /></Button>
    <Button type="button" variant="ghost" size="icon" aria-label="Supprimer" className="text-destructive" onClick={onRemove}><Trash2 className="h-4 w-4" /></Button>
  </div>
);

const moved = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

/** The president's editor for every text and photo of the About page. */
export const AboutManager = () => {
  const { toast } = useToast();
  const [content, setContent] = useState<AboutContent | null>(null);
  const [texts, setTexts] = useState<Texts | null>(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [hero, setHero] = useState<Picture>({ file: null, remove: false });
  const [advisor, setAdvisor] = useState<Picture>({ file: null, remove: false });

  const load = () => {
    setFailed(false);
    getAboutContent()
      .then((data) => {
        const { hero_image: _hero, advisor_photo: _photo, updated_at: _updated, ...rest } = data;
        setContent(data);
        setTexts(rest);
        setHero({ file: null, remove: false });
        setAdvisor({ file: null, remove: false });
      })
      .catch(() => setFailed(true));
  };
  useEffect(load, []);

  if (failed) return <LoadFailed onRetry={load} />;
  if (!texts || !content) return <ListSkeleton />;

  const set = (patch: Partial<Texts>) => setTexts({ ...texts, ...patch });

  const save = async () => {
    setSaving(true);
    try {
      const cleaned: Texts = {
        ...texts,
        mission_points: texts.mission_points.map((point) => point.trim()).filter(Boolean),
        activities: texts.activities.filter((item) => item.title.trim() || item.text.trim()),
        values: texts.values.filter((item) => item.title.trim() || item.text.trim()),
        history: texts.history.filter((item) => item.year.trim() || item.title.trim() || item.text.trim()),
      };
      await updateAboutContent(cleaned, {
        hero_image: hero.file, remove_hero_image: hero.remove,
        advisor_photo: advisor.file, remove_advisor_photo: advisor.remove,
      });
      toast({ title: 'Page À propos enregistrée', description: 'Les visiteurs voient déjà la nouvelle version.' });
      load();
    } catch (error) {
      const data = isAxiosError(error) ? error.response?.data : null;
      const description = data && typeof data === 'object'
        ? Object.values(data as Record<string, unknown>).map((value) => (Array.isArray(value) ? value.join(' ') : String(value))).join(' ')
        : 'Vérifiez votre connexion puis réessayez.';
      toast({ title: 'Enregistrement impossible', description, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(event) => { event.preventDefault(); save(); }} className="grid min-w-0 gap-6 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-congo-blue/20 bg-congo-blue/5 px-5 py-4 text-sm">
        <p className="min-w-0">Modifiez les textes puis cliquez sur <strong>Enregistrer</strong>. Les changements sont visibles tout de suite sur le site.</p>
        <Button asChild variant="outline" size="sm"><Link to="/about" target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Voir la page</Link></Button>
      </div>

      <Section title="En-tête" description="Le grand titre et la photo de groupe en haut de la page.">
        <TextField id="about-title" label="Titre" value={texts.title} onChange={(title) => set({ title })} />
        <TextField id="about-intro" label="Présentation" long value={texts.intro} onChange={(intro) => set({ intro })} />
        <PictureChoice id="about-hero" label="Photo de groupe" current={content.hero_image} picture={hero} onChange={setHero}
          hint="Choisissez une photo large où tout le monde est visible. Sans photo, la photo de groupe actuelle reste affichée." />
      </Section>

      <Section title="Notre mission">
        <TextField id="about-mission-title" label="Titre" value={texts.mission_title} onChange={(mission_title) => set({ mission_title })} />
        <TextField id="about-mission-text" label="Texte" long value={texts.mission_text} onChange={(mission_text) => set({ mission_text })} />
        <div className="space-y-3">
          <Label>Engagements</Label>
          {texts.mission_points.map((point, index) => (
            <div key={index} className="flex min-w-0 items-start gap-2">
              <Input aria-label={`Engagement ${index + 1}`} value={point} maxLength={600} onChange={(event) => set({ mission_points: texts.mission_points.map((item, at) => (at === index ? event.target.value : item)) })} />
              <ItemTools index={index} count={texts.mission_points.length}
                onMove={(to) => set({ mission_points: moved(texts.mission_points, index, to) })}
                onRemove={() => set({ mission_points: texts.mission_points.filter((_, at) => at !== index) })} />
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => set({ mission_points: [...texts.mission_points, ''] })}><Plus className="mr-2 h-4 w-4" />Ajouter un engagement</Button>
        </div>
        <TextField id="about-quote" label="Citation (carte bleue)" max={300} value={texts.mission_quote} onChange={(mission_quote) => set({ mission_quote })} />
      </Section>

      <Section title="Ce que nous faisons" description="Chaque carte peut mener vers une page du site, par exemple /services ou /events.">
        {texts.activities.map((item, index) => (
          <div key={index} className="grid min-w-0 gap-3 rounded-xl border border-border p-4 sm:grid-cols-[1fr_12rem_auto]">
            <Input aria-label="Titre de l’activité" placeholder="Titre" value={item.title} maxLength={200} onChange={(event) => set({ activities: texts.activities.map((row, at) => (at === index ? { ...row, title: event.target.value } : row)) })} />
            <Input aria-label="Lien de l’activité" placeholder="/services" value={item.link} maxLength={200} onChange={(event) => set({ activities: texts.activities.map((row, at) => (at === index ? { ...row, link: event.target.value } : row)) })} />
            <ItemTools index={index} count={texts.activities.length}
              onMove={(to) => set({ activities: moved(texts.activities, index, to) })}
              onRemove={() => set({ activities: texts.activities.filter((_, at) => at !== index) })} />
            <Textarea aria-label="Texte de l’activité" placeholder="Texte" rows={2} className="sm:col-span-3" value={item.text} onChange={(event) => set({ activities: texts.activities.map((row, at) => (at === index ? { ...row, text: event.target.value } : row)) })} />
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => set({ activities: [...texts.activities, { title: '', text: '', link: '' }] })}><Plus className="mr-2 h-4 w-4" />Ajouter une activité</Button>
      </Section>

      <Section title="Nos valeurs">
        {texts.values.map((item, index) => (
          <div key={index} className="grid min-w-0 gap-3 rounded-xl border border-border p-4 sm:grid-cols-[1fr_auto]">
            <Input aria-label="Nom de la valeur" placeholder="Valeur" value={item.title} maxLength={200} onChange={(event) => set({ values: texts.values.map((row, at) => (at === index ? { ...row, title: event.target.value } : row)) })} />
            <ItemTools index={index} count={texts.values.length}
              onMove={(to) => set({ values: moved(texts.values, index, to) })}
              onRemove={() => set({ values: texts.values.filter((_, at) => at !== index) })} />
            <Textarea aria-label="Texte de la valeur" placeholder="Texte" rows={2} className="sm:col-span-2" value={item.text} onChange={(event) => set({ values: texts.values.map((row, at) => (at === index ? { ...row, text: event.target.value } : row)) })} />
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" className="w-fit" disabled={texts.values.length >= 8} onClick={() => set({ values: [...texts.values, { title: '', text: '' }] })}><Plus className="mr-2 h-4 w-4" />Ajouter une valeur</Button>
      </Section>

      <Section title="Ceux qui nous guident" description="Le nom et la photo du président viennent du comité en cours. Le conseiller n’est pas un membre du comité.">
        <TextField id="about-president-quote" label="Mot du président" long value={texts.president_quote} onChange={(president_quote) => set({ president_quote })} />
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          <TextField id="about-advisor-name" label="Nom du conseiller" value={texts.advisor_name} onChange={(advisor_name) => set({ advisor_name })} hint="Laissez vide pour ne pas afficher de conseiller." />
          <TextField id="about-advisor-role" label="Son rôle" value={texts.advisor_role} onChange={(advisor_role) => set({ advisor_role })} />
        </div>
        <TextField id="about-advisor-text" label="Présentation du conseiller" long value={texts.advisor_text} onChange={(advisor_text) => set({ advisor_text })} />
        <PictureChoice id="about-advisor-photo" label="Photo du conseiller" current={content.advisor_photo} picture={advisor} onChange={setAdvisor}
          hint="Un portrait. Sans photo, ses initiales sont affichées." />
      </Section>

      <Section title="Notre histoire">
        {texts.history.map((item, index) => (
          <div key={index} className="grid min-w-0 gap-3 rounded-xl border border-border p-4 sm:grid-cols-[9rem_1fr_auto]">
            <Input aria-label="Année" placeholder="Année" value={item.year} maxLength={40} onChange={(event) => set({ history: texts.history.map((row, at) => (at === index ? { ...row, year: event.target.value } : row)) })} />
            <Input aria-label="Titre de l’étape" placeholder="Titre" value={item.title} maxLength={200} onChange={(event) => set({ history: texts.history.map((row, at) => (at === index ? { ...row, title: event.target.value } : row)) })} />
            <ItemTools index={index} count={texts.history.length}
              onMove={(to) => set({ history: moved(texts.history, index, to) })}
              onRemove={() => set({ history: texts.history.filter((_, at) => at !== index) })} />
            <Textarea aria-label="Texte de l’étape" placeholder="Texte" rows={2} className="sm:col-span-3" value={item.text} onChange={(event) => set({ history: texts.history.map((row, at) => (at === index ? { ...row, text: event.target.value } : row)) })} />
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => set({ history: [...texts.history, { year: '', title: '', text: '' }] })}><Plus className="mr-2 h-4 w-4" />Ajouter une étape</Button>
      </Section>

      <Section title="Fin de page">
        <TextField id="about-cta-title" label="Titre" value={texts.cta_title} onChange={(cta_title) => set({ cta_title })} />
        <TextField id="about-cta-text" label="Texte" long value={texts.cta_text} onChange={(cta_text) => set({ cta_text })} />
      </Section>

      <div className="sticky bottom-4 z-10 flex justify-end">
        <Button type="submit" variant="hero" size="lg" disabled={saving} className="shadow-xl">
          <Save className="mr-2 h-5 w-5" />{saving ? 'Enregistrement…' : 'Enregistrer'}
        </Button>
      </div>
    </form>
  );
};
