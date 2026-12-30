import * as THREE from 'three';

// Fixed world-space position inside the galaxy group; the scene rotation
// carries it around like the other floating objects.
const WORLD_POS = new THREE.Vector3(-2.9, -1.15, -0.3);
// Event-horizon radius in world units. The lensing halo reaches 5× this.
const EVENT_HORIZON_RADIUS = 0.34;
// Generous invisible hit sphere so the small horizon is easy to hover.
const HOVER_RADIUS = EVENT_HORIZON_RADIUS * 1.6;
// Tilt the anchor's local +Y (disk normal) toward the camera.
const DISK_TILT = new THREE.Euler(1.02, -0.35, 0.18);

/**
 * Floating black hole in the galaxy.
 *
 * Owns the invisible raycastable event horizon and feeds the screen-space
 * BlackHoleEffect its world-space anchor each frame. Hovering ignites the
 * accretion disk; otherwise it idles as a subtle photon ring.
 */
export default class BlackHole {
  /**
   * @param {THREE.Group} parentGroup — galaxy group to add the black hole to
   * @param {import('./BlackHoleEffect').default} effect — post-processing pass
   */
  constructor(parentGroup, effect) {
    this.parentGroup = parentGroup;
    this.effect = effect;

    this.group = new THREE.Group();
    this.group.position.copy(WORLD_POS);
    this.group.rotation.copy(DISK_TILT);

    // Invisible but raycastable event horizon; never writes colour or depth.
    this._hitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(HOVER_RADIUS, 32, 24),
      new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
    );
    this._hitMesh.userData.isBlackHole = true;
    this.group.add(this._hitMesh);
    parentGroup.add(this.group);

    this._hovered = false;
    this._time = 0;
  }

  getRayTargets() {
    return [this._hitMesh];
  }

  isHit(hitObject) {
    return hitObject?.userData?.isBlackHole === true;
  }

  applyHover(hovered) {
    this._hovered = hovered;
  }

  _isEffectivelyVisible() {
    for (let node = this.group; node; node = node.parent) {
      if (!node.visible) return false;
    }
    return true;
  }

  /**
   * Per-frame update: advance the shader clock and sync the effect uniforms.
   * @param {THREE.Camera} camera
   * @param {number} dt — delta time in seconds
   * @param {{ animate?: boolean }} [opts]
   */
  update(camera, dt, { animate = true } = {}) {
    if (!this.effect) return;

    if (!this._isEffectivelyVisible()) {
      this.effect.enabled = false;
      return;
    }

    if (animate) this._time += dt;

    this.effect.update(camera, this.group, {
      radius: EVENT_HORIZON_RADIUS,
      strength: 1,
      intensity: 1,
      transitionSpeed: 4.5,
      delta: dt,
      time: this._time,
      active: this._hovered,
    });
  }

  dispose() {
    if (this.effect) this.effect.enabled = false;
    this.parentGroup.remove(this.group);
    this._hitMesh.geometry.dispose();
    this._hitMesh.material.dispose();
  }
}
