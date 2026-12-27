import test from 'node:test';
import assert from 'node:assert/strict';

import {
  computeCurvatureSamples,
  getFrame,
  knotCurvePoint,
  sampleKnotFrames,
  surfaceNormal,
  surfacePoint,
} from '../model/knot.js';

test('knotCurvePoint closes the curve and starts on the outer radius', () => {
  const start = knotCurvePoint(0, 2, 3, 2.5, 0.7);
  const end = knotCurvePoint(Math.PI * 2, 2, 3, 2.5, 0.7);
  assert.ok(start.distanceTo(end) < 1e-9);
  assert.ok(Math.abs(start.x - (2.5 + 0.7)) < 1e-9);
  assert.ok(Math.abs(start.y) < 1e-9);
  assert.ok(Math.abs(start.z) < 1e-9);
});

test('surfacePoint sits one tube radius from the centreline', () => {
  const p = 2, q = 3, R = 2.5, r = 0.7;
  const center = knotCurvePoint(0.4, p, q, R, r);
  const surface = surfacePoint(0.4, 0, p, q, R, r);
  assert.ok(Math.abs(surface.distanceTo(center) - r) < 1e-6);
});

test('surfaceNormal returns a unit vector', () => {
  const n = surfaceNormal(0.3, 1.2, 2, 3, 2.5, 0.7);
  assert.ok(Math.abs(n.length() - 1) < 1e-6);
});

test('sampleKnotFrames returns monotonic arc lengths', () => {
  const { samples, cumLengths, arcLength } = sampleKnotFrames(2, 3, 2.5, 0.7, 64);
  assert.equal(samples.length, 64);
  assert.equal(cumLengths.length, 64);
  for (let i = 1; i < cumLengths.length; i++) {
    assert.ok(cumLengths[i] >= cumLengths[i - 1]);
  }
  assert.ok(Math.abs(arcLength - cumLengths[cumLengths.length - 1]) < 1e-9);
  assert.ok(Math.abs(samples[0].tangent.length() - 1) < 1e-6);
});

test('getFrame hits the sampled ends and tolerates empty input', () => {
  const { samples, cumLengths, arcLength } = sampleKnotFrames(2, 3, 2.5, 0.7, 64);
  const first = getFrame(0, samples, cumLengths, arcLength);
  const last = getFrame(1, samples, cumLengths, arcLength);
  assert.ok(first.point.distanceTo(samples[0].point) < 1e-9);
  assert.ok(last.point.distanceTo(samples[samples.length - 1].point) < 1e-9);
  assert.equal(getFrame(0.5, [], [], 0), null);
});

test('computeCurvatureSamples returns finite positive curvature', () => {
  const curvature = computeCurvatureSamples(2, 3, 2.5, 0.7, 32);
  assert.equal(curvature.length, 32);
  for (const value of curvature) {
    assert.ok(Number.isFinite(value) && value > 0);
  }
});
