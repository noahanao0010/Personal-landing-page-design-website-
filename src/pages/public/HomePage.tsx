import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { SignatureSculpture3D } from '../../components/three/SignatureSculpture3D';
import { ErrorBoundary } from '../../components/ui/ErrorBoundary';
import { ProjectCard } from '../../components/ui/ProjectCard';
import { VisualArtwork } from '../../components/ui/VisualArtwork';

export function HomePage() {
  const { db } = useStudio();
  const { siteSettings, projects, departments, articles, experiments } = db;

  const publishedProjects = projects.filter((p) => p.status === 'published');
  const featuredProjects = siteSettings.featuredProjectIds
    .map((id) => publishedProjects.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const visibleProjects =
    featuredProjects.length > 0 ? featuredProjects : publishedProjects.slice(0, 3);

  const visibleDepartments = departments.filter((d) => d.visible);
  const previewArticles = articles
    .filter((a) => a.status === 'published')
    .slice(0, siteSettings.journalPreviewCount || 3);
  const featuredExperiment =
    experiments.find((e) => e.featured && e.status === 'published') ?? experiments[0];

  return (
    <div className="-mt-20">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden border-b border-white/10 bg-[#08090D] pt-28 pb-16 sm:pt-32 sm:pb-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 75% 32%, rgba(157, 139, 255, 0.14) 0%, rgba(17, 19, 27, 0.35) 38%, rgba(8, 9, 13, 0) 70%)',
          }}
        />

        <div className="relative mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:px-12">
          <div className="lg:col-span-7">
            <p className="font-mono-tech text-xs tracking-[0.14em] text-[#9D8BFF]">
              {siteSettings.positioning}
            </p>
            <h1 className="mt-5 max-w-4xl font-display text-[44px] font-bold leading-[0.95] tracking-[-0.04em] text-[#E9E9ED] sm:text-[68px] lg:text-[96px] [text-wrap:balance]">
              {siteSettings.heroHeadline}
            </h1>
            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-[#777B89] sm:text-base">
              {siteSettings.heroSupportingCopy}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                to="/works"
                className="inline-flex min-h-12 items-center gap-2.5 rounded-[10px] bg-[#9D8BFF] px-6 py-3 text-xs font-semibold tracking-wider text-[#08090D] transition-colors hover:bg-[#b1a2ff] whitespace-nowrap"
              >
                <span>{siteSettings.primaryCtaLabel}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/studio"
                className="inline-flex min-h-12 items-center gap-2.5 rounded-[10px] border border-white/15 bg-[#11131B] px-6 py-3 text-xs font-semibold tracking-wider text-[#E9E9ED] transition-colors hover:border-white/30 hover:bg-[#1B1E29] whitespace-nowrap"
              >
                <span>{siteSettings.secondaryCtaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <ErrorBoundary fallbackTitle="3D sculpture stage unavailable">
              <SignatureSculpture3D mode={siteSettings.heroArtworkMode} />
            </ErrorBoundary>
          </div>
        </div>
      </section>

      {/* 2. Studio Introduction */}
      <section className="border-b border-white/10 bg-[#08090D] py-20 sm:py-24">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:px-12">
          <div className="lg:col-span-4">
            <p className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#777B89]">
              01 · Studio Overview
            </p>
            <h2 className="mt-3 font-heading text-3xl font-semibold tracking-tight text-[#E9E9ED] sm:text-4xl">
              Three connected environments.
            </h2>
          </div>
          <div className="lg:col-span-8">
            <p className="max-w-3xl text-base leading-relaxed text-[#E9E9ED]/90 sm:text-lg">
              {siteSettings.aboutIntro}
            </p>
            <div className="mt-8 grid grid-cols-1 gap-6 border-t border-white/10 pt-8 sm:grid-cols-3">
              <div>
                <h3 className="font-heading text-base font-semibold text-[#E9E9ED]">
                  The Exhibition
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#777B89]">
                  Public portfolio, case studies, and editorial monographs engineered for clarity.
                </p>
              </div>
              <div>
                <h3 className="font-heading text-base font-semibold text-[#E9E9ED]">
                  The Laboratory
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#777B89]">
                  Eight specialized creative departments, curated resource library, and real-time coding lab.
                </p>
              </div>
              <div>
                <h3 className="font-heading text-base font-semibold text-[#E9E9ED]">
                  The Control Room
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#777B89]">
                  Structured publishing workspace for managing works, metadata, and site configuration.
                </p>
              </div>
            </div>
            <div className="mt-8">
              <Link
                to="/about"
                className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#9D8BFF] transition-colors hover:text-[#b1a2ff]"
              >
                <span>Read studio philosophy</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Selected Creations */}
      <section className="border-b border-white/10 bg-[#08090D] py-20 sm:py-24">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#777B89]">
                02 · Selected Creations
              </p>
              <h2 className="mt-3 font-heading text-[30px] font-semibold tracking-tight text-[#E9E9ED] sm:text-[44px]">
                Featured Works
              </h2>
            </div>
            <Link
              to="/works"
              className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-white/12 bg-[#11131B] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#E9E9ED] transition-colors hover:border-white/30"
            >
              <span>VIEW ALL WORKS</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {visibleProjects.map((project, idx) => {
              const dept = departments.find((d) => d.id === project.departmentId);
              const spanClass =
                idx === 0 && visibleProjects.length >= 2
                  ? 'lg:col-span-7'
                  : idx === 1 && visibleProjects.length >= 2
                    ? 'lg:col-span-5'
                    : 'lg:col-span-6';
              return (
                <div key={project.id} className={spanClass}>
                  <ProjectCard
                    project={project}
                    department={dept}
                    featuredAspect={idx === 0}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Creative Departments */}
      <section className="border-b border-white/10 bg-[#08090D] py-20 sm:py-24">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#777B89]">
                03 · The Laboratory
              </p>
              <h2 className="mt-3 font-heading text-[30px] font-semibold tracking-tight text-[#E9E9ED] sm:text-[44px]">
                Creative Departments
              </h2>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/studio/assets"
                className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-white/12 bg-[#11131B] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#E9E9ED] transition-colors hover:border-white/30"
              >
                <span>ASSET LIBRARY</span>
              </Link>
              <Link
                to="/studio"
                className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-[#1B1E29] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#9D8BFF] transition-colors hover:bg-white/10"
              >
                <span>ALL DEPARTMENTS</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {visibleDepartments.map((dept) => {
              const count = publishedProjects.filter((p) => p.departmentId === dept.id).length;
              return (
                <Link
                  key={dept.id}
                  to={dept.route}
                  className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#11131B] p-6 transition-colors hover:border-[#9D8BFF]/50"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#777B89]">
                      <span className="font-mono-tech">{dept.number}</span>
                      <span className="tabular-nums">{count} {count === 1 ? 'work' : 'works'}</span>
                    </div>
                    <h3 className="mt-5 font-heading text-xl font-semibold text-[#E9E9ED] transition-colors group-hover:text-[#9D8BFF]">
                      {dept.name}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#777B89]">
                      {dept.tagline}
                    </p>
                  </div>
                  <div className="mt-6 flex items-center justify-between border-t border-white/8 pt-4 text-xs text-[#E9E9ED]">
                    <span>Explore discipline</span>
                    <ArrowUpRight className="h-4 w-4 text-[#777B89] group-hover:text-[#9D8BFF]" aria-hidden="true" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Laboratory / Playground Feature */}
      {featuredExperiment && (
        <section className="border-b border-white/10 bg-[#08090D] py-20 sm:py-24">
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
            <div className="grid grid-cols-1 items-center gap-10 rounded-2xl border border-white/10 bg-[#11131B] p-6 sm:p-10 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <p className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#9D8BFF]">
                  04 · Interactive Playground
                </p>
                <h2 className="mt-3 font-heading text-3xl font-semibold tracking-tight text-[#E9E9ED] sm:text-4xl">
                  {featuredExperiment.title}
                </h2>
                <p className="mt-4 text-[15px] leading-relaxed text-[#777B89] sm:text-base">
                  {featuredExperiment.description}
                </p>
                <p className="mt-4 text-xs text-[#777B89]">
                  {featuredExperiment.engine} · {featuredExperiment.supportedDevices}
                </p>
                <div className="mt-7">
                  <Link
                    to="/playground"
                    className="inline-flex min-h-12 items-center gap-2 rounded-[10px] bg-[#9D8BFF] px-6 py-3 text-xs font-semibold tracking-wider text-[#08090D] transition-colors hover:bg-[#b1a2ff]"
                  >
                    <span>OPEN PLAYGROUND</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
              <div className="lg:col-span-6">
                <div className="aspect-[16/10] overflow-hidden rounded-xl border border-white/10">
                  <VisualArtwork
                    visualKind="waveform_field"
                    alt="Harmonic wave lattice generative preview"
                    title="Live Sandbox Available in Playground"
                    className="h-full w-full"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 6. Journal Preview */}
      <section className="border-b border-white/10 bg-[#08090D] py-20 sm:py-24">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#777B89]">
                05 · Editorial &amp; Research
              </p>
              <h2 className="mt-3 font-heading text-[30px] font-semibold tracking-tight text-[#E9E9ED] sm:text-[44px]">
                Journal Notes
              </h2>
            </div>
            <Link
              to="/journal"
              className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-white/12 bg-[#11131B] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#E9E9ED] transition-colors hover:border-white/30"
            >
              <span>ALL ARTICLES</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {previewArticles.map((article) => (
              <article
                key={article.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#11131B] transition-colors hover:border-white/22"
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
                    <h3 className="mt-3 font-heading text-xl font-semibold text-[#E9E9ED] transition-colors group-hover:text-[#9D8BFF]">
                      {article.title}
                    </h3>
                    <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-[#777B89]">
                      {article.subtitle}
                    </p>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Contact CTA */}
      <section className="bg-[#08090D] py-20 sm:py-28">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col items-start justify-between gap-8 rounded-2xl border border-white/10 bg-[#11131B] p-8 sm:p-12 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <p className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#777B89]">
                06 · Collaboration
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#E9E9ED] sm:text-5xl [text-wrap:balance]">
                Have an ambitious digital creation in mind?
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#777B89] sm:text-base">
                {siteSettings.contactAvailability} · Direct line {siteSettings.studioPhone} or{' '}
                <a
                  href={`mailto:${siteSettings.studioEmail}`}
                  className="text-[#E9E9ED] underline decoration-white/25 underline-offset-4 hover:text-[#9D8BFF]"
                >
                  {siteSettings.studioEmail}
                </a>
                .
              </p>
            </div>
            <Link
              to="/contact"
              className="inline-flex min-h-12 shrink-0 items-center gap-2.5 rounded-[10px] bg-[#9D8BFF] px-7 py-3.5 text-xs font-semibold tracking-wider text-[#08090D] transition-colors hover:bg-[#b1a2ff]"
            >
              <span>START A CONVERSATION</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
