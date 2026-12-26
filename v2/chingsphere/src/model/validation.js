// Machine-checkable validation of the mathematical specification.
// Shared by the Node test suite and exposed for console inspection.

import * as H from './hexagrams.js';
import * as G from './geometry.js';

const EPS = 1e-9;

function approx(a, b, eps = 1e-9) {
  return Math.abs(a - b) <= eps;
}

function pointsNegate(a, b) {
  return approx(a.x, -b.x, 1e-9) && approx(a.y, -b.y, 1e-9) && approx(a.z, -b.z, 1e-9);
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function sameIds(a, b) {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

export function validateSphere(model) {
  const checks = [];
  const add = (id, label, ok, detail, spec) => checks.push({ id, label, ok: Boolean(ok), detail, spec });
  const { hexagrams, byId, byKey } = model;
  const count = hexagrams.length;

  // 1 — King Wen numbering
  const ids = hexagrams.map((h) => h.id).sort((a, b) => a - b);
  const expectedIds = Array.from({ length: 64 }, (_, i) => i + 1);
  add('king-wen', 'Every King Wen hexagram appears exactly once', sameIds(ids, expectedIds), `${ids.length}/64 unique numbers`, 11);

  // 2 — binary coverage
  const keys = hexagrams.map((h) => h.key).sort((a, b) => a - b);
  const expectedKeys = Array.from({ length: 64 }, (_, i) => i);
  add('binary-coverage', 'Every six-line configuration is represented exactly once', sameIds(keys, expectedKeys), '64/64 binary patterns (keys 0–63)', 11);

  // 3 & 4 — mutation graph
  const pairSeen = new Set();
  let duplicateEdges = false;
  for (const edge of model.mutationEdges) {
    const pair = edge.a < edge.b ? `${edge.a}-${edge.b}` : `${edge.b}-${edge.a}`;
    if (pairSeen.has(pair)) duplicateEdges = true;
    pairSeen.add(pair);
  }
  add('mutation-edge-count', 'There are exactly 192 undirected mutation edges', model.mutationEdges.length === 192 && !duplicateEdges, `${model.mutationEdges.length} unique undirected edges`, 11);

  const incidence = new Map(hexagrams.map((h) => [h.id, new Set()]));
  for (const edge of model.mutationEdges) {
    incidence.get(edge.a).add(edge.b);
    incidence.get(edge.b).add(edge.a);
  }
  const degrees = [...incidence.values()].map((set) => set.size);
  const degreeOk =
    hexagrams.every((h) => h.mutationNeighbours.length === 6 && new Set(h.mutationNeighbours.map((n) => n.id)).size === 6) &&
    degrees.every((degree) => degree === 6);
  add('mutation-degree', 'Every hexagram has exactly six mutation neighbours', degreeOk, `degree ${Math.min(...degrees)}–${Math.max(...degrees)} across 64 vertices`, 11);

  // 5 — adjacency of vertical levels
  const levelStepOk = model.mutationEdges.every((edge) => Math.abs(byId.get(edge.a).yangCount - byId.get(edge.b).yangCount) === 1);
  add('mutation-levels', 'Every mutation edge connects adjacent vertical levels', levelStepOk, 'all edges change Yang count by ±1', 11);

  // 6 — edge line numbers
  const edgeLineOk = model.mutationEdges.every((edge) => {
    if (!Number.isInteger(edge.line) || edge.line < 1 || edge.line > 6) return false;
    const a = byId.get(edge.a);
    const b = byId.get(edge.b);
    return H.flipLine(a.key, edge.line - 1) === b.key && H.hammingDistance(a.key, b.key) === 1;
  });
  add('edge-line-number', 'Every mutation edge records the changed line and is bidirectional', edgeLineOk, 'line 1–6 stored on all 192 edges', 7);

  // 7 — complementary antipodes
  let complementOk = true;
  let complementCount = 0;
  for (const hex of hexagrams) {
    const comp = byId.get(hex.complementId);
    if (!comp) {
      complementOk = false;
      continue;
    }
    complementCount += 1;
    const valid =
      comp.complementId === hex.id &&
      pointsNegate(hex.conceptual, comp.conceptual) &&
      pointsNegate(hex.display, comp.display);
    if (!valid) complementOk = false;
  }
  add('complement-antipodal', 'Complementary hexagrams are antipodal', complementOk && complementCount === 64, `${complementCount}/64 pairs antipodal (conceptual & display)`, 6);

  // 8 — poles
  const north = byId.get(model.poles.north);
  const south = byId.get(model.poles.south);
  const polesOk =
    north.id === 1 &&
    south.id === 2 &&
    north.yangCount === 6 &&
    south.yangCount === 0 &&
    approx(north.conceptual.y, 1) &&
    approx(south.conceptual.y, -1) &&
    approx(north.conceptual.x, 0) &&
    approx(north.conceptual.z, 0) &&
    approx(south.conceptual.x, 0) &&
    approx(south.conceptual.z, 0) &&
    approx(north.latitudeDeg, 90) &&
    approx(south.latitudeDeg, -90);
  add('poles', 'Hexagrams 1 and 2 occupy opposite poles', polesOk, '1 = north (+90°) · 2 = south (−90°)', 11);

  // 9 — centre pair
  const c63 = byId.get(63);
  const c64 = byId.get(64);
  const centreOk =
    c63.latitudeDeg === 0 &&
    c64.latitudeDeg === 0 &&
    c63.longitudeDeg === null &&
    c64.longitudeDeg === null &&
    approx(c63.conceptual.x, 0) &&
    approx(c63.conceptual.y, 0) &&
    approx(c63.conceptual.z, 0) &&
    approx(c64.conceptual.x, 0) &&
    approx(c64.conceptual.y, 0) &&
    approx(c64.conceptual.z, 0) &&
    distance(c63.display, c64.display) > 0.2;
  add('centre', 'Hexagrams 63 and 64 occupy the conceptual centre', centreOk, 'both on central axis at 0° · separately selectable', 11);

  // 10 — latitude by Yang count
  const expectedCounts = [1, 6, 15, 20, 15, 6, 1];
  const latitudeOk = hexagrams.every((hex) => {
    const lat = G.latitudeForYangCount(hex.yangCount);
    return (
      approx(hex.latitudeDeg, lat) &&
      approx(hex.conceptual.y, Math.sin((lat * Math.PI) / 180)) &&
      hex.yangCount + hex.yinCount === 6
    );
  });
  const countsOk = sameIds(model.levels.map((l) => l.count), expectedCounts);
  add('latitude-yang', 'Latitude is determined exclusively by the Yang-line count', latitudeOk && countsOk, expectedCounts.join(' · '), 3);

  // 11 — internal group
  const internalExpected = [29, 30, 51, 52, 57, 58, 63, 64];
  const internalActual = [...model.internalIds].sort((a, b) => a - b);
  const groupOf = (ids) => ids.map((id) => byId.get(id));
  const upperOk = groupOf(G.INTERNAL_GROUPS.upper.ids).every((h) => h.isInternal && h.latitudeDeg === 30);
  const centreGroupOk = groupOf(G.INTERNAL_GROUPS.centre.ids).every((h) => h.isInternal && h.latitudeDeg === 0);
  const lowerOk = groupOf(G.INTERNAL_GROUPS.lower.ids).every((h) => h.isInternal && h.latitudeDeg === -30);
  const zeroVectorOk = [1, 2, ...internalExpected].every((id) => G.resultantVector(byId.get(id).lines).magnitude < 1e-9);
  add(
    'internal-set',
    'Internal hexagrams form the required three central groups',
    sameIds(internalActual, internalExpected) && upperOk && centreGroupOk && lowerOk && zeroVectorOk,
    '+30° 30·57·58 · 0° 63·64 · −30° 29·51·52',
    5,
  );

  // 12 — equatorial groups
  let equatorOk = true;
  const groupDetails = [];
  for (const group of model.equatorialGroups) {
    const primary = byId.get(group.primary);
    const associated = group.associated.map((id) => byId.get(id));
    const angle = primary.longitudeDeg;
    const shared = associated.every((hex) => hex.longitudeDeg !== null && angle !== null && approx(hex.longitudeDeg, angle, 1e-7));
    const primaryInner = primary.placement === 'inner-equator-ring' && approx(primary.conceptualRadius, G.INNER_EQUATOR_RADIUS);
    const pairOuter = associated.every(
      (hex) => hex.placement === 'outer-equator' && approx(hex.conceptualRadius, 1) && approx(hex.conceptual.y, 0),
    );
    if (!shared || !primaryInner || !pairOuter || primary.latitudeDeg !== 0) equatorOk = false;
    groupDetails.push(`${group.id}:${Math.round(angle)}°`);
  }
  const equatorHexagrams = hexagrams.filter((h) => h.yangCount === 3);
  const equatorOkAll =
    equatorOk &&
    equatorHexagrams.length === 20 &&
    new Set(model.equatorialGroups.flatMap((g) => [g.primary, ...g.associated])).size === 18;
  add('equatorial-groups', 'Equatorial groups share one angle; primaries form the inner ring', equatorOkAll, groupDetails.join(' · '), 6);

  // 13 — independent display positions
  let minSeparation = Infinity;
  let closestPair = null;
  for (let i = 0; i < hexagrams.length; i += 1) {
    for (let j = i + 1; j < hexagrams.length; j += 1) {
      const d = distance(hexagrams[i].display, hexagrams[j].display);
      if (d < minSeparation) {
        minSeparation = d;
        closestPair = [hexagrams[i].id, hexagrams[j].id];
      }
    }
  }
  add(
    'independent-access',
    'All internal and clustered hexagrams are independently accessible',
    minSeparation >= 0.2,
    `min separation ${minSeparation.toFixed(3)} R (##${closestPair[0]}–${closestPair[1]})`,
    11,
  );

  // 14 — relations resolve
  let relationsOk = true;
  for (const hex of hexagrams) {
    const comp = byId.get(hex.complementId);
    const rev = byId.get(hex.reversedId);
    const nuc = byId.get(hex.nuclearId);
    if (!comp || !rev || !nuc) {
      relationsOk = false;
      break;
    }
    if (comp.complementId !== hex.id) relationsOk = false;
    if (rev.reversedId !== hex.id) relationsOk = false;
    if (H.reversedKey(rev.key) !== hex.key) relationsOk = false;
    if (H.nuclearKey(hex.key) !== nuc.key) relationsOk = false;
    const nb = hex.mutationNeighbours.map((n) => byId.get(n.id));
    if (nb.some((n) => !n)) relationsOk = false;
  }
  add('relations', 'Complement, reversal, nuclear and mutation relationships resolve', relationsOk, '64/64 hexagrams · 4 relation families', 8);

  // 15 — mutation paths
  let pathsOk = true;
  let pairCount = 0;
  outer: for (const from of hexagrams) {
    for (const to of hexagrams) {
      pairCount += 1;
      const diff = from.key ^ to.key;
      const k = H.popcount(diff);
      const paths = H.shortestPathsBetweenKeys(from.key, to.key);
      const expectedOrders = k <= 1 ? 1 : factorial(k);
      if (paths.length !== expectedOrders) {
        pathsOk = false;
        break outer;
      }
      for (const path of paths) {
        if (path.steps.length !== k || path.keys[0] !== from.key || path.keys[path.keys.length - 1] !== to.key) {
          pathsOk = false;
          break outer;
        }
        const linesUsed = new Set();
        for (const step of path.steps) {
          linesUsed.add(step.line);
          if (H.flipLine(step.fromKey, step.line - 1) !== step.toKey) {
            pathsOk = false;
            break outer;
          }
        }
        if (linesUsed.size !== k) {
          pathsOk = false;
          break outer;
        }
      }
    }
  }
  const sample = model.pathsBetween(1, 2);
  const sampleOk = sample.length === 720 && sample.every((p) => p.steps.length === 6 && p.hexagramIds[0] === 1 && p.hexagramIds[6] === 2);
  add('mutation-paths', 'Shortest mutation paths enumerate all k! orderings', pathsOk && sampleOk, `${pairCount} ordered pairs · k! orderings`, 9);

  // 16 — potential paths sub-cube
  const expectedIntermediate = [0, 0, 2, 6, 14, 30, 62];
  let subcubeOk = true;
  scan: for (const from of hexagrams) {
    for (const to of hexagrams) {
      const k = H.popcount(from.key ^ to.key);
      const subcube = H.mutationSubcubeBetweenKeys(from.key, to.key);
      const states = new Set(subcube.keys);
      const expectedEdges = k === 0 ? 0 : k * (1 << (k - 1));
      if (
        subcube.keys.length !== 1 << k ||
        states.size !== subcube.keys.length ||
        subcube.intermediateKeys.length !== expectedIntermediate[k] ||
        subcube.edges.length !== expectedEdges ||
        subcube.keys[0] !== from.key ||
        subcube.keys[subcube.keys.length - 1] !== to.key
      ) {
        subcubeOk = false;
        break scan;
      }
      for (const edge of subcube.edges) {
        if (!states.has(edge.fromKey) || !states.has(edge.toKey) || H.flipLine(edge.fromKey, edge.line - 1) !== edge.toKey) {
          subcubeOk = false;
          break scan;
        }
      }
    }
  }
  add(
    'potential-paths',
    'Potential paths form the k-dimensional sub-cube between source and target',
    subcubeOk,
    'k lines → 2^k states · 2^k−2 intermediates · k·2^(k−1) edges',
    9,
  );

  return {
    ok: checks.every((check) => check.ok),
    checks,
    passed: checks.filter((c) => c.ok).length,
    total: checks.length,
  };
}

function factorial(n) {
  let out = 1;
  for (let i = 2; i <= n; i += 1) out *= i;
  return out;
}
