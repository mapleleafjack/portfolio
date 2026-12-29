import * as THREE from 'three';
import GyroControls from '../interaction/GyroControls';

const ZOOM_MIN = 2;
const ZOOM_MAX = 12;
const RETURN_DELAY = 2.0; // seconds before user rotation returns to center
const DRAG_THRESHOLD = 4; // pixels before a press becomes a drag rather than a click
// Matches the OrbitControls damping used by the explore views.
const DAMPING = 0.075;

/**
 * Manages all user input for the galaxy view: pointer tracking, one-finger
 * drag/left-drag rotation, scroll-wheel zoom, two-finger pinch zoom, and
 * device tilt (gyro) when available. Also handles automatic drift and smooth
 * lerp of all rotation and zoom values.
 *
 * Explore views hand orbiting to OrbitControls instead, so this class only
 * rotates while orbit input is enabled. Touch gestures match OrbitControls:
 * one finger rotates, two fingers zoom.
 *
 * Follows the same vanilla-JS-class pattern as GalaxyEffect / FlyingSaucer.
 */
export default class SceneCamera {
  /**
   * @param {THREE.PerspectiveCamera} camera
   * @param {object} [opts]
   * @param {(e: PointerEvent) => boolean} [opts.onPointerDown] — pre-empts orbiting when it returns true
   * @param {(e: PointerEvent) => void} [opts.onClick] — called on a left-click that did not drag
   */
  constructor(camera, opts = {}) {
    this.camera = camera;
    this._onClick = opts.onClick || null;
    this._pointerDownHandler = opts.onPointerDown || null;
    this._orbitEnabled = true;

    // ── Rotation state ──────────────────────────────
    /** Target rotation (drift + user drag). Written by input handlers. */
    this.sceneRotation = { x: 0, y: 0 };
    /** Current lerped rotation applied to sceneGroup each frame. */
    this.smoothRotation = { x: 0, y: 0 };
    /** User-driven rotation only (no drift). Used by logo. */
    this.userRotation = { x: 0, y: 0 };
    /** Lerped user rotation applied to logo each frame. */
    this.smoothUserRotation = { x: 0, y: 0 };

    // ── Zoom ────────────────────────────────────────
    this.targetZoom = camera.position.z;
    this.ZOOM_MIN = ZOOM_MIN;
    this.ZOOM_MAX = ZOOM_MAX;

    // ── Pointer / drag ──────────────────────────────
    this.pointer = new THREE.Vector2(-999, -999);
    this.isDragging = false;
    this.touchDragging = false;
    this._activePointerId = null;
    this._activePointers = new Set();
    this._downPos = { x: 0, y: 0 };
    this._pointerMoved = false;
    this._touchDragged = false;
    this._lastDrag = { x: 0, y: 0 };
    this._lastDragTime = 0;

    // ── Touch state ─────────────────────────────────
    this._lastSpread = 0;

    // ── Gyro ────────────────────────────────────────
    this._gyroOffset = { x: 0, y: 0 };
    this._lastGyroTime = 0;
    this._gyro = new GyroControls({
      onChange: (delta) => {
        if (!this._orbitEnabled) return;
        this.sceneRotation.x += delta.x;
        this.sceneRotation.y += delta.y;
        this.userRotation.x += delta.x;
        this.userRotation.y += delta.y;
        this._gyroOffset.x += delta.x;
        this._gyroOffset.y += delta.y;
        const now = performance.now() / 1000;
        this._lastGyroTime = now;
        this._lastDragTime = now;
      },
    });

    // ── Bind handlers (so we can remove them later) ─
    this._handlePointerMove = this._onPointerMove.bind(this);
    this._handlePointerDown = this._onPointerDown.bind(this);
    this._handlePointerUp = this._onPointerUp.bind(this);
    this._handlePointerCancel = this._onPointerCancel.bind(this);
    this._handleDragMove = this._onDragMove.bind(this);
    this._handleAuxClick = this._onAuxClick.bind(this);
    this._handleMouseDown = this._onMouseDown.bind(this);
    this._handleWheel = this._onWheel.bind(this);
    this._handleTouchStart = this._onTouchStart.bind(this);
    this._handleTouchMove = this._onTouchMove.bind(this);
    this._handleTouchEnd = this._onTouchEnd.bind(this);

    // ── Attach listeners ────────────────────────────
    window.addEventListener('pointermove', this._handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', this._handlePointerDown);
    window.addEventListener('pointerup', this._handlePointerUp);
    window.addEventListener('pointercancel', this._handlePointerCancel);
    window.addEventListener('pointermove', this._handleDragMove, { passive: true });
    window.addEventListener('auxclick', this._handleAuxClick);
    window.addEventListener('mousedown', this._handleMouseDown);
    window.addEventListener('wheel', this._handleWheel, { passive: false });
    window.addEventListener('touchstart', this._handleTouchStart, { passive: true });
    window.addEventListener('touchmove', this._handleTouchMove, { passive: false });
    window.addEventListener('touchend', this._handleTouchEnd, { passive: true });
  }

  // ── Public helpers ──────────────────────────────────

  /**
   * Returns true if the user is currently interacting (drag or touch-drag).
   * Used to pause auto-drift.
   */
  get isInteracting() {
    return this.isDragging || this.touchDragging;
  }

  /**
   * Enable or disable the automatic scene drift.
   * When disabled, the scene stays put (useful for focused views).
   * @param {boolean} enabled
   */
  setDriftEnabled(enabled) {
    this._driftEnabled = enabled;
  }

  /**
   * Enable or disable the custom galaxy orbit/zoom input. Explore views use
   * OrbitControls instead and disable this so the two never fight.
   * @param {boolean} enabled
   */
  setOrbitEnabled(enabled) {
    if (this._orbitEnabled === enabled) return;
    this._orbitEnabled = enabled;
    this._gyro.reset();
    this._gyroOffset.x = 0;
    this._gyroOffset.y = 0;
    this._lastGyroTime = 0;
    if (!enabled) {
      this.isDragging = false;
      this.touchDragging = false;
      this._pointerMoved = false;
      this._touchDragged = false;
      this._activePointerId = null;
      this._activePointers.clear();
    }
  }

  /** Set the galaxy zoom the camera settles back to after explore mode. */
  setZoomTarget(z) {
    this.targetZoom = Math.max(this.ZOOM_MIN, Math.min(this.ZOOM_MAX, z));
  }

  /**
   * Reset all rotation state to center (used when entering focus mode
   * so the torus faces the camera head-on).
   */
  resetRotation() {
    this.sceneRotation.x = 0;
    this.sceneRotation.y = 0;
    this.smoothRotation.x = 0;
    this.smoothRotation.y = 0;
    this.userRotation.x = 0;
    this.userRotation.y = 0;
    this.smoothUserRotation.x = 0;
    this.smoothUserRotation.y = 0;
    this._gyroOffset.x = 0;
    this._gyroOffset.y = 0;
    this._lastGyroTime = 0;
    this._gyro.reset();
  }

  /**
   * Aim the scene rotation so a point in sceneGroup's local space sits at the
   * given NDC offset in front of the camera. Call each frame while a nav item is
   * hovered to keep an orbiting object pinned in view while the scene rotates.
   * @param {THREE.Vector3} localPoint — point before sceneGroup rotation
   * @param {number} [ndcX=0.42] — target horizontal NDC (-1..1)
   * @param {number} [ndcY=0.14] — target vertical NDC (-1..1)
   */
  aimAt(localPoint, ndcX = 0.42, ndcY = 0.14) {
    const r = localPoint.length();
    if (r < 1e-4) return;

    const cam = this.camera;
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(cam.fov) * 0.5);
    const dir = new THREE.Vector3(
      ndcX * tanHalf * cam.aspect,
      ndcY * tanHalf,
      -1,
    ).normalize();

    // Farthest intersection of the camera ray with the sphere the object orbits.
    const camPos = cam.position;
    const b = 2 * camPos.dot(dir);
    const disc = b * b - 4 * (camPos.lengthSq() - r * r);
    if (disc < 0) return;
    const t = (-b + Math.sqrt(disc)) * 0.5;
    if (t <= 0) return;
    const target = camPos.clone().addScaledVector(dir, t);

    const xz = Math.hypot(localPoint.x, localPoint.z);
    if (xz < 1e-4) return;
    const beta = Math.atan2(localPoint.z, localPoint.x);
    const phi = Math.acos(THREE.MathUtils.clamp(target.x / xz, -1, 1));
    let yaw = beta + phi;
    let zPrime = -localPoint.x * Math.sin(yaw) + localPoint.z * Math.cos(yaw);
    if (zPrime > 0) {
      yaw = beta - phi;
      zPrime = -localPoint.x * Math.sin(yaw) + localPoint.z * Math.cos(yaw);
    }
    const pitch = Math.atan2(target.z, target.y) - Math.atan2(zPrime, localPoint.y);

    // Take the short way round so smoothing never spins through a full turn.
    const dYaw = yaw - this.sceneRotation.y;
    const stepYaw = Math.atan2(Math.sin(dYaw), Math.cos(dYaw));
    this.sceneRotation.y += stepYaw;
    const dPitch = pitch - this.sceneRotation.x;
    const stepPitch = Math.atan2(Math.sin(dPitch), Math.cos(dPitch));
    this.sceneRotation.x += stepPitch;

    // Mirror the rotation onto the logo like a drag does, and keep it from
    // decaying back to centre while the preview is being held.
    this.userRotation.x += stepPitch;
    this.userRotation.y += stepYaw;
    this._lastDragTime = performance.now() / 1000;
  }

