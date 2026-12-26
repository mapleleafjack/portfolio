import test from 'node:test';
import assert from 'node:assert/strict';

import { createSphereModel } from '../src/model/sphere.js';
import { validateSphere } from '../src/model/validation.js';
import * as H from '../src/model/hexagrams.js';
import * as G from '../src/model/geometry.js';

const model = createSphereModel();
const byId = (id) => model.byId.get(id);

test('sphere model satisfies every specification check', () => {
  const report = validateSphere(model);
  for (const check of report.checks) {
    assert.equal(check.ok, true, `${check.id}: ${check.detail}`);
  }
  assert.equal(report.ok, true);
  assert.equal(report.passed, report.total);
});

test('King Wen data covers all 64 patterns exactly once', () => {
  assert.equal(model.hexagrams.length, 64);
  assert.equal(new Set(model.hexagrams.map((h) => h.id)).size, 64);
  assert.equal(new Set(model.hexagrams.map((h) => h.key)).size, 64);
  assert.deepEqual(
    model.hexagrams.map((h) => h.key).sort((a, b) => a - b),
    Array.from({ length: 64 }, (_, i) => i),
  );
});

test('poles, centre and internal groups follow the specification', () => {
  const north = byId(1);
  const south = byId(2);
  assert.equal(north.latitudeDeg, 90);
  assert.equal(south.latitudeDeg, -90);
  assert.ok(Math.abs(north.conceptual.y - 1) < 1e-9);
  assert.ok(Math.abs(south.conceptual.y + 1) < 1e-9);

  for (const id of [63, 64]) {
    const hex = byId(id);
    assert.equal(hex.latitudeDeg, 0);
    assert.equal(hex.longitudeDeg, null);
    assert.equal(hex.isInternal, true);
    assert.deepEqual(hex.conceptual, { x: 0, y: 0, z: 0 });
  }

  assert.deepEqual(
    model.internalIds.sort((a, b) => a - b),
    [29, 30, 51, 52, 57, 58, 63, 64],
  );
  for (const id of [30, 57, 58]) assert.equal(byId(id).latitudeDeg, 30);
  for (const id of [29, 51, 52]) assert.equal(byId(id).latitudeDeg, -30);
});

test('every hexagram carries its identifying data', () => {
  for (const hex of model.hexagrams) {
    assert.ok(Number.isInteger(hex.id) && hex.id >= 1 && hex.id <= 64);
    assert.ok(hex.name.length > 0);
    assert.ok(hex.chinese.length > 0);
    assert.equal(hex.lines.length, 6);
    assert.ok(hex.lines.every((bit) => bit === 0 || bit === 1));
    assert.ok(hex.lowerTrigram && hex.upperTrigram);
    assert.equal(hex.lowerTrigram.lines, hex.linesString.slice(0, 3));
    assert.equal(hex.upperTrigram.lines, hex.linesString.slice(3));
  }
});

test('trigrams and derived counts are consistent', () => {
  const tai = byId(11); // Peace: Earth over Heaven
  assert.equal(tai.lowerTrigram.image, 'Heaven');
  assert.equal(tai.upperTrigram.image, 'Earth');
  assert.equal(tai.yangCount, 3);
  assert.equal(tai.yinCount, 3);

  const jiJi = byId(63); // After Completion: Water over Fire
  assert.equal(jiJi.lowerTrigram.image, 'Fire');
  assert.equal(jiJi.upperTrigram.image, 'Water');

  const creative = byId(1);
  assert.equal(creative.yangCount, 6);
  assert.equal(creative.yinCount, 0);
  assert.equal(byId(2).yangCount, 0);
});

test('mutation graph has 192 edges and six neighbours per hexagram', () => {
  assert.equal(model.mutationEdges.length, 192);
  for (const hex of model.hexagrams) {
    assert.equal(hex.mutationNeighbours.length, 6);
    const neighbourIds = hex.mutationNeighbours.map((n) => n.id);
    assert.equal(new Set(neighbourIds).size, 6);
    for (const { line, id } of hex.mutationNeighbours) {
      const target = byId(id);
      assert.equal(H.flipLine(hex.key, line - 1), target.key);
      assert.equal(Math.abs(hex.yangCount - target.yangCount), 1);
      const reverse = target.mutationNeighbours.find((n) => n.id === hex.id);
      assert.equal(reverse.line, line);
    }
  }
  for (const edge of model.mutationEdges) {
    assert.ok(edge.line >= 1 && edge.line <= 6);
    assert.equal(H.flipLine(edge.aKey, edge.line - 1), edge.bKey);
  }
});

test('latitude follows Yang count and longitude follows resultant vectors', () => {
  const expectedCounts = [1, 6, 15, 20, 15, 6, 1];
  assert.deepEqual(model.levels.map((l) => l.count), expectedCounts);
  for (const hex of model.hexagrams) {
    assert.equal(hex.latitudeDeg, (hex.yangCount - 3) * 30);
  }
  // #41 (Decrease) has Yang lines 1, 2, 6 → 0° + 60° + 300° → 0°.
  assert.ok(Math.abs(byId(41).longitudeDeg - 0) < 1e-7);
  // #11 (Peace) has Yang lines 1, 2, 3 → 60°.
  assert.ok(Math.abs(byId(11).longitudeDeg - 60) < 1e-7);
  // Internal hexagrams have a zero resultant vector and no longitude.
  for (const id of model.internalIds) {
    assert.equal(byId(id).longitudeDeg, null);
    assert.ok(G.resultantVector(byId(id).lines).magnitude < 1e-9);
  }
});

