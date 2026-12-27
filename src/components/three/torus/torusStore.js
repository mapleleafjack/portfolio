// Shared Torus Knot state for the galaxy scene and its React panels.
//
// The pure reducer, actions, selectors and preset data come from the shared
// `src/torus/` core so the scene, panels and tests share one source of truth.
// This module only adds the tiny observable store and browser glue: a random
// preset is selected once per page load.

import { createStore } from '../../../torus/state/store.js';
import {
  appReducer,
  createInitialState,
  actions,
  pickRandomPresetIndex,
} from '../../../torus/state/appState.js';
import { PRESETS } from '../../../torus/data/presets.js';
import { selectActivePreset, selectMorphPreset } from '../../../torus/state/selectors.js';

export const torusInitialState = createInitialState(pickRandomPresetIndex(PRESETS.length));
export const torusStore = createStore(appReducer, torusInitialState);
export const torusActions = actions;
export { selectActivePreset, selectMorphPreset };
