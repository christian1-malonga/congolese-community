import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BookOpen, Download, ExternalLink, FileSearch, FileText, Landmark, LayoutGrid, Mail, Megaphone, NotebookPen, Scale, Search, X, type LucideIcon } from 'lucide-react';
import { getDocuments, getMediaUrl, type Document } from '@/api/api';
import { CutText } from '@/components/CutText';
import { Button } from '@/components/ui/button';
import { ContactBand, PageIntro } from '@/components/community/PageIntro';
import { cn } from '@/lib/utils';

type Category = Document['category'];

const CATEGORIES: { key: Category; icon: LucideIcon }[] = [
  { key: 'constitution', icon: Landmark },
  { key: 'regulations', icon: Scale },
  { key: 'minutes', icon: NotebookPen },
  { key: 'letters', icon: Mail },
  { key: 'notices', icon: Megaphone },
  { key: 'other', icon: FileText },
];

/** Colour of the file badge, by kind of file. */
const fileTone = (type = '') => {
  if (type === 'pdf') return 'bg-red-50 text-red-700 ring-red-200';
  if (['doc', 'docx', 'odt', 'rtf'].includes(type)) return 'bg-blue-50 text-blue-700 ring-blue-200';
  if (['xls', 'xlsx', 'csv', 'ods'].includes(type)) return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
  if (['jpg', 'jpeg', 'png', 'webp'].includes(type)) return 'bg-amber-50 text-amber-700 ring-amber-200';
  return 'bg-muted text-muted-foreground ring-border';
};
const opensInBrowser = (type = '') => ['pdf', 'jpg', 'jpeg', 'png', 'webp', 'txt'].includes(type);
const plain = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const DocumentRow = ({ doc, featured = false }: { doc: Document; featured?: boolean }) => {
  const { t, i18n } = useTranslation();
  const url = getMediaUrl(doc.file_url || doc.file);
  const type = doc.file_type || '';
  const category = doc.category === 'other' && doc.other_category_name ? doc.other_category_name : t(`documents_page.categories.${doc.category}`);
  const Icon = CATEGORIES.find((item) => item.key === doc.category)?.icon ?? FileText;
  const locale = i18n.language.startsWith('en') ? 'en-GB' : 'fr-FR';
  const size = doc.file_size ? new Intl.NumberFormat(locale, { style: 'unit', unit: doc.file_size > 1e6 ? 'megabyte' : 'kilobyte', maximumFractionDigits: 1 }).format(doc.file_size / (doc.file_size > 1e6 ? 1e6 : 1e3)) : '';
  const date = new Date(doc.uploaded_at).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <article className={cn('group relative flex flex-col gap-5 rounded-3xl border bg-card p-5 shadow-[var(--shadow-card)] transition-shadow hover:shadow-xl sm:flex-row sm:items-center sm:p-6',
      featured ? 'border-congo-yellow/60 ring-1 ring-congo-yellow/30' : 'border-border')}>
      <div className="relative flex h-16 w-14 shrink-0 items-center justify-center rounded-xl bg-congo-blue/10 text-congo-blue">
        <Icon className="h-7 w-7" aria-hidden="true" />
        {type && <span className={cn('absolute -bottom-2 -right-2 rounded-md px-1.5 py-0.5 text-xs font-bold uppercase ring-1', fileTone(type))}>{type}</span>}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider">
          {featured && <span className="rounded-full bg-congo-yellow px-2.5 py-0.5 text-black">{t('documents_page.featured')}</span>}
          <span className="text-congo-blue">{category}</span>
        </div>
        <h3 className="mt-1.5 break-words font-heading text-lg font-bold leading-snug sm:text-xl">{doc.title}</h3>
        {doc.description && <div className="mt-1.5"><CutText lines={2} name={doc.title} text={doc.description} subtitle={category} className="text-sm leading-relaxed text-muted-foreground" /></div>}
        <p className="mt-2 text-xs text-muted-foreground">{[t('documents_page.added', { date }), size].filter(Boolean).join(' · ')}</p>
      </div>
      <div className="relative z-10 flex shrink-0 gap-2 sm:flex-col">
        {opensInBrowser(type) && (
          <Button asChild variant="hero" className="flex-1"><a href={url} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" />{t('documents_page.open')}</a></Button>
        )}
        <Button asChild variant={opensInBrowser(type) ? 'outline' : 'hero'} className="flex-1"><a href={url} download><Download className="h-4 w-4" />{t('documents_page.download')}</a></Button>
      </div>
    </article>
  );
};

