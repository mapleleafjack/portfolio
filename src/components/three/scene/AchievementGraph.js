import * as THREE from 'three';
import { getAccentColor, isDarkMode } from '../shared';
import {
  GRAPH_RADIUS,
  buildAchievementGraphLayout,
  buildAchievementConstellationLayout,
  themeLabelKey,
  achievementLabelKey,
  conceptLabelKey,
  companyLabelKey,
} from './achievementGraphLayout';

export { GRAPH_RADIUS, themeLabelKey, achievementLabelKey, conceptLabelKey, companyLabelKey };

// ── Galaxy preview orbit (shallow ellipse — stays in front of the camera) ──
const ORBIT_RADIUS_X = 4.8;
const ORBIT_RADIUS_Z = 1.5;
const ORBIT_PERIOD = 54;
const ORBIT_Y_AMP = 0.8;
const ORBIT_Y_PERIOD = 21;
const ORBIT_PHASE = 2.4;

// Content is built in a normalized 3D volume; group.scale turns it into the
// small galaxy preview object or the explore-mode graph.
const PREVIEW_SCALE = 0.45;
const EXPLORE_SCALE = GRAPH_RADIUS;
const CLICK_SPHERE_RADIUS = 1.28;

const TRANSITION_SPEED = 3.0;
const LAYOUT_LERP_SPEED = 5.5;
const PREVIEW_SPIN_SPEED = 0.16;
const PREVIEW_TILT = 1.0; // rad — the preview plate floats tilted in the galaxy

// Company badges are the largest, highest-priority layer in the scene, so the
// interior nodes and edges are sized a step smaller to keep that hierarchy.
const NODE_STYLE = {
  theme: { wireRadius: 0.052, coreRadius: 0.019, hitRadius: 0.09, wireOpacity: 0.5, coreOpacity: 0.3 },
  achievement: { wireRadius: 0.03, coreRadius: 0.011, hitRadius: 0.064, wireOpacity: 0.42, coreOpacity: 0.21 },
  skill: { wireRadius: 0.019, coreRadius: 0.009, hitRadius: 0.055, wireOpacity: 0.27, coreOpacity: 0.32 },
  notion: { wireRadius: 0.02, coreRadius: 0.009, hitRadius: 0.055, wireOpacity: 0.25, coreOpacity: 0.27 },
};

const EDGE_OPACITY = {
  branch: 0.18,
  cluster: 0.11,
  uses: 0.028,
  link: 0.018,
};

// Brand branches are the root connections of the graph, so they stay visible
// at rest: company → achievement (one per outcome) and company → theme.
const COMPANY_EDGE_OPACITY = 0.14;
const COMPANY_THEME_EDGE_OPACITY = 0.075;

const THEME_PALETTE = {
  'ai-automation': { light: '#2f6fd6', dark: '#7fb2ff' },
  'product-delivery': { light: '#7c4fd6', dark: '#c39bff' },
  reliability: { light: '#1f8f5b', dark: '#6fe3a8' },
  'public-service': { light: '#b5721a', dark: '#ffc46b' },
  'creative-engineering': { light: '#c23b74', dark: '#ff8fb3' },
};

// Polyhedral shell ("multidimensional polygon") around the 3D graph: a regular
// icosahedron oriented on a 5-fold axis, plus a nested inner icosahedron.
const SHELL_RADIUS = 1.08;
const INNER_SHELL_RADIUS = 0.6;
const HULL_MARGIN = 0.045;
const MAX_HULL_SEGMENTS = 64;

const _gray = new THREE.Color();
const _white = new THREE.Color();
const _accent = new THREE.Color();
const _themeColor = new THREE.Color();
const _edgeColor = new THREE.Color();

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function applyThemeColor(target, themeId, dark) {
  const pair = THEME_PALETTE[themeId];
  if (!pair) return target.copy(_accent);
  return target.set(dark ? pair.dark : pair.light);
}

// Regular icosahedron on a 5-fold axis (Z), so a face-on view reads as nested
// pentagons/decagons and triangles. Returns vertex indices for edges/faces.
function icosahedronData(radius) {
  const ringRadius = Math.sqrt(4 / 5) * radius;
  const ringZ = Math.sqrt(1 / 5) * radius;
  const vertices = [new THREE.Vector3(0, 0, radius)];
  for (let i = 0; i < 5; i += 1) {
    const a = (i * Math.PI * 2) / 5;
    vertices.push(new THREE.Vector3(Math.cos(a) * ringRadius, Math.sin(a) * ringRadius, ringZ));
  }
  for (let i = 0; i < 5; i += 1) {
    const a = (i * Math.PI * 2) / 5 + Math.PI / 5;
    vertices.push(new THREE.Vector3(Math.cos(a) * ringRadius, Math.sin(a) * ringRadius, -ringZ));
  }
  vertices.push(new THREE.Vector3(0, 0, -radius));

  const upper = (i) => 1 + ((i + 5) % 5);
  const lower = (i) => 6 + ((i + 5) % 5);
  const ringEdges = [];
  const otherEdges = [];
  const faces = [];
  for (let i = 0; i < 5; i += 1) {
    const j = (i + 1) % 5;
    ringEdges.push([upper(i), upper(j)], [lower(i), lower(j)]);
    otherEdges.push([0, upper(i)], [11, lower(i)]);
    otherEdges.push([upper(i), lower(i)], [upper(i), lower((i - 1 + 5) % 5)]);
    faces.push([0, upper(i), upper(j)]);
    faces.push([11, lower(j), lower(i)]);
    faces.push([upper(i), upper(j), lower(i)]);
    faces.push([upper(i), lower(i), lower((i - 1 + 5) % 5)]);
  }
  return { vertices, ringEdges, otherEdges, faces };
}

