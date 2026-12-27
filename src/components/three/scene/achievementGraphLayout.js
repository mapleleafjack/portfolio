import * as THREE from 'three';
import {
  ACHIEVEMENT_COMPANIES,
  ACHIEVEMENT_GROUPS,
  ACHIEVEMENT_LINKS,
  ACHIEVEMENT_SKILL_LINKS,
  ACHIEVEMENT_SKILLS,
} from '../../../data/achievements.js';

// World radius of the explored graph. The explore camera fits this radius to
// 80% of the viewport's smaller dimension.
export const GRAPH_RADIUS = 2.4;

export function themeLabelKey(id) {
  return `achievement-theme:${id}`;
}

export function achievementLabelKey(id) {
  return `achievement:${id}`;
}

export function conceptLabelKey(id) {
  return `achievement-concept:${id}`;
}

export function companyLabelKey(id) {
  return `achievement-company:${id}`;
}

// Layout coordinates live in a 3D ball of this normalized radius, inside the
// icosahedron shell. The graph object scales the whole group by GRAPH_RADIUS.
const MAX_RADIUS = 0.84;
const THEME_ANCHOR_RADIUS = 0.55;
// Company badges sit on the remaining polyhedron vertices, just inside the
// shell radius (1.08) so they frame the constellation instead of crowding it.
export const COMPANY_RADIUS = 1.04;

const LAYOUT_SEED = 20261227;

// Five 3D directions taken from an icosahedron oriented with a 5-fold axis on
// Z: top pole, three upper-ring vertices, bottom pole. The upper-ring indices
// [0, 1, 3] leave the other 7 vertices well spread in the default 3/4 camera
// view, which is where the company badges go. Other theme counts fall back to
// a Fibonacci sphere.
export function themeAnchorDirections(count) {
  if (count === 5) {
    const ringRadius = Math.sqrt(4 / 5);
    const ringZ = Math.sqrt(1 / 5);
    const dirs = [new THREE.Vector3(0, 0, 1)];
    [0, 1, 3].forEach((i) => {
      const angle = (i * Math.PI * 2) / 5;
      dirs.push(new THREE.Vector3(
        Math.cos(angle) * ringRadius,
        Math.sin(angle) * ringRadius,
        ringZ,
      ));
    });
    dirs.push(new THREE.Vector3(0, 0, -1));
    return dirs;
  }
  const dirs = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i += 1) {
    const z = 1 - (2 * (i + 0.5)) / count;
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    const angle = i * golden;
    dirs.push(new THREE.Vector3(Math.cos(angle) * r, Math.sin(angle) * r, z));
  }
  return dirs;
}

// The shell has 12 icosahedron vertices: the themes anchor 5 of them inside the
// volume, and company badges claim the other 7 so the polyhedron has a role for
// every vertex. Other theme/company counts fall back to a Fibonacci sphere.
function companyVertexDirections(count) {
  if (ACHIEVEMENT_GROUPS.length === 5 && count <= 7) {
    const ringRadius = Math.sqrt(4 / 5);
    const ringZ = Math.sqrt(1 / 5);
    const vertices = [new THREE.Vector3(0, 0, 1)];
    for (let i = 0; i < 5; i += 1) {
      const angle = (i * Math.PI * 2) / 5;
      vertices.push(new THREE.Vector3(Math.cos(angle) * ringRadius, Math.sin(angle) * ringRadius, ringZ));
    }
    for (let i = 0; i < 5; i += 1) {
      const angle = (i * Math.PI * 2) / 5 + Math.PI / 5;
      vertices.push(new THREE.Vector3(Math.cos(angle) * ringRadius, Math.sin(angle) * ringRadius, -ringZ));
    }
    vertices.push(new THREE.Vector3(0, 0, -1));

    const themeDirs = themeAnchorDirections(ACHIEVEMENT_GROUPS.length);
    const unused = vertices.filter(
      (vertex) => !themeDirs.some((dir) => vertex.dot(dir) > 0.999),
    );
    unused.sort((a, b) => Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x));
    return unused.slice(0, count);
  }

  const dirs = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i += 1) {
    const z = 1 - (2 * (i + 0.5)) / Math.max(count, 1);
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    const angle = i * golden;
    dirs.push(new THREE.Vector3(Math.cos(angle) * r, Math.sin(angle) * r, z));
  }
  return dirs;
}