  // ── Per-frame update ────────────────────────────────

  /**
   * Apply automatic drift, smooth lerp rotations, logo return-to-center,
   * and camera zoom lerp. Call once per animation frame.
   * @param {number} t — elapsed time in seconds
   * @param {boolean} [applyZoom=true] — false while a zoom-out transition owns the camera
   */
  update(t, applyZoom = true) {
    const now = performance.now() / 1000;

    // Gentle automatic drift (pauses while user is dragging)
    if (!this.isDragging && !this.touchDragging && this._driftEnabled !== false) {
      this.sceneRotation.y += 0.0008;
      this.sceneRotation.x += Math.sin(t * 0.15) * 0.00012;
    }

    // When the phone is still, ease the gyro contribution back to centre like
    // the desktop idle return.
    if (
      this._orbitEnabled &&
      now - this._lastGyroTime > RETURN_DELAY &&
      (this._gyroOffset.x !== 0 || this._gyroOffset.y !== 0)
    ) {
      const backX = -this._gyroOffset.x * 0.03;
      const backY = -this._gyroOffset.y * 0.03;
      this.sceneRotation.x += backX;
      this.sceneRotation.y += backY;
      this._gyroOffset.x += backX;
      this._gyroOffset.y += backY;
      if (Math.abs(this._gyroOffset.x) < 1e-4) this._gyroOffset.x = 0;
      if (Math.abs(this._gyroOffset.y) < 1e-4) this._gyroOffset.y = 0;
    }

    // Smoothly lerp scene rotation (with damping / inertia feel)
    this.smoothRotation.x += (this.sceneRotation.x - this.smoothRotation.x) * DAMPING;
    this.smoothRotation.y += (this.sceneRotation.y - this.smoothRotation.y) * DAMPING;

    // Logo follows only user-driven rotation (no auto-drift)
    // Decay back to center after RETURN_DELAY seconds of no input
    if (!this.isDragging && !this.touchDragging && now - this._lastDragTime > RETURN_DELAY) {
      this.userRotation.x += (0 - this.userRotation.x) * 0.03;
      this.userRotation.y += (0 - this.userRotation.y) * 0.03;
    }
    this.smoothUserRotation.x += (this.userRotation.x - this.smoothUserRotation.x) * DAMPING;
    this.smoothUserRotation.y += (this.userRotation.y - this.smoothUserRotation.y) * DAMPING;

    // Smoothly lerp camera zoom
    if (applyZoom) {
      this.camera.position.z += (this.targetZoom - this.camera.position.z) * DAMPING;
    }
  }

