import React, { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Search, X } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { filterAndSortProjects } from '../../services/studioRepository';
import { DepartmentId } from '../../types/studio';
import { ProjectCard } from '../../components/ui/ProjectCard';

export function WorksPage() {
  const { db } = useStudio();
  const shouldReduceMotion = useReducedMotion();
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get('q') ?? '';
  const departmentFilter = (searchParams.get('category') as DepartmentId | 'all') || 'all';
  const sortOrder =
    (searchParams.get('sort') as 'newest' | 'oldest' | 'title') || 'newest';

  const updateParam = (key: string, value: string, defaultValue: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === defaultValue) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

  const setSearch = (val: string) => updateParam('q', val, '');
  const setDepartmentFilter = (val: DepartmentId | 'all') =>
    updateParam('category', val, 'all');
  const setSortOrder = (val: 'newest' | 'oldest' | 'title') =>
    updateParam('sort', val, 'newest');

  const filteredProjects = useMemo(
    () =>
      filterAndSortProjects(db.projects, {
        search,
        departmentId: departmentFilter,
        status: 'published',
        sort: sortOrder,
      }),
    [db.projects, search, departmentFilter, sortOrder],
  );

  const resetFilters = () => {
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="bg-[#08090D] pb-24 pt-8 sm:pt-12">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <header className="border-b border-white/10 pb-7">
          <p className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#9D8BFF]">
            Portfolio Exhibition · Curated Archive
          </p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <h1 className="font-display text-[36px] font-bold leading-none tracking-[-0.03em] text-[#E9E9ED] sm:text-[64px]">
              Works Archive
            </h1>
            <p className="font-mono-tech text-sm tabular-nums text-[#777B89]">
              {filteredProjects.length} {filteredProjects.length === 1 ? 'creation' : 'creations'} shown
            </p>
          </div>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#777B89]">
            Curated showcase across web architecture, software, games, 3D studies, digital art, AR,
            publications, and AI research.
          </p>
        </header>

        {/* Filter & Search Bar */}
        <section
          aria-label="Filter projects"
          className="mt-6 flex flex-col gap-4 border-b border-white/10 pb-6"
        >
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Department filters">
            <button
              type="button"
              role="tab"
              aria-selected={departmentFilter === 'all'}
              onClick={() => setDepartmentFilter('all')}
              className={`relative min-h-10 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                departmentFilter === 'all'
                  ? 'text-[#08090D]'
                  : 'bg-[#11131B] text-[#777B89] hover:text-[#E9E9ED]'
              }`}
            >
              {departmentFilter === 'all' && (
                <motion.span
                  layoutId="works-filter-active"
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 420, damping: 34 }
                  }
                  className="absolute inset-0 rounded-lg bg-[#E9E9ED]"
                />
              )}
              <span className="relative z-10">All Disciplines</span>
            </button>
            {db.departments.map((dept) => {
              const selected = departmentFilter === dept.id;
              return (
                <button
                  key={dept.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setDepartmentFilter(dept.id)}
                  className={`relative min-h-10 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    selected
                      ? 'text-[#08090D]'
                      : 'bg-[#11131B] text-[#777B89] hover:text-[#E9E9ED]'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="works-filter-active"
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 34 }
                      }
                      className="absolute inset-0 rounded-lg bg-[#E9E9ED]"
                    />
                  )}
                  <span className="relative z-10">{dept.shortName}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-md">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777B89]"
                aria-hidden="true"
              />
              <label htmlFor="works-search" className="sr-only">
                Search works by title, tool, or tag
              </label>
              <input
                id="works-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, tool, or tag..."
                className="min-h-11 w-full rounded-[10px] border border-white/12 bg-[#11131B] py-2.5 pl-10 pr-10 text-sm text-[#E9E9ED] placeholder:text-[#777B89] focus:border-[#9D8BFF] focus:outline-none"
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

            <div className="flex items-center gap-3">
              <label htmlFor="works-sort" className="text-xs text-[#777B89] whitespace-nowrap">
                Sort by
              </label>
              <select
                id="works-sort"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest' | 'title')}
                className="min-h-11 rounded-[10px] border border-white/12 bg-[#11131B] px-3.5 py-2 text-sm text-[#E9E9ED] focus:border-[#9D8BFF] focus:outline-none"
              >
                <option value="newest">Recently Updated</option>
                <option value="oldest">Earliest First</option>
                <option value="title">Alphabetical (A–Z)</option>
              </select>
            </div>
          </div>
        </section>

        {/* Project Grid (Asymmetric Editorial on Large Screens with Smooth Filter Transitions) */}
        {filteredProjects.length === 0 ? (
          <div className="mt-14 rounded-2xl border border-white/10 bg-[#11131B] p-12 text-center">
            <h2 className="font-heading text-xl font-semibold text-[#E9E9ED]">
              No matching creations found
            </h2>
            <p className="mt-2 text-sm text-[#777B89]">
              Try adjusting your search query or switching back to all creative disciplines.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-6 min-h-11 rounded-[10px] bg-[#9D8BFF] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#08090D] hover:bg-[#b1a2ff]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <motion.div layout className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-12">
            <AnimatePresence mode="popLayout">
              {filteredProjects.map((project, index) => {
                const dept = db.departments.find((d) => d.id === project.departmentId);
                const isWide = index % 5 === 0;
                const colClass = isWide ? 'lg:col-span-8' : 'lg:col-span-4';
                return (
                  <motion.div
                    key={project.id}
                    layout
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className={colClass}
                  >
                    <ProjectCard
                      project={project}
                      department={dept}
                      featuredAspect={isWide}
                    />
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </div>
  );
}
