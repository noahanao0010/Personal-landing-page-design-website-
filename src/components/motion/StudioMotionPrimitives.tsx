import React, { useEffect, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
} from 'motion/react';
import { computePerspectiveTilt } from '../../utils/spatialKinematics';

const STUDIO_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function ScrollProgressRail() {
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    restDelta: 0.001,
  });

  if (shouldReduceMotion) {
    return null;
  }

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-gradient-to-r from-[#9D8BFF] via-[#C3B6FF] to-[#E9E9ED]"
    />
  );
}

export function PageTransition({ children }: { children: React.ReactNode }) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <>{children}</>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22, ease: STUDIO_EASE }}
    >
      {children}
    </motion.div>
  );
}

export function RevealSection({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.48, delay, ease: STUDIO_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGrid({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.08 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.055,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 16 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.42, ease: STUDIO_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function Tilt3DCard({
  children,
  className = '',
  maxTilt = 4.5,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const shouldReduceMotion = useReducedMotion();
  const [finePointer, setFinePointer] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => setFinePointer(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const sheenXRaw = useMotionValue(50);
  const sheenYRaw = useMotionValue(50);
  const sheenOpacity = useMotionValue(0);

  const rotateX = useSpring(rotateXRaw, { stiffness: 260, damping: 24 });
  const rotateY = useSpring(rotateYRaw, { stiffness: 260, damping: 24 });
  const sheenX = useSpring(sheenXRaw, { stiffness: 220, damping: 28 });
  const sheenY = useSpring(sheenYRaw, { stiffness: 220, damping: 28 });
  const sheenAlpha = useSpring(sheenOpacity, { stiffness: 260, damping: 26 });

  const sheenBackground = useMotionTemplate`radial-gradient(360px circle at ${sheenX}% ${sheenY}%, rgba(157, 139, 255, 0.14), rgba(233, 233, 237, 0.04) 45%, transparent 72%)`;

  if (shouldReduceMotion || !finePointer) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        const tilt = computePerspectiveTilt(nx, ny, maxTilt);
        rotateXRaw.set(tilt.rotateX);
        rotateYRaw.set(tilt.rotateY);
        sheenXRaw.set(tilt.sheenX);
        sheenYRaw.set(tilt.sheenY);
        sheenOpacity.set(1);
      }}
      onPointerLeave={() => {
        rotateXRaw.set(0);
        rotateYRaw.set(0);
        sheenOpacity.set(0);
      }}
      style={{
        transformPerspective: 1100,
        rotateX,
        rotateY,
        transformStyle: 'preserve-3d',
      }}
      className={`relative will-change-transform ${className}`}
    >
      {children}
      <motion.div
        aria-hidden="true"
        style={{
          background: sheenBackground,
          opacity: sheenAlpha,
        }}
        className="pointer-events-none absolute inset-0 rounded-2xl"
      />
    </motion.div>
  );
}

const MARQUEE_DISCIPLINES = [
  'WEB ARCHITECTURE',
  'CREATIVE SOFTWARE',
  'INTERACTIVE WORLDS',
  '3D SPATIAL SYSTEMS',
  'AUGMENTED REALITY',
  'DIGITAL PUBLICATIONS',
  'AI-ASSISTED CRAFT',
  'SHADER RESEARCH',
];

export function EditorialMarquee() {
  return (
    <div
      aria-label="Studio creative disciplines strip"
      className="relative overflow-hidden border-b border-white/10 bg-[#0B0D14] py-3.5 select-none"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#08090D] to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#08090D] to-transparent"
      />

      <div className="ryt-marquee-track flex w-max items-center gap-8">
        {[0, 1].map((dup) => (
          <div key={dup} className="flex shrink-0 items-center gap-8" aria-hidden={dup === 1}>
            {MARQUEE_DISCIPLINES.map((item) => (
              <span
                key={`${dup}-${item}`}
                className="flex items-center gap-8 whitespace-nowrap font-mono-tech text-[11px] tracking-[0.2em] text-[#777B89]"
              >
                <span className="transition-colors hover:text-[#E9E9ED]">{item}</span>
                <span className="text-[#9D8BFF]/60" aria-hidden="true">
                  ·
                </span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
