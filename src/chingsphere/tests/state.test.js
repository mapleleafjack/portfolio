import test from 'node:test';
import assert from 'node:assert/strict';

import { createSphereModel } from '../model/sphere.js';
import { appReducer, createInitialState, actions } from '../state/appState.js';
import { selectViewModel, selectRoles } from '../state/selectors.js';
import { layoutFlatNodes } from '../view/flat.js';

const model = createSphereModel();

function run(actionsToApply, initial = createInitialState()) {
  return actionsToApply.reduce((state, action) => appReducer(state, action), initial);
}

test('selecting resets any in-progress transformation', () => {
  let state = run([actions.select(41), actions.toggleLine(0), actions.toggleLine(3)]);
  assert.equal(state.lineMask, 9);
  state = appReducer(state, actions.select(43));
  assert.equal(state.selectedId, 43);
  assert.equal(state.lineMask, 0);
  assert.equal(state.pathStep, 0);
  assert.equal(state.pathPlaying, false);

  state = appReducer(state, actions.clearSelection());
  assert.equal(state.selectedId, null);
  assert.equal(state.lineMask, 0);
});

test('toggling lines derives the transformation target and all orderings', () => {
  const state = run([actions.select(41), actions.toggleLine(0), actions.toggleLine(3)]);
  const vm = selectViewModel(model, state);
  assert.equal(vm.target.id, 64);
  assert.deepEqual(vm.changedLines, [1, 4]);
  assert.equal(vm.paths.length, 2);
  assert.equal(vm.path.hexagramIds[0], 41);
  assert.equal(vm.path.hexagramIds[vm.path.hexagramIds.length - 1], 64);
  assert.equal(vm.pathStep, 0);
  assert.equal(vm.pathNode.id, 41);

  const wrapped = selectViewModel(model, appReducer(state, actions.setPathIndex(5)));
  assert.equal(wrapped.pathOrderIndex, 1);
  assert.deepEqual(wrapped.path.lines, [4, 1]);
});

test('playback advances to the target and replays from the start', () => {
  let state = run([actions.select(41), actions.toggleLine(0), actions.toggleLine(3), actions.playPath(2)]);
  assert.equal(state.pathPlaying, true);
  state = appReducer(state, actions.advancePath(2));
  assert.equal(state.pathStep, 1);
  assert.equal(state.pathPlaying, true);
  assert.equal(selectViewModel(model, state).pathNode.id, selectViewModel(model, state).path.hexagramIds[1]);

  state = appReducer(state, actions.advancePath(2));
  assert.equal(state.pathStep, 2);
  assert.equal(state.pathPlaying, false);
  assert.equal(selectViewModel(model, state).pathNode.id, 64);

  state = appReducer(state, actions.playPath(2));
  assert.equal(state.pathStep, 0);
  assert.equal(state.pathPlaying, true);
});

test('playback loops through every ordering until stopped', () => {
  // Two differing lines → 2 orderings, each 2 steps long.
  let state = run([actions.select(41), actions.toggleLine(0), actions.toggleLine(3), actions.playPath(2)]);
  for (let tick = 0; tick < 3; tick += 1) state = appReducer(state, actions.advancePath(2, 2));
  assert.equal(state.pathIndex, 1);
  assert.equal(state.pathStep, 0);
  assert.equal(state.pathPlaying, true);

  for (let tick = 0; tick < 3; tick += 1) state = appReducer(state, actions.advancePath(2, 2));
  assert.equal(state.pathIndex, 0);
  assert.equal(state.pathStep, 0);
  assert.equal(state.pathPlaying, true);

  const stopped = appReducer(state, actions.stopPath());
  assert.equal(stopped.pathPlaying, false);
  assert.equal(stopped.pathStep, 0);
});

