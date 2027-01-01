import test from 'node:test';
import assert from 'node:assert/strict';

import { pose, geometryAt, EXPLODED_TIME } from '../geometry.js';

test('the scattered idle geometry is the fully exploded icosahedron', () => {
  const s = pose(EXPLODED_TIME);
  assert.equal(s.open, 1);
  assert.equal(s.shift, 1);
  assert.equal(s.core, 1);

  const { nodes, segments } = geometryAt(s);
  assert.equal(nodes.length, 12);
  assert.equal(segments.length, 30, 'the opened shell has 30 edges');
  assert.deepEqual([...new Set(segments.map((seg) => seg.kind))].sort(), ['rim', 'spoke', 'star']);

  const edgeLength = segments[0].a.distanceTo(segments[0].b);
  for (const { a, b } of segments) {
    assert.ok(Math.abs(a.distanceTo(b) - edgeLength) < 1e-9, 'all icosahedron edges match');
  }
});
