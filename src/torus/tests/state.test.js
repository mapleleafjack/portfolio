import test from 'node:test';
import assert from 'node:assert/strict';

import { DEFAULT_STATE, MORPH_PRESETS, PRESETS } from '../data/presets.js';
import {
  appReducer,
  actions,
  createInitialState,
  pickRandomPresetIndex,
} from '../state/appState.js';
import { selectActivePreset, selectMorphPreset } from '../state/selectors.js';
import { createStore } from '../state/store.js';

test('initial state without a preset uses the defaults and no active preset', () => {
  const state = createInitialState();
  assert.equal(state.p, DEFAULT_STATE.p);
  assert.equal(state.q, DEFAULT_STATE.q);
  assert.equal(state.radius, DEFAULT_STATE.radius);
  assert.equal(state.activePreset, -1);
  assert.equal(state.morphPresets, undefined);
});

test('initial state with a preset applies its parameters and marks it active', () => {
  const idx = 0;
  const state = createInitialState(idx);
  const preset = PRESETS[idx];
  assert.equal(state.p, preset.params.p);
  assert.equal(state.q, preset.params.q);
  assert.equal(state.color, preset.params.color);
  assert.equal(state.activePreset, idx);
  assert.equal(state.morphValue, 0);
  // Parameters a preset does not mention keep their defaults.
  assert.equal(state.tubularSegments, DEFAULT_STATE.tubularSegments);
  assert.equal(state.showWireframe, DEFAULT_STATE.showWireframe);
});

test('editing a knot-identity parameter clears the active preset', () => {
  let state = createInitialState(1);
  state = appReducer(state, actions.setParams({ spinSpeed: 1.5 }));
  assert.equal(state.spinSpeed, 1.5);
  assert.equal(state.activePreset, 1);

  state = appReducer(state, actions.setParams({ radius: 9 }));
  assert.equal(state.radius, 9);
  assert.equal(state.activePreset, -1);
});

test('applyPreset sets the preset and resets the morph slider', () => {
  let state = createInitialState(0);
  state = appReducer(state, actions.setParams({ morphValue: 0.6 }));
  const next = appReducer(state, actions.applyPreset(2));
  assert.equal(next.activePreset, 2);
  assert.equal(next.p, PRESETS[2].params.p);
  assert.equal(next.morphValue, 0);
  assert.equal(appReducer(next, actions.applyPreset(99)), next);
});

test('toggling the active preset restores the page-load state', () => {
  const initial = createInitialState(3);
  let state = appReducer(initial, actions.togglePreset(0, initial));
  assert.equal(state.activePreset, 0);
  state = appReducer(state, actions.togglePreset(0, initial));
  assert.deepEqual(state, initial);
});

test('reset restores the supplied initial state', () => {
  const initial = createInitialState(4);
  const changed = appReducer(initial, actions.setParams({ p: 8, q: 8, radius: 4 }));
  assert.deepEqual(appReducer(changed, actions.reset(initial)), initial);
  assert.equal(appReducer(changed, actions.reset()).activePreset, -1);
});

test('engine sync merges p/q without clearing the active preset', () => {
  let state = createInitialState(2);
  const same = appReducer(state, actions.syncEngineParams({ p: state.p, q: state.q }));
  assert.equal(same, state);

  state = appReducer(state, actions.syncEngineParams({ p: 4.5, q: 2 }));
  assert.equal(state.p, 4.5);
  assert.equal(state.q, 2);
  assert.equal(state.activePreset, 2);
});

test('pickRandomPresetIndex brackets into the preset list', () => {
  assert.equal(pickRandomPresetIndex(6, () => 0), 0);
  assert.equal(pickRandomPresetIndex(6, () => 0.999), 5);
  assert.equal(pickRandomPresetIndex(6, () => 1), 5);
  assert.equal(pickRandomPresetIndex(0, () => 0.5), -1);
});

test('selectActivePreset resolves the preset object', () => {
  assert.equal(selectActivePreset(createInitialState()), null);
  assert.equal(selectActivePreset(createInitialState(1)), PRESETS[1]);
});

test('selectMorphPreset interpolates the stops and snaps the label', () => {
  assert.deepEqual(selectMorphPreset(0), {
    p: MORPH_PRESETS[0].p,
    q: MORPH_PRESETS[0].q,
    label: `(${MORPH_PRESETS[0].p}, ${MORPH_PRESETS[0].q})`,
  });
  const last = selectMorphPreset(1);
  assert.equal(last.p, MORPH_PRESETS[MORPH_PRESETS.length - 1].p);
  assert.equal(last.q, MORPH_PRESETS[MORPH_PRESETS.length - 1].q);

  // 0.5 lands halfway between stops 3 and 4: (4,5) → (5,3).
  const mid = selectMorphPreset(0.5);
  assert.equal(mid.p, 4.5);
  assert.equal(mid.q, 4);
  assert.equal(mid.label, '(5, 3)');
});

test('store notifies subscribers only when the state changes', () => {
  const store = createStore(appReducer, createInitialState(1));
  let calls = 0;
  const unsubscribe = store.subscribe(() => { calls += 1; });

  store.dispatch(actions.syncEngineParams({ p: store.getState().p }));
  assert.equal(calls, 0);

  store.dispatch(actions.setParams({ spinSpeed: 2 }));
  assert.equal(calls, 1);

  unsubscribe();
  store.dispatch(actions.reset());
  assert.equal(calls, 1);
});
