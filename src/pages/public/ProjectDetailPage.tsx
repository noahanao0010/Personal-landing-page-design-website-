import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { VisualArtwork } from '../../components/ui/VisualArtwork';
import { formatLifecycleStage, ProjectCard } from '../../components/ui/ProjectCard';

export function ProjectDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { db } = useStudio();

  const project = db.projects.find((p) => p.slug === slug && p.status === 'published');

  if (!project) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-24 text-center">
        <p className="font-mono-tech text-xs uppercase tracking-widest text-[#9D8BFF]">
          Creation Not Found
        </p>
        <h1 className="mt-4 font-display text-3xl font-bold text-[#E9E9ED] sm:text-5xl">
          This project is unavailable
        </h1>
        <p className="mt-4 text-sm text-[#777B89]">
          It may still be in Draft state inside the Control Room or its URL slug may have changed.
        </p>
        <Link
          to="/works"
          className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-[#9D8BFF] px-5 py-2.5 text-xs font-semibold tracking-wider text-[#08090D]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Works</span>
        </Link>
      </div>
    );
  }

  const department = db.departments.find((d) => d.id === project.departmentId);
  const relatedProjects = db.projects
    .filter(
      (p) =>
        p.id !== project.id &&
        p.status === 'published' &&
        (p.departmentId === project.departmentId || p.featured),
    )
    .slice(0, 2);

  return (
    <article className="bg-[#08090D] pb-24 pt-10 sm:pt-14">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-3 text-xs text-[#777B89]">
          <Link
            to="/works"
            className="inline-flex min-h-10 items-center gap-2 text-[#E9E9ED] transition-colors hover:text-[#9D8BFF]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Works</span>
          </Link>
          {department && (
            <>
              <span aria-hidden="true">/</span>
              <Link to={department.route} className="hover:text-[#E9E9ED]">
                {department.name}
              </Link>
            </>
          )}
        </nav>

        <header className="max-w-4xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#777B89]">
            <span>{project.projectType}</span>
            <span aria-hidden="true">·</span>
            <span>{formatLifecycleStage(project.lifecycleStage)}</span>
            {project.isDemo && (
              <>
                <span aria-hidden="true">·</span>
                <span>Demonstration Case Study</span>
              </>
            )}
          </div>
          <h1 className="mt-4 font-display text-[38px] font-bold leading-[1.03] tracking-[-0.03em] text-[#E9E9ED] sm:text-[64px] [text-wrap:balance]">
            {project.title}
          </h1>
          <p className="mt-5 text-base leading-relaxed text-[#777B89] sm:text-xl">
            {project.summary}
          </p>
        </header>

        {/* Hero Media */}
        <div className="mt-10 aspect-[16/9] max-h-[640px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#11131B]">
          <VisualArtwork
            imageUrl={project.heroMedia}
            visualKind={project.visualKind}
            alt={`${project.title} hero presentation`}
            accentHex={department?.accentHex}
            priority
            className="h-full w-full"
          />
        </div>

        {/* Metadata Strip */}
        <section
          aria-label="Project specifications"
          className="mt-10 grid grid-cols-1 gap-6 border-y border-white/10 py-8 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[#777B89]">
              Department
            </p>
            <p className="mt-2 text-sm font-medium text-[#E9E9ED]">
              {department?.name ?? project.projectType}
            </p>
          </div>
          <div>
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[#777B89]">
              Role
            </p>
            <p className="mt-2 text-sm font-medium text-[#E9E9ED]">{project.role}</p>
          </div>
          <div>
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[#777B89]">
              Tools &amp; Stack
            </p>
            <p className="mt-2 font-mono-tech text-xs leading-relaxed text-[#E9E9ED]">
              {project.tools.join(' · ')}
            </p>
          </div>
          <div>
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[#777B89]">
              Timeline &amp; Status
            </p>
            <p className="mt-2 text-sm font-medium text-[#E9E9ED]">
              {project.timeline ? `${project.timeline} · ` : ''}
              {formatLifecycleStage(project.lifecycleStage)}
            </p>
          </div>
        </section>

        {/* Description & Process */}
        <section className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="font-heading text-2xl font-semibold text-[#E9E9ED]">
              Overview &amp; Intent
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[#E9E9ED]/85 sm:text-base">
              {project.description}
            </p>
          </div>
          <div className="lg:col-span-6">
            <h2 className="font-heading text-2xl font-semibold text-[#E9E9ED]">
              Process &amp; Craft
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[#E9E9ED]/85 sm:text-base">
              {project.process}
            </p>
            {project.tags.length > 0 && (
              <p className="mt-6 text-xs text-[#777B89]">
                Tags: <span className="text-[#E9E9ED]">{project.tags.join(' · ')}</span>
              </p>
            )}
          </div>
        </section>

        {/* Gallery */}
        {project.gallery.length > 0 && (
          <section className="mt-16 space-y-8">
            <h2 className="font-heading text-2xl font-semibold text-[#E9E9ED]">
              Visual Documentation
            </h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {project.gallery.map((frame) => (
                <figure
                  key={frame.id}
                  className="overflow-hidden rounded-2xl border border-white/10 bg-[#11131B]"
                >
                  <div className="aspect-[16/10] w-full">
                    <VisualArtwork
                      imageUrl={frame.imageUrl}
                      visualKind={frame.visualKind}
                      alt={frame.caption}
                      accentHex={department?.accentHex}
                      className="h-full w-full"
                    />
                  </div>
                  <figcaption className="border-t border-white/8 px-5 py-4 text-xs leading-relaxed text-[#777B89]">
                    {frame.caption}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* Related Projects */}
        {relatedProjects.length > 0 && (
          <section className="mt-20 border-t border-white/10 pt-14">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-heading text-2xl font-semibold text-[#E9E9ED]">
                Related Creations
              </h2>
              <Link
                to="/works"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9D8BFF] hover:text-[#b1a2ff]"
              >
                <span>All works</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              {relatedProjects.map((rel) => (
                <ProjectCard
                  key={rel.id}
                  project={rel}
                  department={db.departments.find((d) => d.id === rel.departmentId)}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
