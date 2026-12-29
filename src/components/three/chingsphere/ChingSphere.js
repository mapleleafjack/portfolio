// ──────────────────────────────────────────────────────────
// ChingSphere — the I Ching Sphere as a floating galaxy object.
//
// Two modes, mirroring TorusKnot:
//   'preview' — miniature of the sphere (level rings + 64 hexagram points)
//               orbiting the galaxy, clickable
//   'explore' — centred full hexagram sphere with relations & paths
//
// Reuses the chingsphere core (hexagrams, geometry, state, theme) and the
// shared scene/camera/orbit controls. Only the Three.js scene graph and
// per-frame animation live here — the pure logic stays in src/chingsphere/.
// ──────────────────────────────────────────────────────────

import * as THREE from 'three';
import { WORLD_RADIUS, NODE, COLORS, levelColor } from '../../../chingsphere/view/theme.js';
import { selectRoles } from '../../../chingsphere/state/selectors.js';
import { makeGlyphTexture, makeHaloTexture, makeLabelTexture, makeBadgeTexture } from './textures.js';
import { getAccentColor, onThemeChange } from '../shared';

const UP = new THREE.Vector3(0, 1, 0);
const WHITE = new THREE.Color('#ffffff');

// ── Preview orbit & scale constants ────────────────────────
// Slightly wider orbit / slower period than the torus so the two
// floating objects never travel together. The phase sets where it starts.
const ORBIT_RADIUS = 5.8;
const ORBIT_PERIOD = 70;
const ORBIT_Y_AMP = 0.8;
const ORBIT_Y_PERIOD = 24;
const ORBIT_PHASE = Math.PI + 0.35;
const PREVIEW_SCALE = 0.09;   // world radius ≈ 0.45 — same footprint as the torus preview
export const EXPLORE_SCALE = 0.45;   // world radius ≈ 2.25 — framed by the explore camera
const PREVIEW_RING_OPACITY = 0.24;
const PREVIEW_EQUATOR_OPACITY = 0.4;
const PREVIEW_MERIDIAN_OPACITY = 0.15;
const PREVIEW_AXIS_OPACITY = 0.3;
const PREVIEW_NODE_OPACITY = 0.6;
// A hint of the Yin–Yang level colours — enough to make the miniature pop in
// the galaxy without breaking the monochrome line-art look.
const PREVIEW_RING_TINT = 0.35;
const PREVIEW_NODE_HOVER_TINT = 0.35;
// Transition pacing: cross-fade the preview miniature into the explore sphere
// over a good part of the zoom instead of popping within a few frames.
const PREVIEW_FADE_RATE = 2.6;      // preview fully gone at progress ≈ 0.38
const EXPLORE_FADE_SPAN = 0.45;     // explore glyphs fully in at progress ≈ 0.45
// The six line directions of the hexagram geometry (0°, 60°, …, 300°).
const PREVIEW_MERIDIAN_COUNT = 6;
// Opacity of the potential-path sub-cube network, fading as it grows
// (2 lines = 4 edges … 6 lines = 192 edges).
const SUBCUBE_OPACITY = [0, 0.9, 0.55, 0.42, 0.3, 0.2, 0.13];

function toWorld(point) {
  return new THREE.Vector3(point.x * WORLD_RADIUS, point.y * WORLD_RADIUS, point.z * WORLD_RADIUS);
}

function makeCircleGeometry(radius, y, segments = 160) {
  const points = [];
  for (let i = 0; i < segments; i += 1) {
    const a = (i / segments) * Math.PI * 2;
    points.push(new THREE.Vector3(radius * Math.cos(a), y, radius * Math.sin(a)));
  }
  return new THREE.BufferGeometry().setFromPoints(points);
}

function makeMeridianGeometry(plane, radius) {
  const points = [];
  for (let i = 0; i < 160; i += 1) {
    const a = (i / 160) * Math.PI * 2;
    if (plane === 'xy') points.push(new THREE.Vector3(radius * Math.cos(a), radius * Math.sin(a), 0));
    else points.push(new THREE.Vector3(0, radius * Math.sin(a), radius * Math.cos(a)));
  }
  return new THREE.BufferGeometry().setFromPoints(points);
}

/** Soft round sprite for the preview's hexagram point cloud. */
function makeDotTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;
  const gradient = ctx.createRadialGradient(c, c, 0, c, c, c);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.45, 'rgba(255, 255, 255, 0.85)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function disposeObject(object) {
  // Sprites share one internal geometry — only dispose their material/texture.
  if (!object.isSprite && object.geometry) object.geometry.dispose();
  if (object.material) {
    if (object.userData?.ownTexture && object.material.map) object.material.map.dispose();
    object.material.dispose();
  }
}

export default class ChingSphere {
  /**
   * @param {THREE.Group} parentGroup — the sceneGroup to add the sphere to
   * @param {object} model — chingsphere sphere model (createSphereModel)
   */
  constructor(parentGroup, model) {
    this.parentGroup = parentGroup;
    this.model = model;
    this.group = new THREE.Group();
    parentGroup.add(this.group);

    this.group.position.set(
      Math.cos(ORBIT_PHASE) * ORBIT_RADIUS,
      Math.sin(ORBIT_PHASE) * ORBIT_Y_AMP,
      Math.sin(ORBIT_PHASE) * ORBIT_RADIUS,
    );

    // ── Mode & transition ──────────────────────────────
    this._mode = 'preview';
    this._modeProgress = 0;
    this._targetModeProgress = 0;

    // ── Preview state ──────────────────────────────────
    this._hovered = false;
    this._previewHovered = false;
    this._previewVisible = true;
    this._spinY = 0;

    // ── Explore state (built lazily on first explore) ──
    this._exploreBuilt = false;
    this._lastVm = null;
    this._lastState = null;
    this._exploreAlpha = 0;
    this._lastVisibilityProgress = -1;

    this._focusKey = null;
    this._hoverKey = null;
    this._pulseNode = null;
    this._showGuides = true;
    this._showAllEdges = false;
    this._levelTorusActive = false;
    this._viewMode = '3d';

    // ── Nodes / textures ───────────────────────────────
    this._nodes = new Map();
    this._glyphSprites = [];
    this._haloTexture = null;

    this._themeCleanup = onThemeChange(() => this._applyThemeColors());
    this._disposed = false;

    this._buildPreviewBase();
  }

