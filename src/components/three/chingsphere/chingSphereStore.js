// Shared I Ching Sphere state for the galaxy scene and its React overlay.
//
// The pure model, reducer, actions, selectors and validation checks come from
// the shared `src/chingsphere/` core so the scene, overlay and tests share one
// source of truth. This module only adds the tiny observable store and browser
// glue (click routing, lazy validation, camera reset registry).

import { createSphereModel } from '../../../chingsphere/model/sphere.js';
import { validateSphere } from '../../../chingsphere/model/validation.js';
import { createStore } from '../../../chingsphere/state/store.js';
import { appReducer, createInitialState, actions, ActionType } from '../../../chingsphere/state/appState.js';
import { selectViewModel } from '../../../chingsphere/state/selectors.js';

export const chingModel = createSphereModel();
export const chingActions = actions;

const MOBILE_QUERY = '(max-width: 780px), (max-height: 500px)';

const rawStore = createStore(appReducer, createInitialState());

function isMobileLayout() {
  return typeof window !== 'undefined' && window.matchMedia(MOBILE_QUERY).matches;
}

function setPanelMinimized(panel, minimized) {
  const current = rawStore.getState();
  if (panel === 'inspector' && current.inspectorMinimized !== minimized) {
    rawStore.dispatch(actions.toggleInspectorMinimized());
  } else if (panel === 'controls' && current.controlsMinimized !== minimized) {
    rawStore.dispatch(actions.toggleControlsMinimized());
  }
}

/**
 * Mobile sheet coordination: one sheet open at a time (expanding a panel
 * collapses the other), the inspector opens as a sheet only for canvas picks
 * (picker picks keep the controls sheet in charge and show the compact pill),
 * and clearing the selection collapses the inspector before it hides.
 */
function dispatchForUI(action) {
  if (isMobileLayout()) {
    const current = rawStore.getState();
    if (action.type === ActionType.SELECT && current.selectedId == null) {
      if (action.source === 'canvas') {
        setPanelMinimized('controls', true);
        setPanelMinimized('inspector', false);
      } else {
        setPanelMinimized('inspector', true);
      }
    } else if (action.type === ActionType.CLEAR_SELECTION) {
      setPanelMinimized('inspector', true);
    } else if (action.type === ActionType.TOGGLE_CONTROLS_MINIMIZED && current.controlsMinimized && !current.inspectorMinimized) {
      setPanelMinimized('inspector', true);
    } else if (action.type === ActionType.TOGGLE_INSPECTOR_MINIMIZED && current.inspectorMinimized && !current.controlsMinimized) {
      setPanelMinimized('controls', true);
    }
  }
  return rawStore.dispatch(action);
}

export const chingStore = {
  getState: rawStore.getState,
  subscribe: rawStore.subscribe,
  dispatch: dispatchForUI,
};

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
 * Selection routing for canvas clicks:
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
  // `source` is UI glue only: the mobile overlay opens the inspector sheet for
  // canvas picks but leaves it collapsed when the controls picker selects.
  else chingStore.dispatch({ ...actions.select(id), source: 'canvas' });
}