  // ── Cleanup ──────────────────────────────────────────

  dispose() {
    this._gyro.dispose();
    window.removeEventListener('pointermove', this._handlePointerMove);
    window.removeEventListener('pointerdown', this._handlePointerDown);
    window.removeEventListener('pointerup', this._handlePointerUp);
    window.removeEventListener('pointercancel', this._handlePointerCancel);
    window.removeEventListener('pointermove', this._handleDragMove);
    window.removeEventListener('auxclick', this._handleAuxClick);
    window.removeEventListener('mousedown', this._handleMouseDown);
    window.removeEventListener('wheel', this._handleWheel);
    window.removeEventListener('touchstart', this._handleTouchStart);
    window.removeEventListener('touchmove', this._handleTouchMove);
    window.removeEventListener('touchend', this._handleTouchEnd);
  }

  // ── Private: input handlers ─────────────────────────

  _onPointerMove(e) {
    this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    this.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  }

  _onPointerDown(e) {
    if (e.button === 0 && this._pointerDownHandler && this._pointerDownHandler(e)) return;
    if (!this._orbitEnabled || e.button !== 0) return;
    if (this._isInteractiveTarget(e.target)) return;

    this._activePointers.add(e.pointerId);
    if (this._activePointers.size > 1) {
      // Second finger starts a pinch; touch handlers own zoom from here.
      this.isDragging = false;
      this._pointerMoved = true;
      return;
    }

    // One-finger touch drag and left-drag rotate the galaxy; a press that
    // never travels becomes a click on pointerup so selecting an object never
    // fights orbiting.
    this._activePointerId = e.pointerId;
    this._downPos.x = e.clientX;
    this._downPos.y = e.clientY;
    this._lastDrag.x = e.clientX;
    this._lastDrag.y = e.clientY;
    this._pointerMoved = false;
    this._touchDragged = false;
    this.isDragging = true;
  }

