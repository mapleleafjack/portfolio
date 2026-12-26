// Imperative Three.js adapter. It owns the scene graph and draws whatever the
// view model describes; it never computes I Ching semantics itself.
// React port: mount this inside a component effect and call `update(vm, state)` on prop changes.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { WORLD_RADIUS, NODE, COLORS, levelColor } from './theme.js';
import { makeGlyphTexture, makeHaloTexture, makeLabelTexture, makeBadgeTexture } from './textures.js';
import { ORBIT_CONTROLS } from './orbitControls.js';
import { selectRoles } from '../state/selectors.js';

const UP = new THREE.Vector3(0, 1, 0);
const D2R = Math.PI / 180;

function toWorld(point) {
  return new THREE.Vector3(point.x * WORLD_RADIUS, point.y * WORLD_RADIUS, point.z * WORLD_RADIUS);
}

function disposeObject(object) {
  if (object.geometry) object.geometry.dispose();
  if (object.material) {
    if (object.userData.ownTexture && object.material.map) object.material.map.dispose();
    object.material.dispose();
  }
}

function clearGroup(group) {
  while (group.children.length > 0) {
    const child = group.children.pop();
    disposeObject(child);
  }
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

export function createSphereView({ canvas, container, model, callbacks }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  const CAMERA_HOME = new THREE.Vector3(10.4, 6.8, 14.6);
  camera.position.copy(CAMERA_HOME);

  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, ORBIT_CONTROLS);
  controls.minDistance = 6.5;
  controls.maxDistance = 40;
  controls.target.set(0, 0, 0);
  controls.update();

  // --- shared textures ------------------------------------------------------
  const haloTexture = makeHaloTexture();

  // --- guides ---------------------------------------------------------------
  const guideGroup = new THREE.Group();
  scene.add(guideGroup);

  const ringByLevel = new Map();
  for (const level of model.levels) {
    if (level.radius <= 0.01) continue;
    const baseOpacity = level.yang === 3 ? 0.62 : 0.32;
    const mat = new THREE.LineBasicMaterial({
      color: level.yang === 3 ? COLORS.equator : COLORS.guide,
      transparent: true,
      opacity: baseOpacity,
      depthWrite: false,
    });
    const ring = new THREE.LineLoop(makeCircleGeometry(level.radius * WORLD_RADIUS, level.y * WORLD_RADIUS), mat);
    ring.userData.baseOpacity = baseOpacity;
    guideGroup.add(ring);
    ringByLevel.set(level.yang, ring);
  }

  const innerRingPoints = [];
  for (let i = 0; i <= 160; i += 1) {
    const a = (i / 160) * Math.PI * 2;
    const r = model.constants.innerEquatorRadius * WORLD_RADIUS;
    innerRingPoints.push(new THREE.Vector3(r * Math.cos(a), 0, r * Math.sin(a)));
  }
  const innerRing = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(innerRingPoints),
    new THREE.LineDashedMaterial({
      color: COLORS.innerRing,
      transparent: true,
      opacity: 0.4,
      dashSize: 0.16,
      gapSize: 0.16,
      depthWrite: false,
    }),
  );
  innerRing.computeLineDistances();
  guideGroup.add(innerRing);

  const axisLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -WORLD_RADIUS, 0),
      new THREE.Vector3(0, WORLD_RADIUS, 0),
    ]),
    new THREE.LineDashedMaterial({
      color: COLORS.axis,
      transparent: true,
      opacity: 0.5,
      dashSize: 0.14,
      gapSize: 0.2,
      depthWrite: false,
    }),
  );
  axisLine.computeLineDistances();
  guideGroup.add(axisLine);

  const meridianLines = ['xy', 'zy'].map((plane) => {
    const line = new THREE.LineLoop(
      makeMeridianGeometry(plane, WORLD_RADIUS),
      new THREE.LineBasicMaterial({
        color: COLORS.guideFaint,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
    );
    guideGroup.add(line);
    return line;
  });

  const levelTorus = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.012, 8, 180),
    new THREE.MeshBasicMaterial({
      color: COLORS.levelTorus,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  levelTorus.rotation.x = Math.PI / 2;
  levelTorus.visible = false;
  guideGroup.add(levelTorus);

  // --- optional full mutation network --------------------------------------
  const allEdgePositions = [];
  for (const edge of model.mutationEdges) {
    const a = toWorld(model.byId.get(edge.a).display);
    const b = toWorld(model.byId.get(edge.b).display);
    allEdgePositions.push(a.x, a.y, a.z, b.x, b.y, b.z);
  }
  const allEdgesGeometry = new THREE.BufferGeometry();
  allEdgesGeometry.setAttribute('position', new THREE.Float32BufferAttribute(allEdgePositions, 3));
  const allEdgesLine = new THREE.LineSegments(
    allEdgesGeometry,
    new THREE.LineBasicMaterial({
      color: COLORS.allEdges,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  allEdgesLine.visible = false;
  scene.add(allEdgesLine);

  // --- nodes ----------------------------------------------------------------
  const nodeGroup = new THREE.Group();
  scene.add(nodeGroup);
  const focusGroup = new THREE.Group();
  scene.add(focusGroup);
  const hoverGroup = new THREE.Group();
  scene.add(hoverGroup);

  const nodes = new Map();
  const glyphSprites = [];
  for (const hex of model.hexagrams) {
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
        map: haloTexture,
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

    nodeGroup.add(halo, glyph);
    glyphSprites.push(glyph);
    nodes.set(hex.id, { hex, world: pos, glyph, halo, haloBaseScale: 1, baseOpacity: 1, important: false });
  }

  // --- helpers for dynamic overlays ----------------------------------------
  function addBeam(parent, a, b, { color, radius = 0.026, opacity = 0.9 }) {
    const dir = b.clone().sub(a);
    const length = dir.length();
    if (length < 1e-4) return null;
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, length, 8, 1, false),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
    );
    mesh.position.copy(a).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
    mesh.renderOrder = 5;
    parent.add(mesh);
    return mesh;
  }

  function addLine(parent, a, b, color, opacity) {
    const geometry = new THREE.BufferGeometry().setFromPoints([a, b]);
    const line = new THREE.Line(
      geometry,
      new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
    );
    line.renderOrder = 5;
    parent.add(line);
    return line;
  }

  function addDashedPolyline(parent, points, color, { dashSize = 0.2, gapSize = 0.15, opacity = 0.9 }) {
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const line = new THREE.Line(
      geometry,
      new THREE.LineDashedMaterial({ color, transparent: true, opacity, dashSize, gapSize, depthWrite: false }),
    );
    line.computeLineDistances();
    line.renderOrder = 5;
    parent.add(line);
    return line;
  }

  function addCurveTube(parent, curve, color, { radius = 0.022, opacity = 0.85 } = {}) {
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 48, radius, 6, false),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
    );
    tube.renderOrder = 5;
    parent.add(tube);
    return tube;
  }

  function addSpriteFromTexture(parent, texture, aspect, position, height, renderOrder = 20) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, depthTest: false }),
    );
    sprite.position.copy(position);
    sprite.scale.set(height * aspect, height, 1);
    sprite.renderOrder = renderOrder;
    sprite.userData.ownTexture = true;
    parent.add(sprite);
    return sprite;
  }

  function addLabel(parent, text, colorCss, worldPos) {
    const { texture, aspect } = makeLabelTexture(text, colorCss);
    const pos = worldPos.clone().add(new THREE.Vector3(0, NODE.labelOffsetY, 0));
    return addSpriteFromTexture(parent, texture, aspect, pos, NODE.labelHeight, 30);
  }

  function addBadge(parent, text, colorCss, worldPos) {
    const { texture, aspect } = makeBadgeTexture(text, colorCss);
    return addSpriteFromTexture(parent, texture, aspect, worldPos, NODE.badgeHeight, 25);
  }

  function perpendicularOffset(a, b, amount) {
    const dir = b.clone().sub(a).normalize();
    const side = new THREE.Vector3().crossVectors(dir, UP);
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    return side.normalize().multiplyScalar(amount);
  }

  function arcControl(a, b, mode) {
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

  // --- state-driven updates -------------------------------------------------
  let focusKey = null;
  let hoverKey = null;
  let pulseNode = null;

  // Opacity of the potential-path sub-cube network, fading as the sub-cube grows
  // (2 lines = 4 edges … 6 lines = 192 edges).
  const SUBCUBE_OPACITY = [0, 0.9, 0.55, 0.42, 0.3, 0.2, 0.13];

  function drawSubcube(subcube) {
    const positions = [];
    for (const edge of subcube.edges) {
      const a = nodes.get(edge.fromId).world;
      const b = nodes.get(edge.toId).world;
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
    if (positions.length === 0) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const lines = new THREE.LineSegments(
      geo,
      new THREE.LineBasicMaterial({
        color: COLORS.pathSubcube,
        transparent: true,
        opacity: SUBCUBE_OPACITY[Math.min(subcube.differingLines.length, 6)],
        depthWrite: false,
      }),
    );
    lines.renderOrder = 4;
    focusGroup.add(lines);
  }

  function rebuildFocus(vm, state) {
    clearGroup(focusGroup);
    const selected = vm.selected;
    if (!selected) return;

    const sPos = nodes.get(selected.id).world;
    const transforming = Boolean(vm.transforming);
    const multi = Boolean(vm.multi && vm.subcube);

    if (multi) {
      // All potential paths at once: the sub-cube spanned by the changed lines.
      drawSubcube(vm.subcube);
    } else if (!transforming) {
      // Six single-line mutation edges with their changed line number.
      for (const neighbour of selected.mutationNeighbours) {
        const nPos = nodes.get(neighbour.id).world;
        addBeam(focusGroup, sPos, nPos, { color: COLORS.mutation, radius: 0.023, opacity: 0.85 });
        const mid = sPos.clone().add(nPos).multiplyScalar(0.5);
        addBadge(focusGroup, String(neighbour.line), COLORS.mutation, mid);
      }

      // Complementary — dashed straight line through the centre (antipodal).
      const compPos = nodes.get(selected.complementId).world;
      addDashedPolyline(focusGroup, [sPos.clone(), compPos.clone()], COLORS.complement, {
        dashSize: 0.24,
        gapSize: 0.16,
        opacity: 0.9,
      });

      // Reversed — solid green arc.
      if (selected.reversedId !== selected.id) {
        const revPos = nodes.get(selected.reversedId).world;
        const curve = new THREE.QuadraticBezierCurve3(sPos.clone(), arcControl(sPos, revPos, 'radial'), revPos.clone());
        addCurveTube(focusGroup, curve, COLORS.reversed, { radius: 0.022, opacity: 0.88 });
      }

      // Nuclear — dotted yellow arc.
      if (selected.nuclearId !== selected.id) {
        const nucPos = nodes.get(selected.nuclearId).world;
        const curve = new THREE.QuadraticBezierCurve3(sPos.clone(), arcControl(sPos, nucPos, 'side'), nucPos.clone());
        addDashedPolyline(focusGroup, curve.getPoints(64), COLORS.nuclear, {
          dashSize: 0.05,
          gapSize: 0.15,
          opacity: 0.95,
        });
      }
    }

    // Active ordering on top: beams brighten as the path advances.
    if (vm.path && vm.target) {
      vm.path.steps.forEach((step, index) => {
        const a = nodes.get(step.fromId).world;
        const b = nodes.get(step.toId).world;
        const traversed = index < vm.pathStep;
        const next = index === vm.pathStep;
        addBeam(focusGroup, a, b, {
          color: traversed ? COLORS.pathActive : COLORS.path,
          radius: traversed || next ? 0.034 : 0.024,
          opacity: traversed ? 0.95 : next ? 0.78 : 0.42,
        });
        const mid = a
          .clone()
          .add(b)
          .multiplyScalar(0.5)
          .add(perpendicularOffset(a, b, 0.36));
        addBadge(focusGroup, `L${step.line}`, COLORS.path, mid);
      });
    }

    // Name labels (selected + relation targets + transformation target/current step).
    if (state.showLabels) {
      const labels = new Map();
      const put = (id, color) => {
        if (id == null || labels.has(id)) return;
        const hex = model.byId.get(id);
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
      for (const [id, { text, color }] of labels) addLabel(focusGroup, text, color, nodes.get(id).world);
    }
  }

  function rebuildHover(vm) {
    clearGroup(hoverGroup);
    if (vm.selected || !vm.hovered) return;
    const a = nodes.get(vm.hovered.id).world;
    for (const neighbour of vm.hovered.mutationNeighbours) {
      const b = nodes.get(neighbour.id).world;
      addLine(hoverGroup, a, b, COLORS.mutation, 0.42);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      addBadge(hoverGroup, String(neighbour.line), COLORS.mutation, mid);
    }
  }

  function updateNodes(vm) {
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

    for (const node of nodes.values()) {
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
      node.glyph.material.opacity = opacity;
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
        node.halo.material.opacity = halo.opacity;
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
    pulseNode = nextPulse;
  }

  function updateGuides(levelFocus) {
    for (const [yang, ring] of ringByLevel) {
      const focused = levelFocus === yang;
      ring.material.color.set(focused ? levelColor(yang) : yang === 3 ? COLORS.equator : COLORS.guide);
      ring.material.opacity = focused ? 0.95 : ring.userData.baseOpacity * (levelFocus != null ? 0.4 : 1);
    }
    const dim = levelFocus != null ? 0.4 : 1;
    innerRing.material.opacity = 0.4 * dim;
    axisLine.material.opacity = 0.5 * dim;
    for (const line of meridianLines) line.material.opacity = 0.5 * dim;

    const level = levelFocus == null ? null : model.levels[levelFocus];
    if (level && level.radius > 0.01) {
      levelTorus.visible = true;
      levelTorus.position.y = level.y * WORLD_RADIUS;
      levelTorus.scale.setScalar(level.radius * WORLD_RADIUS);
      levelTorus.material.color.set(levelColor(levelFocus));
    } else {
      levelTorus.visible = false;
    }
  }

  function update(vm, state) {
    controls.enabled = state.viewMode === '3d';
    controls.autoRotate = state.autoRotate && controls.enabled;
    // Level guides stay visible during transformations; the optional full edge
    // network steps aside so only the mutation path(s) read as edges.
    guideGroup.visible = state.showGuides;
    allEdgesLine.visible = state.showAllEdges && !vm.transforming;

    updateGuides(vm.levelFocus);
    updateNodes(vm);

    const nextFocusKey = [
      selectedKey(vm),
      state.lineMask,
      vm.pathOrderIndex,
      vm.pathStep,
      state.showLabels ? 1 : 0,
      vm.paths.length,
    ].join('|');
    if (nextFocusKey !== focusKey) {
      rebuildFocus(vm, state);
      focusKey = nextFocusKey;
    }

    const nextHoverKey = `${vm.hovered?.id ?? ''}|${vm.selected?.id ?? ''}`;
    if (nextHoverKey !== hoverKey) {
      rebuildHover(vm);
      hoverKey = nextHoverKey;
    }
  }

  function selectedKey(vm) {
    return vm.selected?.id ?? '';
  }

  // --- pointer interaction --------------------------------------------------
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let pointerDown = null;

  function pickAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(glyphSprites, false);
    return hits.length > 0 ? hits[0].object.userData.hexagramId : null;
  }

  function onPointerMove(event) {
    if (event.pointerType === 'touch' && event.buttons === 0) return;
    if (event.buttons !== 0) return; // dragging the camera
    const id = pickAt(event.clientX, event.clientY);
    callbacks.onHover?.(id);
  }

  function onPointerLeave() {
    callbacks.onHover?.(null);
  }

  function onPointerDown(event) {
    if (event.button === 0) pointerDown = { x: event.clientX, y: event.clientY };
  }

  function onPointerUp(event) {
    if (event.button !== 0 || !pointerDown) return;
    const moved = Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y);
    pointerDown = null;
    if (moved > 6) return;
    const id = pickAt(event.clientX, event.clientY);
    callbacks.onClick?.(id);
  }

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);

  // --- resize & render loop -------------------------------------------------
  function resize() {
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    // Keep the sphere centred in the space not covered by the side panels.
    const shiftX = width > 780 ? 79 : 0;
    camera.setViewOffset(width, height, shiftX, 0, width, height);
    camera.updateProjectionMatrix();
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();

  let rafId = 0;
  let previousTime = performance.now();
  let elapsed = 0;
  function animate() {
    rafId = requestAnimationFrame(animate);
    const now = performance.now();
    elapsed += (now - previousTime) / 1000;
    previousTime = now;
    if (pulseNode && pulseNode.halo.visible) {
      pulseNode.halo.scale.setScalar(pulseNode.haloBaseScale * (1 + 0.04 * Math.sin(elapsed * 3.4)));
    }
    // Depth cue: far-side vertices are dimmed so the front hemisphere reads clearly.
    const camDist = camera.position.length();
    for (const node of nodes.values()) {
      const dist = camera.position.distanceTo(node.world);
      const far = THREE.MathUtils.clamp((dist - (camDist - WORLD_RADIUS)) / (2 * WORLD_RADIUS), 0, 1);
      const depthFactor = node.important ? 0.86 + 0.14 * (1 - far) : 1 - 0.56 * far;
      node.glyph.material.opacity = node.baseOpacity * depthFactor;
    }
    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  return {
    update,
    pickAt,
    getCameraState() {
      return { position: camera.position.toArray(), target: controls.target.toArray() };
    },
    resetCamera() {
      camera.position.copy(CAMERA_HOME);
      controls.target.set(0, 0, 0);
      controls.update();
    },
    dispose() {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      renderer.dispose();
    },
  };
}