export const DocumentsPage = () => {
  const { t } = useTranslation();
  const [documents, setDocuments] = useState<Document[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | 'all'>('all');

  useEffect(() => {
    getDocuments().then(setDocuments).catch(() => setFailed(true));
  }, []);

  const list = useMemo(() => documents ?? [], [documents]);
  const present = CATEGORIES.filter(({ key }) => list.some((doc) => doc.category === key));
  const shown = list.filter((doc) => (category === 'all' || doc.category === category)
    && (!query.trim() || plain(`${doc.title} ${doc.description} ${doc.other_category_name ?? ''}`).includes(plain(query.trim()))));
  // The constitution comes first, highlighted, when nothing is filtered.
  const featured = category === 'all' && !query.trim() ? shown.find((doc) => doc.category === 'constitution') : undefined;
  const rest = shown.filter((doc) => doc !== featured);

  return (
    <div className="min-h-screen bg-background">
      <PageIntro
        eyebrow={t('documents_page.eyebrow')}
        title={t('documents_page.title')}
        description={t('documents_page.description')}
        stats={list.length ? [{ value: list.length, label: t('documents_page.stat_docs', { count: list.length }) }, { value: present.length, label: t('documents_page.stat_categories', { count: present.length }) }] : undefined}
      />

      <section className="section-container py-12 md:py-16">
        <div className="mx-auto max-w-4xl">
          {documents === null ? (
            failed ? <p className="py-16 text-center text-muted-foreground">{t('documents_page.error')}</p> : (
              <div className="space-y-4">{[1, 2, 3].map((item) => <div key={item} className="h-32 animate-pulse rounded-3xl bg-muted" />)}</div>
            )
          ) : list.length === 0 ? (
            <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-card)] md:grid md:grid-cols-[1fr_1.3fr]">
              <div className="flex flex-col justify-center bg-hero p-8 text-primary-foreground">
                <BookOpen className="h-10 w-10 text-congo-yellow" aria-hidden="true" />
                <h2 className="mt-4 text-2xl text-primary-foreground">{t('documents_page.empty_title')}</h2>
              </div>
              <div className="p-8">
                <p className="font-semibold">{t('documents_page.empty_text')}</p>
                <ul className="mt-4 space-y-3">
                  {(t('documents_page.empty_items', { returnObjects: true }) as string[]).map((item, index) => {
                    const Icon = CATEGORIES[index]?.icon ?? FileText;
                    return <li key={item} className="flex items-center gap-3 text-sm"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-congo-blue/10 text-congo-blue"><Icon className="h-4 w-4" aria-hidden="true" /></span>{item}</li>;
                  })}
                </ul>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-4">
                <label className="relative block">
                  <span className="sr-only">{t('documents_page.search')}</span>
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('documents_page.search')}
                    className="h-12 w-full rounded-full border border-border bg-card pl-12 pr-4 text-base shadow-sm focus:border-congo-blue focus:outline-none focus:ring-2 focus:ring-congo-blue/30" />
                </label>
                {present.length > 1 && (
                  <div className="flex flex-wrap gap-2" role="group" aria-label={t('documents_page.eyebrow')}>
                    {[{ key: 'all' as const, icon: LayoutGrid }, ...present].map(({ key, icon: Icon }) => {
                      const count = key === 'all' ? list.length : list.filter((doc) => doc.category === key).length;
                      return (
                        <button key={key} type="button" aria-pressed={category === key} onClick={() => setCategory(key)}
                          className={cn('inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-congo-blue focus-visible:ring-offset-2',
                            category === key ? 'border-congo-blue bg-congo-blue text-white' : 'border-border bg-card hover:border-congo-blue/50')}>
                          <Icon className="h-4 w-4" aria-hidden="true" />{key === 'all' ? t('documents_page.all') : t(`documents_page.categories.${key}`)}
                          <span className={cn('rounded-full px-1.5 text-xs', category === key ? 'bg-white/20' : 'bg-muted')}>{count}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <p className="mt-6 text-sm text-muted-foreground" aria-live="polite">{t('documents_page.results', { count: shown.length })}</p>
              {shown.length === 0 ? (
                <div className="mt-4 rounded-3xl border border-dashed border-border p-10 text-center">
                  <FileSearch className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden="true" />
                  <p className="mt-3 text-muted-foreground">{t('documents_page.no_matches')}</p>
                  <Button variant="outline" className="mt-4" onClick={() => { setQuery(''); setCategory('all'); }}><X className="h-4 w-4" />{t('documents_page.clear')}</Button>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  {featured && <DocumentRow doc={featured} featured />}
                  {rest.map((doc) => <DocumentRow key={doc.id} doc={doc} />)}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <ContactBand
        icon={<FileText className="h-8 w-8" />}
        title={t('documents_page.cta_title')}
        text={t('documents_page.cta_text')}
        action={<Button asChild variant="hero" size="lg"><Link to="/contact">{t('community_pages.contact_committee')}</Link></Button>}
      />
    </div>
  );
};

export default DocumentsPage;