function buildCompanyDefs() {
  const dirs = companyVertexDirections(ACHIEVEMENT_COMPANIES.length);
  return ACHIEVEMENT_COMPANIES.map((company, index) => {
    const dir = dirs[index] ?? new THREE.Vector3(0, 0, 1);
    return {
      ...company,
      key: companyLabelKey(company.id),
      dir: dir.clone().multiplyScalar(COMPANY_RADIUS),
    };
  });
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildNodeDefs() {
  const nodes = [];
  for (const group of ACHIEVEMENT_GROUPS) {
    nodes.push({ kind: 'theme', id: group.id, key: themeLabelKey(group.id), themeId: group.id });
    for (const achievement of group.achievements) {
      nodes.push({
        kind: 'achievement',
        id: achievement.id,
        key: achievementLabelKey(achievement.id),
        themeId: group.id,
      });
    }
  }
  for (const concept of ACHIEVEMENT_SKILLS) {
    nodes.push({
      kind: concept.kind,
      id: concept.id,
      key: conceptLabelKey(concept.id),
      themeId: null,
    });
  }
  return nodes;
}

function buildEdgeDefs() {
  const edges = [];
  const seen = new Set();

  const addEdge = (a, b, kind) => {
    if (!a || !b || a === b) return;
    const pair = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (seen.has(pair)) return;
    seen.add(pair);
    edges.push({ a, b, kind });
  };

  // theme hub → its achievements
  for (const group of ACHIEVEMENT_GROUPS) {
    const hubKey = themeLabelKey(group.id);
    for (const achievement of group.achievements) {
      addEdge(hubKey, achievementLabelKey(achievement.id), 'branch');
    }
  }

  // achievement ↔ achievement links first, so they keep the `link` kind over
  // the same-theme cluster lines.
  for (const [a, b] of ACHIEVEMENT_LINKS) {
    addEdge(achievementLabelKey(a), achievementLabelKey(b), 'link');
  }

  // constellation lines between consecutive achievements of a theme
  for (const group of ACHIEVEMENT_GROUPS) {
    const keys = group.achievements.map((achievement) => achievementLabelKey(achievement.id));
    if (keys.length < 2) continue;
    for (let i = 0; i < keys.length; i += 1) {
      addEdge(keys[i], keys[(i + 1) % keys.length], 'cluster');
    }
  }

  // achievement → skill/notion
  for (const { achievement, skill } of ACHIEVEMENT_SKILL_LINKS) {
    addEdge(achievementLabelKey(achievement), conceptLabelKey(skill), 'uses');
  }

  return edges;
}

function makeGraphData() {
  return { nodes: buildNodeDefs(), edges: buildEdgeDefs() };
}

// ── Shared geometry helpers ──────────────────────────────

function themeAnchor(index) {
  const dirs = themeAnchorDirections(ACHIEVEMENT_GROUPS.length);
  const dir = dirs[index] ?? new THREE.Vector3(0, 0, 1);
  return dir.clone().multiplyScalar(THEME_ANCHOR_RADIUS);
}

const WORLD_UP = new THREE.Vector3(0, 1, 0);

function tangentBasis(dir) {
  const u = new THREE.Vector3();
  if (Math.abs(dir.dot(WORLD_UP)) > 0.92) u.set(1, 0, 0);
  else u.copy(WORLD_UP);
  u.addScaledVector(dir, -u.dot(dir)).normalize();
  const v = new THREE.Vector3().crossVectors(dir, u).normalize();
  return { u, v };
}

function clampToVolume(point, radius = MAX_RADIUS) {
  const r = Math.hypot(point.x, point.y, point.z);
  if (r > radius) {
    point.x = (point.x / r) * radius;
    point.y = (point.y / r) * radius;
    point.z = (point.z / r) * radius;
  }
  return point;
}

function normalizeToVolume(positions) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const position of positions) {
    minX = Math.min(minX, position.x);
    maxX = Math.max(maxX, position.x);
    minY = Math.min(minY, position.y);
    maxY = Math.max(maxY, position.y);
    minZ = Math.min(minZ, position.z);
    maxZ = Math.max(maxZ, position.z);
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const cz = (minZ + maxZ) / 2;
  let maxR = 0;
  for (const position of positions) {
    position.x -= cx;
    position.y -= cy;
    position.z -= cz;
    maxR = Math.max(maxR, Math.hypot(position.x, position.y, position.z));
  }
  const scale = maxR > 0 ? MAX_RADIUS / maxR : 1;
  for (const position of positions) {
    position.x *= scale;
    position.y *= scale;
    position.z *= scale;
  }
}

