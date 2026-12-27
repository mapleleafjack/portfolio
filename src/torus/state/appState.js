// Torus knot explorer state: a plain parameter object, a pure reducer and
// serialisable actions. No DOM, no Three.js — directly reusable in React.

import { DEFAULT_STATE, PRESETS } from '../data/presets.js';

export const ActionType = {
  SET_PARAMS: 'SET_PARAMS',
  APPLY_PRESET: 'APPLY_PRESET',
  TOGGLE_PRESET: 'TOGGLE_PRESET',
  RESET: 'RESET',
  SYNC_ENGINE_PARAMS: 'SYNC_ENGINE_PARAMS',
};

// Parameters that define the knot's identity: editing one diverges from the
// active scientific preset.
const PRESET_KEYS = ['p', 'q', 'radius', 'tube', 'color'];

/** Index of a random preset, or -1 when there are none. `random` is injectable for tests. */
export function pickRandomPresetIndex(count = PRESETS.length, random = Math.random) {
  if (count <= 0) return -1;
  return Math.max(0, Math.min(count - 1, Math.floor(random() * count)));
}

export function createInitialState(presetIdx = -1) {
  const base = { ...DEFAULT_STATE, activePreset: -1 };
  const preset = PRESETS[presetIdx];
  if (!preset) return base;
  return { ...base, ...preset.params, activePreset: presetIdx, morphValue: 0 };
}

function resetTo(initial) {
  return initial ? { ...initial } : createInitialState();
}

export function appReducer(state, action) {
  switch (action.type) {
    case ActionType.SET_PARAMS: {
      const partial = action.partial ?? {};
      if (Object.keys(partial).length === 0) return state;
      const diverges = PRESET_KEYS.some((key) => partial[key] !== undefined);
      return { ...state, ...partial, activePreset: diverges ? -1 : state.activePreset };
    }
    case ActionType.APPLY_PRESET: {
      const preset = PRESETS[action.index];
      if (!preset) return state;
      return { ...state, ...preset.params, activePreset: action.index, morphValue: 0 };
    }
    case ActionType.TOGGLE_PRESET: {
      if (!PRESETS[action.index]) return state;
      if (state.activePreset === action.index) return resetTo(action.initial);
      return appReducer(state, { type: ActionType.APPLY_PRESET, index: action.index });
    }
    case ActionType.RESET:
      return resetTo(action.initial);
    case ActionType.SYNC_ENGINE_PARAMS: {
      const { p, q } = action.params ?? {};
      const nextP = p ?? state.p;
      const nextQ = q ?? state.q;
      if (nextP === state.p && nextQ === state.q) return state;
      return { ...state, p: nextP, q: nextQ };
    }
    default:
      return state;
  }
}

export const actions = {
  setParams: (partial) => ({ type: ActionType.SET_PARAMS, partial }),
  applyPreset: (index) => ({ type: ActionType.APPLY_PRESET, index }),
  togglePreset: (index, initial) => ({ type: ActionType.TOGGLE_PRESET, index, initial }),
  reset: (initial) => ({ type: ActionType.RESET, initial }),
  syncEngineParams: (params) => ({ type: ActionType.SYNC_ENGINE_PARAMS, params }),
};
