import test from 'node:test';
import assert from 'node:assert/strict';

import { gyroRotationDelta, screenTilt } from './GyroControls.js';

test('portrait tilt maps gamma to horizontal and beta to vertical', () => {
  assert.deepEqual(screenTilt(30, 12, 0), { x: 12, y: 30 });
});

test('landscape screen rotation swaps tilt axes', () => {
  const tilt = screenTilt(30, 12, 90);
  assert.ok(Math.abs(tilt.x - 30) < 1e-9);
  assert.ok(Math.abs(tilt.y + 12) < 1e-9);
});

test('gyro deltas yaw from horizontal tilt and pitch from vertical tilt', () => {
  const delta = gyroRotationDelta({ x: 0, y: 0 }, { x: 10, y: 5 }, 0.01);
  assert.ok(Math.abs(delta.x - 0.05) < 1e-9);
  assert.ok(Math.abs(delta.y - 0.1) < 1e-9);
});

test('gyro deltas clamp abrupt orientation jumps', () => {
  const delta = gyroRotationDelta({ x: 0, y: 0 }, { x: 200, y: -200 }, 0.01);
  assert.ok(Math.abs(delta.y - 0.24) < 1e-9);
  assert.ok(Math.abs(delta.x + 0.24) < 1e-9);
});

test('gyro ignores still-phone jitter inside the tolerance', () => {
  const delta = gyroRotationDelta({ x: 0, y: 0 }, { x: 0.4, y: -0.4 }, 0.024);
  assert.deepEqual(delta, { x: 0, y: 0 });
});
