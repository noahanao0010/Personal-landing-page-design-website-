import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { Department, LifecycleStage, Project } from '../../types/studio';
import { VisualArtwork } from './VisualArtwork';
import { Tilt3DCard } from '../motion/StudioMotionPrimitives';

const LIFECYCLE_LABELS: Record<LifecycleStage, string> = {
  concept: 'Concept Study',
  in_development: 'In Development',
  prototype: 'Prototype',
  review: 'Review & Testing',
  completed: 'Completed',
  archived: 'Archived',
};

export function formatLifecycleStage(stage: LifecycleStage): string {
  return LIFECYCLE_LABELS[stage] ?? stage;
}

interface ProjectCardProps {
  project: Project;
  department?: Department;
  featuredAspect?: boolean;
}

export function ProjectCard({
  project,
  department,
  featuredAspect = false,
}: ProjectCardProps) {
  return (
    <Tilt3DCard className="h-full rounded-2xl" maxTilt={4}>
      <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#11131B] transition-colors duration-200 hover:border-[#9D8BFF]/40">
        <Link
          to={`/works/${project.slug}`}
          className="flex h-full flex-col focus-visible:outline-none"
        >
          <div
            className={`relative w-full overflow-hidden bg-[#1B1E29] ${
              featuredAspect ? 'aspect-[16/10]' : 'aspect-[4/3]'
            }`}
          >
            <VisualArtwork
              imageUrl={project.thumbnail}
              visualKind={project.visualKind}
              alt={`${project.title} preview`}
              accentHex={department?.accentHex}
              className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
          </div>

          <div className="flex flex-1 flex-col justify-between p-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#777B89]">
                <span>{department?.name ?? project.projectType}</span>
                <span aria-hidden="true">·</span>
                <span>{formatLifecycleStage(project.lifecycleStage)}</span>
              </div>

              <div className="mt-3 flex items-start justify-between gap-4">
                <h3 className="font-heading text-xl font-semibold tracking-tight text-[#E9E9ED] transition-colors group-hover:text-[#9D8BFF] sm:text-2xl">
                  {project.title}
                </h3>
                <ArrowUpRight
                  className="mt-1 h-5 w-5 shrink-0 text-[#777B89] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#9D8BFF]"
                  aria-hidden="true"
                />
              </div>

              <p className="mt-2.5 line-clamp-2 text-[15px] leading-relaxed text-[#777B89]">
                {project.summary}
              </p>
            </div>

            <div className="mt-5 border-t border-white/8 pt-4 text-xs text-[#777B89]">
              <span className="font-mono-tech">{project.tools.slice(0, 3).join(' · ')}</span>
            </div>
          </div>
        </Link>
      </article>
    </Tilt3DCard>
  );
}