function paddedPoints(points) {
  if (points.length === 0) return [];
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (const p of points) {
    cx += p.x;
    cy += p.y;
    cz += p.z;
  }
  cx /= points.length;
  cy /= points.length;
  cz /= points.length;
  return points.map((p) => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const dz = p.z - cz;
    const len = Math.hypot(dx, dy, dz) || 1;
    return new THREE.Vector3(
      p.x + (dx / len) * HULL_MARGIN,
      p.y + (dy / len) * HULL_MARGIN,
      p.z + (dz / len) * HULL_MARGIN,
    );
  });
}

// Brute-force 3D convex hull edges for small clusters (theme + its achievements).
function convexHullEdges3D(points) {
  if (points.length < 3) return [];
  const eps = 1e-6;
  const seenTriangles = new Set();
  const seenEdges = new Set();
  const edges = [];
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const ap = new THREE.Vector3();
  const normal = new THREE.Vector3();

  const addTriangle = (i, j, k) => {
    const triKey = [i, j, k].sort((a, b) => a - b).join('|');
    if (seenTriangles.has(triKey)) return;
    seenTriangles.add(triKey);
    for (const [a, b] of [[i, j], [j, k], [k, i]]) {
      const key = a < b ? `${a}|${b}` : `${b}|${a}`;
      if (seenEdges.has(key)) continue;
      seenEdges.add(key);
      edges.push([points[a], points[b]]);
    }
  };

  for (let i = 0; i < points.length - 2; i += 1) {
    for (let j = i + 1; j < points.length - 1; j += 1) {
      for (let k = j + 1; k < points.length; k += 1) {
        ab.subVectors(points[j], points[i]);
        ac.subVectors(points[k], points[i]);
        normal.crossVectors(ab, ac);
        if (normal.length() < 1e-7) continue;
        let positive = 0;
        let negative = 0;
        for (let m = 0; m < points.length; m += 1) {
          if (m === i || m === j || m === k) continue;
          ap.subVectors(points[m], points[i]);
          const sign = normal.dot(ap);
          if (sign > eps) positive += 1;
          else if (sign < -eps) negative += 1;
        }
        if (positive > 0 && negative > 0) continue;
        addTriangle(i, j, k);
      }
    }
  }
  return edges;
}

/**
 * AchievementGraph — interconnected knowledge graph distributed in 3D space.
 *
 * Two modes, mirroring ChingSphere / TorusKnot:
 *   'preview' — small tilted polyhedral constellation orbiting the galaxy
 *   'explore' — rotatable 3D graph inside an icosahedron shell
 *
 * Nodes are themes, achievements and skill/notion concepts distributed through
 * a 3D volume. Two deterministic layouts are available: a 3D force-directed
 * `graph` (Obsidian-style) and a 3D `constellations` star chart (Skyrim-style).
 */
export default class AchievementGraph {
  /**
   * @param {THREE.Group} parentGroup — sceneGroup (survives galaxy hiding)
   * @param {THREE.Camera} camera
   */
  constructor(parentGroup, camera) {
    this.parentGroup = parentGroup;
    this._camera = camera;

    this.group = new THREE.Group();
    parentGroup.add(this.group);
    this._content = new THREE.Group();
    this.group.add(this._content);

    this._mode = 'preview';
    this._modeProgress = 0;
    this._targetModeProgress = 0;

    this._previewVisible = true;
    this._previewHovered = false;
    this._previewHoverLerp = 0;
    this._spin = 0;
    this._tilt = PREVIEW_TILT;
    this._orbitTime = 0;
    this._time = 0;

    this._themeId = null;
    this._hoveredKey = null;
    this._selectedId = null;
    this._view = 'graph';

    this._disposables = [];
    this._guideMaterials = [];
    this._nodes = new Map();
    this._edges = [];
    this._hulls = [];
    this._hitTargets = [];
    this._adjacency = new Map();
    this._companies = new Map();
    this._companyEdges = [];
    this._companyByAchievementKey = new Map();

    this._layouts = {
      graph: buildAchievementGraphLayout(),
      constellations: buildAchievementConstellationLayout(),
    };
    this._positionsDirty = true;

    this._buildShared();
    this._buildShell();
    this._buildGuides();
    this._buildStarfield();
    this._buildNodes();
    this._buildCompanies();
    this._buildEdges();
    this._buildHulls();
    this._buildClickSphere();
    this._buildAdjacency();

    this.update(0.0001, {});
  }

  // ═══════════════════════════════════════════════════════
  //  MODE + PUBLIC API
  // ═══════════════════════════════════════════════════════

  setMode(mode, { instant = false } = {}) {
    if (mode !== 'preview' && mode !== 'explore') return;
    this._mode = mode;
    this._targetModeProgress = mode === 'explore' ? 1 : 0;
    if (instant) {
      this._modeProgress = this._targetModeProgress;
      if (mode === 'explore') {
        this.group.position.set(0, 0, 0);
        this.group.scale.setScalar(EXPLORE_SCALE);
        this.group.rotation.set(0, 0, 0);
        this._content.rotation.z = 0;
        this._spin = 0;
        this._tilt = 0;
      } else {
        this._tilt = PREVIEW_TILT;
      }
      this.group.visible = mode === 'explore' || this._previewVisible;
    }
  }

  get mode() {
    return this._mode;
  }

  get modeProgress() {
    return this._modeProgress;
  }

