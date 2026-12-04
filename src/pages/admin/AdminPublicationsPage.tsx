import React, { useState } from 'react';
import { Edit3, Loader2, Trash2 } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { useStudio } from '../../context/StudioContext';
import { SEED_IMAGE_PATHS } from '../../data/seed';
import { articleInputSchema, bookInputSchema, slugify } from '../../lib/validation';
import {
  deleteArticleInFirestore,
  deleteBookInFirestore,
  upsertArticleInFirestore,
  upsertBookInFirestore,
} from '../../services/firestoreStudioService';
import { Article, Book, PublishStatus } from '../../types/studio';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';

export function AdminPublicationsPage() {
  const { db, pushToast } = useStudio();
  const [tab, setTab] = useState<'articles' | 'books'>('articles');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Article Editor State
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const [artTitle, setArtTitle] = useState('');
  const [artSubtitle, setArtSubtitle] = useState('');
  const [artSlug, setArtSlug] = useState('');
  const [artAuthor, setArtAuthor] = useState('Ryt_Nao Editorial');
  const [artCategory, setArtCategory] = useState<Article['category']>('Architecture');
  const [artDate, setArtDate] = useState(new Date().toISOString().slice(0, 10));
  const [artReadTime, setArtReadTime] = useState('5 min read');
  const [artStatus, setArtStatus] = useState<PublishStatus>('draft');
  const [artBody, setArtBody] = useState('');
  const [artSeoTitle, setArtSeoTitle] = useState('');
  const [artSeoDesc, setArtSeoDesc] = useState('');

  // Book Editor State
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [bookTitle, setBookTitle] = useState('');
  const [bookSubtitle, setBookSubtitle] = useState('');
  const [bookSlug, setBookSlug] = useState('');
  const [bookEdition, setBookEdition] = useState('First Digital Edition');
  const [bookCategory, setBookCategory] = useState<Book['category']>('Technical Monograph');
  const [bookPages, setBookPages] = useState(120);
  const [bookStatus, setBookStatus] = useState<PublishStatus>('published');
  const [bookSummary, setBookSummary] = useState('');
  const [bookExcerpt, setBookExcerpt] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: 'article'; record: Article }
    | { kind: 'book'; record: Book }
    | null
  >(null);

  const resetArticleForm = () => {
    setEditingArticle(null);
    setArtTitle('');
    setArtSubtitle('');
    setArtSlug('');
    setArtAuthor('Ryt_Nao Editorial');
    setArtBody('');
    setArtSeoTitle('');
    setArtSeoDesc('');
  };

  const resetBookForm = () => {
    setEditingBook(null);
    setBookTitle('');
    setBookSubtitle('');
    setBookSlug('');
    setBookEdition('First Digital Edition');
    setBookSummary('');
    setBookExcerpt('');
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError('');
    const parsed = articleInputSchema.safeParse({
      title: artTitle,
      subtitle: artSubtitle,
      slug: artSlug || slugify(artTitle),
      category: artCategory,
      author: artAuthor,
      readingTime: artReadTime,
      publishedAt: artDate,
      status: artStatus,
      featured: editingArticle?.featured ?? false,
      bodyText: artBody,
      seoTitle: artSeoTitle || `${artTitle} — Ryt_Nao®`,
      seoDescription: artSeoDesc || artSubtitle,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check article fields.');
      return;
    }

    setSaving(true);
    try {
      const paragraphs = parsed.data.bodyText
        .split('\n\n')
        .map((t) => t.trim())
        .filter(Boolean)
        .map((text) => ({ type: 'paragraph' as const, text }));

      await upsertArticleInFirestore({
        id: editingArticle?.id,
        title: parsed.data.title,
        subtitle: parsed.data.subtitle,
        slug: parsed.data.slug,
        category: parsed.data.category,
        author: parsed.data.author,
        publishedAt: parsed.data.publishedAt,
        readingTime: parsed.data.readingTime,
        coverImage: editingArticle?.coverImage ?? SEED_IMAGE_PATHS.journalSystems,
        visualKind: editingArticle?.visualKind ?? 'image',
        featured: parsed.data.featured,
        status: parsed.data.status,
        blocks: paragraphs,
        seoTitle: parsed.data.seoTitle,
        seoDescription: parsed.data.seoDescription,
      });

      pushToast({
        tone: 'success',
        title: editingArticle ? 'Article updated' : 'Article published',
      });
      resetArticleForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save article.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError('');
    const parsed = bookInputSchema.safeParse({
      title: bookTitle,
      subtitle: bookSubtitle,
      slug: bookSlug || slugify(bookTitle),
      category: bookCategory,
      edition: bookEdition,
      pageCount: Number(bookPages),
      format: 'Interactive Web Edition · PDF',
      summary: bookSummary,
      sampleExcerpt: bookExcerpt,
      status: bookStatus,
      publishedAt: editingBook?.publishedAt ?? new Date().toISOString().slice(0, 10),
      seoTitle: `${bookTitle} — Ryt_Nao® Books`,
      seoDescription: bookSummary,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check book fields.');
      return;
    }

    setSaving(true);
    try {
      await upsertBookInFirestore({
        id: editingBook?.id,
        ...parsed.data,
        coverImage: editingBook?.coverImage ?? SEED_IMAGE_PATHS.digitalMonograph,
        visualKind: editingBook?.visualKind ?? 'image',
      });
      pushToast({
        tone: 'success',
        title: editingBook ? 'Book updated' : 'Book created',
      });
      resetBookForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save book.');
    } finally {
      setSaving(false);
    }
  };

  const loadArticle = (a: Article) => {
    setEditingArticle(a);
    setArtTitle(a.title);
    setArtSubtitle(a.subtitle);
    setArtSlug(a.slug);
    setArtAuthor(a.author);
    setArtCategory(a.category);
    setArtDate(a.publishedAt);
    setArtReadTime(a.readingTime);
    setArtStatus(a.status);
    setArtBody(
      a.blocks
        .filter((b) => b.type === 'paragraph')
        .map((b) => (b as { text: string }).text)
        .join('\n\n'),
    );
    setArtSeoTitle(a.seoTitle);
    setArtSeoDesc(a.seoDescription);
  };

  const loadBook = (b: Book) => {
    setEditingBook(b);
    setBookTitle(b.title);
    setBookSubtitle(b.subtitle);
    setBookSlug(b.slug);
    setBookEdition(b.edition);
    setBookCategory(b.category);
    setBookPages(b.pageCount);
    setBookStatus(b.status);
    setBookSummary(b.summary);
    setBookExcerpt(b.sampleExcerpt);
  };

  const confirmDelete = async () => {
    if (!deleteTarget || saving) return;
    setSaving(true);
    try {
      if (deleteTarget.kind === 'article') {
        await deleteArticleInFirestore(deleteTarget.record);
        if (editingArticle?.id === deleteTarget.record.id) resetArticleForm();
      } else {
        await deleteBookInFirestore(deleteTarget.record);
        if (editingBook?.id === deleteTarget.record.id) resetBookForm();
      }
      pushToast({ tone: 'info', title: 'Publication deleted' });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Could not delete publication.',
      });
    } finally {
      setSaving(false);
      setDeleteTarget(null);
    }
  };

  return (
    <AdminShell title="Publications Manager">
      <div className="mb-6 flex gap-2" role="tablist" aria-label="Publication types">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'articles'}
          onClick={() => {
            setTab('articles');
            setError('');
          }}
          className={`min-h-10 rounded-lg px-4 py-2 text-xs font-semibold ${
            tab === 'articles'
              ? 'bg-[#E9E9ED] text-[#08090D]'
              : 'bg-[#11131B] text-[#777B89]'
          }`}
        >
          Journal Articles ({db.articles.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'books'}
          onClick={() => {
            setTab('books');
            setError('');
          }}
          className={`min-h-10 rounded-lg px-4 py-2 text-xs font-semibold ${
            tab === 'books' ? 'bg-[#E9E9ED] text-[#08090D]' : 'bg-[#11131B] text-[#777B89]'
          }`}
        >
          Digital Books ({db.books.length})
        </button>
      </div>

      {error && (
        <div role="alert" className="mb-6 rounded-lg bg-[#ED777F]/10 p-3 text-xs text-[#ED777F]">
          {error}
        </div>
      )}

      {tab === 'articles' ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <form
            onSubmit={handleSaveArticle}
            className="space-y-4 rounded-xl border border-white/10 bg-[#11131B] p-6 xl:col-span-6"
          >
            <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
              {editingArticle ? 'Edit Journal Article' : 'New Journal Article'}
            </h2>
            <input
              type="text"
              placeholder="Article title *"
              value={artTitle}
              onChange={(e) => {
                setArtTitle(e.target.value);
                if (!editingArticle) setArtSlug(slugify(e.target.value));
              }}
              className="min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
            <input
              type="text"
              placeholder="Slug *"
              value={artSlug}
              onChange={(e) => setArtSlug(slugify(e.target.value))}
              className="min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 font-mono-tech text-xs text-[#E9E9ED]"
            />
            <input
              type="text"
              placeholder="Subtitle *"
              value={artSubtitle}
              onChange={(e) => setArtSubtitle(e.target.value)}
              className="min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Author"
                value={artAuthor}
                onChange={(e) => setArtAuthor(e.target.value)}
                className="min-h-10 rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-xs text-[#E9E9ED]"
              />
              <input
                type="text"
                placeholder="Reading time (e.g. 5 min read)"
                value={artReadTime}
                onChange={(e) => setArtReadTime(e.target.value)}
                className="min-h-10 rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-xs text-[#E9E9ED]"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <select
                value={artCategory}
                onChange={(e) => setArtCategory(e.target.value as Article['category'])}
                className="min-h-10 rounded-lg border border-white/12 bg-[#08090D] px-2.5 py-2 text-xs text-[#E9E9ED]"
              >
                <option value="Architecture">Architecture</option>
                <option value="Creative Coding">Creative Coding</option>
                <option value="3D & Shaders">3D &amp; Shaders</option>
                <option value="Studio Notes">Studio Notes</option>
              </select>
              <input
                type="date"
                value={artDate}
                onChange={(e) => setArtDate(e.target.value)}
                className="min-h-10 rounded-lg border border-white/12 bg-[#08090D] px-2.5 py-2 text-xs text-[#E9E9ED]"
              />
              <select
                value={artStatus}
                onChange={(e) => setArtStatus(e.target.value as PublishStatus)}
                className="min-h-10 rounded-lg border border-white/12 bg-[#08090D] px-2.5 py-2 text-xs text-[#E9E9ED]"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
            <textarea
              rows={5}
              placeholder="Article body paragraphs (separate paragraphs with blank line) *"
              value={artBody}
              onChange={(e) => setArtBody(e.target.value)}
              className="w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#9D8BFF] px-4 py-2 text-xs font-semibold text-[#08090D] disabled:opacity-60"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                <span>{editingArticle ? 'Update Article' : 'Save Article'}</span>
              </button>
              {editingArticle && (
                <button
                  type="button"
                  onClick={resetArticleForm}
                  className="min-h-10 rounded-lg border border-white/12 px-4 py-2 text-xs text-[#E9E9ED]"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <section className="rounded-xl border border-white/10 bg-[#11131B] p-6 xl:col-span-6">
            <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">Articles</h2>
            <div className="mt-4 divide-y divide-white/8">
              {db.articles.map((article) => (
                <div key={article.id} className="flex items-center justify-between gap-3 py-3.5">
                  <div>
                    <p className="text-sm font-medium text-[#E9E9ED]">{article.title}</p>
                    <p className="text-xs text-[#777B89]">
                      {article.category} · {article.publishedAt} · {article.status}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => loadArticle(article)}
                      aria-label={`Edit ${article.title}`}
                      className="rounded-lg border border-white/10 p-2 text-[#E9E9ED]"
                    >
                      <Edit3 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ kind: 'article', record: article })}
                      aria-label={`Delete ${article.title}`}
                      className="rounded-lg border border-white/10 p-2 text-[#ED777F]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <form
            onSubmit={handleSaveBook}
            className="space-y-4 rounded-xl border border-white/10 bg-[#11131B] p-6 xl:col-span-6"
          >
            <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">
              {editingBook ? 'Edit Digital Book' : 'New Digital Book'}
            </h2>
            <input
              type="text"
              placeholder="Book title *"
              value={bookTitle}
              onChange={(e) => {
                setBookTitle(e.target.value);
                if (!editingBook) setBookSlug(slugify(e.target.value));
              }}
              className="min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
            <input
              type="text"
              placeholder="Subtitle *"
              value={bookSubtitle}
              onChange={(e) => setBookSubtitle(e.target.value)}
              className="min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
            <input
              type="text"
              placeholder="Edition (e.g. First Digital Edition)"
              value={bookEdition}
              onChange={(e) => setBookEdition(e.target.value)}
              className="min-h-10 w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-xs text-[#E9E9ED]"
            />
            <div className="grid grid-cols-3 gap-3">
              <select
                value={bookCategory}
                onChange={(e) => setBookCategory(e.target.value as Book['category'])}
                className="min-h-10 rounded-lg border border-white/12 bg-[#08090D] px-2.5 py-2 text-xs text-[#E9E9ED]"
              >
                <option value="Technical Monograph">Technical Monograph</option>
                <option value="Design System">Design System</option>
                <option value="Research">Research</option>
              </select>
              <input
                type="number"
                value={bookPages}
                onChange={(e) => setBookPages(Number(e.target.value))}
                className="min-h-10 rounded-lg border border-white/12 bg-[#08090D] px-2.5 py-2 text-xs text-[#E9E9ED]"
              />
              <select
                value={bookStatus}
                onChange={(e) => setBookStatus(e.target.value as PublishStatus)}
                className="min-h-10 rounded-lg border border-white/12 bg-[#08090D] px-2.5 py-2 text-xs text-[#E9E9ED]"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
            <textarea
              rows={2}
              placeholder="Summary *"
              value={bookSummary}
              onChange={(e) => setBookSummary(e.target.value)}
              className="w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
            <textarea
              rows={3}
              placeholder="Sample chapter excerpt *"
              value={bookExcerpt}
              onChange={(e) => setBookExcerpt(e.target.value)}
              className="w-full rounded-lg border border-white/12 bg-[#08090D] px-3 py-2 text-sm text-[#E9E9ED]"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#9D8BFF] px-4 py-2 text-xs font-semibold text-[#08090D] disabled:opacity-60"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                <span>{editingBook ? 'Update Book' : 'Save Book'}</span>
              </button>
              {editingBook && (
                <button
                  type="button"
                  onClick={resetBookForm}
                  className="min-h-10 rounded-lg border border-white/12 px-4 py-2 text-xs text-[#E9E9ED]"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <section className="rounded-xl border border-white/10 bg-[#11131B] p-6 xl:col-span-6">
            <h2 className="font-heading text-base font-semibold text-[#E9E9ED]">Books</h2>
            <div className="mt-4 divide-y divide-white/8">
              {db.books.map((book) => (
                <div key={book.id} className="flex items-center justify-between gap-3 py-3.5">
                  <div>
                    <p className="text-sm font-medium text-[#E9E9ED]">{book.title}</p>
                    <p className="text-xs text-[#777B89]">
                      {book.category} · {book.pageCount} pages · {book.status}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => loadBook(book)}
                      aria-label={`Edit ${book.title}`}
                      className="rounded-lg border border-white/10 p-2 text-[#E9E9ED]"
                    >
                      <Edit3 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ kind: 'book', record: book })}
                      aria-label={`Delete ${book.title}`}
                      className="rounded-lg border border-white/10 p-2 text-[#ED777F]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete publication?"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.record.title}" from Cloud Firestore?`
            : ''
        }
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminShell>
  );
}
