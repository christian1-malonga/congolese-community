import { useState } from 'react';
import { Edit2, ExternalLink, Phone, Plus, ShoppingBag, Store, Trash2, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { EmptyPanel, Panel, PanelTitle } from '@/components/portal/PortalUI';
import { deleteArticle, deleteBrand, getBrands, getMediaUrl, saveArticle, saveBrand, type ArticleDraft, type BrandDraft } from '@/api/api';
import type { Article, Brand } from '@/types';
import { Field, FormDialog, ListSkeleton, LoadFailed, PictureField, RemovalDialog, type Removal } from './ManagerKit';
import { useManagedList } from './useManagedList';
import { BRAND_CATEGORIES } from '@/components/marketplace/shared';
import type { BrandCategory } from '@/types';
import { CurrencySelect } from '@/components/ui/CurrencySelect';
import { formatMoney, type Currency } from '@/lib/currency';

const CATEGORY_LABELS: Record<BrandCategory, string> = { food: 'Cuisine et traiteur', fashion: 'Mode et accessoires', beauty: 'Beauté et coiffure', services: 'Services', tech: 'Technologie', events: 'Événements et photo', other: 'Autre' };

const emptyBrand: BrandDraft = { name: '', category: 'other', short_tagline: '', full_description: '', owner_name: '', owner_position: '', whatsapp_number: '', instagram_link: '', tiktok_link: '' };

const brandDraft = (brand: Brand): BrandDraft => ({
  name: brand.name, category: brand.category ?? 'other', short_tagline: brand.short_tagline, full_description: brand.full_description, owner_name: brand.owner_name,
  owner_position: brand.owner_position, whatsapp_number: brand.whatsapp_number, instagram_link: brand.instagram_link ?? '', tiktok_link: brand.tiktok_link ?? '',
});

const picture = (item: { image_url?: string; image: string }) => getMediaUrl(item.image_url || item.image);

/** The businesses of the community, each with the articles it sells. */
export const BusinessManager = () => {
  const { items, failed, saving, perform, refresh } = useManagedList(getBrands);
  const [brandForm, setBrandForm] = useState<{ brand: Brand | null; draft: BrandDraft } | null>(null);
  const [articleForm, setArticleForm] = useState<{ brand: Brand; article: Article | null; draft: ArticleDraft } | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [removal, setRemoval] = useState<Removal | null>(null);

  const openBrand = (brand: Brand | null) => {
    setPhoto(null);
    setBrandForm({ brand, draft: brand ? brandDraft(brand) : emptyBrand });
  };
  const openArticle = (brand: Brand, article: Article | null) => {
    setPhoto(null);
    setArticleForm({ brand, article, draft: { brand: brand.id, name: article?.name ?? '', price: article?.price ?? '', currency: article?.currency ?? 'TRY', short_description: article?.short_description ?? '' } });
  };
  const changeBrand = (values: Partial<BrandDraft>) => setBrandForm((current) => current && { ...current, draft: { ...current.draft, ...values } });
  const changeArticle = (values: Partial<ArticleDraft>) => setArticleForm((current) => current && { ...current, draft: { ...current.draft, ...values } });

  const submitBrand = async () => {
    if (!brandForm) return;
    const { brand, draft } = brandForm;
    if (await perform(() => saveBrand(brand?.id ?? null, draft, photo), brand ? 'Business modifié' : 'Business ajouté', `« ${draft.name} » est visible sur le site.`)) setBrandForm(null);
  };
  const submitArticle = async () => {
    if (!articleForm) return;
    const { brand, article, draft } = articleForm;
    if (await perform(() => saveArticle(article?.id ?? null, draft, photo), article ? 'Article modifié' : 'Article ajouté', `« ${draft.name} » figure chez ${brand.name}.`)) setArticleForm(null);
  };

  return (
    <div className="space-y-6">
      <Panel>
        <PanelTitle title="Business" description="Les marques de la communauté et les articles qu’elles vendent." action={<Button variant="hero" onClick={() => openBrand(null)}><Plus className="h-4 w-4" /> Ajouter un business</Button>} />
      </Panel>

      {items === null ? (failed ? <LoadFailed onRetry={refresh} /> : <ListSkeleton />) : items.length === 0 ? (
        <EmptyPanel icon={Store} title="Aucun business" description="Ajoutez la première marque : elle apparaîtra dans la page Marketplace." />
      ) : items.map((brand) => (
        <Panel key={brand.id} className="min-w-0 overflow-hidden">
          <div className="flex flex-col md:flex-row">
            <div className="relative aspect-[16/10] shrink-0 bg-hero md:aspect-auto md:w-60">
              <img src={picture(brand)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            </div>
            <div className="min-w-0 flex-1 p-5 md:p-6">
              <h3 className="break-words text-xl">{brand.name}</h3>
              {brand.short_tagline && <p className="mt-1 break-words text-sm leading-relaxed text-muted-foreground">{brand.short_tagline}</p>}
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
                {brand.owner_name && <span className="flex min-w-0 items-center gap-2"><User className="h-4 w-4 shrink-0 text-congo-blue" /><span className="min-w-0 break-words">{[brand.owner_name, brand.owner_position].filter(Boolean).join(', ')}</span></span>}
                {brand.whatsapp_number && <span className="flex items-center gap-2"><Phone className="h-4 w-4 shrink-0 text-congo-blue" />{brand.whatsapp_number}</span>}
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => openBrand(brand)}><Edit2 className="h-3.5 w-3.5" /> Modifier</Button>
                <Button asChild variant="outline" size="sm"><a href={`/marketplace/${brand.id}`} target="_blank" rel="noreferrer"><ExternalLink className="h-3.5 w-3.5" /> Voir la page</a></Button>
                <Button variant="ghost" size="sm" className="text-congo-red hover:text-congo-red" onClick={() => setRemoval({
                  title: `Supprimer « ${brand.name} » ?`,
                  description: brand.articles?.length ? `La suppression est définitive et efface aussi ${brand.articles.length > 1 ? `ses ${brand.articles.length} articles` : 'son article'}.` : 'La suppression est définitive.',
                  run: () => perform(() => deleteBrand(brand.id), 'Business supprimé', brand.name),
                })}><Trash2 className="h-3.5 w-3.5" /> Supprimer</Button>
              </div>
            </div>
          </div>

          <div className="border-t border-border p-5 md:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="text-base">Articles ({brand.articles?.length ?? 0})</h4>
              <Button variant="secondary" size="sm" onClick={() => openArticle(brand, null)}><Plus className="h-3.5 w-3.5" /> Ajouter un article</Button>
            </div>
            {brand.articles?.length ? (
              <ul className="mt-4 grid gap-3 xl:grid-cols-2">
                {brand.articles.map((article) => (
                  <li key={article.id} className="flex min-w-0 items-center gap-3 rounded-lg border border-border p-3">
                    <img src={picture(article)} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-md object-cover" />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 break-words text-sm font-semibold">{article.name}</span>
                      <span className="mt-0.5 block break-words text-sm text-congo-blue">{formatMoney(article.price, article.currency)}</span>
                    </span>
                    <Button variant="ghost" size="icon" className="shrink-0" aria-label={`Modifier ${article.name}`} onClick={() => openArticle(brand, article)}><Edit2 className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="shrink-0 text-congo-red hover:text-congo-red" aria-label={`Supprimer ${article.name}`} onClick={() => setRemoval({ title: `Supprimer « ${article.name} » ?`, description: 'La suppression est définitive.', run: () => perform(() => deleteArticle(article.id), 'Article supprimé', article.name) })}><Trash2 className="h-4 w-4" /></Button>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><ShoppingBag className="h-4 w-4 shrink-0" /> Aucun article pour le moment.</p>}
          </div>
        </Panel>
      ))}

      {brandForm && (
        <FormDialog open title={brandForm.brand ? 'Modifier le business' : 'Ajouter un business'} description="Ces informations apparaissent sur la page publique de la marque." submitLabel={brandForm.brand ? 'Enregistrer' : 'Ajouter'} saving={saving} onClose={() => setBrandForm(null)} onSubmit={submitBrand}>
          <Field id="brandName" label="Nom du business"><Input id="brandName" required maxLength={200} value={brandForm.draft.name} onChange={(event) => changeBrand({ name: event.target.value })} /></Field>
          <Field id="brandCategory" label="Catégorie" hint="Les visiteurs filtrent la page Business par catégorie."><select id="brandCategory" value={brandForm.draft.category} onChange={(event) => changeBrand({ category: event.target.value as BrandCategory })} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">{BRAND_CATEGORIES.map(({ key }) => <option key={key} value={key}>{CATEGORY_LABELS[key]}</option>)}</select></Field>
          <Field id="brandTagline" label="Phrase courte"><Input id="brandTagline" required maxLength={255} placeholder="Plats congolais faits maison" value={brandForm.draft.short_tagline} onChange={(event) => changeBrand({ short_tagline: event.target.value })} /></Field>
          <Field id="brandOwner" label="Responsable"><Input id="brandOwner" required maxLength={200} value={brandForm.draft.owner_name} onChange={(event) => changeBrand({ owner_name: event.target.value })} /></Field>
          <Field id="brandPosition" label="Fonction"><Input id="brandPosition" required maxLength={100} placeholder="Fondatrice, Gérant…" value={brandForm.draft.owner_position} onChange={(event) => changeBrand({ owner_position: event.target.value })} /></Field>
          <Field id="brandWhatsapp" label="Numéro WhatsApp" wide hint="Avec l’indicatif du pays. Les clients écrivent à ce numéro."><Input id="brandWhatsapp" type="tel" required maxLength={20} pattern="\+?[0-9 ()\-]{8,20}" title="Le numéro avec son indicatif, par exemple +90 533 000 00 00" placeholder="+90 533 000 00 00" value={brandForm.draft.whatsapp_number} onChange={(event) => changeBrand({ whatsapp_number: event.target.value })} /></Field>
          <Field id="brandInstagram" label="Lien Instagram (facultatif)"><Input id="brandInstagram" type="url" placeholder="https://" value={brandForm.draft.instagram_link} onChange={(event) => changeBrand({ instagram_link: event.target.value })} /></Field>
          <Field id="brandTiktok" label="Lien TikTok (facultatif)"><Input id="brandTiktok" type="url" placeholder="https://" value={brandForm.draft.tiktok_link} onChange={(event) => changeBrand({ tiktok_link: event.target.value })} /></Field>
          <Field id="brandDescription" label="Présentation" wide><Textarea id="brandDescription" required rows={5} value={brandForm.draft.full_description} onChange={(event) => changeBrand({ full_description: event.target.value })} /></Field>
          <PictureField id="brandPhoto" file={photo} current={brandForm.brand && picture(brandForm.brand)} required={!brandForm.brand} onPick={setPhoto} />
        </FormDialog>
      )}

      {articleForm && (
        <FormDialog open title={articleForm.article ? 'Modifier l’article' : 'Ajouter un article'} description={`Vendu par ${articleForm.brand.name}.`} submitLabel={articleForm.article ? 'Enregistrer' : 'Ajouter'} saving={saving} onClose={() => setArticleForm(null)} onSubmit={submitArticle}>
          <Field id="articleName" label="Nom de l’article"><Input id="articleName" required maxLength={200} value={articleForm.draft.name} onChange={(event) => changeArticle({ name: event.target.value })} /></Field>
          <Field id="articlePrice" label="Prix">
            <div className="flex gap-2">
              <Input id="articlePrice" required maxLength={50} inputMode="decimal" placeholder="250" value={articleForm.draft.price} onChange={(event) => changeArticle({ price: event.target.value })} />
              <CurrencySelect value={(articleForm.draft.currency || 'TRY') as Currency} onChange={(currency) => changeArticle({ currency })} short className="w-24 shrink-0" />
            </div>
          </Field>
          <Field id="articleDescription" label="Description (facultatif)" wide><Textarea id="articleDescription" rows={3} value={articleForm.draft.short_description} onChange={(event) => changeArticle({ short_description: event.target.value })} /></Field>
          <PictureField id="articlePhoto" file={photo} current={articleForm.article && picture(articleForm.article)} required={!articleForm.article} onPick={setPhoto} />
        </FormDialog>
      )}
      <RemovalDialog removal={removal} onClose={() => setRemoval(null)} />
    </div>
  );
};