  _onPointerUp(e) {
    this._activePointers.delete(e.pointerId);
    if (!this.isDragging) return;
    if (this._activePointerId !== null && e.pointerId !== undefined && e.pointerId !== this._activePointerId) return;
    const wasClick = !this._pointerMoved;
    this.isDragging = false;
    this._activePointerId = null;
    this._pointerMoved = false;
    this._lastDragTime = performance.now() / 1000;
    if (wasClick) {
      if (this._orbitEnabled && this._onClick) this._onClick(e);
    } else if (e.pointerType !== 'touch') {
      // Touch asks for gyro access on touchend (a reliable user gesture).
      this._gyro.requestAccess();
    }
  }

  _onPointerCancel(e) {
    this._activePointers.delete(e.pointerId);
    if (this._activePointerId === null || e.pointerId === this._activePointerId) {
      this.isDragging = false;
      this._activePointerId = null;
      this._pointerMoved = false;
      this._touchDragged = false;
    }
    if (this._activePointers.size < 2) this.touchDragging = false;
  }

  _onDragMove(e) {
    if (!this.isDragging || this._activePointers.size > 1) return;
    if (this._activePointerId !== null && e.pointerId !== undefined && e.pointerId !== this._activePointerId) return;
    if (!this._pointerMoved) {
      const travelled = Math.hypot(e.clientX - this._downPos.x, e.clientY - this._downPos.y);
      if (travelled < DRAG_THRESHOLD) return;
      this._pointerMoved = true;
      this._touchDragged = true;
    }
    const dx = e.clientX - this._lastDrag.x;
    const dy = e.clientY - this._lastDrag.y;
    this.sceneRotation.y += dx * 0.005;
    this.sceneRotation.x += dy * 0.005;
    this.userRotation.y += dx * 0.005;
    this.userRotation.x += dy * 0.005;
    this._lastDragTime = performance.now() / 1000;
    this._lastDrag.x = e.clientX;
    this._lastDrag.y = e.clientY;
  }

  _onAuxClick(e) {
    if (e.button === 1) e.preventDefault();
  }

  _onMouseDown(e) {
    if (e.button === 1) e.preventDefault();
  }

  _onWheel(e) {
    if (!this._orbitEnabled) return;
    // Only intercept wheel events on the background — let content scroll normally
    if (this._isInteractiveTarget(e.target)) return;
    e.preventDefault();
    this.targetZoom = Math.max(
      this.ZOOM_MIN,
      Math.min(this.ZOOM_MAX, this.targetZoom + e.deltaY * 0.005)
    );
  }

  _isInteractiveTarget(el) {
    const tag = el.tagName?.toLowerCase();
    if (
      tag === 'a' || tag === 'button' || tag === 'input' ||
      tag === 'select' || tag === 'textarea' || tag === 'video'
    ) {
      return true;
    }
    return el.closest('nav, main, a, button, input, select, textarea, [role="button"]');
  }

  // ── Touch helpers ────────────────────────────────────

  _spread(touches) {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  _onTouchStart(e) {
    if (!this._orbitEnabled) return;
    if (e.touches.length !== 2) return;
    if (this._isInteractiveTarget(e.target)) return;
    this.touchDragging = true;
    this._lastSpread = this._spread(e.touches);
  }

  _onTouchMove(e) {
    if (!this._orbitEnabled) return;

    // Stop the browser from scrolling/cancelling a one-finger orbit drag.
    if (e.touches.length === 1 && this.isDragging) {
      e.preventDefault();
      return;
    }

    if (e.touches.length !== 2 || !this.touchDragging) return;
    e.preventDefault();

    // Two fingers pinch → zoom, matching OrbitControls' mobile feel.
    const spread = this._spread(e.touches);
    const spreadDelta = spread - this._lastSpread;
    if (spreadDelta !== 0) {
      this.targetZoom = Math.max(
        this.ZOOM_MIN,
        Math.min(this.ZOOM_MAX, this.targetZoom - spreadDelta * 0.012)
      );
      this._lastSpread = spread;
    }
  }

  _onTouchEnd(e) {
    if (e.touches.length < 2) {
      if (this.touchDragging) this._gyro.requestAccess();
      this.touchDragging = false;
    }
    if (e.touches.length === 0) {
      if (this._touchDragged) this._gyro.requestAccess();
      this._touchDragged = false;
    }
  }
}
