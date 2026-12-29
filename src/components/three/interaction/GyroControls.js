// Device tilt → galaxy orbit rotation. Tilt is measured relative to the
// posture the phone was in when the first sample arrived, so enabling the gyro
// never makes the scene jump.

const RADIANS_PER_DEGREE = 0.008;
// Ignore large orientation jumps (e.g. the phone being flipped over).
const MAX_STEP_DEGREES = 24;
const MAX_RAW_JUMP_DEGREES = 60;
const SMOOTHING = 0.35;
// Still-phone tolerance: hand tremor and sensor noise below this much tilt
// movement should not rotate the scene.
const STILL_TOLERANCE_DEGREES = 0.8;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function isTouchCapable() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.matchMedia?.('(pointer: coarse)').matches ||
    navigator.maxTouchPoints > 0 ||
    'ontouchstart' in window,
  );
}

/**
 * Convert a deviceorientation beta/gamma pair into screen-aligned tilt.
 * Keeps tilt horizontal/vertical as the screen rotates.
 */
export function screenTilt(beta, gamma, screenAngle = 0) {
  const rad = (screenAngle * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: gamma * cos + beta * sin,
    y: -gamma * sin + beta * cos,
  };
}

/**
 * Rotation delta (radians) between two filtered tilt samples.
 * Horizontal tilt yaws the galaxy, vertical tilt pitches it. Movements
 * within `tolerance` degrees are treated as the phone being still.
 */
export function gyroRotationDelta(
  prev,
  next,
  sensitivity = RADIANS_PER_DEGREE,
  tolerance = STILL_TOLERANCE_DEGREES,
) {
  if (!prev || !next) return { x: 0, y: 0 };
  const rawDx = next.x - prev.x;
  const rawDy = next.y - prev.y;
  if (Math.hypot(rawDx, rawDy) < tolerance) return { x: 0, y: 0 };
  const dx = clamp(rawDx, -MAX_STEP_DEGREES, MAX_STEP_DEGREES);
  const dy = clamp(rawDy, -MAX_STEP_DEGREES, MAX_STEP_DEGREES);
  return { x: dy * sensitivity, y: dx * sensitivity };
}

export default class GyroControls {
  /**
   * @param {object} [opts]
   * @param {(delta: { x: number, y: number }) => void} [opts.onChange]
   */
  constructor({ onChange = null, sensitivity = RADIANS_PER_DEGREE } = {}) {
    this._onChange = onChange;
    this._sensitivity = sensitivity;
    this._filtered = null;
    this._lastRaw = null;
    this._anchor = null;
    this._listening = false;
    this._permissionPending = false;
    this._disposed = false;
    this._handleOrientation = this._onOrientation.bind(this);

    this._supported = typeof window !== 'undefined'
      && typeof window.DeviceOrientationEvent !== 'undefined'
      && isTouchCapable();

    // Android and older iOS expose orientation events without a permission
    // prompt. iOS 13+ needs requestAccess() from a user gesture instead.
    if (this._supported && typeof window.DeviceOrientationEvent.requestPermission !== 'function') {
      this._listen();
    }
  }

  get isSupported() {
    return this._supported;
  }

  get isListening() {
    return this._listening;
  }

  /**
   * Start receiving orientation events. Call from a user gesture — iOS only
   * shows the motion permission prompt in response to one.
   */
  requestAccess() {
    if (!this._supported || this._listening || this._disposed) return;
    const DeviceOrientationEvent = window.DeviceOrientationEvent;
    if (typeof DeviceOrientationEvent?.requestPermission !== 'function') {
      this._listen();
      return;
    }
    if (this._permissionPending) return;
    this._permissionPending = true;
    try {
      const result = DeviceOrientationEvent.requestPermission();
      Promise.resolve(result).then((state) => {
        this._permissionPending = false;
        if (state === 'granted' && !this._disposed) this._listen();
      }).catch(() => {
        this._permissionPending = false;
      });
    } catch {
      this._permissionPending = false;
    }
  }

  /** Drop the current reference posture so the next sample re-baselines. */
  reset() {
    this._filtered = null;
    this._lastRaw = null;
    this._anchor = null;
  }

  dispose() {
    this._disposed = true;
    if (this._listening) {
      window.removeEventListener('deviceorientation', this._handleOrientation);
      this._listening = false;
    }
    this.reset();
  }

  _listen() {
    if (this._listening || this._disposed) return;
    this._listening = true;
    this.reset();
    window.addEventListener('deviceorientation', this._handleOrientation, { passive: true });
  }

  _onOrientation(event) {
    if (event.beta == null || event.gamma == null) return;
    const angle = window.screen?.orientation?.angle
      ?? window.orientation
      ?? 0;
    const tilt = screenTilt(event.beta, event.gamma, angle);

    if (!this._filtered) {
      this._filtered = tilt;
      this._lastRaw = tilt;
      this._anchor = tilt;
      return;
    }

    const rawJump = Math.hypot(tilt.x - this._lastRaw.x, tilt.y - this._lastRaw.y);
    this._lastRaw = tilt;
    if (rawJump > MAX_RAW_JUMP_DEGREES) {
      // Orientation discontinuity — start a fresh baseline instead of spinning.
      this._filtered = tilt;
      this._anchor = tilt;
      return;
    }

    const prev = this._filtered;
    const next = {
      x: prev.x + (tilt.x - prev.x) * SMOOTHING,
      y: prev.y + (tilt.y - prev.y) * SMOOTHING,
    };
    this._filtered = next;

    const delta = gyroRotationDelta(this._anchor, next, this._sensitivity);
    if (delta.x === 0 && delta.y === 0) return;
    this._anchor = next;
    if (this._onChange) this._onChange(delta);
  }
}