  // ═══════════════════════════════════════════════════════
  //  MODE MANAGEMENT
  // ═══════════════════════════════════════════════════════

  /**
   * Switch between 'preview' and 'explore' (triggers smooth transition).
   * Pass { instant: true } to jump straight to the final state (deep links).
   */
  setMode(mode, { instant = false } = {}) {
    if (mode !== 'preview' && mode !== 'explore') return;
    const wasExplore = this._mode === 'explore';
    this._mode = mode;
    this._targetModeProgress = mode === 'explore' ? 1 : 0;
    if (instant) {
      this._modeProgress = this._targetModeProgress;
      if (mode === 'explore') {
        this.group.position.set(0, 0, 0);
        this.group.scale.setScalar(EXPLORE_SCALE);
      }
    }
    if (mode === 'explore' && !wasExplore && !this._exploreBuilt) {
      this._buildExplore();
    }
    if (instant && this._exploreBuilt) {
      this._lastVisibilityProgress = -1;
      this._applyVisibility(this._modeProgress);
    }
  }

  get mode() {
    return this._mode;
  }

  get modeProgress() {
    return this._modeProgress;
  }

  /** Show/hide the preview globe (used while the torus or cockpit owns the view). */
  setPreviewVisible(visible) {
    if (this._previewVisible === visible) return;
    this._previewVisible = visible;
    this._lastVisibilityProgress = -1;
  }

  // ═══════════════════════════════════════════════════════
  //  PREVIEW BASE (miniature of the full sphere)
  // ═══════════════════════════════════════════════════════

  _buildPreviewBase() {
    const accent = getAccentColor();
    const baseGray = new THREE.Color(document.documentElement.classList.contains('dark') ? '#aaaaaa' : '#888888');
    this._previewBaseColor = baseGray.clone();

    // Line-art miniature in the same monochrome wireframe language as the
    // torus/cube previews: the real sphere's latitude rings, six longitude
    // meridians, vertical axis and the 64 hexagram nodes as points.
    this._previewGroup = new THREE.Group();
    this.group.add(this._previewGroup);
    this._previewMaterials = [];
    const track = (mat, opacity) => {
      mat.userData.baseOpacity = opacity;
      this._previewMaterials.push(mat);
      return mat;
    };

    // Latitude rings — the Yin–Yang level planes of the full sphere, each
    // carrying a soft hint of its level colour.
    for (const level of this.model.levels) {
      if (level.radius <= 0.01) continue;
      const mat = track(
        new THREE.LineBasicMaterial({
          color: baseGray,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
        level.yang === 3 ? PREVIEW_EQUATOR_OPACITY : PREVIEW_RING_OPACITY,
      );
      mat.userData.tintColor = new THREE.Color(levelColor(level.yang));
      mat.userData.tint = PREVIEW_RING_TINT;
      this._previewGroup.add(
        new THREE.LineLoop(makeCircleGeometry(level.radius * WORLD_RADIUS, level.y * WORLD_RADIUS, 72), mat),
      );
    }

    // Six longitude meridians at the hexagram line directions.
    for (let k = 0; k < PREVIEW_MERIDIAN_COUNT; k += 1) {
      const mat = track(
        new THREE.LineBasicMaterial({
          color: baseGray,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
        PREVIEW_MERIDIAN_OPACITY,
      );
      const meridian = new THREE.LineLoop(makeMeridianGeometry('xy', WORLD_RADIUS), mat);
      meridian.rotation.y = (k / PREVIEW_MERIDIAN_COUNT) * Math.PI * 2;
      this._previewGroup.add(meridian);
    }

    // Vertical axis (dashed), as on the full sphere.
    const axisMat = track(
      new THREE.LineDashedMaterial({
        color: baseGray,
        transparent: true,
        opacity: 0,
        dashSize: 0.5,
        gapSize: 0.5,
        depthWrite: false,
      }),
      PREVIEW_AXIS_OPACITY,
    );
    const axis = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -WORLD_RADIUS, 0),
        new THREE.Vector3(0, WORLD_RADIUS, 0),
      ]),
      axisMat,
    );
    axis.computeLineDistances();
    this._previewGroup.add(axis);

    // The 64 hexagram nodes as soft points on the sphere surface, coloured by
    // their Yin–Yang level (blue → neutral → gold, as in the full sphere).
    const hexagrams = this.model.hexagrams;
    const positions = new Float32Array(hexagrams.length * 3);
    const colors = new Float32Array(hexagrams.length * 3);
    hexagrams.forEach((hex, i) => {
      const p = toWorld(hex.display);
      positions[i * 3] = p.x;
      positions[i * 3 + 1] = p.y;
      positions[i * 3 + 2] = p.z;
      const c = new THREE.Color(levelColor(hex.yangCount));
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    });
    const pointsGeo = new THREE.BufferGeometry();
    pointsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pointsGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this._previewDotTexture = makeDotTexture();
    this._previewPointsMat = track(
      new THREE.PointsMaterial({
        map: this._previewDotTexture,
        color: 0xffffff,
        vertexColors: true,
        size: 0.055,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
      PREVIEW_NODE_OPACITY,
    );
    this._previewPointsMat.userData.whiteBase = true;
    this._previewPointsMat.userData.hoverTint = PREVIEW_NODE_HOVER_TINT;
    this._previewPoints = new THREE.Points(pointsGeo, this._previewPointsMat);
    this._previewGroup.add(this._previewPoints);

    // Invisible click sphere (larger than the globe for easy targeting).
    const clickGeo = new THREE.SphereGeometry(WORLD_RADIUS * 1.6, 16, 16);
    const clickMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: false,
    });
    this._clickSphere = new THREE.Mesh(clickGeo, clickMat);
    this._clickSphere.userData.isPreviewChing = true;
    this._clickSphere.renderOrder = 999;
    this.group.add(this._clickSphere);

    // Glow shell — visible only on hover, accent colour.
    const glowGeo = new THREE.SphereGeometry(WORLD_RADIUS * 1.3, 16, 16);
    const glowMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this._glowMesh = new THREE.Mesh(glowGeo, glowMat);
    this._glowMat = glowMat;
    this.group.add(this._glowMesh);

    this._applyPreviewVisual();
  }

