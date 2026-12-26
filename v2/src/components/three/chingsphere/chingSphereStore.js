// Shared I Ching Sphere state for the galaxy scene and its React overlay.
//
// The pure model, reducer, actions, selectors and validation checks are
// imported straight from the standalone `chingsphere/` project so both apps
// share one source of truth. This module only adds the tiny observable store
// and browser glue (click routing, lazy validation, camera reset registry).

import { createSphereModel } from '../../../../chingsphere/src/model/sphere.js';
import { validateSphere } from '../../../../chingsphere/src/model/validation.js';
import { createStore } from '../../../../chingsphere/src/state/store.js';
import { appReducer, createInitialState, actions } from '../../../../chingsphere/src/state/appState.js';
import { selectViewModel } from '../../../../chingsphere/src/state/selectors.js';

export const chingModel = createSphereModel();
export const chingStore = createStore(appReducer, createInitialState());
export const chingActions = actions;

/** View model for the current store state. */
export function selectChingViewModel(state = chingStore.getState()) {
  return selectViewModel(chingModel, state);
}

let _validation = null;
/** Full 15-check specification validation — computed lazily on first open. */
export function getChingValidation() {
  if (!_validation) _validation = validateSphere(chingModel);
  return _validation;
}

/** Bridge for React overlays to talk to the Three.js scene (set by ThreeBackground). */
export const chingController = {
  resetCamera: null,
};

/**
 * Selection routing for canvas clicks, mirroring chingsphere's main.js:
 * "Path to…" pick mode consumes the click as destination, otherwise
 * clicking a hexagram selects it and clicking the background clears selection.
 */
export function handleChingClick(id) {
  const state = chingStore.getState();
  if (state.pickTarget) {
    if (id == null) {
      chingStore.dispatch(actions.cancelPickTarget());
      return;
    }
    const selected = chingModel.byId.get(state.selectedId);
    const clicked = chingModel.byId.get(id);
    chingStore.dispatch(actions.pickTarget(selected && clicked ? selected.key ^ clicked.key : 0));
    return;
  }
  if (id == null) chingStore.dispatch(actions.clearSelection());
  else chingStore.dispatch(actions.select(id));
}