  /** Show/hide the preview object (explore mode is unaffected). */
  setPreviewVisible(visible) {
    if (this._previewVisible === visible) return;
    this._previewVisible = visible;
    if (this._mode === 'preview' && this._modeProgress < 0.5) {
      this.group.visible = visible;
    } else if (this._mode !== 'preview') {
      this.group.visible = true;
    }
  }

  applyHover(hovered) {
    this._previewHovered = hovered;
  }

  getThemeNode(id) {
    return this._nodes.get(themeLabelKey(id))?.node || null;
  }

  getAchievementNode(id) {
    return this._nodes.get(achievementLabelKey(id))?.node || null;
  }

  getConceptNode(id) {
    return this._nodes.get(conceptLabelKey(id))?.node || null;
  }

  getCompanyNode(id) {
    return this._companies.get(id)?.node || null;
  }

  getCompanyIdForAchievement(id) {
    return this._companyByAchievementKey.get(achievementLabelKey(id)) || null;
  }

  getCompanyIdForAchievementKey(key) {
    return key ? this._companyByAchievementKey.get(key) || null : null;
  }

  getWorldPosition() {
    const pos = new THREE.Vector3();
    this.group.getWorldPosition(pos);
    return pos;
  }

  /** Preview: one big click sphere. Explore: every node's hit sphere. */
  getRayTargets() {
    if (this._mode === 'explore') return this._hitTargets;
    if (!this._previewVisible || this._modeProgress >= 0.5) return [];
    return this._clickSphere ? [this._clickSphere] : [];
  }

  // ═══════════════════════════════════════════════════════
  //  BUILD
  // ═══════════════════════════════════════════════════════

  _track(geo) {
    this._disposables.push(geo);
    return geo;
  }

