import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { getAccentColor, onThemeChange } from '../shared';

const MODEL_URL = '/models/slime-animation.glb';

// ── Floating orbit & scale constants ───────────────────────
// The slime follows an orbit path around the galaxy, but hops from spot to
// spot along it in sync with the model's jump clip instead of gliding along.
// The ellipse is wide but shallow in depth so the slime never looms close
// to the camera on its near arc.
const ORBIT_RADIUS_X = 4.2;
const ORBIT_RADIUS_Z = 1.8;
const ORBIT_PERIOD = 44;
const ORBIT_Y_AMP = 0.7;
const ORBIT_Y_PERIOD = 17;
// Each hop advances 18° along the orbit — one full loop ≈ 20 jumps (≈ 57 s).
const HOP_ANGLE = Math.PI / 10;
const HOP_ARC = ORBIT_PERIOD * (HOP_ANGLE / (Math.PI * 2)); // orbit-time per hop
// Window in the Slime clip where the slime is airborne (squash → jump → land).
const AIR_START = 0.54;
const AIR_END = 1.92;
const CLIP_DURATION_FALLBACK = 2.8333;

const BASE_SCALE = 0.21;   // model ≈ 2 units wide → ≈ 0.42 world units
const MODEL_CENTER_Y = -0.75;
const CLICK_RADIUS = 1.4;

const HOVER_SCALE = 0.08;
const POKE_BOUNCE = 0.16;
const POKE_DECAY = 2.4;

// Wireframe look per slime layer: mostly theme-tinted gray line-art with a
// subtle hint of each layer's native colour (same language as the I Ching
// Sphere preview). `order` keeps face details readable over the gel meshes.
const DEFAULT_WIRE_STYLE = { tint: 0.35, opacity: 0.1, order: 1 };
const WIRE_STYLES = [
  { key: 'outer gel', tint: 0.08, opacity: 0.10, order: 1 },
  { key: 'soft inner gel', tint: 0.06, opacity: 0.07, order: 2 },
  { key: 'luminous core', tint: 0.18, opacity: 0.10, order: 3 },
  { key: 'deep ripples', tint: 0.08, opacity: 0.07, order: 4 },
  { key: 'face', tint: 0.35, opacity: 0.50, order: 5 },
  { key: 'cheeks', tint: 0.45, opacity: 0.40, order: 6 },
  { key: 'mint highlights', tint: 0.35, opacity: 0.38, order: 7 },
];

function wireStyleFor(name = '') {
  const lower = name.toLowerCase();
  return WIRE_STYLES.find((style) => lower.includes(style.key)) || DEFAULT_WIRE_STYLE;
}

