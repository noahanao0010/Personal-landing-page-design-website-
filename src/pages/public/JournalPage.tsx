import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { VisualArtwork } from '../../components/ui/VisualArtwork';

const JOURNAL_CATEGORIES = ['All', 'Architecture', 'Creative Coding', '3D & Shaders', 'Studio Notes'];

export function JournalPage() {
  const { db } = useStudio();
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');

  const publishedArticles = useMemo(
    () => db.articles.filter((a) => a.status === 'published'),
    [db.articles],
  );

  const featuredArticle =
    publishedArticles.find((a) => a.featured) ?? publishedArticles[0];

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publishedArticles.filter((article) => {
      if (category !== 'All' && article.category !== category) return false;
      if (!q) return true;
      return (
        article.title.toLowerCase().includes(q) ||
        article.subtitle.toLowerCase().includes(q) ||
        article.category.toLowerCase().includes(q)
      );
    });
  }, [publishedArticles, category, search]);

  return (
    <div className="bg-[#08090D] pb-24 pt-12 sm:pt-16">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <header className="border-b border-white/10 pb-10">
          <p className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#9D8BFF]">
            Editorial &amp; Research · Demonstration Entries
          </p>
          <h1 className="mt-4 font-display text-[38px] font-bold leading-none tracking-[-0.03em] text-[#E9E9ED] sm:text-[72px]">
            Journal
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[#777B89]">
            Notes on dark-surface design systems, adaptive Three.js rendering, repository
            engineering, and studio craft.
          </p>
        </header>

        {/* Featured Article */}
        {featuredArticle && (
          <section className="mt-10 border-b border-white/10 pb-12">
            <Link
              to={`/journal/${featuredArticle.slug}`}
              className="group grid grid-cols-1 items-center gap-8 rounded-2xl border border-white/10 bg-[#11131B] p-6 transition-colors hover:border-white/25 lg:grid-cols-12 lg:p-8"
            >
              <div className="aspect-[16/10] overflow-hidden rounded-xl lg:col-span-7">
                <VisualArtwork
                  imageUrl={featuredArticle.coverImage}
                  visualKind={featuredArticle.visualKind}
                  alt={featuredArticle.title}
                  priority
                  className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="lg:col-span-5">
                <p className="text-xs text-[#777B89]">
                  Featured · {featuredArticle.category} · {featuredArticle.publishedAt} ·{' '}
                  {featuredArticle.readingTime}
                </p>
                <h2 className="mt-3 font-heading text-2xl font-semibold text-[#E9E9ED] transition-colors group-hover:text-[#9D8BFF] sm:text-3xl">
                  {featuredArticle.title}
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-[#777B89]">
                  {featuredArticle.subtitle}
                </p>
                <span className="mt-6 inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#9D8BFF]">
                  <span>READ ARTICLE</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
            </Link>
          </section>
        )}

        {/* Filters */}
        <section className="mt-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Article categories">
            {JOURNAL_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={category === cat}
                onClick={() => setCategory(cat)}
                className={`min-h-10 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  category === cat
                    ? 'bg-[#E9E9ED] text-[#08090D]'
                    : 'bg-[#11131B] text-[#777B89] hover:text-[#E9E9ED]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777B89]"
              aria-hidden="true"
            />
            <label htmlFor="journal-search" className="sr-only">
              Search journal articles
            </label>
            <input
              id="journal-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search articles..."
              className="min-h-11 w-full rounded-[10px] border border-white/12 bg-[#11131B] py-2 pl-10 pr-10 text-sm text-[#E9E9ED] placeholder:text-[#777B89] focus:border-[#9D8BFF] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#777B89] hover:text-[#E9E9ED]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>

        {/* Article Grid */}
        {filteredArticles.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-white/10 bg-[#11131B] p-10 text-center">
            <p className="text-sm text-[#777B89]">No articles match your current filter.</p>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredArticles.map((article) => (
              <article
                key={article.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#11131B] transition-colors hover:border-white/25"
              >
                <Link to={`/journal/${article.slug}`} className="flex h-full flex-col">
                  <div className="aspect-[16/10] overflow-hidden bg-[#1B1E29]">
                    <VisualArtwork
                      imageUrl={article.coverImage}
                      visualKind={article.visualKind}
                      alt={article.title}
                      className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#777B89]">
                      <span>{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.publishedAt}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.readingTime}</span>
                    </div>
                    <h3 className="mt-3 font-heading text-xl font-semibold text-[#E9E9ED] group-hover:text-[#9D8BFF]">
                      {article.title}
                    </h3>
                    <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[#777B89]">
                      {article.subtitle}
                    </p>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