  /**
   * Build the explore geometry ahead of time (scheduled after mount) so the
   * first click into explore mode doesn't hitch while 64 glyph textures build.
   */
  prewarm() {
    if (this._disposed || this._exploreBuilt) return;
    this._buildExplore();
  }

  // ═══════════════════════════════════════════════════════
  //  EXPLORE LAYERS (lazy build, ported from chingsphere view/scene.js)
  // ═══════════════════════════════════════════════════════

  _buildExplore() {
    if (this._exploreBuilt) return;
    this._exploreBuilt = true;

    this._haloTexture = makeHaloTexture();
    this._buildGuides();
    this._buildAllEdges();
    this._buildNodes();

    this._focusGroup = new THREE.Group();
    this._hoverGroup = new THREE.Group();
    this.group.add(this._focusGroup, this._hoverGroup);

    if (this._lastVm && this._lastState) this.applyState(this._lastVm, this._lastState);
    this._lastVisibilityProgress = -1;
    this._applyVisibility(this._modeProgress);
  }

  _buildGuides() {
    this._guideGroup = new THREE.Group();
    this.group.add(this._guideGroup);
    this._guideMaterials = [];
    this._ringByLevel = new Map();

    const track = (mat, baseOpacity) => {
      mat.userData.baseOpacity = baseOpacity;
      this._guideMaterials.push(mat);
      return mat;
    };

    // Latitude rings per Yin–Yang level.
    for (const level of this.model.levels) {
      if (level.radius <= 0.01) continue;
      const baseOpacity = level.yang === 3 ? 0.62 : 0.32;
      const mat = track(
        new THREE.LineBasicMaterial({
          color: level.yang === 3 ? COLORS.equator : COLORS.guide,
          transparent: true,
          opacity: baseOpacity,
          depthWrite: false,
        }),
        baseOpacity,
      );
      const ring = new THREE.LineLoop(makeCircleGeometry(level.radius * WORLD_RADIUS, level.y * WORLD_RADIUS), mat);
      ring.userData.baseOpacity = baseOpacity;
      this._guideGroup.add(ring);
      this._ringByLevel.set(level.yang, ring);
    }

    // Inner equator ring (dashed).
    const innerRingPoints = [];
    for (let i = 0; i <= 160; i += 1) {
      const a = (i / 160) * Math.PI * 2;
      const r = this.model.constants.innerEquatorRadius * WORLD_RADIUS;
      innerRingPoints.push(new THREE.Vector3(r * Math.cos(a), 0, r * Math.sin(a)));
    }
    this._innerRing = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(innerRingPoints),
      track(
        new THREE.LineDashedMaterial({
          color: COLORS.innerRing,
          transparent: true,
          opacity: 0.4,
          dashSize: 0.16,
          gapSize: 0.16,
          depthWrite: false,
        }),
        0.4,
      ),
    );
    this._innerRing.computeLineDistances();
    this._guideGroup.add(this._innerRing);

