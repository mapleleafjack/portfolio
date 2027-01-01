import test from 'node:test';
import assert from 'node:assert/strict';

import { LOOP_SPEED, createLoopPlayback } from '../playback.js';

const DURATION = 20;
const EXPLODED_TIME = DURATION / 2;
const near = (actual, expected) => assert.ok(
  Math.abs(actual - expected) < 1e-9,
  `${actual} ≠ ${expected}`,
);

test('the explore loop starts at the exploded icosahedron and plays forward', () => {
  const playback = createLoopPlayback(DURATION, { startAt: EXPLODED_TIME });
  assert.equal(playback.time, EXPLODED_TIME);
  assert.equal(LOOP_SPEED, 1, 'the focused loop plays at real-time speed');

  playback.advance(1);
  near(playback.time, EXPLODED_TIME + 1);

  playback.advance(DURATION - EXPLODED_TIME - 1);
  near(playback.time, 0, 'the timeline reaches its end in order');
});

test('the loop wraps seamlessly to the start and keeps playing forward', () => {
  const playback = createLoopPlayback(DURATION);
  assert.equal(playback.time, 0);

  playback.advance(1);
  near(playback.time, LOOP_SPEED);

  playback.advance(DURATION / LOOP_SPEED);
  near(playback.time, LOOP_SPEED, 'time wraps once per full loop');

  playback.advance(0.5);
  near(playback.time, LOOP_SPEED + 0.5 * LOOP_SPEED, 'playback continues forward after the wrap');

  // A long frame still lands inside the loop.
  playback.advance(100);
  assert.ok(playback.time >= 0 && playback.time < DURATION);
});

test('invalid deltas do not advance the loop', () => {
  const playback = createLoopPlayback(DURATION);
  playback.advance(1);
  const held = playback.time;

  playback.advance(Number.NaN);
  playback.advance(-1);
  playback.advance(0);
  assert.equal(playback.time, held);
});