function pairMinDistance(kindA, kindB) {
  if (kindA === 'theme' && kindB === 'theme') return 0.24;
  if (kindA === 'theme' || kindB === 'theme') return 0.16;
  if (kindA === 'achievement' && kindB === 'achievement') return 0.125;
  if (kindA === 'achievement' || kindB === 'achievement') return 0.11;
  return 0.1;
}

function relaxCollisions(positions, { passes = 90, fixedKeys = new Set() } = {}) {
  for (let pass = 0; pass < passes; pass += 1) {
    let moved = false;
    for (let i = 0; i < positions.length; i += 1) {
      for (let j = i + 1; j < positions.length; j += 1) {
        const a = positions[i];
        const b = positions[j];
        const minDist = pairMinDistance(a.kind, b.kind);
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dz = b.z - a.z;
        let dist = Math.hypot(dx, dy, dz);
        if (dist >= minDist) continue;
        if (dist < 1e-5) {
          const seed = (i * 7 + j * 13) % 9;
          dx = Math.cos(seed) + 0.2;
          dy = Math.sin(seed) + 0.2;
          dz = ((seed % 3) - 1) + 0.3;
          dist = Math.hypot(dx, dy, dz) || 1;
        }
        const push = (minDist - dist) / 2;
        const ux = dx / dist;
        const uy = dy / dist;
        const uz = dz / dist;
        const aFixed = fixedKeys.has(a.key);
        const bFixed = fixedKeys.has(b.key);
        if (!aFixed && !bFixed) {
          a.x -= ux * push;
          a.y -= uy * push;
          a.z -= uz * push;
          b.x += ux * push;
          b.y += uy * push;
          b.z += uz * push;
        } else if (!aFixed) {
          a.x -= ux * push * 2;
          a.y -= uy * push * 2;
          a.z -= uz * push * 2;
        } else if (!bFixed) {
          b.x += ux * push * 2;
          b.y += uy * push * 2;
          b.z += uz * push * 2;
        }
        moved = true;
      }
    }
    for (const position of positions) {
      if (!fixedKeys.has(position.key)) clampToVolume(position);
    }
    if (!moved) break;
  }
}

// ── Obsidian-style force-directed graph (3D) ────────────

const FORCE_LAYOUT = {
  iterations: 520,
  k: 0.34,
  edgeWeights: { branch: 0.28, cluster: 0.32, uses: 0.34, link: 0.16 },
  themeAnchorStrength: 0.12,
  companyAnchorStrength: 0.55,
  companyClusterRadius: 0.7,
  gravity: 0.006,
  initialTemp: 0.17,
  finalTemp: 0.003,
};

function randomUnitVector(rand) {
  const theta = rand() * Math.PI * 2;
  const z = 2 * rand() - 1;
  const r = Math.sqrt(Math.max(0, 1 - z * z));
  return { x: Math.cos(theta) * r, y: Math.sin(theta) * r, z };
}

