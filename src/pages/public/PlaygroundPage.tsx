import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Maximize2, Minimize2, Pause, Play, RotateCcw } from 'lucide-react';
import { useStudio } from '../../context/StudioContext';
import { Experiment } from '../../types/studio';
import { SignatureSculpture3D } from '../../components/three/SignatureSculpture3D';
import { Tilt3DCard } from '../../components/motion/StudioMotionPrimitives';

function HarmonicFieldCanvas({
  frequency,
  amplitude,
  paused,
}: {
  frequency: number;
  amplitude: number;
  paused: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5, active: false });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frameId = 0;
    let phase = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(320, Math.floor(rect.width * dpr));
      canvas.height = Math.max(220, Math.floor(rect.height * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#08090D';
      ctx.fillRect(0, 0, w, h);

      const rows = 18;
      const cols = 48;
      const px = pointerRef.current.x * w;
      const py = pointerRef.current.y * h;

      for (let r = 0; r < rows; r++) {
        const baseY = (h * 0.14) + (r / (rows - 1)) * (h * 0.72);
        ctx.beginPath();
        for (let c = 0; c <= cols; c++) {
          const x = (c / cols) * w;
          const dist = pointerRef.current.active
            ? Math.hypot(x - px, baseY - py)
            : 9999;
          const influence = Math.max(0, 1 - dist / (w * 0.28));
          const wave =
            Math.sin((c / cols) * Math.PI * frequency + phase + r * 0.35) * amplitude +
            influence * 28 * Math.sin(phase * 2.2);
          const y = baseY + wave;
          if (c === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = r % 4 === 0 ? '#9D8BFF' : 'rgba(233, 233, 237, 0.24)';
        ctx.lineWidth = r % 4 === 0 ? 2.2 : 1.1;
        ctx.stroke();
      }
    };

    draw();

    const tick = () => {
      if (!paused && !reducedMotion) {
        phase += 0.035;
      }
      draw();
      if (!paused && !reducedMotion) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    if (!paused && !reducedMotion) {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
    };
  }, [frequency, amplitude, paused]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="playground-canvas"
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: (e.clientX - rect.left) / rect.width,
          y: (e.clientY - rect.top) / rect.height,
          active: true,
        };
      }}
      onPointerLeave={() => {
        pointerRef.current.active = false;
      }}
      className="h-full w-full cursor-crosshair rounded-xl"
    />
  );
}

function ParticleAttractorCanvas({
  damping,
  paused,
  impulseSeed,
}: {
  damping: number;
  paused: boolean;
  impulseSeed: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetRef = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const particles = Array.from({ length: 110 }).map((_, i) => {
      const angle = (i / 110) * Math.PI * 2;
      const radius = 0.14 + (i % 5) * 0.06;
      return {
        x: 0.5 + Math.cos(angle) * radius,
        y: 0.5 + Math.sin(angle) * radius,
        vx: (Math.sin(i * 1.7) * 0.002),
        vy: (Math.cos(i * 2.3) * 0.002),
        accent: i % 6 === 0,
      };
    });

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(320, Math.floor(rect.width * dpr));
      canvas.height = Math.max(220, Math.floor(rect.height * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    let frameId = 0;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#08090D';
      ctx.fillRect(0, 0, w, h);

      for (const p of particles) {
        const dx = targetRef.current.x - p.x;
        const dy = targetRef.current.y - p.y;
        p.vx = (p.vx + dx * 0.0018) * damping;
        p.vy = (p.vy + dy * 0.0018) * damping;
        p.x += p.vx;
        p.y += p.vy;

        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.accent ? 3.2 : 2, 0, Math.PI * 2);
        ctx.fillStyle = p.accent ? '#9D8BFF' : 'rgba(233, 233, 237, 0.72)';
        ctx.fill();
      }
    };

    draw();

    const tick = () => {
      draw();
      if (!paused && !reducedMotion) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    if (!paused && !reducedMotion) {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
    };
  }, [damping, paused, impulseSeed]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="playground-canvas"
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        targetRef.current = {
          x: (e.clientX - rect.left) / rect.width,
          y: (e.clientY - rect.top) / rect.height,
        };
      }}
      className="h-full w-full cursor-pointer rounded-xl"
    />
  );
}

