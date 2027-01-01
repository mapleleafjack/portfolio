import * as THREE from 'three';
import { THEME, getAccentColor, onThemeChange } from '../shared';
import { pose, geometryAt, EXPLODED_TIME } from './geometry.js';

// Scattered like CubeField: on a shell behind the hero, in frame at rest,
// outside the hero text block and clear of each other.
const NUM_PIXELS = 10;
const NUM_PIXELS_NARROW = 4;
const SHELL_RADIUS_MIN = 8.5;
const SHELL_RADIUS_MAX = 17.0;
const NEAR_DISTANCE = 7.0;          // camera → item distance bounds
const FAR_DISTANCE = 16.0;
const FRAME_NDC_X = 0.92;           // keep inside the frame…
const FRAME_NDC_Y = 0.8;            // …and below the nav strip
const MIN_SEPARATION = 4.0;
const MIN_SEPARATION_NARROW = 3.0;
const HERO_KEEPOUT_X = 0.42;        // hero text block half-extent in NDC (wide view)
const HERO_KEEPOUT_Y = 0.6;
const HERO_KEEPOUT_Y_NARROW = 0.45; // portrait: hero fills the width, so keep above/below it
const NARROW_ASPECT = 1;
// Matches the galaxy camera in useThreeScene (z = 5, fov = 75°).
const CAMERA_Z = 5;
const CAMERA_TAN_HALF_FOV = Math.tan((75 / 2) * (Math.PI / 180));
const MAX_PLACEMENT_TRIES = 40;

// Cube-like motion: slow spin on a random axis, gentle idle sway, hover lift.
const SPIN_MIN = 0.001;             // rad per frame at 60 fps
const SPIN_MAX = 0.003;
const SPIN_FPS = 60;
const HOVER_SPIN = 0.04 * SPIN_FPS; // extra spin (rad/s) on hover — matches CubeField
const HOVER_LIFT = 0.35;            // scale boost on hover
const HOVER_OPACITY = 0.35;         // opacity boost on hover
const HOVER_TINT = 0.7;             // accent colour blend on hover — matches CubeField

const _q = new THREE.Quaternion();