function buildGraphPositions(nodes, edges, companies = []) {
  const rand = mulberry32(LAYOUT_SEED);
  const themeIndex = new Map(ACHIEVEMENT_GROUPS.map((group, index) => [group.id, index]));
  const positions = nodes.map((node) => ({ ...node, x: 0, y: 0, z: 0 }));
  const byKey = new Map(positions.map((position) => [position.key, position]));

  // Every achievement belongs to one company. Giving each company a cluster
  // centre inside the shell makes brands the roots of the force layout; the
  // theme hubs remain the cross-company grouping.
  const companyByAchievementKey = new Map();
  const companyTargets = new Map();
  for (const company of companies) {
    const target = company.dir.clone().normalize().multiplyScalar(FORCE_LAYOUT.companyClusterRadius);
    for (const id of company.achievements) {
      const key = achievementLabelKey(id);
      companyByAchievementKey.set(key, company);
      companyTargets.set(key, target);
    }
  }

  const achievementKeysByTheme = new Map();
  for (const group of ACHIEVEMENT_GROUPS) {
    achievementKeysByTheme.set(
      group.id,
      group.achievements.map((achievement) => achievementLabelKey(achievement.id)),
    );
  }

  for (const node of positions) {
    if (node.kind === 'theme') {
      const anchor = themeAnchor(themeIndex.get(node.id) ?? 0);
      node.x = anchor.x;
      node.y = anchor.y;
      node.z = anchor.z;
    }
  }

  // Achievements start between their brand cluster centre and their theme hub
  // in 3D; concepts at the centroid of the achievements they connect to.
  for (const group of ACHIEVEMENT_GROUPS) {
    const index = themeIndex.get(group.id) ?? 0;
    const anchor = themeAnchor(index);
    const achievements = achievementKeysByTheme.get(group.id) || [];
    achievements.forEach((key) => {
      const node = byKey.get(key);
      const dir = randomUnitVector(rand);
      const dist = 0.22 + rand() * 0.08;
      const companyTarget = companyTargets.get(key);
      if (companyTarget) {
        node.x = companyTarget.x * 0.68 + anchor.x * 0.32 + dir.x * dist;
        node.y = companyTarget.y * 0.68 + anchor.y * 0.32 + dir.y * dist;
        node.z = companyTarget.z * 0.68 + anchor.z * 0.32 + dir.z * dist;
      } else {
        node.x = anchor.x + dir.x * dist;
        node.y = anchor.y + dir.y * dist;
        node.z = anchor.z + dir.z * dist;
      }
    });
  }

  for (const node of positions) {
    if (node.kind === 'theme' || node.kind === 'achievement') continue;
    const linked = ACHIEVEMENT_SKILL_LINKS
      .filter((link) => link.skill === node.id)
      .map((link) => byKey.get(achievementLabelKey(link.achievement)))
      .filter(Boolean);
    const cx = linked.reduce((sum, item) => sum + item.x, 0) / Math.max(1, linked.length);
    const cy = linked.reduce((sum, item) => sum + item.y, 0) / Math.max(1, linked.length);
    const cz = linked.reduce((sum, item) => sum + item.z, 0) / Math.max(1, linked.length);
    node.x = cx + (rand() - 0.5) * 0.2;
    node.y = cy + (rand() - 0.5) * 0.2;
    node.z = cz + (rand() - 0.5) * 0.2;
  }

  const {
    iterations,
    k,
    edgeWeights,
    themeAnchorStrength,
    companyAnchorStrength,
    gravity,
    initialTemp,
    finalTemp,
  } = FORCE_LAYOUT;
  const anchors = new Map();
  for (const node of positions) {
    if (node.kind === 'theme') anchors.set(node.key, themeAnchor(themeIndex.get(node.id) ?? 0));
  }
  const indexByKey = new Map(positions.map((position, index) => [position.key, index]));

  for (let iter = 0; iter < iterations; iter += 1) {
    const dispX = new Float64Array(positions.length);
    const dispY = new Float64Array(positions.length);
    const dispZ = new Float64Array(positions.length);

    for (let i = 0; i < positions.length; i += 1) {
      for (let j = i + 1; j < positions.length; j += 1) {
        const a = positions[i];
        const b = positions[j];
        let dx = a.x - b.x;
        let dy = a.y - b.y;
        let dz = a.z - b.z;
        let dist = Math.hypot(dx, dy, dz);
        if (dist < 1e-4) {
          const dir = randomUnitVector(rand);
          dx = dir.x * 0.01;
          dy = dir.y * 0.01;
          dz = dir.z * 0.01;
          dist = 0.01;
        }
        const force = (k * k) / dist;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        const fz = (dz / dist) * force;
        dispX[i] += fx;
        dispY[i] += fy;
        dispZ[i] += fz;
        dispX[j] -= fx;
        dispY[j] -= fy;
        dispZ[j] -= fz;
      }
    }

    for (const edge of edges) {
      const ai = indexByKey.get(edge.a);
      const bi = indexByKey.get(edge.b);
      if (ai == null || bi == null) continue;
      const a = positions[ai];
      const b = positions[bi];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dy, dz) || 1e-4;
      const weight = edgeWeights[edge.kind] ?? 0.3;
      const force = ((dist * dist) / k) * weight;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      const fz = (dz / dist) * force;
      dispX[ai] += fx;
      dispY[ai] += fy;
      dispZ[ai] += fz;
      dispX[bi] -= fx;
      dispY[bi] -= fy;
      dispZ[bi] -= fz;
    }

    const temperature = initialTemp + (finalTemp - initialTemp) * (iter / (iterations - 1));
    for (let i = 0; i < positions.length; i += 1) {
      const node = positions[i];
      const anchor = anchors.get(node.key);
      if (anchor) {
        dispX[i] += (anchor.x - node.x) * themeAnchorStrength;
        dispY[i] += (anchor.y - node.y) * themeAnchorStrength;
        dispZ[i] += (anchor.z - node.z) * themeAnchorStrength;
      }
      const companyTarget = companyTargets.get(node.key);
      if (companyTarget) {
        dispX[i] += (companyTarget.x - node.x) * companyAnchorStrength;
        dispY[i] += (companyTarget.y - node.y) * companyAnchorStrength;
        dispZ[i] += (companyTarget.z - node.z) * companyAnchorStrength;
      }
      dispX[i] -= node.x * gravity;
      dispY[i] -= node.y * gravity;
      dispZ[i] -= node.z * gravity;

      const len = Math.hypot(dispX[i], dispY[i], dispZ[i]);
      if (len > 0) {
        const limited = Math.min(len, temperature);
        node.x += (dispX[i] / len) * limited;
        node.y += (dispY[i] / len) * limited;
        node.z += (dispZ[i] / len) * limited;
      }
      clampToVolume(node, 0.9);
    }
  }

  normalizeToVolume(positions);
  relaxCollisions(positions);
  normalizeToVolume(positions);
  return positions;
}

