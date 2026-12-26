// Scene-only rendering constants for the torus knot object: preview orbit,
// scale factors and the lattice layer definitions.

// ── Preview orbit constants ────────────────────────────
// The preview orbits the galaxy on a slow circle; the phase sets where it starts.
export const ORBIT_RADIUS = 5.0;
export const ORBIT_PERIOD = 50;
export const ORBIT_Y_AMP = 0.6;
export const ORBIT_Y_PERIOD = 18;
export const ORBIT_PHASE = -0.35;
export const PREVIEW_SCALE = 0.18;
export const EXPLORE_SCALE = 0.45;

// ── Lattice layer definitions ──────────────────────────
export const LATTICE_LAYERS = [
  { factor: 0.28, color: '#ffffff', opacity: 0.75 },
  { factor: 0.45, color: '#bbddff', opacity: 0.50 },
  { factor: 0.62, color: '#eeaacc', opacity: 0.38 },
  { factor: 0.78, color: '#99bbff', opacity: 0.28 },
  { factor: 0.94, color: '#cc99ee', opacity: 0.18 },
  { factor: 1.10, color: '#8866cc', opacity: 0.10 },
];
