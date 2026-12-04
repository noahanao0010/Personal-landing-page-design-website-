import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { VisualArtwork } from '../../components/ui/VisualArtwork';
import { Tilt3DCard } from '../../components/motion/StudioMotionPrimitives';

const JOURNAL_CATEGORIES = ['All', 'Architecture', 'Creative Coding', '3D & Shaders', 'Studio Notes'];

export function JournalPage() {
  const { db } = useStudio();
  const shouldReduceMotion = useReducedMotion();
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
            Editorial &amp; Research · Studio Notes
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
            <Tilt3DCard className="rounded-2xl" maxTilt={2.5}>
              <Link
                to={`/journal/${featuredArticle.slug}`}
                className="group grid grid-cols-1 items-center gap-8 rounded-2xl border border-white/10 bg-[#11131B] p-6 transition-colors hover:border-[#9D8BFF]/40 lg:grid-cols-12 lg:p-8"
              >
                <div className="aspect-[16/10] overflow-hidden rounded-xl lg:col-span-7">
                  <VisualArtwork
                    imageUrl={featuredArticle.coverImage}
                    visualKind={featuredArticle.visualKind}
                    alt={featuredArticle.title}
                    priority
                    className="h-full w-full transition-transform duration-500 group-hover:scale-[1.04]"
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
                    <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </Tilt3DCard>
          </section>
        )}

        {/* Filters */}
        <section className="mt-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Article categories">
            {JOURNAL_CATEGORIES.map((cat) => {
              const selected = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setCategory(cat)}
                  className={`relative min-h-10 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    selected
                      ? 'text-[#08090D]'
                      : 'bg-[#11131B] text-[#777B89] hover:text-[#E9E9ED]'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="journal-filter-active"
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 34 }
                      }
                      className="absolute inset-0 rounded-lg bg-[#E9E9ED]"
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              );
            })}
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
          <motion.div layout className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {filteredArticles.map((article) => (
                <motion.div
                  key={article.id}
                  layout
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.25 }}
                >
                  <Tilt3DCard className="h-full rounded-2xl" maxTilt={4}>
                    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#11131B] transition-colors hover:border-[#9D8BFF]/40">
                      <Link to={`/journal/${article.slug}`} className="flex h-full flex-col">
                        <div className="aspect-[16/10] overflow-hidden bg-[#1B1E29]">
                          <VisualArtwork
                            imageUrl={article.coverImage}
                            visualKind={article.visualKind}
                            alt={article.title}
                            className="h-full w-full transition-transform duration-500 group-hover:scale-[1.04]"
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
                          <h3 className="mt-3 font-heading text-xl font-semibold text-[#E9E9ED] transition-colors group-hover:text-[#9D8BFF]">
                            {article.title}
                          </h3>
                          <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[#777B89]">
                            {article.subtitle}
                          </p>
                        </div>
                      </Link>
                    </article>
                  </Tilt3DCard>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </div>
  );
}