test('equatorial groups share angles and follow the inner/outer ring arrangement', () => {
  const expectedAngles = [0, 60, 120, 180, 240, 300];
  model.equatorialGroups.forEach((group, index) => {
    const primary = byId(group.primary);
    assert.equal(primary.placement, 'inner-equator-ring');
    assert.ok(Math.abs(primary.longitudeDeg - expectedAngles[index]) < 1e-7);
    assert.ok(Math.abs(primary.conceptualRadius - G.INNER_EQUATOR_RADIUS) < 1e-9);
    for (const id of group.associated) {
      const hex = byId(id);
      assert.equal(hex.placement, 'outer-equator');
      assert.ok(Math.abs(hex.latitudeDeg) < 1e-9);
      assert.ok(Math.abs(hex.longitudeDeg - primary.longitudeDeg) < 1e-7);
      assert.ok(Math.abs(hex.conceptualRadius - 1) < 1e-9);
    }
  });
  const equator = model.hexagrams.filter((h) => h.yangCount === 3);
  assert.equal(equator.length, 20);
});

test('complementary hexagrams are antipodal conceptually and in display space', () => {
  for (const hex of model.hexagrams) {
    const comp = byId(hex.complementId);
    assert.equal(comp.complementId, hex.id);
    for (const space of ['conceptual', 'display']) {
      assert.ok(Math.abs(hex[space].x + comp[space].x) < 1e-9, `x ${hex.id} ↔ ${comp.id} (${space})`);
      assert.ok(Math.abs(hex[space].y + comp[space].y) < 1e-9, `y ${hex.id} ↔ ${comp.id} (${space})`);
      assert.ok(Math.abs(hex[space].z + comp[space].z) < 1e-9, `z ${hex.id} ↔ ${comp.id} (${space})`);
    }
  }
  assert.equal(byId(1).complementId, 2);
  assert.equal(byId(41).complementId, 31);
  assert.equal(byId(63).complementId, 64);
});

test('reversed and nuclear relationships match known cases', () => {
  assert.equal(byId(3).reversedId, 4);
  assert.equal(byId(63).reversedId, 64);
  assert.equal(byId(27).reversedId, 27);
  assert.equal(byId(61).reversedId, 61);
  assert.equal(byId(3).nuclearId, 23);
  assert.equal(byId(30).nuclearId, 28);
  assert.equal(byId(63).nuclearId, 64);
  assert.equal(byId(64).nuclearId, 63);
  assert.equal(byId(1).nuclearId, 1);
  for (const hex of model.hexagrams) {
    assert.equal(byId(hex.reversedId).reversedId, hex.id);
  }
});

test('display positions keep all 64 hexagrams distinct', () => {
  const seen = new Set();
  for (const hex of model.hexagrams) {
    const key = `${hex.display.x.toFixed(4)}|${hex.display.y.toFixed(4)}|${hex.display.z.toFixed(4)}`;
    assert.equal(seen.has(key), false, `duplicate display position for #${hex.id}`);
    seen.add(key);
  }
  // Internal clusters are separated on the display but share conceptual axis coordinates.
  const upper = [30, 57, 58].map(byId);
  assert.equal(new Set(upper.map((h) => `${h.display.x.toFixed(4)},${h.display.z.toFixed(4)}`)).size, 3);
  assert.ok(upper.every((h) => Math.abs(h.display.y - 0.5) < 1e-9));
  assert.ok(upper.every((h) => h.conceptual.x === 0 && h.conceptual.z === 0));
});

test('shortest mutation paths enumerate every ordering', () => {
  // #1 and #2 differ in all six lines → 6! = 720 orderings.
  const paths = model.pathsBetween(1, 2);
  assert.equal(paths.length, 720);
  for (const path of paths) {
    assert.equal(path.steps.length, 6);
    assert.equal(path.hexagramIds.length, 7);
    assert.equal(path.hexagramIds[0], 1);
    assert.equal(path.hexagramIds[6], 2);
    for (const step of path.steps) {
      const from = byId(step.fromId);
      const to = byId(step.toId);
      assert.equal(H.flipLine(from.key, step.line - 1), to.key);
    }
  }

  assert.equal(model.pathsBetween(41, 41).length, 1); // same hexagram → one empty path
  assert.equal(model.pathsBetween(41, 64).length, 2); // two differing lines → 2 orderings
  assert.equal(model.pathsBetween(1, 31).length, 6); // three differing lines → 6 orderings
  assert.deepEqual(model.changedLines(41, 64), [1, 4]);
});

test('line algebra helpers behave correctly', () => {
  assert.equal(H.keyFromLines('100000'), 1);
  assert.equal(H.keyFromLines('000001'), 32);
  assert.equal(H.complementaryKey(0b000001), 0b111110);
  assert.equal(H.reversedKey(0b000001), 0b100000);
  assert.equal(H.popcount(0b101010), 3);
  assert.equal(H.hammingDistance(0b000000, 0b111111), 6);
  assert.deepEqual(H.lineIndicesFromMask(0b100001), [0, 5]);
});