// ── Skyrim-style constellation chart (3D) ───────────────

function buildConstellationPositions(nodes) {
  const themeIndex = new Map(ACHIEVEMENT_GROUPS.map((group, index) => [group.id, index]));
  const positions = nodes.map((node) => ({ ...node, x: 0, y: 0, z: 0 }));
  const byKey = new Map(positions.map((position) => [position.key, position]));

  for (const node of positions) {
    if (node.kind !== 'theme') continue;
    const anchor = themeAnchor(themeIndex.get(node.id) ?? 0);
    node.x = anchor.x;
    node.y = anchor.y;
    node.z = anchor.z;
  }

  for (const group of ACHIEVEMENT_GROUPS) {
    const index = themeIndex.get(group.id) ?? 0;
    const anchor = themeAnchor(index);
    const dir = anchor.clone().normalize();
    const { u, v } = tangentBasis(dir);
    const keys = group.achievements.map((achievement) => achievementLabelKey(achievement.id));
    const n = keys.length;
    const rowA = Math.ceil(n / 2);
    const rowB = n - rowA;

    keys.forEach((key, i) => {
      const node = byKey.get(key);
      const inRowA = i < rowA;
      const rowCount = inRowA ? rowA : rowB;
      const rowIndex = inRowA ? i : i - rowA;
      const tangent = (rowIndex - (rowCount - 1) / 2) * 0.32;
      const rowOffset = n === 1 ? -0.16 : inRowA ? -0.13 : 0.12;
      const depth = n === 1 ? 0.08 : inRowA ? -0.06 : 0.09;
      node.x = anchor.x + u.x * tangent + v.x * rowOffset + dir.x * depth;
      node.y = anchor.y + u.y * tangent + v.y * rowOffset + dir.y * depth;
      node.z = anchor.z + u.z * tangent + v.z * rowOffset + dir.z * depth;
    });
  }

  // Skills and notions sit on two 3D shells, each in the mean direction of the
  // achievements it connects to.
  const conceptNodes = positions.filter((node) => node.kind === 'skill' || node.kind === 'notion');
  const shellRadius = { skill: 0.3, notion: 0.56 };
  const targets = new Map();
  for (const node of conceptNodes) {
    const linked = ACHIEVEMENT_SKILL_LINKS
      .filter((link) => link.skill === node.id)
      .map((link) => byKey.get(achievementLabelKey(link.achievement)))
      .filter(Boolean);
    let sx = 0;
    let sy = 0;
    let sz = 0;
    for (const item of linked) {
      const r = Math.hypot(item.x, item.y, item.z);
      if (r < 1e-4) continue;
      sx += item.x / r;
      sy += item.y / r;
      sz += item.z / r;
    }
    let len = Math.hypot(sx, sy, sz);
    if (len < 1e-4) {
      const dir = themeAnchorDirections(1)[0];
      sx = dir.x;
      sy = dir.y;
      sz = dir.z;
      len = 1;
    }
    const radius = shellRadius[node.kind] ?? 0.45;
    const tx = (sx / len) * radius;
    const ty = (sy / len) * radius;
    const tz = (sz / len) * radius;
    node.x = tx;
    node.y = ty;
    node.z = tz;
    targets.set(node.key, { x: tx, y: ty, z: tz });
  }

  const fixedKeys = new Set(
    positions.filter((position) => position.kind !== 'skill' && position.kind !== 'notion').map((p) => p.key),
  );
  for (let pass = 0; pass < 60; pass += 1) {
    for (const node of conceptNodes) {
      const target = targets.get(node.key);
      node.x += (target.x - node.x) * 0.05;
      node.y += (target.y - node.y) * 0.05;
      node.z += (target.z - node.z) * 0.05;
    }
    relaxCollisions(positions, { passes: 1, fixedKeys });
  }

  normalizeToVolume(positions);
  relaxCollisions(positions);
  normalizeToVolume(positions);
  return positions;
}

function createLayout(buildPositions) {
  const { nodes, edges } = makeGraphData();
  const companies = buildCompanyDefs();
  const positions = buildPositions(nodes, edges, companies);
  return {
    nodes: nodes.map((node) => {
      const position = positions.find((item) => item.key === node.key);
      return { ...node, dir: new THREE.Vector3(position.x, position.y, position.z) };
    }),
    edges,
    companies,
  };
}

/** 3D force-directed graph — themes, achievements and skills/notions. */
export function buildAchievementGraphLayout() {
  return createLayout((nodes, edges, companies) => buildGraphPositions(nodes, edges, companies));
}

/** 3D constellation chart — each theme is a zig-zag constellation in space. */
export function buildAchievementConstellationLayout() {
  return createLayout((nodes) => buildConstellationPositions(nodes));
}
