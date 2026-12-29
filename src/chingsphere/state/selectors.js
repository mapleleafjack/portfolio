// Pure derived view state. React port: wrap in `useMemo(() => selectViewModel(model, state), [model, state])`.

import { lineIndicesFromMask } from '../model/hexagrams.js';

export function selectViewModel(model, state) {
  const selected = state.selectedId == null ? null : model.byId.get(state.selectedId) ?? null;
  const hovered = state.hoveredId == null ? null : model.byId.get(state.hoveredId) ?? null;
  const levelFocus = state.levelHover ?? state.levelLock;

  let target = null;
  let paths = [];
  let path = null;
  let pathOrderIndex = 0;
  let pathStep = 0;
  let pathNode = null;
  let changedLines = [];
  let subcube = null;

  if (selected && state.lineMask !== 0) {
    target = model.byKey.get(selected.key ^ state.lineMask) ?? null;
    if (target) {
      changedLines = model.changedLines(selected.id, target.id);
      paths = model.pathsBetween(selected.id, target.id);
      if (changedLines.length > 1) subcube = model.subcubeBetween(selected.id, target.id);
      if (paths.length > 0) {
        pathOrderIndex = ((state.pathIndex % paths.length) + paths.length) % paths.length;
        path = paths[pathOrderIndex];
        pathStep = Math.max(0, Math.min(state.pathStep, path.steps.length));
        pathNode = path.hexagramIds[pathStep] == null ? null : model.byId.get(path.hexagramIds[pathStep]) ?? null;
      }
    }
  }

  const relationIds = selected
    ? {
        complement: selected.complementId,
        reversed: selected.reversedId,
        nuclear: selected.nuclearId,
      }
    : null;

  const neighbourIds = selected ? selected.mutationNeighbours.map((n) => n.id) : [];

  return {
    selected,
    hovered,
    levelFocus,
    target,
    changedLines,
    changedLineIndices: lineIndicesFromMask(state.lineMask),
    // A transformation is active as soon as at least one line is toggled.
    transforming: Boolean(target),
    multi: changedLines.length > 1,
    subcube,
    paths,
    path,
    pathOrderIndex,
    pathStep,
    pathNode,
    relationIds,
    neighbourIds,
    showNeighbours: state.showNeighbours !== false,
  };
}

/** Which node ids belong to each highlight role for the current view model. */
export function selectRoles(vm) {
  const roles = new Map();
  const ensure = (id) => {
    if (!roles.has(id)) roles.set(id, {});
    return roles.get(id);
  };
  if (vm.selected) ensure(vm.selected.id).selected = true;
  if (vm.transforming) {
    // An active transformation focuses on the mutation path(s); single-line
    // neighbours and relation partners step aside to avoid clutter.
    for (const id of vm.subcube?.intermediateIds ?? []) ensure(id).intermediate = true;
  } else {
    if (vm.showNeighbours !== false) {
      for (const id of vm.neighbourIds) ensure(id).neighbour = true;
    }
    if (vm.relationIds) {
      ensure(vm.relationIds.complement).complement = true;
      ensure(vm.relationIds.reversed).reversed = true;
      ensure(vm.relationIds.nuclear).nuclear = true;
    }
  }
  if (vm.target) ensure(vm.target.id).target = true;
  if (vm.path) {
    for (const id of vm.path.hexagramIds) ensure(id).path = true;
  }
  return roles;
}