    // Vertical axis (dashed).
    this._axisLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -WORLD_RADIUS, 0),
        new THREE.Vector3(0, WORLD_RADIUS, 0),
      ]),
      track(
        new THREE.LineDashedMaterial({
          color: COLORS.axis,
          transparent: true,
          opacity: 0.5,
          dashSize: 0.14,
          gapSize: 0.2,
          depthWrite: false,
        }),
        0.5,
      ),
    );
    this._axisLine.computeLineDistances();
    this._guideGroup.add(this._axisLine);

    // Meridians.
    this._meridianLines = ['xy', 'zy'].map((plane) => {
      const line = new THREE.LineLoop(
        makeMeridianGeometry(plane, WORLD_RADIUS),
        track(
          new THREE.LineBasicMaterial({
            color: COLORS.guideFaint,
            transparent: true,
            opacity: 0.5,
            depthWrite: false,
          }),
          0.5,
        ),
      );
      this._guideGroup.add(line);
      return line;
    });

    // Level highlight torus (shown when a level is hovered/locked).
    this._levelTorus = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.012, 8, 180),
      track(
        new THREE.MeshBasicMaterial({
          color: COLORS.levelTorus,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
        0.9,
      ),
    );
    this._levelTorus.rotation.x = Math.PI / 2;
    this._levelTorus.visible = false;
    this._guideGroup.add(this._levelTorus);
  }

  _buildAllEdges() {
    const positions = [];
    for (const edge of this.model.mutationEdges) {
      const a = toWorld(this.model.byId.get(edge.a).display);
      const b = toWorld(this.model.byId.get(edge.b).display);
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: COLORS.allEdges,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    mat.userData.baseOpacity = 0.3;
    this._allEdgesLine = new THREE.LineSegments(geo, mat);
    this._allEdgesLine.visible = false;
    this.group.add(this._allEdgesLine);
  }

  _buildNodes() {
    this._nodeGroup = new THREE.Group();
    this.group.add(this._nodeGroup);

    for (const hex of this.model.hexagrams) {
      const pos = toWorld(hex.display);
      const levelCss = levelColor(hex.yangCount);

      const glyph = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: makeGlyphTexture(hex.lines, levelCss),
          transparent: true,
          depthWrite: false,
        }),
      );
      glyph.position.copy(pos);
      glyph.scale.setScalar(NODE.glyphSize);
      glyph.renderOrder = 4;
      glyph.userData.hexagramId = hex.id;
      glyph.userData.ownTexture = true;

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this._haloTexture,
          color: levelCss,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          depthTest: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      halo.position.copy(pos);
      halo.scale.setScalar(NODE.haloSize);
      halo.visible = false;
      halo.renderOrder = 3;

      this._nodeGroup.add(halo, glyph);
      this._glyphSprites.push(glyph);
      this._nodes.set(hex.id, {
        hex,
        world: pos,
        glyph,
        halo,
        haloBaseScale: 1,
        haloBaseOpacity: 0,
        baseOpacity: 1,
        important: false,
      });
    }
  }

  // ═══════════════════════════════════════════════════════
  //  STATE-DRIVEN UPDATES (view model → scene graph)
  // ═══════════════════════════════════════════════════════

  /** Apply a chingsphere view model + state (from selectViewModel). */
  applyState(vm, state) {
    this._lastVm = vm;
    this._lastState = state;
    if (!this._exploreBuilt) return;

    this._showGuides = state.showGuides;
    this._showAllEdges = state.showAllEdges;
    this._viewMode = state.viewMode;
    this._transforming = Boolean(vm.transforming);

    this._updateGuides(vm.levelFocus);
    this._updateNodes(vm);

    const nextFocusKey = [
      vm.selected?.id ?? '',
      state.lineMask,
      vm.pathOrderIndex,
      vm.pathStep,
      state.showLabels ? 1 : 0,
      state.showNeighbours ? 1 : 0,
      vm.paths.length,
    ].join('|');
    if (nextFocusKey !== this._focusKey) {
      this._focusKey = nextFocusKey;
      this._rebuildFocus(vm, state);
    }

    const nextHoverKey = `${vm.hovered?.id ?? ''}|${vm.selected?.id ?? ''}|${state.showNeighbours ? 1 : 0}`;
    if (nextHoverKey !== this._hoverKey) {
      this._hoverKey = nextHoverKey;
      this._rebuildHover(vm);
    }

    this._lastVisibilityProgress = -1;
    this._applyVisibility(this._modeProgress);
  }

  _updateGuides(levelFocus) {
    for (const [yang, ring] of this._ringByLevel) {
      const focused = levelFocus === yang;
      ring.material.color.set(focused ? levelColor(yang) : yang === 3 ? COLORS.equator : COLORS.guide);
      ring.material.userData.baseOpacity = focused ? 0.95 : ring.userData.baseOpacity * (levelFocus != null ? 0.4 : 1);
    }
    const dim = levelFocus != null ? 0.4 : 1;
    this._innerRing.material.userData.baseOpacity = 0.4 * dim;
    this._axisLine.material.userData.baseOpacity = 0.5 * dim;
    for (const line of this._meridianLines) line.material.userData.baseOpacity = 0.5 * dim;

    const level = levelFocus == null ? null : this.model.levels[levelFocus];
    if (level && level.radius > 0.01) {
      this._levelTorusActive = true;
      this._levelTorus.position.y = level.y * WORLD_RADIUS;
      this._levelTorus.scale.setScalar(level.radius * WORLD_RADIUS);
      this._levelTorus.material.color.set(levelColor(levelFocus));
    } else {
      this._levelTorusActive = false;
    }
  }

  _updateNodes(vm) {
    const roles = selectRoles(vm);
    const hoveredId = vm.hovered?.id ?? null;
    const selected = vm.selected;
    const levelFocus = vm.levelFocus;
    const pathCurrentId = vm.pathNode?.id ?? null;
    // On-path states keep the strong halo; the rest of the sub-cube stays
    // highlighted, but fainter, and fades further as the sub-cube grows.
    const smallSubcube = vm.changedLines.length <= 4;
    const intermediateHalo = smallSubcube
      ? { color: COLORS.pathSubcube, opacity: 0.32, scale: 1.24 }
      : { color: COLORS.pathSubcube, opacity: 0.16, scale: 1.16 };
    const intermediateGlyphOpacity = smallSubcube ? 0.8 : 0.64;
    let nextPulse = null;

    for (const node of this._nodes.values()) {
      const id = node.hex.id;
      const role = roles.get(id) ?? {};
      const isHovered = id === hoveredId;
      const levelMatch = levelFocus != null && node.hex.yangCount === levelFocus;

      let opacity = 1;
      if (levelFocus != null) {
        if (!levelMatch) opacity = 0.16;
      } else if (selected) {
        const related =
          role.selected || role.neighbour || role.complement || role.reversed || role.nuclear || role.target || role.path ||
          role.intermediate;
        if (!related) opacity = 0.36;
      }
      if (isHovered) opacity = 1;
      else if (role.intermediate && !role.path && !role.target) opacity = intermediateGlyphOpacity;
      node.glyph.scale.setScalar(NODE.glyphSize * (isHovered ? NODE.hoverGlyphScale : 1));

      let halo = null;
      if (role.selected) halo = { color: COLORS.selected, opacity: 1, scale: 1.62 };
      else if (isHovered) halo = { color: COLORS.hover, opacity: 0.95, scale: 1.46 };
      else if (role.complement) halo = { color: COLORS.complement, opacity: 0.95, scale: 1.48 };
      else if (role.reversed) halo = { color: COLORS.reversed, opacity: 0.95, scale: 1.48 };
      else if (role.nuclear) halo = { color: COLORS.nuclear, opacity: 0.95, scale: 1.48 };
      else if (pathCurrentId === id && vm.pathStep > 0) halo = { color: COLORS.pathActive, opacity: 1, scale: 1.58 };
      else if (role.target) halo = { color: COLORS.target, opacity: 0.95, scale: 1.48 };
      else if (role.neighbour) halo = { color: COLORS.mutation, opacity: 0.92, scale: 1.42 };
      else if (role.path) halo = { color: COLORS.path, opacity: 0.8, scale: 1.42 };
      else if (role.intermediate) halo = intermediateHalo;
      else if (levelMatch) halo = { color: levelColor(node.hex.yangCount), opacity: 0.95, scale: 1.46 };

      if (halo) {
        node.halo.visible = true;
        node.halo.material.color.set(halo.color);
        node.haloBaseOpacity = halo.opacity;
        node.halo.material.opacity = halo.opacity * this._exploreAlpha;
        node.haloBaseScale = halo.scale;
        node.halo.scale.setScalar(halo.scale);
        if (role.selected) nextPulse = node;
      } else {
        node.halo.visible = false;
      }

      node.baseOpacity = opacity;
      node.important = Boolean(
        isHovered || role.selected || role.neighbour || role.complement || role.reversed || role.nuclear || role.target ||
          role.path || role.intermediate,
      );
    }
    this._pulseNode = nextPulse;
  }

  // ── Dynamic overlays (selected relations, paths, hover preview) ──

  _addBeam(parent, a, b, { color, radius = 0.026, opacity = 0.9 }) {
    const dir = b.clone().sub(a);
    const length = dir.length();
    if (length < 1e-4) return null;
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    mat.userData.baseOpacity = opacity;
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 8, 1, false), mat);
    mesh.position.copy(a).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
    mesh.renderOrder = 5;
    parent.add(mesh);
    return mesh;
  }

  _addLine(parent, a, b, color, opacity) {
    const geometry = new THREE.BufferGeometry().setFromPoints([a, b]);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    mat.userData.baseOpacity = opacity;
    const line = new THREE.Line(geometry, mat);
    line.renderOrder = 5;
    parent.add(line);
    return line;
  }

  _addDashedPolyline(parent, points, color, { dashSize = 0.2, gapSize = 0.15, opacity = 0.9 }) {
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineDashedMaterial({ color, transparent: true, opacity, dashSize, gapSize, depthWrite: false });
    mat.userData.baseOpacity = opacity;
    const line = new THREE.Line(geometry, mat);
    line.computeLineDistances();
    line.renderOrder = 5;
    parent.add(line);
    return line;
  }

  _addCurveTube(parent, curve, color, { radius = 0.022, opacity = 0.85 } = {}) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    mat.userData.baseOpacity = opacity;
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, radius, 6, false), mat);
    tube.renderOrder = 5;
    parent.add(tube);
    return tube;
  }

  _addSprite(parent, texture, aspect, position, height, renderOrder = 20) {
    const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, depthTest: false });
    mat.userData.baseOpacity = 1;
    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(position);
    sprite.scale.set(height * aspect, height, 1);
    sprite.renderOrder = renderOrder;
    sprite.userData.ownTexture = true;
    parent.add(sprite);
    return sprite;
  }

  _addLabel(parent, text, colorCss, worldPos) {
    const { texture, aspect } = makeLabelTexture(text, colorCss);
    const pos = worldPos.clone().add(new THREE.Vector3(0, NODE.labelOffsetY, 0));
    return this._addSprite(parent, texture, aspect, pos, NODE.labelHeight, 30);
  }

  _addBadge(parent, text, colorCss, worldPos) {
    const { texture, aspect } = makeBadgeTexture(text, colorCss);
    return this._addSprite(parent, texture, aspect, worldPos, NODE.badgeHeight, 25);
  }

  _perpendicularOffset(a, b, amount) {
    const dir = b.clone().sub(a).normalize();
    const side = new THREE.Vector3().crossVectors(dir, UP);
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    return side.normalize().multiplyScalar(amount);
  }

  _arcControl(a, b, mode) {
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const dir = b.clone().sub(a);
    const length = dir.length();
    const dirN = dir.clone().normalize();
    const side = new THREE.Vector3().crossVectors(dirN, UP);
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    side.normalize();
    const radial = mid.clone();
    radial.addScaledVector(dirN, -radial.dot(dirN));
    if (radial.lengthSq() < 1e-4) radial.copy(side);
    radial.normalize();
    const amount = 0.3 * length + 0.6;
    if (mode === 'radial') return mid.addScaledVector(radial, amount);
    return mid.addScaledVector(side, -amount);
  }

  _clearGroup(group) {
    while (group.children.length > 0) {
      const child = group.children.pop();
      disposeObject(child);
    }
  }

  _applyGroupAlpha(group, alpha) {
    group.traverse((obj) => {
      const mat = obj.material;
      const base = mat?.userData?.baseOpacity;
      if (base != null) mat.opacity = base * alpha;
    });
  }

  _drawSubcube(subcube) {
    const positions = [];
    for (const edge of subcube.edges) {
      const a = this._nodes.get(edge.fromId).world;
      const b = this._nodes.get(edge.toId).world;
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
    if (positions.length === 0) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const opacity = SUBCUBE_OPACITY[Math.min(subcube.differingLines.length, 6)];
    const mat = new THREE.LineBasicMaterial({
      color: COLORS.pathSubcube,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    mat.userData.baseOpacity = opacity;
    const lines = new THREE.LineSegments(geo, mat);
    lines.renderOrder = 4;
    this._focusGroup.add(lines);
  }

  _rebuildFocus(vm, state) {
    this._clearGroup(this._focusGroup);
    const selected = vm.selected;
    if (!selected) return;

    const sPos = this._nodes.get(selected.id).world;
    const transforming = Boolean(vm.transforming);
    const multi = Boolean(vm.multi && vm.subcube);

    if (multi) {
      // All potential paths at once: the sub-cube spanned by the changed lines.
      this._drawSubcube(vm.subcube);
    } else if (!transforming) {
      // Six single-line mutation edges with their changed line number.
      if (state.showNeighbours) {
        for (const neighbour of selected.mutationNeighbours) {
          const nPos = this._nodes.get(neighbour.id).world;
          this._addBeam(this._focusGroup, sPos, nPos, { color: COLORS.mutation, radius: 0.023, opacity: 0.85 });
          const mid = sPos.clone().add(nPos).multiplyScalar(0.5);
          this._addBadge(this._focusGroup, String(neighbour.line), COLORS.mutation, mid);
        }
      }

      // Complementary — dashed straight line through the centre (antipodal).
      const compPos = this._nodes.get(selected.complementId).world;
      this._addDashedPolyline(this._focusGroup, [sPos.clone(), compPos.clone()], COLORS.complement, {
        dashSize: 0.24,
        gapSize: 0.16,
        opacity: 0.9,
      });

      // Reversed — solid green arc.
      if (selected.reversedId !== selected.id) {
        const revPos = this._nodes.get(selected.reversedId).world;
        const curve = new THREE.QuadraticBezierCurve3(sPos.clone(), this._arcControl(sPos, revPos, 'radial'), revPos.clone());
        this._addCurveTube(this._focusGroup, curve, COLORS.reversed, { radius: 0.022, opacity: 0.88 });
      }

      // Nuclear — dotted yellow arc.
      if (selected.nuclearId !== selected.id) {
        const nucPos = this._nodes.get(selected.nuclearId).world;
        const curve = new THREE.QuadraticBezierCurve3(sPos.clone(), this._arcControl(sPos, nucPos, 'side'), nucPos.clone());
        this._addDashedPolyline(this._focusGroup, curve.getPoints(64), COLORS.nuclear, {
          dashSize: 0.05,
          gapSize: 0.15,
          opacity: 0.95,
        });
      }
    }

    // Active ordering on top: beams brighten as the path advances.
    if (vm.path && vm.target) {
      vm.path.steps.forEach((step, index) => {
        const a = this._nodes.get(step.fromId).world;
        const b = this._nodes.get(step.toId).world;
        const traversed = index < vm.pathStep;
        const next = index === vm.pathStep;
        this._addBeam(this._focusGroup, a, b, {
          color: traversed ? COLORS.pathActive : COLORS.path,
          radius: traversed || next ? 0.034 : 0.024,
          opacity: traversed ? 0.95 : next ? 0.78 : 0.42,
        });
        const mid = a
          .clone()
          .add(b)
          .multiplyScalar(0.5)
          .add(this._perpendicularOffset(a, b, 0.36));
        this._addBadge(this._focusGroup, `L${step.line}`, COLORS.path, mid);
      });
    }

    // Name labels (selected + relation targets + transformation target/current step).
    if (state.showLabels) {
      const labels = new Map();
      const put = (id, color) => {
        if (id == null || labels.has(id)) return;
        const hex = this.model.byId.get(id);
        labels.set(id, { text: `#${hex.id} ${hex.name}`, color });
      };
      put(selected.id, COLORS.selected);
      if (!transforming) {
        put(selected.reversedId, COLORS.reversed);
        put(selected.nuclearId, COLORS.nuclear);
        put(selected.complementId, COLORS.complement);
      }
      if (vm.target) put(vm.target.id, COLORS.target);
      if (vm.pathNode) put(vm.pathNode.id, COLORS.pathActive);
      for (const [id, { text, color }] of labels) {
        this._addLabel(this._focusGroup, text, color, this._nodes.get(id).world);
      }
    }

    this._applyGroupAlpha(this._focusGroup, this._exploreAlpha);
    this._focusGroup.visible = this._exploreAlpha > 0.01 && this._focusGroup.children.length > 0;
  }

  _rebuildHover(vm) {
    this._clearGroup(this._hoverGroup);
    if (vm.selected || !vm.hovered || vm.showNeighbours === false) {
      this._hoverGroup.visible = false;
      return;
    }
    const a = this._nodes.get(vm.hovered.id).world;
    for (const neighbour of vm.hovered.mutationNeighbours) {
      const b = this._nodes.get(neighbour.id).world;
      this._addLine(this._hoverGroup, a, b, COLORS.mutation, 0.42);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      this._addBadge(this._hoverGroup, String(neighbour.line), COLORS.mutation, mid);
    }
    this._applyGroupAlpha(this._hoverGroup, this._exploreAlpha);
    this._hoverGroup.visible = this._exploreAlpha > 0.01;
  }

  // ═══════════════════════════════════════════════════════
  //  VISIBILITY
  // ═══════════════════════════════════════════════════════

  _applyVisibility(progress) {
    if (progress === this._lastVisibilityProgress) return;
    this._lastVisibilityProgress = progress;

    this._applyPreviewVisual();

    if (!this._exploreBuilt) return;

    // The flat 2D diagram replaces the 3D sphere while viewMode is '2d'.
    const exploreActive = progress > 0.01 && this._viewMode !== '2d';
    const alpha = Math.max(0, Math.min(1, progress / EXPLORE_FADE_SPAN));
    this._exploreAlpha = alpha;

    // Level guides stay visible during transformations; the optional full edge
    // network steps aside so only the mutation path(s) read as edges.
    this._guideGroup.visible = exploreActive && this._showGuides;
    this._nodeGroup.visible = exploreActive;
    this._allEdgesLine.visible = exploreActive && this._showAllEdges && !this._transforming;
    this._levelTorus.visible = exploreActive && this._levelTorusActive;
    if (this._focusGroup) this._focusGroup.visible = exploreActive && alpha > 0.01 && this._focusGroup.children.length > 0;
    if (this._hoverGroup) this._hoverGroup.visible = exploreActive && alpha > 0.01 && this._hoverGroup.children.length > 0;

    if (exploreActive) {
      for (const mat of this._guideMaterials) {
        mat.opacity = (mat.userData.baseOpacity ?? mat.opacity) * alpha;
      }
      this._allEdgesLine.material.opacity = (this._allEdgesLine.material.userData.baseOpacity ?? 0.3) * alpha;
      if (this._focusGroup) this._applyGroupAlpha(this._focusGroup, alpha);
      if (this._hoverGroup) this._applyGroupAlpha(this._hoverGroup, alpha);
    }
  }

  _applyPreviewHoverState(hovered) {
    this._previewHovered = hovered;
    this._applyPreviewVisual();
  }

  /**
   * Apply opacity/colour for the preview miniature: fades out with mode
   * progress, tints the rings to the accent colour while hovered, and bumps
   * the point cloud size on hover.
   */
  _applyPreviewVisual() {
    const previewFade = Math.max(0, 1 - this._modeProgress * PREVIEW_FADE_RATE);
    const previewVisible = previewFade > 0.001 && this._previewVisible;
    if (this._previewGroup) this._previewGroup.visible = previewVisible;
    if (this._glowMesh) this._glowMesh.visible = previewVisible;
    if (this._clickSphere) this._clickSphere.visible = previewVisible;
    if (!previewVisible) return;

    const accent = getAccentColor();
    const base = this._previewBaseColor || new THREE.Color('#888888');
    const hovered = this._previewHovered;

    for (const mat of this._previewMaterials || []) {
      const ud = mat.userData;
      mat.color.copy(ud.whiteBase ? WHITE : base);
      if (ud.tintColor && ud.tint) mat.color.lerp(ud.tintColor, ud.tint);
      mat.color.lerp(accent, hovered ? (ud.hoverTint ?? 0.7) : 0);
      mat.opacity = (ud.baseOpacity ?? 0.2) * (hovered ? 1.8 : 1) * previewFade;
    }
    if (this._previewPointsMat) {
      this._previewPointsMat.size = hovered ? 0.075 : 0.055;
    }
    if (this._glowMat) {
      this._glowMat.color.copy(accent);
      this._glowMat.opacity = (hovered ? 0.12 : 0) * previewFade;
    }
  }

  // ═══════════════════════════════════════════════════════
  //  RAY TARGETS, PICKING & HOVER
  // ═══════════════════════════════════════════════════════

  /** Preview: the invisible click sphere. Explore picking goes through pickHexagram(). */
  getRayTargets() {
    const targets = [];
    if (this._modeProgress < 0.5 && this._clickSphere?.visible) targets.push(this._clickSphere);
    return targets;
  }

  isHit(hitObject) {
    if (!hitObject) return false;
    return hitObject.userData?.isPreviewChing === true
      || hitObject === this._clickSphere;
  }

  /** Hexagram id under the ray (explore mode only). */
  pickHexagram(raycaster) {
    if (this._viewMode === '2d') return null;
    if (!this._exploreBuilt || this._modeProgress < 0.5) return null;
    const hits = raycaster.intersectObjects(this._glyphSprites, false);
    return hits.length > 0 ? hits[0].object.userData.hexagramId : null;
  }

  applyHover(hovered) {
    this._hovered = hovered;
    if (this._modeProgress < 0.5) this._applyPreviewHoverState(hovered);
    if (hovered && this._modeProgress < 0.5) {
      document.body.style.cursor = 'pointer';
    }
  }

  get hovered() {
    return this._hovered;
  }

  getWorldPosition() {
    const pos = new THREE.Vector3();
    this.group.getWorldPosition(pos);
    return pos;
  }

  // ═══════════════════════════════════════════════════════
  //  PER-FRAME UPDATE
  // ═══════════════════════════════════════════════════════

  /**
   * @param {number} t — elapsed seconds
   * @param {number} dt — delta seconds
   * @param {THREE.Camera} camera — shared camera (for the depth cue)
   */
  update(t, dt, camera) {
    // ── Mode transition lerp ──────────────────────────
    // Cap the timestep so a long frame (e.g. overlay mount) can't advance the
    // transition in one visible jump.
    const transitionSpeed = 3.0;
    const transDt = Math.min(dt, 0.033);
    this._modeProgress += (this._targetModeProgress - this._modeProgress) * Math.min(transitionSpeed * transDt, 1);
    if (Math.abs(this._targetModeProgress - this._modeProgress) < 0.001) {
      this._modeProgress = this._targetModeProgress;
    }
    const prog = this._modeProgress;

    if (this._targetModeProgress > 0.01 && !this._exploreBuilt) this._buildExplore();

    // ── Position: orbit (preview) ↔ centre (explore) ──
    const orbitAngle = (t / ORBIT_PERIOD) * Math.PI * 2 + ORBIT_PHASE;
    const orbitX = Math.cos(orbitAngle) * ORBIT_RADIUS;
    const orbitZ = Math.sin(orbitAngle) * ORBIT_RADIUS;
    const orbitY = Math.sin((t / ORBIT_Y_PERIOD) * Math.PI * 2 + ORBIT_PHASE) * ORBIT_Y_AMP;
    // The sphere reaches the centre (and full size) slightly before the zoom-in
    // finishes — easing to a stop at prog ≈ 0.9 (~0.77 s) — so the camera's
    // canonical end position lands exactly on the settled sphere: no drift,
    // no snap when the orbit controls take over.
    const centerT = Math.min(1, prog / 0.9);
    const centerBlend = centerT * centerT * (3 - 2 * centerT);
    if (centerBlend >= 1) {
      this.group.position.set(0, 0, 0);
    } else {
      this.group.position.set(
        orbitX * (1 - centerBlend),
        orbitY * (1 - centerBlend),
        orbitZ * (1 - centerBlend),
      );
    }

    // ── Scale ─────────────────────────────────────────
    const targetScale = PREVIEW_SCALE + (EXPLORE_SCALE - PREVIEW_SCALE) * centerBlend;
    this.group.scale.setScalar(targetScale);

    // ── Preview spin: the globe stays upright (vertical axis) and turns
    //    slowly; exploring eases it to the nearest canonical yaw (front view).
    this.group.rotation.x = 0;
    if (prog <= 0.0001) {
      this._spinY += dt * 0.14;
      this.group.rotation.y = this._spinY;
    } else {
      const nearestTurn = Math.round(this.group.rotation.y / (Math.PI * 2)) * Math.PI * 2;
      this.group.rotation.y += (nearestTurn - this.group.rotation.y) * Math.min(4.5 * dt, 1);
      this._spinY = this.group.rotation.y;
    }

    // Hover pop in preview.
    if (prog < 0.3 && this._hovered) {
      this.group.scale.setScalar(targetScale * (1 + 0.08 * (1 - prog)));
    }

    this._applyVisibility(prog);

    if (this._exploreBuilt && prog > 0.01) {
      this._updateDepthCue(camera);
      if (this._pulseNode && this._pulseNode.halo.visible) {
        this._pulseNode.halo.scale.setScalar(
          this._pulseNode.haloBaseScale * (1 + 0.04 * Math.sin(t * 3.4)),
        );
      }
    }
  }

  /** Far-side glyphs are dimmed each frame so the front hemisphere reads clearly. */
  _updateDepthCue(camera) {
    if (!camera) return;
    const alpha = this._exploreAlpha;
    this.group.updateWorldMatrix(true, false);
    const camLocal = this.group.worldToLocal(camera.position.clone());
    const camDist = camLocal.length();
    for (const node of this._nodes.values()) {
      const dist = camLocal.distanceTo(node.world);
      const far = THREE.MathUtils.clamp((dist - (camDist - WORLD_RADIUS)) / (2 * WORLD_RADIUS), 0, 1);
      const depthFactor = node.important ? 0.86 + 0.14 * (1 - far) : 1 - 0.56 * far;
      node.glyph.material.opacity = node.baseOpacity * depthFactor * alpha;
      node.halo.material.opacity = node.haloBaseOpacity * alpha;
    }
  }

  // ═══════════════════════════════════════════════════════
  //  THEME
  // ═══════════════════════════════════════════════════════

  _applyThemeColors() {
    const dark = document.documentElement.classList.contains('dark');
    this._previewBaseColor = new THREE.Color(dark ? '#aaaaaa' : '#888888');
    this._applyPreviewVisual();
  }

  // ═══════════════════════════════════════════════════════
  //  CLEANUP
  // ═══════════════════════════════════════════════════════

  dispose() {
    this._disposed = true;
    if (this._themeCleanup) {
      this._themeCleanup();
      this._themeCleanup = null;
    }

    // Preview
    if (this._previewGroup) {
      while (this._previewGroup.children.length > 0) {
        disposeObject(this._previewGroup.children.pop());
      }
    }
    if (this._previewDotTexture) this._previewDotTexture.dispose();
    disposeObject(this._clickSphere);
    disposeObject(this._glowMesh);

    if (this._exploreBuilt) {
      for (const group of [this._guideGroup, this._nodeGroup, this._focusGroup, this._hoverGroup]) {
        if (!group) continue;
        while (group.children.length > 0) {
          const child = group.children.pop();
          disposeObject(child);
        }
      }
      disposeObject(this._allEdgesLine);
      if (this._haloTexture) this._haloTexture.dispose();
    }

    this._nodes.clear();
    this._glyphSprites.length = 0;
    this.parentGroup.remove(this.group);
  }
}