test('picking a path destination uses the structural key mask', () => {
  const selected = model.byId.get(41);
  const destination = model.byId.get(1);
  let state = run([actions.select(41), actions.startPickTarget()]);
  assert.equal(state.pickTarget, true);
  state = appReducer(state, actions.pickTarget(selected.key ^ destination.key));
  assert.equal(state.pickTarget, false);
  const vm = selectViewModel(model, state);
  assert.equal(vm.target.id, 1);
  assert.equal(vm.paths.length, 6);
  assert.equal(vm.pathStep, 0);
});

test('level hover previews over the locked level', () => {
  let state = appReducer(createInitialState(), actions.setLevelLock(4));
  assert.equal(selectViewModel(model, state).levelFocus, 4);
  state = appReducer(state, actions.setLevelHover(2));
  assert.equal(selectViewModel(model, state).levelFocus, 2);
  state = appReducer(state, actions.setLevelHover(null));
  assert.equal(selectViewModel(model, state).levelFocus, 4);
});

test('multi-line transformations expose the full potential-path sub-cube', () => {
  const selected = model.byId.get(41);
  // [changed lines, orderings, sub-cube edges, distinct intermediate hexagrams]
  const table = [
    [1, 1, 1, 0],
    [2, 2, 4, 2],
    [3, 6, 12, 6],
    [4, 24, 32, 14],
    [5, 120, 80, 30],
    [6, 720, 192, 62],
  ];
  for (const [k, orderings, edges, intermediates] of table) {
    let state = appReducer(createInitialState(), actions.select(selected.id));
    for (let line = 0; line < k; line += 1) state = appReducer(state, actions.toggleLine(line));
    const vm = selectViewModel(model, state);
    assert.equal(vm.paths.length, orderings, `k=${k} orderings`);
    assert.equal(vm.transforming, true);
    assert.equal(vm.multi, k > 1);
    if (k === 1) {
      assert.equal(vm.subcube, null);
      const roles = selectRoles(vm);
      assert.equal(roles.get(selected.id).selected, true);
      assert.equal(roles.get(vm.target.id).target, true);
      for (const neighbour of selected.mutationNeighbours) assert.equal(roles.get(neighbour.id)?.neighbour, undefined);
      assert.equal(roles.get(selected.complementId)?.complement, undefined);
      continue;
    }
    assert.equal(vm.subcube.differingLines.length, k);
    assert.equal(vm.subcube.intermediateIds.length, intermediates, `k=${k} intermediates`);
    assert.equal(new Set(vm.subcube.intermediateIds).size, intermediates);
    assert.equal(vm.subcube.edges.length, edges, `k=${k} edges`);
    assert.ok(!vm.subcube.intermediateIds.includes(selected.id));
    assert.ok(!vm.subcube.intermediateIds.includes(vm.target.id));

    const roles = selectRoles(vm);
    for (const id of vm.subcube.intermediateIds) assert.equal(roles.get(id).intermediate, true);
    for (const neighbour of selected.mutationNeighbours) assert.equal(roles.get(neighbour.id)?.neighbour, undefined);
    assert.equal(roles.get(selected.complementId)?.complement, undefined);
  }
});

test('roles mark selection, mutations, relations, target and path', () => {
  const state = run([actions.select(63)]);
  const vm = selectViewModel(model, state);
  assert.equal(vm.transforming, false);
  const roles = selectRoles(vm);
  assert.equal(roles.get(63).selected, true);
  assert.equal(roles.get(64).complement, true);
  assert.equal(roles.get(64).reversed, true);
  assert.equal(roles.get(64).nuclear, true);
  for (const neighbour of model.byId.get(63).mutationNeighbours) {
    assert.equal(roles.get(neighbour.id).neighbour, true, `neighbour #${neighbour.id}`);
  }
});

