import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_PRESETS,
  SCULPTURE_FINISHES,
  clampOrbitZoom,
  computeDampedScalar,
  computeExplodedOffsets,
  computePerspectiveTilt,
  getNextCameraPreset,
} from './spatialKinematics.ts';

test('SCULPTURE_FINISHES defines all three dark studio finishes with valid PBR values', () => {
  const keys = Object.keys(SCULPTURE_FINISHES);
  assert.deepEqual(keys, ['chrome', 'obsidian_violet', 'anodized_bronze']);
  for (const spec of Object.values(SCULPTURE_FINISHES)) {
    assert.ok(spec.primaryMetalness >= 0 && spec.primaryMetalness <= 1);
    assert.ok(spec.primaryRoughness >= 0 && spec.primaryRoughness <= 1);
    assert.ok(spec.swatchHex.startsWith('#'));
  }
});

test('computeDampedScalar approaches target monotonically and clamps large dt spikes', () => {
  const step1 = computeDampedScalar(0, 10, 6, 0.016);
  const step2 = computeDampedScalar(step1, 10, 6, 0.016);
  assert.ok(step1 > 0 && step1 < 10);
  assert.ok(step2 > step1 && step2 < 10);

  // dt = 5s gets clamped to 0.1s so sudden tab-switch does not teleport instantaneously
  const spiked = computeDampedScalar(0, 10, 6, 5.0);
  assert.ok(spiked < 6);
});

test('computePerspectiveTilt clamps out-of-range pointer coordinates and computes sheen coords', () => {
  const center = computePerspectiveTilt(0, 0, 5);
  assert.equal(center.rotateX, 0);
  assert.equal(center.rotateY, 0);
  assert.equal(center.sheenX, 50);
  assert.equal(center.sheenY, 50);

  const clamped = computePerspectiveTilt(3.5, -2.2, 6);
  assert.equal(clamped.rotateY, 6);
  assert.equal(clamped.rotateX, 6);
  assert.equal(clamped.sheenX, 100);
  assert.equal(clamped.sheenY, 0);
});

test('computeExplodedOffsets returns zero displacement when assembled and expands when exploded', () => {
  const assembled = computeExplodedOffsets(0);
  assert.deepEqual(assembled.outerRingOffset, [0, 0, 0]);
  assert.equal(assembled.coreScale, 1);
  assert.equal(assembled.orbitalRadiusMultiplier, 1);

  const exploded = computeExplodedOffsets(1);
  assert.ok(exploded.outerRingOffset[2] > 0.5);
  assert.ok(exploded.latticeScale > 1.3);
  assert.ok(exploded.orbitalRadiusMultiplier > 1.25);
});

test('getNextCameraPreset cycles hero -> profile -> zenith -> hero and clampOrbitZoom bounds distance', () => {
  assert.equal(getNextCameraPreset('hero'), 'profile');
  assert.equal(getNextCameraPreset('profile'), 'zenith');
  assert.equal(getNextCameraPreset('zenith'), 'hero');
  assert.ok(CAMERA_PRESETS.hero.position[2] > 5);

  assert.equal(clampOrbitZoom(1.2), 3.8);
  assert.equal(clampOrbitZoom(24), 10.5);
  assert.equal(clampOrbitZoom(6.5), 6.5);
});
