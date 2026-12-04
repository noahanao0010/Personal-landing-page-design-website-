import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Package } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { VisualArtwork } from '../../components/ui/VisualArtwork';
import { StaggerGrid, StaggerItem, Tilt3DCard } from '../../components/motion/StudioMotionPrimitives';

export function StudioPage() {
  const { db } = useStudio();
  const publishedProjects = db.projects.filter((p) => p.status === 'published');

  return (
    <div className="bg-[#08090D] pb-24 pt-12 sm:pt-16">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <header className="grid grid-cols-1 gap-8 border-b border-white/10 pb-14 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#9D8BFF]">
              The Laboratory · Eight Creative Disciplines
            </p>
            <h1 className="mt-4 font-display text-[38px] font-bold leading-[1.02] tracking-[-0.03em] text-[#E9E9ED] sm:text-[72px]">
              Creative Studio
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#777B89] sm:text-lg">
              Each department inside Ryt_Nao operates with its own visual direction, specialized
              tooling, and curated works—connected to our sample Asset Library and interactive
              Playground.
            </p>
          </div>
          <div className="flex flex-col justify-end lg:col-span-4 lg:items-end">
            <Link
              to="/studio/assets"
              className="inline-flex min-h-12 items-center gap-3 rounded-[10px] border border-white/15 bg-[#11131B] px-5 py-3 text-xs font-semibold tracking-wider text-[#E9E9ED] transition-colors hover:border-[#9D8BFF]"
            >
              <Package className="h-4 w-4 text-[#9D8BFF]" aria-hidden="true" />
              <span>DIGITAL ASSET LIBRARY</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </header>

        {/* 8 Department Cards */}
        <StaggerGrid className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
          {db.departments.map((dept) => {
            const deptProjects = publishedProjects.filter((p) => p.departmentId === dept.id);
            return (
              <StaggerItem key={dept.id}>
                <Tilt3DCard className="h-full rounded-2xl" maxTilt={3.5}>
                  <article className="group h-full overflow-hidden rounded-2xl border border-white/10 bg-[#11131B] transition-colors hover:border-[#9D8BFF]/45">
                    <Link to={dept.route} className="grid h-full grid-cols-1 sm:grid-cols-12">
                      <div className="aspect-[16/10] overflow-hidden sm:col-span-5 sm:aspect-auto">
                        <VisualArtwork
                          visualKind={dept.visualKind}
                          alt={`${dept.name} visual direction`}
                          accentHex={dept.accentHex}
                          className="h-full w-full transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                      </div>
                      <div className="flex flex-col justify-between p-6 sm:col-span-7">
                        <div>
                          <div className="flex items-center justify-between text-xs text-[#777B89]">
                            <span className="font-mono-tech text-[#9D8BFF]">
                              Department {dept.number}
                            </span>
                            <span className="tabular-nums">
                              {deptProjects.length}{' '}
                              {deptProjects.length === 1 ? 'project' : 'projects'}
                            </span>
                          </div>
                          <h2 className="mt-3 font-heading text-2xl font-semibold text-[#E9E9ED] transition-colors group-hover:text-[#9D8BFF]">
                            {dept.name}
                          </h2>
                          <p className="mt-2.5 text-sm leading-relaxed text-[#777B89]">
                            {dept.tagline}
                          </p>
                          <p className="mt-3 text-xs text-[#777B89]">
                            Direction: {dept.artworkDirection}
                          </p>
                        </div>

                        <div className="mt-6 flex items-center justify-between border-t border-white/8 pt-4 text-xs">
                          <span className="font-mono-tech text-[#777B89]">
                            {dept.tools.slice(0, 3).join(' · ')}
                          </span>
                          <ArrowUpRight
                            className="h-4 w-4 shrink-0 text-[#E9E9ED] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#9D8BFF]"
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    </Link>
                  </article>
                </Tilt3DCard>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </div>
    </div>
  );
}