test('hiding the six nearest mutations removes neighbour roles but keeps relations', () => {
  let state = run([actions.select(63)]);
  const shown = selectViewModel(model, state);
  assert.equal(shown.showNeighbours, true);
  for (const neighbour of model.byId.get(63).mutationNeighbours) {
    assert.equal(selectRoles(shown).get(neighbour.id).neighbour, true);
  }

  state = appReducer(state, actions.toggleShowNeighbours());
  assert.equal(state.showNeighbours, false);
  const hidden = selectViewModel(model, state);
  assert.equal(hidden.showNeighbours, false);
  const roles = selectRoles(hidden);
  assert.equal(roles.get(63).selected, true);
  assert.equal(roles.get(64).complement, true);
  assert.equal(roles.get(64).reversed, true);
  assert.equal(roles.get(64).nuclear, true);
  for (const neighbour of model.byId.get(63).mutationNeighbours) {
    assert.equal(roles.get(neighbour.id)?.neighbour, undefined);
  }
  assert.equal(appReducer(state, actions.toggleShowNeighbours()).showNeighbours, true);
});

test('switching views preserves the selection and transformation but clears stale hover', () => {
  const initial = run([actions.select(41), actions.toggleLine(0), actions.startPickTarget(), actions.hover(1)]);
  const flat = appReducer(initial, actions.setViewMode('2d'));
  assert.equal(flat.viewMode, '2d');
  assert.equal(flat.hoveredId, null);
  assert.equal(flat.selectedId, 41);
  assert.equal(flat.lineMask, 1);
  assert.equal(flat.pickTarget, true);
  assert.equal(appReducer(flat, actions.setViewMode('2d')), flat);
  assert.equal(appReducer(flat, actions.setViewMode('invalid')), flat);
  assert.equal(appReducer(flat, actions.setViewMode('3d')).selectedId, 41);
});

test('minimizing the inspector is independent of selection and view changes', () => {
  const initial = createInitialState();
  assert.equal(initial.inspectorMinimized, false);
  let state = appReducer(initial, actions.toggleInspectorMinimized());
  assert.equal(state.inspectorMinimized, true);
  state = appReducer(state, actions.select(41));
  assert.equal(state.inspectorMinimized, true);
  assert.equal(state.selectedId, 41);
  state = appReducer(state, actions.setViewMode('2d'));
  assert.equal(state.inspectorMinimized, true);
  state = appReducer(state, actions.toggleInspectorMinimized());
  assert.equal(state.inspectorMinimized, false);
});

test('minimizing the controls is independent of the inspector and view changes', () => {
  const initial = createInitialState();
  assert.equal(initial.controlsMinimized, false);
  let state = appReducer(initial, actions.toggleControlsMinimized());
  assert.equal(state.controlsMinimized, true);
  assert.equal(state.inspectorMinimized, false);
  state = appReducer(state, actions.setViewMode('2d'));
  assert.equal(state.controlsMinimized, true);
  state = appReducer(state, actions.toggleInspectorMinimized());
  assert.equal(state.controlsMinimized, true);
  assert.equal(state.inspectorMinimized, true);
});

test('flat layout separates nodes while preserving central and equatorial groups', () => {
  const positions = layoutFlatNodes(model);
  assert.equal(positions.size, 64);
  const entries = [...positions.entries()];
  for (let i = 0; i < entries.length; i += 1) {
    for (let j = i + 1; j < entries.length; j += 1) {
      const [a, p] = entries[i];
      const [b, q] = entries[j];
      assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= 38, `#${a} and #${b} overlap`);
    }
  }
  for (const group of model.equatorialGroups) {
    const [a, b] = group.associated.map((id) => positions.get(id));
    assert.ok(Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - 42) < 1e-6);
  }
  for (const [left, right] of [[60, 22], [18, 54], [55, 48], [56, 47], [17, 53], [59, 21]]) {
    assert.ok(positions.get(left).x < positions.get(right).x);
  }
  for (const ids of [[30, 57, 58], [29, 51, 52], [63, 64]]) {
    for (const id of ids) {
      assert.ok(Math.abs(positions.get(id).x - 450) <= 22);
    }
  }
  assert.ok(positions.get(1).y < positions.get(30).y);
  assert.ok(positions.get(2).y > positions.get(29).y);
});