function KineticTypographyStage({ intensity }: { intensity: number }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const glyphs = ['R', 'Y', 'T', '_', 'N', 'A', 'O', '®', '0', '1', '3', 'D'];

  return (
    <div
      data-testid="playground-typography-stage"
      className="grid h-full w-full grid-cols-4 gap-3 rounded-xl bg-[#08090D] p-6 sm:grid-cols-6"
    >
      {glyphs.map((glyph, idx) => {
        const distance = hoverIdx === null ? 9 : Math.abs(hoverIdx - idx);
        const scale = distance === 0 ? 1 + intensity * 0.08 : distance === 1 ? 1 + intensity * 0.03 : 1;
        return (
          <button
            key={`${glyph}-${idx}`}
            type="button"
            onMouseEnter={() => setHoverIdx(idx)}
            onFocus={() => setHoverIdx(idx)}
            onClick={() => setHoverIdx(idx)}
            style={{ transform: `scale(${scale})` }}
            className={`flex items-center justify-center rounded-xl border transition-transform duration-150 ${
              hoverIdx === idx
                ? 'border-[#9D8BFF] bg-[#1B1E29] text-[#9D8BFF]'
                : 'border-white/10 bg-[#11131B] text-[#E9E9ED]'
            } font-display text-3xl font-bold sm:text-4xl`}
          >
            {glyph}
          </button>
        );
      })}
    </div>
  );
}