function disposeModel(object) {
  const geometries = new Set();
  const materials = new Set();
  object.traverse((child) => {
    if (!child.isMesh) return;
    geometries.add(child.geometry);
    for (const mat of Array.isArray(child.material) ? child.material : [child.material]) {
      materials.add(mat);
    }
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
}

/**
 * Animated jelly slime (GLB with morph + translation clip) hopping along an
 * orbit around the galaxy. Rendered as monochrome wireframe line-art with a
 * subtle hint of each layer's colour, matching the I Ching Sphere preview.
 * Each jump advances it one hop along the orbit; between jumps it holds its
 * spot and turns to face where it is about to hop. Glows on hover and gives
 * a little bounce when poked.
 *
 * Follows the vanilla-JS-class pattern of ThemeToggle / FlyingSaucer.
 */
export default class Slime {
  /**
   * @param {THREE.Group} parentGroup — the galaxy group to add the slime to
   */
  constructor(parentGroup) {
    this.parentGroup = parentGroup;
    this.group = new THREE.Group();
    parentGroup.add(this.group);

    // Random orbit phase so the slime floats somewhere different every refresh.
    this._orbitPhaseOffset = Math.random() * Math.PI * 2;
    this.group.position.set(
      Math.cos(this._orbitPhaseOffset) * ORBIT_RADIUS_X,
      Math.sin(this._orbitPhaseOffset) * ORBIT_Y_AMP,
      Math.sin(this._orbitPhaseOffset) * ORBIT_RADIUS_Z,
    );
    this.group.scale.setScalar(BASE_SCALE);

    this._hopTime = 0;
    this._clipDuration = CLIP_DURATION_FALLBACK;
    this._hovered = false;
    this._hoverLerp = 0;
    this._lastGlow = 0;
    this._poke = 0;
    this._facingYaw = null;
    this._disposed = false;
    this._model = null;
    this._mixer = null;
    this._wireEntries = [];
    this._baseGray = new THREE.Color('#aaaaaa');

    // Invisible click sphere (raycaster target)
    const clickGeo = new THREE.SphereGeometry(CLICK_RADIUS, 12, 12);
    const clickMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: false,
    });
    this._clickSphere = new THREE.Mesh(clickGeo, clickMat);
    this._clickSphere.position.y = 0.35;
    this._clickSphere.userData.isSlime = true;
    this._clickSphere.renderOrder = 998;
    this.group.add(this._clickSphere);

    this._themeCleanup = onThemeChange(() => this._applyTheme());
    this._applyTheme();

    new GLTFLoader().load(
      MODEL_URL,
      (gltf) => {
        if (this._disposed) {
          disposeModel(gltf.scene);
          return;
        }
        this._model = gltf.scene;
        this._model.position.y = MODEL_CENTER_Y;

        // Replace the PBR gel materials with theme-tinted wireframe line-art,
        // keeping a hint of each layer's original colour.
        this._wireEntries = [];
        this._model.traverse((child) => {
          if (!child.isMesh) return;
          const sourceMats = Array.isArray(child.material) ? child.material : [child.material];
          const wireMats = sourceMats.map((source) => {
            const style = wireStyleFor(source.name);
            const tintColor = source.color ? source.color.clone() : new THREE.Color('#ffffff');
            const wireMat = new THREE.MeshBasicMaterial({
              color: 0xffffff,
              wireframe: true,
              transparent: true,
              depthWrite: false,
              opacity: style.opacity,
            });
            this._wireEntries.push({ material: wireMat, tintColor, tint: style.tint, opacity: style.opacity });
            child.renderOrder = style.order;
            source.dispose();
            return wireMat;
          });
          child.material = Array.isArray(child.material) ? wireMats : wireMats[0];
        });

        this.group.add(this._model);
        this._applyWireLook(this._hoverLerp);

        if (gltf.animations.length) {
          const clip = gltf.animations[0];
          this._clipDuration = clip.duration || CLIP_DURATION_FALLBACK;
          this._hopTime = 0;
          this._mixer = new THREE.AnimationMixer(this._model);
          this._mixer.clipAction(clip)
            .setLoop(THREE.LoopRepeat, Infinity)
            .play();
        }
      },
      undefined,
      (error) => {
        if (!this._disposed) console.error('Could not load slime model', error);
      },
    );
  }

  /** Recompute the theme base gray and repaint the wireframe layers. */
  _applyTheme() {
    const dark = document.documentElement.classList.contains('dark');
    this._baseGray = new THREE.Color(dark ? '#aaaaaa' : '#888888');
    this._applyWireLook(this._hoverLerp);
  }

  /**
   * Style the wireframe layers: base gray with each layer's colour hint, then
   * blend toward the accent colour and brighten as hover glow rises.
   */
  _applyWireLook(glow) {
    if (!this._wireEntries.length) return;
    const accent = glow > 0.001 ? getAccentColor() : null;
    for (const entry of this._wireEntries) {
      entry.material.color.copy(this._baseGray).lerp(entry.tintColor, entry.tint);
      if (accent) entry.material.color.lerp(accent, glow * 0.7);
      entry.material.opacity = entry.opacity * (1 + glow * 0.8);
    }
  }

  /** Returns the ray target once the model is on screen. */
  getRayTargets() {
    return this._model ? [this._clickSphere] : [];
  }

  /** Hover state — called each frame by HoverManager. */
  applyHover(hovered) {
    this._hovered = hovered;
  }

  /** Poke reaction: bouncy squash + temporary animation speed-up. */
  poke() {
    this._poke = 1;
  }

  /**
   * Per-frame update: hop along the orbit in sync with the jump clip,
   * face the next hop target, apply hover/poke response.
   * @param {number} t — elapsed seconds
   * @param {number} dt — delta seconds
   */
  update(t, dt) {
    // The hop clock mirrors the mixer clock so the slime travels along the
    // orbit only while the clip has it airborne, and holds still on the ground.
    const animSpeed = 1 + this._poke * 1.5;
    let orbitTime = 0;
    let cycles = 0;
    let clipTime = 0;
    if (this._mixer) {
      this._hopTime += dt * animSpeed;
      cycles = Math.floor(this._hopTime / this._clipDuration);
      clipTime = this._hopTime - cycles * this._clipDuration;
      const air = THREE.MathUtils.clamp(
        (clipTime - AIR_START) / (AIR_END - AIR_START),
        0,
        1,
      );
      orbitTime = (cycles + air) * HOP_ARC;
    }

    const orbitAngle = (orbitTime / ORBIT_PERIOD) * Math.PI * 2 + this._orbitPhaseOffset;
    const x = Math.cos(orbitAngle) * ORBIT_RADIUS_X;
    const z = Math.sin(orbitAngle) * ORBIT_RADIUS_Z;
    const y = Math.sin((orbitTime / ORBIT_Y_PERIOD) * Math.PI * 2 + this._orbitPhaseOffset) * ORBIT_Y_AMP
      + Math.sin(t * 1.5 + this._orbitPhaseOffset) * 0.06;
    this.group.position.set(x, y, z);

    // Face the spot we are hopping to: the landing spot during the crouch and
    // jump, then the following hop's spot while recovering on the ground.
    const nextSpotTime = (cycles + (clipTime < AIR_END ? 1 : 2)) * HOP_ARC;
    const nextAngle = (nextSpotTime / ORBIT_PERIOD) * Math.PI * 2 + this._orbitPhaseOffset;
    const nx = Math.cos(nextAngle) * ORBIT_RADIUS_X;
    const nz = Math.sin(nextAngle) * ORBIT_RADIUS_Z;
    if (Math.abs(nx - x) + Math.abs(nz - z) > 1e-5) {
      const targetYaw = Math.atan2(nx - x, nz - z);
      if (this._facingYaw === null) {
        this._facingYaw = targetYaw;
      } else {
        const delta = Math.atan2(
          Math.sin(targetYaw - this._facingYaw),
          Math.cos(targetYaw - this._facingYaw),
        );
        this._facingYaw += delta * Math.min(6 * dt, 1);
      }
    }
    this.group.rotation.y = this._facingYaw ?? 0;
    this.group.rotation.z = Math.sin(t * 0.9 + this._orbitPhaseOffset) * 0.05;
    this.group.rotation.x = Math.sin(t * 0.7 + this._orbitPhaseOffset) * 0.03;

    // Hover + poke response
    const hoverTarget = this._hovered ? 1 : 0;
    this._hoverLerp += (hoverTarget - this._hoverLerp) * Math.min(10 * dt, 1);

    let bounce = 0;
    if (this._poke > 0) {
      this._poke = Math.max(0, this._poke - dt * POKE_DECAY);
      bounce = Math.sin((1 - this._poke) * Math.PI) * POKE_BOUNCE;
    }
    const scale = BASE_SCALE * (1 + this._hoverLerp * HOVER_SCALE + bounce);
    this.group.scale.setScalar(scale);

    // Hover glow: tint the wireframe toward the active accent and brighten it.
    if (this._wireEntries.length && (this._hoverLerp > 0.001 || this._lastGlow > 0.001)) {
      const glow = this._hoverLerp > 0.001 ? this._hoverLerp : 0;
      this._applyWireLook(glow);
      this._lastGlow = glow;
    }

    if (this._mixer) {
      this._mixer.update(dt * animSpeed);
    }
  }

  dispose() {
    this._disposed = true;
    if (this._mixer && this._model) {
      this._mixer.stopAllAction();
      this._mixer.uncacheRoot(this._model);
      this._mixer = null;
    }
    if (this._model) {
      this.group.remove(this._model);
      disposeModel(this._model);
      this._model = null;
    }
    this._wireEntries.length = 0;
    this.group.remove(this._clickSphere);
    this._clickSphere.geometry.dispose();
    this._clickSphere.material.dispose();
    if (this._themeCleanup) {
      this._themeCleanup();
      this._themeCleanup = null;
    }
    this.parentGroup.remove(this.group);
  }
}