  _buildShared() {
    this._geo = {
      themeWire: this._track(new THREE.IcosahedronGeometry(NODE_STYLE.theme.wireRadius, 1)),
      themeCore: this._track(new THREE.SphereGeometry(NODE_STYLE.theme.coreRadius, 12, 12)),
      achWire: this._track(new THREE.OctahedronGeometry(NODE_STYLE.achievement.wireRadius, 0)),
      achCore: this._track(new THREE.SphereGeometry(NODE_STYLE.achievement.coreRadius, 10, 10)),
      skillWire: this._track(new THREE.OctahedronGeometry(NODE_STYLE.skill.wireRadius, 0)),
      skillCore: this._track(new THREE.SphereGeometry(NODE_STYLE.skill.coreRadius, 8, 8)),
      notionWire: this._track(new THREE.TetrahedronGeometry(NODE_STYLE.notion.wireRadius, 0)),
      notionCore: this._track(new THREE.SphereGeometry(NODE_STYLE.notion.coreRadius, 8, 8)),
      themeHit: this._track(new THREE.SphereGeometry(NODE_STYLE.theme.hitRadius, 10, 10)),
      achHit: this._track(new THREE.SphereGeometry(NODE_STYLE.achievement.hitRadius, 10, 10)),
      conceptHit: this._track(new THREE.SphereGeometry(NODE_STYLE.skill.hitRadius, 10, 10)),
    };
    this._hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: false,
    });
  }

  _buildGuides() {
    const makeGuideMaterial = (opacity) => {
      const mat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity,
        depthWrite: false,
      });
      mat.userData.baseOpacity = opacity;
      this._guideMaterials.push(mat);
      return mat;
    };

    const inner = icosahedronData(INNER_SHELL_RADIUS);
    const outer = this._shellData;

    const pushSeg = (arr, a, b) => {
      arr.push(a.x, a.y, a.z, b.x, b.y, b.z);
    };

    // Nested inner icosahedron — a multidimensional polygon inside the shell.
    const edgePositions = [];
    for (const [a, b] of [...inner.ringEdges, ...inner.otherEdges]) {
      pushSeg(edgePositions, inner.vertices[a], inner.vertices[b]);
    }
    const innerGeo = this._track(new THREE.BufferGeometry());
    innerGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(edgePositions), 3));
    const innerLines = new THREE.LineSegments(innerGeo, makeGuideMaterial(0.045));
    innerLines.frustumCulled = false;
    this._content.add(innerLines);

    // Faint radial struts between inner and outer vertices (polytope feel).
    const spokePositions = [];
    for (let i = 0; i < inner.vertices.length; i += 1) {
      pushSeg(spokePositions, inner.vertices[i], outer.vertices[i]);
    }
    const spokeGeo = this._track(new THREE.BufferGeometry());
    spokeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(spokePositions), 3));
    const spokes = new THREE.LineSegments(spokeGeo, makeGuideMaterial(0.018));
    spokes.frustumCulled = false;
    this._content.add(spokes);
  }

  _buildShell() {
    const data = icosahedronData(SHELL_RADIUS);
    this._shellData = data;

    const ringPositions = [];
    const sidePositions = [];
    const push = (arr, a, b) => {
      arr.push(a.x, a.y, a.z, b.x, b.y, b.z);
    };
    for (const [a, b] of data.ringEdges) push(ringPositions, data.vertices[a], data.vertices[b]);
    for (const [a, b] of data.otherEdges) push(sidePositions, data.vertices[a], data.vertices[b]);

    const makeLineMat = (opacity) => new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity,
      depthWrite: false,
    });

    this._shellRingMat = makeLineMat(0.24);
    this._shellSideMat = makeLineMat(0.09);
    this._disposables.push(this._shellRingMat, this._shellSideMat);

    const ringGeo = this._track(new THREE.BufferGeometry());
    ringGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ringPositions), 3));
    const ringLines = new THREE.LineSegments(ringGeo, this._shellRingMat);
    ringLines.frustumCulled = false;
    this._content.add(ringLines);

    const sideGeo = this._track(new THREE.BufferGeometry());
    sideGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sidePositions), 3));
    const sideLines = new THREE.LineSegments(sideGeo, this._shellSideMat);
    sideLines.frustumCulled = false;
    this._content.add(sideLines);

    // Translucent triangular facets.
    const facePositions = [];
    for (const [i, j, k] of data.faces) {
      const a = data.vertices[i];
      const b = data.vertices[j];
      const c = data.vertices[k];
      facePositions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    }
    const faceGeo = this._track(new THREE.BufferGeometry());
    faceGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(facePositions), 3));
    this._shellFaceMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.0055,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this._disposables.push(this._shellFaceMat);
    const faces = new THREE.Mesh(faceGeo, this._shellFaceMat);
    faces.frustumCulled = false;
    this._content.add(faces);
  }

  _buildStarfield() {
    const rand = seededRandom(90210);
    const count = 64;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const theta = rand() * Math.PI * 2;
      const z = 2 * rand() - 1;
      const rxy = Math.sqrt(Math.max(0, 1 - z * z));
      const radius = 0.5 + rand() * 1.0;
      positions[i * 3] = Math.cos(theta) * rxy * radius;
      positions[i * 3 + 1] = Math.sin(theta) * rxy * radius;
      positions[i * 3 + 2] = z * radius;
    }
    const geo = this._track(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this._starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.015,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this._disposables.push(this._starMat);
    this._starfield = new THREE.Points(geo, this._starMat);
    this._starfield.frustumCulled = false;
    this._content.add(this._starfield);
  }

  _nodeGeometries(kind) {
    switch (kind) {
      case 'theme':
        return { wire: this._geo.themeWire, core: this._geo.themeCore, hit: this._geo.themeHit };
      case 'achievement':
        return { wire: this._geo.achWire, core: this._geo.achCore, hit: this._geo.achHit };
      case 'skill':
        return { wire: this._geo.skillWire, core: this._geo.skillCore, hit: this._geo.conceptHit };
      default:
        return { wire: this._geo.notionWire, core: this._geo.notionCore, hit: this._geo.conceptHit };
    }
  }

  _buildNodes() {
    const graphByKey = new Map(this._layouts.graph.nodes.map((node) => [node.key, node.dir]));
    const constellationByKey = new Map(this._layouts.constellations.nodes.map((node) => [node.key, node.dir]));

    for (const def of this._layouts.graph.nodes) {
      const geos = this._nodeGeometries(def.kind);

      const node = new THREE.Group();
      const start = graphByKey.get(def.key);
      node.position.set(start.x, start.y, start.z);

      const visual = new THREE.Group();
      node.add(visual);

      const wireMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        wireframe: true,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });

      const wire = new THREE.Mesh(geos.wire, wireMat);
      const core = new THREE.Mesh(geos.core, coreMat);
      visual.add(wire, core);

      const hit = new THREE.Mesh(geos.hit, this._hitMat);
      hit.userData = {
        achievementStageType: def.kind,
        id: def.id,
        labelKey: def.key,
        themeId: def.themeId,
      };
      hit.renderOrder = 998;
      node.add(hit);

      this._content.add(node);
      this._nodes.set(def.key, {
        ...def,
        node,
        visual,
        wire,
        core,
        hit,
        wireMat,
        coreMat,
        pos: start.clone(),
        targets: {
          graph: start.clone(),
          constellations: constellationByKey.get(def.key).clone(),
        },
        opacity: 1,
        hoverLerp: 0,
        selectLerp: 0,
      });
      this._hitTargets.push(hit);
    }
  }

  _buildCompanies() {
    const companies = this._layouts.graph.companies || [];
    for (const company of companies) {
      const anchor = new THREE.Group();
      anchor.position.copy(company.dir);
      this._content.add(anchor);

      const achievementKeys = company.achievements.map((id) => achievementLabelKey(id));
      this._companies.set(company.id, {
        ...company,
        node: anchor,
        pos: company.dir.clone(),
        achievementKeys,
        achievementKeySet: new Set(achievementKeys),
        themeIds: new Set(company.themes || []),
      });
      for (const achievementKey of achievementKeys) {
        this._companyByAchievementKey.set(achievementKey, company.id);
      }
    }

    // Every node's story starts at a brand: company branches connect each
    // company badge to all of its outcomes and to the themes those outcomes
    // belong to. They stay visible at rest and brighten with focus/hover.
    const addCompanyEdge = (companyId, targetKey, kind, themeId = null) => {
      if (!this._nodes.has(targetKey)) return;
      const baseOpacity = kind === 'theme' ? COMPANY_THEME_EDGE_OPACITY : COMPANY_EDGE_OPACITY;
      const positions = new Float32Array(6);
      const geo = this._track(new THREE.BufferGeometry());
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: baseOpacity,
        depthWrite: false,
      });
      const line = new THREE.Line(geo, mat);
      line.frustumCulled = false;
      this._content.add(line);
      this._companyEdges.push({
        companyId,
        targetKey,
        kind,
        themeId,
        line,
        mat,
        opacity: baseOpacity,
        accent: 0.36,
        baseOpacity,
      });
    };

    for (const company of this._companies.values()) {
      for (const achievementKey of company.achievementKeys) {
        addCompanyEdge(company.id, achievementKey, 'achievement');
      }
      for (const themeId of company.themeIds) {
        addCompanyEdge(company.id, themeLabelKey(themeId), 'theme', themeId);
      }
    }
  }

  _edgeThemeId(a, b) {
    if (a.themeId && b.themeId && a.themeId === b.themeId) return a.themeId;
    if (a.themeId && (b.kind === 'skill' || b.kind === 'notion')) return a.themeId;
    if (b.themeId && (a.kind === 'skill' || a.kind === 'notion')) return b.themeId;
    return null;
  }

  _buildEdges() {
    for (const edge of this._layouts.graph.edges) {
      const a = this._nodes.get(edge.a);
      const b = this._nodes.get(edge.b);
      if (!a || !b) continue;

      const positions = new Float32Array(6);
      const geo = this._track(new THREE.BufferGeometry());
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const line = new THREE.Line(geo, mat);
      line.frustumCulled = false;
      line.position.z = 0;
      this._content.add(line);

      const baseOpacity = EDGE_OPACITY[edge.kind] ?? 0.08;
      this._edges.push({
        ...edge,
        line,
        mat,
        baseOpacity,
        opacity: baseOpacity,
        accent: 0,
        themeId: this._edgeThemeId(a, b),
      });
    }
  }

  _buildHulls() {
    const themeNodes = [...this._nodes.values()].filter((node) => node.kind === 'theme');
    for (const themeNode of themeNodes) {
      const keys = [
        themeNode.key,
        ...[...this._nodes.values()]
          .filter((node) => node.kind === 'achievement' && node.themeId === themeNode.id)
          .map((node) => node.key),
      ];
      const positions = new Float32Array(MAX_HULL_SEGMENTS * 2 * 3);
      const geo = this._track(new THREE.BufferGeometry());
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setDrawRange(0, 0);
      const mat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const line = new THREE.LineSegments(geo, mat);
      line.frustumCulled = false;
      line.visible = false;
      this._content.add(line);
      this._hulls.push({ themeId: themeNode.id, keys, line, mat, opacity: 0 });
    }
  }

  _buildAdjacency() {
    for (const edge of this._layouts.graph.edges) {
      if (!this._adjacency.has(edge.a)) this._adjacency.set(edge.a, new Set());
      if (!this._adjacency.has(edge.b)) this._adjacency.set(edge.b, new Set());
      this._adjacency.get(edge.a).add(edge.b);
      this._adjacency.get(edge.b).add(edge.a);
    }
  }

  _buildClickSphere() {
    const geo = this._track(new THREE.SphereGeometry(CLICK_SPHERE_RADIUS, 16, 12));
    const mat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: false,
    });
    this._disposables.push(mat);
    this._clickSphere = new THREE.Mesh(geo, mat);
    this._clickSphere.userData = { isPreviewAchievements: true };
    this._clickSphere.renderOrder = 998;
    this._content.add(this._clickSphere);
  }

  // ═══════════════════════════════════════════════════════
  //  PER-FRAME UPDATE
  // ═══════════════════════════════════════════════════════

  _updateEdgeGeometry() {
    for (const edge of this._edges) {
      const a = this._nodes.get(edge.a);
      const b = this._nodes.get(edge.b);
      if (!a || !b) continue;
      const arr = edge.line.geometry.attributes.position.array;
      arr[0] = a.pos.x;
      arr[1] = a.pos.y;
      arr[2] = a.pos.z;
      arr[3] = b.pos.x;
      arr[4] = b.pos.y;
      arr[5] = b.pos.z;
      edge.line.geometry.attributes.position.needsUpdate = true;
    }
  }

  _updateCompanyGeometry() {
    for (const tether of this._companyEdges) {
      const company = this._companies.get(tether.companyId);
      const target = this._nodes.get(tether.targetKey);
      if (!company || !target) continue;
      const arr = tether.line.geometry.attributes.position.array;
      arr[0] = company.pos.x;
      arr[1] = company.pos.y;
      arr[2] = company.pos.z;
      arr[3] = target.pos.x;
      arr[4] = target.pos.y;
      arr[5] = target.pos.z;
      tether.line.geometry.attributes.position.needsUpdate = true;
    }
  }

  _updateHullGeometry() {
    for (const hull of this._hulls) {
      const points = hull.keys
        .map((key) => this._nodes.get(key))
        .filter(Boolean)
        .map((node) => new THREE.Vector3(node.pos.x, node.pos.y, node.pos.z));
      const edges = convexHullEdges3D(paddedPoints(points));
      const attr = hull.line.geometry.attributes.position;
      const count = Math.min(edges.length, MAX_HULL_SEGMENTS);
      for (let i = 0; i < count; i += 1) {
        const [a, b] = edges[i];
        const base = i * 6;
        attr.array[base] = a.x;
        attr.array[base + 1] = a.y;
        attr.array[base + 2] = a.z;
        attr.array[base + 3] = b.x;
        attr.array[base + 4] = b.y;
        attr.array[base + 5] = b.z;
      }
      hull.line.geometry.setDrawRange(0, count * 2);
      attr.needsUpdate = true;
    }
  }

  /**
   * @param {number} dt — delta seconds
   * @param {{ themeId?: string|null, companyId?: string|null, hoveredCompanyId?: string|null, hoveredKey?: string|null, selectedId?: string|null, view?: 'graph'|'constellations', reducedMotion?: boolean }} state
   */
  update(dt, {
    themeId = null,
    companyId = null,
    hoveredCompanyId = null,
    hoveredKey = null,
    selectedId = null,
    view = 'graph',
    reducedMotion = false,
  } = {}) {
    this._themeId = themeId;
    this._companyId = companyId;
    this._hoveredCompanyId = hoveredCompanyId;
    this._hoveredKey = hoveredKey;
    this._selectedId = selectedId;
    const viewKey = view === 'constellations' ? 'constellations' : 'graph';
    if (viewKey !== this._view) {
      this._view = viewKey;
      this._positionsDirty = true;
    }

    const step = Math.min(dt, 0.033);
    this._time += dt;
    this._modeProgress += (this._targetModeProgress - this._modeProgress) * Math.min(TRANSITION_SPEED * step, 1);
    if (Math.abs(this._targetModeProgress - this._modeProgress) < 0.001) {
      this._modeProgress = this._targetModeProgress;
    }
    const prog = this._modeProgress;
    const centerT = Math.min(1, prog / 0.9);
    const centerBlend = centerT * centerT * (3 - 2 * centerT);

    // ── Position: preview orbit ↔ explore centre ──────
    if (!reducedMotion || this._mode !== 'preview' || this._targetModeProgress > 0.001) {
      this._orbitTime += dt;
    }
    const orbitAngle = (this._orbitTime / ORBIT_PERIOD) * Math.PI * 2 + ORBIT_PHASE;
    const orbitX = Math.cos(orbitAngle) * ORBIT_RADIUS_X;
    const orbitZ = Math.sin(orbitAngle) * ORBIT_RADIUS_Z;
    const orbitY = Math.sin((this._orbitTime / ORBIT_Y_PERIOD) * Math.PI * 2 + ORBIT_PHASE) * ORBIT_Y_AMP;
    if (centerBlend >= 1) {
      this.group.position.set(0, 0, 0);
    } else {
      this.group.position.set(
        orbitX * (1 - centerBlend),
        orbitY * (1 - centerBlend),
        orbitZ * (1 - centerBlend),
      );
    }

    // ── Scale + preview hover pop ────────────────────
    this._previewHoverLerp += ((this._previewHovered ? 1 : 0) - this._previewHoverLerp) * Math.min(10 * step, 1);
    const previewPop = prog < 0.3 ? this._previewHoverLerp * 0.1 * (1 - prog) : 0;
    this.group.scale.setScalar((PREVIEW_SCALE + (EXPLORE_SCALE - PREVIEW_SCALE) * centerBlend) * (1 + previewPop));

    // ── Orientation: tilted spinning polyhedron ↔ upright 3D graph ──
    if (prog <= 0.0001) {
      if (!reducedMotion) this._spin += dt * PREVIEW_SPIN_SPEED;
    } else {
      const nearestTurn = Math.round(this._spin / (Math.PI * 2)) * (Math.PI * 2);
      this._spin += (nearestTurn - this._spin) * Math.min(4.5 * step, 1);
    }
    this._content.rotation.z = this._spin;
    const tiltTarget = prog <= 0.0001 ? PREVIEW_TILT : 0;
    this._tilt += (tiltTarget - this._tilt) * Math.min(4.5 * step, 1);
    this.group.rotation.x = this._tilt;

    // ── Visibility ───────────────────────────────────
    const exploring = this._mode === 'explore';
    this.group.visible = this._previewVisible || exploring || prog > 0.001 || this._targetModeProgress > 0.001;
    this._clickSphere.visible = !exploring && this._previewVisible && prog < 0.5;

    const dark = isDarkMode();
    _gray.set(dark ? '#b4b4b4' : '#555555');
    _white.set(dark ? '#f2f2f2' : '#161616');
    _accent.copy(getAccentColor());
    if (!dark) _accent.multiplyScalar(0.75);

    // ── Node positions: lerp toward the active layout ──
    const layoutKey = this._view;
    let positionsChanged = this._positionsDirty;
    for (const node of this._nodes.values()) {
      const target = node.targets[layoutKey];
      const dx = target.x - node.pos.x;
      const dy = target.y - node.pos.y;
      const dz = target.z - node.pos.z;
      if (Math.abs(dx) > 1e-4 || Math.abs(dy) > 1e-4 || Math.abs(dz) > 1e-4) {
        const t = Math.min(LAYOUT_LERP_SPEED * step, 1);
        node.pos.x += dx * t;
        node.pos.y += dy * t;
        node.pos.z += dz * t;
        positionsChanged = true;
      }
      node.node.position.set(node.pos.x, node.pos.y, node.pos.z);
    }
    if (positionsChanged) {
      this._updateEdgeGeometry();
      this._updateCompanyGeometry();
      this._updateHullGeometry();
    }

    // ── Theme cluster membership ─────────────────────
    const selectedKey = selectedId != null ? achievementLabelKey(selectedId) : null;
    const hoveredNeighbors = hoveredKey ? this._adjacency.get(hoveredKey) : null;
    const selectedNeighbors = selectedKey ? this._adjacency.get(selectedKey) : null;

    let themeNodeKeys = null;
    let themeConceptKeys = null;
    if (themeId) {
      themeNodeKeys = new Set();
      themeConceptKeys = new Set();
      for (const node of this._nodes.values()) {
        if ((node.kind === 'theme' && node.id === themeId)
          || (node.kind === 'achievement' && node.themeId === themeId)) {
          themeNodeKeys.add(node.key);
        }
      }
      for (const node of this._nodes.values()) {
        if (node.kind !== 'skill' && node.kind !== 'notion') continue;
        for (const neighbor of this._adjacency.get(node.key) || []) {
          if (themeNodeKeys.has(neighbor)) {
            themeConceptKeys.add(node.key);
            break;
          }
        }
      }
    }

    const activeCompanyId = hoveredCompanyId || companyId;
    const activeCompany = activeCompanyId ? this._companies.get(activeCompanyId) : null;
    const companyKeys = activeCompany ? activeCompany.achievementKeySet : null;
    let companyThemeKeys = null;
    let companyConceptKeys = null;
    if (activeCompany) {
      companyThemeKeys = new Set();
      for (const themeId of activeCompany.themeIds) {
        companyThemeKeys.add(themeLabelKey(themeId));
      }
      companyConceptKeys = new Set();
      for (const node of this._nodes.values()) {
        if (node.kind !== 'skill' && node.kind !== 'notion') continue;
        for (const neighbor of this._adjacency.get(node.key) || []) {
          if (companyKeys.has(neighbor)) {
            companyConceptKeys.add(node.key);
            break;
          }
        }
      }
    }

    // ── Nodes ────────────────────────────────────────
    for (const node of this._nodes.values()) {
      const isThemeNode = node.kind === 'theme';
      const isConcept = node.kind === 'skill' || node.kind === 'notion';
      const isHovered = hoveredKey === node.key;
      const isSelected = node.kind === 'achievement' && selectedId === node.id;
      const isThemeFocus = isThemeNode && node.id === themeId;

      let alphaTarget = 1;
      if (hoveredKey) {
        const connected = isHovered || (hoveredNeighbors && hoveredNeighbors.has(node.key));
        alphaTarget = connected ? 1 : 0.05;
      } else if (activeCompany) {
        if (companyKeys.has(node.key)) alphaTarget = 1;
        else if (companyThemeKeys.has(node.key)) alphaTarget = 0.62;
        else if (companyConceptKeys.has(node.key)) alphaTarget = 0.5;
        else alphaTarget = hoveredCompanyId ? 0.07 : 0.04;
      } else if (themeId) {
        if (themeNodeKeys.has(node.key)) alphaTarget = 1;
        else if (themeConceptKeys.has(node.key)) alphaTarget = 0.58;
        else alphaTarget = 0.04;
      } else if (selectedKey) {
        const connected = node.key === selectedKey || (selectedNeighbors && selectedNeighbors.has(node.key));
        alphaTarget = connected ? 1 : 0.06;
      }
      node.opacity += (alphaTarget - node.opacity) * Math.min(9 * step, 1);

      node.hoverLerp += ((isHovered ? 1 : 0) - node.hoverLerp) * Math.min(12 * step, 1);
      node.selectLerp += (((isSelected || isThemeFocus) ? 1 : 0) - node.selectLerp) * Math.min(10 * step, 1);

      const style = NODE_STYLE[node.kind];
      const baseScale = node.kind === 'theme' ? 1 : node.kind === 'achievement' ? 1 : 0.96;
      node.visual.scale.setScalar(
        (baseScale + node.hoverLerp * 0.42 + node.selectLerp * (isThemeNode ? 0.24 : 0.22)),
      );

      if (isConcept) {
        node.wireMat.color.copy(_gray).lerp(_accent, isHovered ? 0.8 : 0.08);
        node.coreMat.color.copy(node.kind === 'skill' ? _accent : _white);
      } else {
        applyThemeColor(_themeColor, node.themeId, dark);
        node.wireMat.color.copy(_themeColor).lerp(_white, isHovered ? 0.3 : 0.04);
        node.coreMat.color.copy(_themeColor);
      }

      node.wireMat.opacity = style.wireOpacity * node.opacity * (1 + node.hoverLerp * 0.55);
      node.coreMat.opacity = Math.min(
        1,
        (style.coreOpacity + node.hoverLerp * 0.3 + node.selectLerp * 0.26) * node.opacity,
      );
      node.node.visible = node.opacity > 0.01;
    }

    // ── Edges ────────────────────────────────────────
    for (const edge of this._edges) {
      let targetOpacity = edge.baseOpacity;
      let targetAccent = 0;

      if (hoveredKey) {
        if (edge.a === hoveredKey || edge.b === hoveredKey) {
          targetOpacity = Math.max(edge.baseOpacity * 4.2, 0.46);
          targetAccent = 0.92;
        } else if (hoveredNeighbors && (hoveredNeighbors.has(edge.a) || hoveredNeighbors.has(edge.b))) {
          targetOpacity *= 0.45;
        } else {
          targetOpacity *= 0.06;
        }
      } else if (activeCompany) {
        const inA = companyKeys.has(edge.a);
        const inB = companyKeys.has(edge.b);
        const softA = companyConceptKeys.has(edge.a) || companyThemeKeys.has(edge.a);
        const softB = companyConceptKeys.has(edge.b) || companyThemeKeys.has(edge.b);
        if (inA && inB) {
          targetOpacity *= 3.0;
          targetAccent = 0.66;
        } else if ((inA && softB) || (inB && softA)) {
          targetOpacity *= 1.8;
          targetAccent = 0.38;
        } else {
          targetOpacity *= 0.05;
        }
      } else if (themeId) {
        const inA = themeNodeKeys.has(edge.a);
        const inB = themeNodeKeys.has(edge.b);
        const softA = themeConceptKeys.has(edge.a);
        const softB = themeConceptKeys.has(edge.b);
        if (inA && inB) {
          targetOpacity *= 2.8;
          targetAccent = 0.62;
        } else if ((inA && softB) || (inB && softA)) {
          targetOpacity *= 2.0;
          targetAccent = 0.42;
        } else {
          targetOpacity *= 0.06;
        }
      } else if (selectedKey) {
        if (edge.a === selectedKey || edge.b === selectedKey) {
          targetOpacity = Math.max(edge.baseOpacity * 3.6, 0.42);
          targetAccent = 0.84;
        } else if (selectedNeighbors && (selectedNeighbors.has(edge.a) || selectedNeighbors.has(edge.b))) {
          targetOpacity *= 0.5;
        } else {
          targetOpacity *= 0.08;
        }
      }

      edge.opacity += (targetOpacity - edge.opacity) * Math.min(9 * step, 1);
      edge.accent += (targetAccent - edge.accent) * Math.min(9 * step, 1);

      if (edge.themeId) applyThemeColor(_edgeColor, edge.themeId, dark);
      else _edgeColor.copy(_accent);
      edge.mat.color.copy(_gray).lerp(_edgeColor, edge.accent);
      edge.mat.opacity = edge.opacity;
    }

    // ── Company branches (brand → outcomes / themes) ──
    const selectedCompanyId = selectedKey ? this._companyByAchievementKey.get(selectedKey) : null;
    const selectedThemeId = selectedKey ? this._nodes.get(selectedKey)?.themeId : null;
    for (const tether of this._companyEdges) {
      const base = tether.baseOpacity * (this._view === 'constellations' ? 0.8 : 1);
      let target = base;
      let targetAccent = 0.36;

      if (hoveredCompanyId) {
        if (tether.companyId === hoveredCompanyId) {
          target = tether.kind === 'achievement' ? 0.46 : 0.34;
          targetAccent = 0.95;
        } else {
          target = base * 0.1;
        }
      } else if (companyId) {
        if (tether.companyId === companyId) {
          target = tether.kind === 'achievement' ? 0.38 : 0.3;
          targetAccent = 0.92;
        } else {
          target = base * 0.12;
        }
      } else if (hoveredKey) {
        if (tether.kind === 'achievement' && tether.targetKey === hoveredKey) {
          target = 0.46;
          targetAccent = 0.95;
        } else if (tether.kind === 'theme' && tether.targetKey === hoveredKey) {
          target = 0.32;
          targetAccent = 0.9;
        } else {
          target = base * 0.14;
        }
      } else if (themeId) {
        if (tether.kind === 'theme' && tether.themeId === themeId) {
          target = 0.34;
          targetAccent = 0.92;
        } else if (tether.kind === 'achievement' && themeNodeKeys.has(tether.targetKey)) {
          target = 0.18;
          targetAccent = 0.6;
        } else {
          target = base * 0.09;
        }
      } else if (selectedKey) {
        if (tether.kind === 'achievement' && tether.targetKey === selectedKey) {
          target = 0.42;
          targetAccent = 0.95;
        } else if (
          tether.kind === 'theme'
          && tether.companyId === selectedCompanyId
          && tether.themeId === selectedThemeId
        ) {
          target = 0.28;
          targetAccent = 0.86;
        } else {
          target = base * 0.4;
        }
      }

      tether.opacity += (target - tether.opacity) * Math.min(9 * step, 1);
      tether.accent += (targetAccent - tether.accent) * Math.min(9 * step, 1);
      if (tether.kind === 'theme' && tether.themeId) {
        applyThemeColor(_themeColor, tether.themeId, dark);
        tether.mat.color.copy(_gray).lerp(_themeColor, 0.35 + tether.accent * 0.55);
      } else {
        tether.mat.color.copy(_gray).lerp(_accent, tether.accent);
      }
      tether.mat.opacity = tether.opacity;
      tether.line.visible = tether.opacity > 0.004;
    }

    // ── Theme constellation hulls ────────────────────
    for (const hull of this._hulls) {
      const focused = themeId === hull.themeId;
      const hovered = hoveredKey != null && hull.keys.includes(hoveredKey);
      let target = 0;
      if (themeId) target = focused ? 0.3 : 0;
      else if (activeCompany) target = hovered ? 0.1 : 0;
      else if (hovered) target = 0.16;
      else target = this._view === 'constellations' ? 0.055 : 0;
      hull.opacity += (target - hull.opacity) * Math.min(8 * step, 1);
      applyThemeColor(hull.mat.color, hull.themeId, dark);
      hull.mat.opacity = hull.opacity;
      hull.line.visible = hull.opacity > 0.004;
    }

    // ── Polyhedral shell ─────────────────────────────
    this._shellRingMat.color.copy(_gray);
    this._shellSideMat.color.copy(_gray);
    const focusDim = Boolean(themeId || companyId || hoveredCompanyId || hoveredKey || selectedKey);
    this._shellRingMat.opacity = focusDim ? 0.09 : 0.24;
    this._shellSideMat.opacity = focusDim ? 0.035 : 0.09;
    this._shellFaceMat.color.copy(_accent);
    this._shellFaceMat.opacity = focusDim ? 0.0025 : 0.0055;

    // ── Guides + starfield ───────────────────────────
    const guideBoost = (this._view === 'constellations' ? 1 : 0.65) * (focusDim ? 0.35 : 1);
    for (const mat of this._guideMaterials) {
      mat.color.copy(_gray);
      mat.opacity = mat.userData.baseOpacity * guideBoost;
    }
    this._starMat.color.copy(_white);
    this._starMat.opacity = 0.18 + 0.04 * Math.sin(this._time * 0.9);
  }

  dispose() {
    this.parentGroup.remove(this.group);
    for (const node of this._nodes.values()) {
      node.wireMat.dispose();
      node.coreMat.dispose();
    }
    for (const edge of this._edges) {
      edge.mat.dispose();
    }
    for (const hull of this._hulls) {
      hull.mat.dispose();
    }
    for (const tether of this._companyEdges) {
      tether.mat.dispose();
    }
    for (const mat of this._guideMaterials) {
      mat.dispose();
    }
    this._hitMat.dispose();
    for (const disposable of this._disposables) {
      disposable.dispose();
    }
    this._nodes.clear();
    this._edges.length = 0;
    this._companyEdges.length = 0;
    this._companies.clear();
    this._companyByAchievementKey.clear();
    this._hulls.length = 0;
    this._guideMaterials.length = 0;
    this._hitTargets.length = 0;
    this._disposables.length = 0;
  }
}