export function PlaygroundPage() {
  const { db } = useStudio();
  const shouldReduceMotion = useReducedMotion();
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [activeExperiment, setActiveExperiment] = useState<Experiment | null>(
    db.experiments.find((e) => e.featured) ?? db.experiments[0] ?? null,
  );
  const [stageLaunched, setStageLaunched] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [frequency, setFrequency] = useState(4);
  const [amplitude, setAmplitude] = useState(18);
  const [damping, setDamping] = useState(0.96);
  const [impulseSeed, setImpulseSeed] = useState(0);

  const categories = ['All', 'Generative Art', 'Particles', 'Interactive Typography', 'WebGL / Spatial'];

  const filteredExperiments = useMemo(
    () =>
      db.experiments.filter(
        (exp) =>
          exp.status === 'published' &&
          (categoryFilter === 'All' || exp.category === categoryFilter),
      ),
    [db.experiments, categoryFilter],
  );

  const handleLaunch = (exp: Experiment) => {
    setActiveExperiment(exp);
    setStageLaunched(true);
    setPaused(false);
  };

  return (
    <div className="bg-[#08090D] pb-24 pt-12 sm:pt-16">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <header className="border-b border-white/10 pb-10">
          <p className="font-mono-tech text-xs uppercase tracking-[0.14em] text-[#9D8BFF]">
            The Laboratory · Interactive Sandbox
          </p>
          <h1 className="mt-4 font-display text-[38px] font-bold leading-none tracking-[-0.03em] text-[#E9E9ED] sm:text-[72px]">
            Playground
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[#777B89]">
            Self-contained creative coding experiments running locally in your browser without
            external API keys. Launch any study below to adjust parameters in real time.
          </p>
        </header>

        {/* Active Experiment Stage */}
        {activeExperiment && (
          <section
            aria-label="Interactive experiment stage"
            className={`mt-10 rounded-2xl border border-white/12 bg-[#11131B] p-5 sm:p-7 ${
              fullscreen ? 'fixed inset-4 z-50 flex flex-col justify-between overflow-auto' : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="font-mono-tech text-xs text-[#9D8BFF]">
                  {activeExperiment.category} · {activeExperiment.engine}
                </p>
                <h2 className="mt-1 font-heading text-xl font-semibold text-[#E9E9ED] sm:text-2xl">
                  {activeExperiment.title}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {stageLaunched ? (
                  <>
                    {activeExperiment.interactiveKind !== 'kinetic_type' &&
                      activeExperiment.interactiveKind !== 'shader_lattice' && (
                        <button
                          type="button"
                          onClick={() => setPaused((p) => !p)}
                          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/12 bg-[#1B1E29] px-3.5 py-2 text-xs font-medium text-[#E9E9ED]"
                        >
                          {paused ? (
                            <>
                              <Play className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Resume</span>
                            </>
                          ) : (
                            <>
                              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Pause</span>
                            </>
                          )}
                        </button>
                      )}
                    <button
                      type="button"
                      onClick={() => {
                        setFrequency(4);
                        setAmplitude(18);
                        setDamping(0.96);
                        setImpulseSeed((s) => s + 1);
                      }}
                      className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/12 bg-[#1B1E29] px-3.5 py-2 text-xs font-medium text-[#E9E9ED]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reset</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFullscreen((f) => !f)}
                      aria-label={fullscreen ? 'Exit expanded stage' : 'Expand stage'}
                      className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/12 bg-[#1B1E29] px-3.5 py-2 text-xs font-medium text-[#E9E9ED]"
                    >
                      {fullscreen ? (
                        <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{fullscreen ? 'Exit Full' : 'Expand'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStageLaunched(false);
                        setFullscreen(false);
                      }}
                      className="min-h-10 rounded-lg border border-[#ED777F]/35 px-3.5 py-2 text-xs font-medium text-[#ED777F] hover:bg-[#ED777F]/10"
                    >
                      Exit Stage
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setStageLaunched(true)}
                    className="min-h-10 rounded-lg bg-[#9D8BFF] px-4 py-2 text-xs font-semibold text-[#08090D]"
                  >
                    Launch Experiment
                  </button>
                )}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className={fullscreen ? 'min-h-[420px] lg:col-span-9' : 'h-[340px] sm:h-[420px] lg:col-span-8'}>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${activeExperiment.id}-${stageLaunched ? 'live' : 'off'}`}
                    initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.985 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.985 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="h-full w-full"
                  >
                    {!stageLaunched ? (
                      <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-[#08090D] p-6 text-center">
                        <p className="font-heading text-lg font-semibold text-[#E9E9ED]">
                          Experiment paused and unloaded
                        </p>
                        <p className="mt-2 max-w-md text-xs text-[#777B89]">
                          Use Launch Experiment to initialize the interactive canvas again.
                        </p>
                      </div>
                    ) : activeExperiment.interactiveKind === 'harmonic_field' ? (
                      <HarmonicFieldCanvas
                        frequency={frequency}
                        amplitude={amplitude}
                        paused={paused}
                      />
                    ) : activeExperiment.interactiveKind === 'particle_constellation' ? (
                      <ParticleAttractorCanvas
                        damping={damping}
                        paused={paused}
                        impulseSeed={impulseSeed}
                      />
                    ) : activeExperiment.interactiveKind === 'kinetic_type' ? (
                      <KineticTypographyStage intensity={frequency} />
                    ) : (
                      <SignatureSculpture3D
                        mode="interactive_3d"
                        compact
                        enableZoom
                        defaultFinish="obsidian_violet"
                        stageLabel="WebGL Spatial Shader Lab"
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#08090D] p-5 lg:col-span-4">
                <div>
                  <h3 className="font-heading text-base font-semibold text-[#E9E9ED]">
                    Experiment Controls &amp; Info
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#777B89]">
                    {activeExperiment.description}
                  </p>

                  {stageLaunched && activeExperiment.interactiveKind === 'harmonic_field' && (
                    <div className="mt-6 space-y-4 border-t border-white/10 pt-5">
                      <div>
                        <label
                          htmlFor="freq-slider"
                          className="flex justify-between text-xs text-[#E9E9ED]"
                        >
                          <span>Harmonic Frequency</span>
                          <span className="font-mono-tech tabular-nums">{frequency}</span>
                        </label>
                        <input
                          id="freq-slider"
                          type="range"
                          min={1}
                          max={10}
                          value={frequency}
                          onChange={(e) => setFrequency(Number(e.target.value))}
                          className="mt-2 w-full accent-[#9D8BFF]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="amp-slider"
                          className="flex justify-between text-xs text-[#E9E9ED]"
                        >
                          <span>Wave Amplitude</span>
                          <span className="font-mono-tech tabular-nums">{amplitude}px</span>
                        </label>
                        <input
                          id="amp-slider"
                          type="range"
                          min={4}
                          max={42}
                          value={amplitude}
                          onChange={(e) => setAmplitude(Number(e.target.value))}
                          className="mt-2 w-full accent-[#9D8BFF]"
                        />
                      </div>
                    </div>
                  )}

                  {stageLaunched &&
                    activeExperiment.interactiveKind === 'particle_constellation' && (
                      <div className="mt-6 space-y-4 border-t border-white/10 pt-5">
                        <div>
                          <label
                            htmlFor="damping-slider"
                            className="flex justify-between text-xs text-[#E9E9ED]"
                          >
                            <span>Velocity Damping</span>
                            <span className="font-mono-tech tabular-nums">{damping.toFixed(2)}</span>
                          </label>
                          <input
                            id="damping-slider"
                            type="range"
                            min={0.88}
                            max={0.99}
                            step={0.01}
                            value={damping}
                            onChange={(e) => setDamping(Number(e.target.value))}
                            className="mt-2 w-full accent-[#9D8BFF]"
                          />
                        </div>
                      </div>
                    )}

                  {stageLaunched && activeExperiment.interactiveKind === 'kinetic_type' && (
                    <div className="mt-6 border-t border-white/10 pt-5">
                      <label
                        htmlFor="type-intensity"
                        className="flex justify-between text-xs text-[#E9E9ED]"
                      >
                        <span>Response Gain</span>
                        <span className="font-mono-tech tabular-nums">{frequency}</span>
                      </label>
                      <input
                        id="type-intensity"
                        type="range"
                        min={1}
                        max={8}
                        value={frequency}
                        onChange={(e) => setFrequency(Number(e.target.value))}
                        className="mt-2 w-full accent-[#9D8BFF]"
                      />
                    </div>
                  )}

                  {stageLaunched && activeExperiment.interactiveKind === 'shader_lattice' && (
                    <div className="mt-6 border-t border-white/10 pt-5 text-xs leading-relaxed text-[#777B89]">
                      Drag to orbit 360°, scroll to zoom, click the core to emit a kinetic shockwave,
                      or use the bottom control dock to swap PBR finishes and exploded geometry.
                    </div>
                  )}
                </div>

                <div className="mt-6 border-t border-white/10 pt-4 text-xs text-[#777B89]">
                  <p>
                    <strong className="text-[#E9E9ED]">Supported hardware:</strong>{' '}
                    {activeExperiment.supportedDevices}
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Experiment Directory & Filters */}
        <section className="mt-14">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-heading text-2xl font-semibold text-[#E9E9ED]">
              All Experiments
            </h2>
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Experiment categories">
              {categories.map((cat) => {
                const selected = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setCategoryFilter(cat)}
                    className={`relative min-h-10 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      selected
                        ? 'text-[#08090D]'
                        : 'bg-[#11131B] text-[#777B89] hover:text-[#E9E9ED]'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="playground-filter-active"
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
          </div>

          <motion.div layout className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            <AnimatePresence mode="popLayout">
              {filteredExperiments.map((exp) => {
                const isCurrent = activeExperiment?.id === exp.id && stageLaunched;
                return (
                  <motion.div
                    key={exp.id}
                    layout
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.25 }}
                  >
                    <Tilt3DCard className="h-full rounded-2xl" maxTilt={3.5}>
                      <article
                        className={`flex h-full flex-col justify-between rounded-2xl border p-6 transition-colors ${
                          isCurrent
                            ? 'border-[#9D8BFF] bg-[#171A26]'
                            : 'border-white/10 bg-[#11131B] hover:border-white/25'
                        }`}
                      >
                        <div>
                          <p className="text-xs text-[#777B89]">
                            {exp.category} · {exp.engine}
                          </p>
                          <h3 className="mt-2 font-heading text-xl font-semibold text-[#E9E9ED]">
                            {exp.title}
                          </h3>
                          <p className="mt-2.5 text-sm leading-relaxed text-[#777B89]">
                            {exp.summary}
                          </p>
                          <p className="mt-3 text-xs text-[#777B89]">
                            Devices: {exp.supportedDevices}
                          </p>
                        </div>
                        <div className="mt-6 flex items-center justify-between border-t border-white/8 pt-4">
                          <span className="text-xs text-[#777B89]">Interactive Experiment</span>
                          <button
                            type="button"
                            onClick={() => handleLaunch(exp)}
                            className="min-h-10 rounded-lg bg-[#9D8BFF] px-4 py-2 text-xs font-semibold text-[#08090D] transition-colors hover:bg-[#b1a2ff]"
                          >
                            {isCurrent ? 'Active in Stage' : 'Launch Preview'}
                          </button>
                        </div>
                      </article>
                    </Tilt3DCard>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        </section>
      </div>
    </div>
  );
}
