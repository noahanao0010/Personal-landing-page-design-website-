import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Search } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { DepartmentId } from '../../types/studio';
import { ProjectCard } from '../../components/ui/ProjectCard';
import { VisualArtwork } from '../../components/ui/VisualArtwork';
import { SignatureSculpture3D } from '../../components/three/SignatureSculpture3D';

interface DepartmentPageProps {
  departmentId: DepartmentId;
}

export function DepartmentPage({ departmentId }: DepartmentPageProps) {
  const { db } = useStudio();
  const [search, setSearch] = useState('');

  const department = db.departments.find((d) => d.id === departmentId);

  const departmentProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.projects.filter((p) => {
      if (p.departmentId !== departmentId || p.status !== 'published') return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.tools.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [db.projects, departmentId, search]);

  if (!department) {
    return (
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <h1 className="font-display text-3xl font-bold text-[#E9E9ED]">Department not found</h1>
        <Link to="/studio" className="mt-6 inline-block text-sm text-[#9D8BFF]">
          Return to Studio Directory
        </Link>
      </div>
    );
  }

  const featuredCreation = departmentProjects.find((p) => p.featured) ?? departmentProjects[0];
  const relatedDepartments = db.departments.filter((d) => d.id !== department.id).slice(0, 3);
  const publishedBooks = departmentId === 'books' ? db.books.filter((b) => b.status === 'published') : [];

  return (
    <div className="bg-[#08090D] pb-24 pt-10 sm:pt-14">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-3 text-xs text-[#777B89]">
          <Link
            to="/studio"
            className="inline-flex min-h-10 items-center gap-2 text-[#E9E9ED] hover:text-[#9D8BFF]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Studio Directory</span>
          </Link>
          <span aria-hidden="true">/</span>
          <span>{department.name}</span>
        </nav>

        {/* Department Hero */}
        <header className="grid grid-cols-1 items-center gap-10 border-b border-white/10 pb-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#9D8BFF]">
              Department {department.number} · The Laboratory
            </p>
            <h1 className="mt-4 font-display text-[38px] font-bold leading-[1.02] tracking-[-0.03em] text-[#E9E9ED] sm:text-[64px]">
              {department.name}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#777B89] sm:text-lg">
              {department.description}
            </p>
            <p className="mt-4 text-xs text-[#777B89]">
              Art direction: <span className="text-[#E9E9ED]">{department.artworkDirection}</span>
            </p>
          </div>
          <div className="lg:col-span-5">
            {departmentId === '3d' ? (
              <SignatureSculpture3D
                mode="interactive_3d"
                compact
                enableZoom
                defaultFinish="obsidian_violet"
                stageLabel="3D Spatial Department · Interactive"
              />
            ) : (
              <div className="aspect-[16/10] overflow-hidden rounded-2xl border border-white/10">
                <VisualArtwork
                  imageUrl={featuredCreation?.heroMedia}
                  visualKind={department.visualKind}
                  alt={`${department.name} department showcase`}
                  accentHex={department.accentHex}
                  priority
                  className="h-full w-full"
                />
              </div>
            )}
          </div>
        </header>

        {/* Featured Creation Spotlight */}
        {featuredCreation && (
          <section className="border-b border-white/10 py-14">
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[#777B89]">
              Featured in {department.shortName}
            </p>
            <div className="mt-5 grid grid-cols-1 items-center gap-8 rounded-2xl border border-white/10 bg-[#11131B] p-6 sm:p-8 lg:grid-cols-12">
              <div className="aspect-[16/10] overflow-hidden rounded-xl lg:col-span-6">
                <VisualArtwork
                  imageUrl={featuredCreation.thumbnail}
                  visualKind={featuredCreation.visualKind}
                  alt={featuredCreation.title}
                  accentHex={department.accentHex}
                  className="h-full w-full"
                />
              </div>
              <div className="lg:col-span-6">
                <p className="text-xs text-[#777B89]">
                  {featuredCreation.projectType} · {featuredCreation.role}
                </p>
                <h2 className="mt-2 font-heading text-2xl font-semibold text-[#E9E9ED] sm:text-3xl">
                  {featuredCreation.title}
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-[#777B89]">
                  {featuredCreation.description}
                </p>
                <div className="mt-6">
                  <Link
                    to={`/works/${featuredCreation.slug}`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-[#9D8BFF] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#08090D] hover:bg-[#b1a2ff]"
                  >
                    <span>OPEN CASE STUDY</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Digital Books Shelf (specifically enriched on /studio/books) */}
        {departmentId === 'books' && publishedBooks.length > 0 && (
          <section className="border-b border-white/10 py-14">
            <h2 className="font-heading text-2xl font-semibold text-[#E9E9ED]">
              Digital Book Publications
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
              {publishedBooks.map((book) => (
                <article
                  key={book.id}
                  className="grid grid-cols-1 gap-5 rounded-2xl border border-white/10 bg-[#11131B] p-6 sm:grid-cols-12"
                >
                  <div className="aspect-[3/4] overflow-hidden rounded-xl sm:col-span-4">
                    <VisualArtwork
                      imageUrl={book.coverImage}
                      visualKind={book.visualKind}
                      alt={book.title}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="flex flex-col justify-between sm:col-span-8">
                    <div>
                      <p className="text-xs text-[#777B89]">
                        {book.category} · {book.pageCount} pages · {book.edition}
                      </p>
                      <h3 className="mt-2 font-heading text-xl font-semibold text-[#E9E9ED]">
                        {book.title}
                      </h3>
                      <p className="mt-2 text-sm text-[#777B89]">{book.summary}</p>
                      <p className="mt-3 rounded-lg border border-white/8 bg-[#08090D] p-3 text-xs italic leading-relaxed text-[#E9E9ED]/85">
                        &ldquo;{book.sampleExcerpt}&rdquo;
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Project Collection & Search */}
        <section className="border-b border-white/10 py-14">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-heading text-2xl font-semibold text-[#E9E9ED]">
              Department Works ({departmentProjects.length})
            </h2>
            <div className="relative w-full sm:w-72">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777B89]"
                aria-hidden="true"
              />
              <label htmlFor="dept-search" className="sr-only">
                Filter works in {department.name}
              </label>
              <input
                id="dept-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Filter ${department.shortName} works...`}
                className="min-h-11 w-full rounded-[10px] border border-white/12 bg-[#11131B] py-2 pl-10 pr-4 text-sm text-[#E9E9ED] placeholder:text-[#777B89] focus:border-[#9D8BFF] focus:outline-none"
              />
            </div>
          </div>

          {departmentProjects.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-white/10 bg-[#11131B] p-10 text-center">
              <p className="text-sm text-[#777B89]">
                No published works match your filter in {department.name}.
              </p>
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="mt-4 min-h-10 rounded-lg bg-[#1B1E29] px-4 py-2 text-xs font-medium text-[#E9E9ED]"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {departmentProjects.map((project) => (
                <ProjectCard key={project.id} project={project} department={department} />
              ))}
            </div>
          )}
        </section>

        {/* Tools & Related Departments */}
        <section className="grid grid-cols-1 gap-10 pt-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-heading text-xl font-semibold text-[#E9E9ED]">
              Department Tooling
            </h2>
            <p className="mt-3 font-mono-tech text-xs leading-relaxed text-[#777B89]">
              {department.tools.join(' · ')}
            </p>
          </div>
          <div className="lg:col-span-7">
            <h2 className="font-heading text-xl font-semibold text-[#E9E9ED]">
              Related Departments
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {relatedDepartments.map((rel) => (
                <Link
                  key={rel.id}
                  to={rel.route}
                  className="rounded-xl border border-white/10 bg-[#11131B] p-4 transition-colors hover:border-[#9D8BFF]/50"
                >
                  <span className="font-mono-tech text-xs text-[#9D8BFF]">{rel.number}</span>
                  <p className="mt-1.5 font-heading text-base font-semibold text-[#E9E9ED]">
                    {rel.name}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
