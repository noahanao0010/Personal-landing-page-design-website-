import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { SEED_IMAGE_PATHS } from '../../data/seed';
import { VisualArtwork } from '../../components/ui/VisualArtwork';
import { EncryptedContactActions } from '../../components/ui/EncryptedContactActions';
import { RevealSection, Tilt3DCard } from '../../components/motion/StudioMotionPrimitives';

const PROCESS_STEPS = [
  {
    step: '01. Concept & Framing',
    detail:
      'Clarifying the purpose, audience, and constraints before writing production code or rendering geometry.',
  },
  {
    step: '02. Visual & Spatial Direction',
    detail:
      'Establishing typographic scales, dark-surface lighting contrast, and responsive layout grids across viewports.',
  },
  {
    step: '03. Engineering & Prototyping',
    detail:
      'Building modular TypeScript interfaces, accessible controls, and hardware-adaptive WebGL or Canvas studies.',
  },
  {
    step: '04. Verification & Publishing',
    detail:
      'Validating forms, state persistence, contrast, and responsive behavior prior to controlled release.',
  },
];

const TOOL_GROUPS = [
  {
    group: 'Web & Interface Systems',
    items: ['TypeScript', 'React', 'Tailwind CSS', 'React Router', 'Zod Validation'],
  },
  {
    group: '3D, Motion & Generative Media',
    items: ['Three.js', 'WebGL2', 'GLSL Shaders', 'Canvas 2D', 'SVG Geometry'],
  },
  {
    group: 'Studio Craft & Publishing',
    items: ['Design Tokens', 'Editorial Grids', 'Interactive Monographs', 'Accessibility WCAG 2.2'],
  },
];

export function AboutPage() {
  const { db } = useStudio();
  const { siteSettings, departments } = db;

  return (
    <div className="bg-[#08090D] pb-24 pt-12 sm:pt-16">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        {/* Studio Introduction */}
        <header className="grid grid-cols-1 gap-10 border-b border-white/10 pb-16 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#9D8BFF]">
              About Ryt_Nao® · Independent Studio
            </p>
            <h1 className="mt-4 font-display text-[38px] font-bold leading-[1.02] tracking-[-0.03em] text-[#E9E9ED] sm:text-[64px] [text-wrap:balance]">
              Where imagination meets disciplined engineering.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#777B89] sm:text-lg">
              {siteSettings.aboutIntro}
            </p>
            <EncryptedContactActions variant="inline" />
          </div>
          <div className="lg:col-span-5">
            <Tilt3DCard className="rounded-2xl" maxTilt={3.5}>
              <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-white/10">
                <VisualArtwork
                  imageUrl={SEED_IMAGE_PATHS.journalSystems}
                  visualKind="image"
                  alt="Architectural anodized aluminum and glass caustic study"
                  priority
                  className="h-full w-full"
                />
              </div>
            </Tilt3DCard>
          </div>
        </header>

        {/* Philosophy & Creative Approach (Editorial Two-Column) */}
        <RevealSection>
          <section className="grid grid-cols-1 gap-12 border-b border-white/10 py-16 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="font-mono-tech text-xs uppercase tracking-widest text-[#777B89]">
                Philosophy
              </p>
              <h2 className="mt-3 font-heading text-2xl font-semibold text-[#E9E9ED] sm:text-3xl">
                Restraint as a creative amplifier
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-[#E9E9ED]/85 sm:text-base">
                {siteSettings.aboutPhilosophy}
              </p>
            </div>
            <div className="lg:col-span-6">
              <p className="font-mono-tech text-xs uppercase tracking-widest text-[#777B89]">
                Creative Approach
              </p>
              <h2 className="mt-3 font-heading text-2xl font-semibold text-[#E9E9ED] sm:text-3xl">
                From prototype to resilient craft
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-[#E9E9ED]/85 sm:text-base">
                {siteSettings.aboutApproach}
              </p>
            </div>
          </section>
        </RevealSection>

        {/* Disciplines */}
        <RevealSection>
          <section className="border-b border-white/10 py-16">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono-tech text-xs uppercase tracking-widest text-[#777B89]">
                  Disciplines
                </p>
                <h2 className="mt-2 font-heading text-3xl font-semibold text-[#E9E9ED]">
                  Eight Creative Pillars
                </h2>
              </div>
              <Link
                to="/studio"
                className="text-sm font-semibold text-[#9D8BFF] hover:text-[#b1a2ff]"
              >
                Visit Studio Directory →
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {departments.map((dept) => (
                <Tilt3DCard key={dept.id} className="h-full rounded-xl" maxTilt={4}>
                  <Link
                    to={dept.route}
                    className="flex h-full flex-col rounded-xl border border-white/10 bg-[#11131B] p-5 transition-colors hover:border-[#9D8BFF]/45"
                  >
                    <span className="font-mono-tech text-xs text-[#9D8BFF]">{dept.number}</span>
                    <h3 className="mt-2 font-heading text-lg font-semibold text-[#E9E9ED]">
                      {dept.name}
                    </h3>
                    <p className="mt-1.5 text-sm text-[#777B89]">{dept.tagline}</p>
                  </Link>
                </Tilt3DCard>
              ))}
            </div>
          </section>
        </RevealSection>

        {/* Working Process & Tools */}
        <section className="grid grid-cols-1 gap-12 border-b border-white/10 py-16 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[#777B89]">
              Working Process
            </p>
            <h2 className="mt-2 font-heading text-3xl font-semibold text-[#E9E9ED]">
              How creations take form
            </h2>
            <div className="mt-8 space-y-6">
              {PROCESS_STEPS.map((item) => (
                <div key={item.step} className="border-b border-white/8 pb-5 last:border-b-0">
                  <h3 className="font-heading text-lg font-semibold text-[#E9E9ED]">{item.step}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#777B89]">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[#777B89]">
              Tools &amp; Technologies
            </p>
            <h2 className="mt-2 font-heading text-3xl font-semibold text-[#E9E9ED]">
              Core Stack
            </h2>
            <div className="mt-8 space-y-6 rounded-2xl border border-white/10 bg-[#11131B] p-6">
              {TOOL_GROUPS.map((group) => (
                <div key={group.group}>
                  <h3 className="text-sm font-semibold text-[#E9E9ED]">{group.group}</h3>
                  <p className="mt-2 font-mono-tech text-xs leading-relaxed text-[#777B89]">
                    {group.items.join(' · ')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Collaboration CTA */}
        <section className="pt-16">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-white/10 bg-[#11131B] p-8 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-heading text-2xl font-semibold text-[#E9E9ED]">
                Interested in collaborating with Ryt_Nao?
              </h2>
              <p className="mt-2 text-sm text-[#777B89]">
                Share your brief via our enquiry form or connect via an encrypted channel.
              </p>
              <EncryptedContactActions variant="inline" />
            </div>
            <Link
              to="/contact"
              className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-[10px] bg-[#9D8BFF] px-6 py-3 text-xs font-semibold tracking-wider text-[#08090D] hover:bg-[#b1a2ff]"
            >
              <span>GET IN TOUCH</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
