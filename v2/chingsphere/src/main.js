// Composition root: builds the model, store, Three.js view and DOM UI, then
// connects one-way data flow: action → reducer → selector → view/UI.

import { createSphereModel } from './model/sphere.js';
import { validateSphere } from './model/validation.js';
import { createStore } from './state/store.js';
import { appReducer, createInitialState, actions } from './state/appState.js';
import { selectViewModel } from './state/selectors.js';
import { createSphereView } from './view/scene.js';
import { createFlatView } from './view/flat.js';
import { createInspector } from './ui/inspector.js';
import { createControls } from './ui/controls.js';
import { createTooltip } from './ui/tooltip.js';

const model = createSphereModel();
const validation = validateSphere(model);
const store = createStore(appReducer, createInitialState());
if (window.matchMedia('(max-width: 780px)').matches) {
  store.dispatch(actions.toggleInspectorMinimized());
  store.dispatch(actions.toggleControlsMinimized());
}

const app = document.getElementById('app');
const canvas = document.getElementById('sphere-canvas');
const flatContainer = document.getElementById('flat-view');
const viewButtons = document.querySelectorAll('[data-view]');
const hint = document.getElementById('hint');
const tooltip = createTooltip(document.getElementById('tooltip'));

let pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

function handleClick(id) {
  const state = store.getState();
  if (state.pickTarget) {
    if (id == null) {
      store.dispatch(actions.cancelPickTarget());
      return;
    }
    const selected = model.byId.get(state.selectedId);
    const clicked = model.byId.get(id);
    store.dispatch(actions.pickTarget(selected && clicked ? selected.key ^ clicked.key : 0));
    return;
  }
  if (id == null) store.dispatch(actions.clearSelection());
  else store.dispatch(actions.select(id));
}

const view = createSphereView({
  canvas,
  container: app,
  model,
  callbacks: {
    onHover: (id) => store.dispatch(actions.hover(id)),
    onClick: handleClick,
  },
});

const flatView = createFlatView({
  container: flatContainer,
  model,
  callbacks: {
    onHover: (id) => store.dispatch(actions.hover(id)),
    onClick: handleClick,
  },
});

for (const button of viewButtons) {
  button.addEventListener('click', () => store.dispatch(actions.setViewMode(button.dataset.view)));
}

const inspector = createInspector({
  container: document.getElementById('inspector'),
  model,
  dispatch: (action) => store.dispatch(action),
  getState: () => store.getState(),
});

const controls = createControls({
  container: document.getElementById('controls'),
  dispatch: (action) => store.dispatch(action),
  resetCamera: () => view.resetCamera(),
});

for (const surface of [canvas, flatContainer]) {
  surface.addEventListener('pointermove', (event) => {
    pointer = { x: event.clientX, y: event.clientY };
    tooltip.move(event.clientX, event.clientY);
  });
  surface.addEventListener('pointerleave', () => tooltip.hide());
}

let playTimer = null;
function syncPlayback(vm, state) {
  if (state.pathPlaying && vm.path) {
    if (!playTimer) {
      playTimer = setInterval(() => {
        const current = store.getState();
        const currentVm = selectViewModel(model, current);
        if (!currentVm.path) {
          store.dispatch(actions.stopPath());
          return;
        }
        store.dispatch(actions.advancePath(currentVm.path.steps.length));
      }, 720);
    }
  } else if (playTimer) {
    clearInterval(playTimer);
    playTimer = null;
  }
}

function hintText(state, vm) {
  if (state.pickTarget) return 'Click a hexagram to choose the destination · Esc to cancel';
  if (state.pathPlaying) return state.viewMode === '2d' ? 'Playing mutation path' : 'Playing mutation path · drag to rotate · scroll to zoom';
  if (vm.selected && vm.transforming) {
    const what = vm.multi ? 'Potential paths shown' : 'Mutation path shown';
    return state.viewMode === '2d'
      ? `${what} · toggle lines in the inspector · Esc to clear`
      : `${what} · drag to rotate · scroll to zoom · Esc to clear`;
  }
  if (vm.selected) return 'Toggle lines in the inspector to transform · click another hexagram to select · Esc to clear';
  if (state.viewMode === '2d') return 'Hover to preview · Click a hexagram to select · Scroll to explore';
  return 'Drag to rotate · Scroll to zoom · Hover to preview · Click a hexagram to select';
}

function render() {
  const state = store.getState();
  const vm = selectViewModel(model, state);

  view.update(vm, state);
  flatView.update(vm, state);
  inspector.render(vm, state);
  controls.render(vm, state);
  syncPlayback(vm, state);

  if (vm.hovered) tooltip.show(vm.hovered, pointer.x, pointer.y);
  else tooltip.hide();

  canvas.style.cursor = state.pickTarget ? 'crosshair' : vm.hovered ? 'pointer' : 'grab';
  canvas.style.display = state.viewMode === '3d' ? 'block' : 'none';
  flatContainer.hidden = state.viewMode !== '2d';
  app.classList.toggle('view-mode-2d', state.viewMode === '2d');
  flatContainer.classList.toggle('is-picking', state.pickTarget);
  for (const button of viewButtons) button.setAttribute('aria-pressed', String(button.dataset.view === state.viewMode));
  hint.textContent = hintText(state, vm);
}

window.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const state = store.getState();
  if (state.pickTarget) store.dispatch(actions.cancelPickTarget());
  else if (state.selectedId != null) store.dispatch(actions.clearSelection());
  else if (state.levelLock != null) store.dispatch(actions.setLevelLock(null));
});

store.subscribe(render);
render();

// Handy for browser-console checks during development.
window.__ichingSphere = { model, store, validation, view, selectViewModel };