// Shared wireframe of the exploded icosahedron (the pendant's open form).
function explodedLineGeometry() {
  const { segments } = geometryAt(pose(EXPLODED_TIME));
  const positions = new Float32Array(segments.length * 6);
  segments.forEach(({ a, b }, i) => {
    positions[i * 6] = a.x;
    positions[i * 6 + 1] = a.y;
    positions[i * 6 + 2] = a.z;
    positions[i * 6 + 3] = b.x;
    positions[i * 6 + 4] = b.y;
    positions[i * 6 + 5] = b.z;
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return geometry;
}

/**
 * Black-and-white Reality Pixel geometry scattered through the galaxy
 * background like the CubeField cubes. Each copy spins and sways like a
 * cube; hovering spins it faster, grows it and tints it toward the galaxy
 * accent colour, and clicking one focuses the Reality Pixel experience.
 */
export default class RealityPixelField {
  /**
   * @param {THREE.Group} parentGroup — galaxy group to add the field to
   */
  constructor(parentGroup) {
    this.parentGroup = parentGroup;
    this.group = new THREE.Group();
    parentGroup.add(this.group);

    this._lineGeometry = explodedLineGeometry();
    this._hitGeometry = new THREE.SphereGeometry(1.15, 16, 12);
    this.items = [];
    this._hoveredItem = null;
    this._visible = true;

    const narrow = window.innerWidth / window.innerHeight < NARROW_ASPECT;
    const total = narrow ? NUM_PIXELS_NARROW : NUM_PIXELS;
    const placed = [];

    for (let i = 0; i < total; i++) {
      const group = new THREE.Group();

      // Same black/white palette logic as the cubes.
      const isLight = Math.random() > 0.5;
      const darkHex = isLight ? THEME.cubeGray.dark : THEME.cubeDark.dark;
      const lightHex = isLight ? THEME.cubeGray.light : THEME.cubeDark.light;
      const opacity = 0.05 + Math.random() * 0.09;

      const material = new THREE.LineBasicMaterial({
        color: new THREE.Color(lightHex),
        transparent: true,
        opacity,
      });
      const wire = new THREE.LineSegments(this._lineGeometry, material);
      group.add(wire);

      // Invisible click sphere so hover and click are as forgiving as a cube.
      const hit = new THREE.Mesh(
        this._hitGeometry,
        new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
      );
      group.add(hit);

      const basePosition = this._samplePosition(placed);
      group.position.copy(basePosition);

      const item = {
        group,
        wire,
        hit,
        material,
        basePosition,
        baseScale: 0.24 + Math.random() * 0.26,
        spinAxis: new THREE.Vector3(
          Math.random() - 0.5,
          Math.random() - 0.5,
          Math.random() - 0.5,
        ).normalize(),
        spinSpeed: (SPIN_MIN + Math.random() * (SPIN_MAX - SPIN_MIN)) * SPIN_FPS,
        idlePhase: Math.random() * Math.PI * 2,
        idleSpeed: 0.08 + Math.random() * 0.12,
        colorLight: new THREE.Color(lightHex),
        colorDark: new THREE.Color(darkHex),
        baseOpacityDark: opacity,
        baseOpacityLight: Math.min(opacity * 2.2, 0.55),
        baseOpacity: opacity,
        hoverLerp: 0,
      };
      hit.userData.isRealityPixelItem = true;
      hit.userData.realityPixelItem = item;

      this.items.push(item);
      this.group.add(group);
    }

    this._themeCleanup = onThemeChange(() => this._applyTheme());
    this._applyTheme();
  }

  /**
   * Pick a spot on the shell behind the hero — same distribution as CubeField.
   * @param {THREE.Vector3[]} placed
   * @returns {THREE.Vector3}
   */
  _samplePosition(placed) {
    const aspect = window.innerWidth / window.innerHeight;
    const narrow = aspect < NARROW_ASPECT;
    const minSeparation = narrow ? MIN_SEPARATION_NARROW : MIN_SEPARATION;
    const candidate = new THREE.Vector3();

    const tryPass = (spaced) => {
      for (let tries = 0; tries < MAX_PLACEMENT_TRIES; tries++) {
        const distance = NEAR_DISTANCE + Math.random() * (FAR_DISTANCE - NEAR_DISTANCE);
        const ndcX = (Math.random() * 2 - 1) * FRAME_NDC_X;
        const ndcY = (Math.random() * 2 - 1) * FRAME_NDC_Y;

        const overHero = narrow
          ? Math.abs(ndcY) < HERO_KEEPOUT_Y_NARROW
          : Math.abs(ndcX) < HERO_KEEPOUT_X && Math.abs(ndcY) < HERO_KEEPOUT_Y;
        if (overHero) continue;

        candidate.set(
          ndcX * distance * CAMERA_TAN_HALF_FOV * aspect,
          ndcY * distance * CAMERA_TAN_HALF_FOV,
          CAMERA_Z - distance,
        );
        const radius = Math.hypot(candidate.x, candidate.z);
        if (radius < SHELL_RADIUS_MIN || radius > SHELL_RADIUS_MAX) continue;

        if (spaced && placed.some((p) => p.distanceTo(candidate) < minSeparation)) continue;
        return candidate.clone();
      }
      return null;
    };

    const spot = tryPass(true) || tryPass(false) || candidate.clone();
    placed.push(spot);
    return spot;
  }

  /** Black/white base colours and opacities for the current theme. */
  _applyTheme() {
    const dark = document.documentElement.classList.contains('dark');
    for (const item of this.items) {
      item._currentBase = dark ? item.colorDark : item.colorLight;
      item.baseOpacity = dark ? item.baseOpacityDark : item.baseOpacityLight;
    }
  }

  get previewItem() {
    return this.items[0] || null;
  }

  get hoveredItem() {
    return this._hoveredItem;
  }

  /** World-position source for the hover label (the hovered copy). */
  get labelGroup() {
    return (this._hoveredItem || this.items[0])?.group ?? this.group;
  }

  getRayTargets() {
    return this._visible ? this.items.map((item) => item.hit) : [];
  }

  isHit(hitObject) {
    return hitObject?.userData?.isRealityPixelItem === true;
  }

  itemForHit(hitObject) {
    return this.isHit(hitObject) ? hitObject.userData.realityPixelItem : null;
  }

  applyHover(item) {
    this._hoveredItem = item || null;
  }

  setVisible(visible) {
    if (this._visible === visible) return;
    this._visible = visible;
    this.group.visible = visible;
  }

  /**
   * Per-frame update: cube-like spin, hover lift, accent tint and idle sway.
   * @param {number} t — elapsed time in seconds
   * @param {number} dt — delta time in seconds
   * @param {THREE.Color} [accentColor] — current galaxy accent colour
   */
  update(t, dt, accentColor = getAccentColor()) {
    for (const item of this.items) {
      const hovered = item === this._hoveredItem;

      // Same per-frame hover lerp as the cubes (0.12 in, 0.06 out at 60 fps).
      const lerp = hovered ? 0.12 : 0.06;
      const factor = dt > 0 ? 1 - Math.pow(1 - lerp, dt * 60) : 1;
      item.hoverLerp += ((hovered ? 1 : 0) - item.hoverLerp) * factor;

      if (dt > 0) {
        // Spin speeds up on hover, like the cubes.
        _q.setFromAxisAngle(item.spinAxis, (item.spinSpeed + item.hoverLerp * HOVER_SPIN) * dt);
        item.group.quaternion.multiply(_q);
      }

      item.group.scale.setScalar(item.baseScale * (1 + item.hoverLerp * HOVER_LIFT));

      // Colour shifts toward the galaxy accent on hover, like the cubes.
      const base = item._currentBase || item.colorLight;
      item.material.color.copy(base).lerp(accentColor, item.hoverLerp * HOVER_TINT);
      item.material.opacity = Math.min(1, item.baseOpacity + item.hoverLerp * HOVER_OPACITY);

      item.group.position.set(
        item.basePosition.x + Math.sin(t * item.idleSpeed * 0.4 + item.idlePhase) * 0.05,
        item.basePosition.y + Math.sin(t * item.idleSpeed + item.idlePhase) * 0.08,
        item.basePosition.z + Math.cos(t * item.idleSpeed * 0.3 + item.idlePhase * 1.5) * 0.04,
      );
    }
  }

  dispose() {
    if (this._themeCleanup) {
      this._themeCleanup();
      this._themeCleanup = null;
    }
    for (const item of this.items) {
      item.material.dispose();
      item.hit.material.dispose();
    }
    this._lineGeometry.dispose();
    this._hitGeometry.dispose();
    this.items.length = 0;
    this.parentGroup.remove(this.group);
  }
}
