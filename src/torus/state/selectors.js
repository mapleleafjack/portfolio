// Pure derived view state.

import { MORPH_PRESETS, PRESETS } from '../data/presets.js';

export function selectActivePreset(state) {
  return PRESETS[state.activePreset] ?? null;
}

/** Knot (p, q) and display label for a morph slider value in [0, 1]. */
export function selectMorphPreset(value = 0, presets = MORPH_PRESETS) {
  const max = presets.length - 1;
  const scaled = Math.max(0, Math.min(1, value)) * max;
  const lo = Math.min(Math.floor(scaled), max);
  const hi = Math.min(lo + 1, max);
  const f = scaled - lo;
  const labelPreset = presets[Math.min(Math.round(scaled), max)];
  return {
    p: presets[lo].p + (presets[hi].p - presets[lo].p) * f,
    q: presets[lo].q + (presets[hi].q - presets[lo].q) * f,
    label: `(${labelPreset.p}, ${labelPreset.q})`,
  };
}
