export type SculptureFinishId = 'chrome' | 'obsidian_violet' | 'anodized_bronze';

export type CameraPresetId = 'hero' | 'profile' | 'zenith';

export interface SculptureFinishSpec {
  id: SculptureFinishId;
  label: string;
  shortLabel: string;
  swatchHex: string;
  primaryColor: string;
  primaryMetalness: number;
  primaryRoughness: number;
  primaryClearcoat: number;
  secondaryColor: string;
  secondaryRoughness: number;
  coreColor: string;
  coreEmissive: string;
  rimLightHex: string;
  rimIntensity: number;
}

export const SCULPTURE_FINISHES: Record<SculptureFinishId, SculptureFinishSpec> = {
  chrome: {
    id: 'chrome',
    label: 'Liquid Chrome',
    shortLabel: 'Chrome',
    swatchHex: '#C5CBD8',
    primaryColor: '#B8BFD0',
    primaryMetalness: 0.96,
    primaryRoughness: 0.13,
    primaryClearcoat: 0.92,
    secondaryColor: '#2A3045',
    secondaryRoughness: 0.26,
    coreColor: '#9D8BFF',
    coreEmissive: '#2B1E5C',
    rimLightHex: '#9D8BFF',
    rimIntensity: 3.2,
  },
  obsidian_violet: {
    id: 'obsidian_violet',
    label: 'Obsidian Violet',
    shortLabel: 'Violet',
    swatchHex: '#9D8BFF',
    primaryColor: '#22243A',
    primaryMetalness: 0.88,
    primaryRoughness: 0.19,
    primaryClearcoat: 1.0,
    secondaryColor: '#6E5CE6',
    secondaryRoughness: 0.22,
    coreColor: '#C5B8FF',
    coreEmissive: '#5942C9',
    rimLightHex: '#B6A8FF',
    rimIntensity: 3.8,
  },
  anodized_bronze: {
    id: 'anodized_bronze',
    label: 'Anodized Bronze',
    shortLabel: 'Bronze',
    swatchHex: '#C9A26D',
    primaryColor: '#9D7B52',
    primaryMetalness: 0.91,
    primaryRoughness: 0.22,
    primaryClearcoat: 0.65,
    secondaryColor: '#252631',
    secondaryRoughness: 0.34,
    coreColor: '#E8B65D',
    coreEmissive: '#472E0A',
    rimLightHex: '#E8B65D',
    rimIntensity: 2.9,
  },
};

export interface CameraPresetSpec {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPresetSpec> = {
  hero: {
    id: 'hero',
    label: 'Hero',
    position: [0, 0.38, 6.85],
    target: [0, 0, 0],
  },
  profile: {
    id: 'profile',
    label: 'Profile',
    position: [5.4, 0.95, 4.15],
    target: [0, 0.05, 0],
  },
  zenith: {
    id: 'zenith',
    label: 'Zenith',
    position: [0.35, 5.2, 4.4],
    target: [0, -0.05, 0],
  },
};

export const CAMERA_PRESET_ORDER: CameraPresetId[] = ['hero', 'profile', 'zenith'];

export function getNextCameraPreset(current: CameraPresetId): CameraPresetId {
  const idx = CAMERA_PRESET_ORDER.indexOf(current);
  return CAMERA_PRESET_ORDER[(idx + 1) % CAMERA_PRESET_ORDER.length];
}

/**
 * Frame-rate independent exponential damping identical to THREE.MathUtils.damp.
 */
export function computeDampedScalar(
  current: number,
  target: number,
  lambda: number,
  dt: number,
): number {
  const clampedDt = Math.max(0, Math.min(dt, 0.1));
  return current + (target - current) * (1 - Math.exp(-lambda * clampedDt));
}

export interface PerspectiveTiltResult {
  rotateX: number;
  rotateY: number;
  sheenX: number;
  sheenY: number;
}

/**
 * Maps normalized cursor coordinates [-1, 1] inside a card into bounded CSS 3D tilt angles
 * and radial specular sheen percentage coordinates [0, 100].
 */
export function computePerspectiveTilt(
  normalizedX: number,
  normalizedY: number,
  maxDegrees = 5,
): PerspectiveTiltResult {
  const nx = Math.max(-1, Math.min(1, Number.isFinite(normalizedX) ? normalizedX : 0));
  const ny = Math.max(-1, Math.min(1, Number.isFinite(normalizedY) ? normalizedY : 0));
  const boundedMax = Math.max(0, Math.min(15, maxDegrees));

  return {
    rotateX: Number((-ny * boundedMax).toFixed(3)),
    rotateY: Number((nx * boundedMax).toFixed(3)),
    sheenX: Number((((nx + 1) * 0.5) * 100).toFixed(2)),
    sheenY: Number((((ny + 1) * 0.5) * 100).toFixed(2)),
  };
}

export interface ExplodedOffsets {
  outerRingOffset: [number, number, number];
  innerRingOffset: [number, number, number];
  collarOffset: [number, number, number];
  coreScale: number;
  latticeScale: number;
  strutAOffset: [number, number, number];
  strutBOffset: [number, number, number];
  strutCOffset: [number, number, number];
  orbitalRadiusMultiplier: number;
}

/**
 * Computes deterministic architectural separation offsets for the 3D sculpture parts.
 * factor = 0 (assembled) -> factor = 1 (exploded architectural inspection view).
 */
export function computeExplodedOffsets(factor: number): ExplodedOffsets {
  const t = Math.max(0, Math.min(1.5, Number.isFinite(factor) ? factor : 0));
  return {
    outerRingOffset: [0, 0.42 * t, 0.58 * t],
    innerRingOffset: [-0.45 * t, -0.34 * t, -0.45 * t],
    collarOffset: [0, 0.72 * t, 0],
    coreScale: 1 + 0.16 * t,
    latticeScale: 1 + 0.42 * t,
    strutAOffset: [-0.62 * t, 0.35 * t, -0.25 * t],
    strutBOffset: [0.64 * t, -0.28 * t, 0.32 * t],
    strutCOffset: [0.15 * t, 0.52 * t, -0.58 * t],
    orbitalRadiusMultiplier: 1 + 0.32 * t,
  };
}

export function clampOrbitZoom(distance: number, min = 3.8, max = 10.5): number {
  if (!Number.isFinite(distance)) return min;
  return Math.max(min, Math.min(max, distance));
}
