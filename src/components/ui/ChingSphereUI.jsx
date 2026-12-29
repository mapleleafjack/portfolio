// React overlay shown while the I Ching Sphere is in explore mode.
// The inspector, tooltip and flat 2D diagram are the chingsphere core's
// DOM adapters (they receive model + view model + dispatch and never compute
// semantics themselves), mounted into React-owned containers. Styles live in
// src/styles/chingSphere.css, scoped under `.ching-ui`.

import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { createInspector } from '../../chingsphere/ui/inspector.js';
import { createControls } from '../../chingsphere/ui/controls.js';
import { createTooltip } from '../../chingsphere/ui/tooltip.js';
import { createFlatView } from '../../chingsphere/view/flat.js';
import {
  chingModel,
  chingStore,
  chingActions,
  selectChingViewModel,
  getChingValidation,
  chingController,
  handleChingClick,
} from '../three/chingsphere/chingSphereStore';
import '../../styles/chingSphere.css';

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
  return 'Drag to rotate · Scroll to zoom · Hover to preview · Click a hexagram to select · Esc to exit';
}

export default function ChingSphereUI({ onClose }) {
  const state = useSyncExternalStore(chingStore.subscribe, chingStore.getState);
  const vm = useMemo(() => selectChingViewModel(state), [state]);
  const validation = useMemo(() => getChingValidation(), []);

  const inspectorRef = useRef(null);
  const controlsRef = useRef(null);
  const tooltipRef = useRef(null);
  const flatRef = useRef(null);
  const inspectorApi = useRef(null);
  const controlsApi = useRef(null);
  const tooltipApi = useRef(null);
  const flatApi = useRef(null);
  const pointer = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const initialised = useRef(false);

  // Mount the DOM adapters once.
  useEffect(() => {
    const flatEl = flatRef.current;
    inspectorApi.current = createInspector({
      container: inspectorRef.current,
      model: chingModel,
      validation,
      dispatch: (action) => chingStore.dispatch(action),
      getState: () => chingStore.getState(),
      resetCamera: () => chingController.resetCamera?.(),
    });
    controlsApi.current = createControls({
      container: controlsRef.current,
      model: chingModel,
      dispatch: (action) => chingStore.dispatch(action),
      resetCamera: () => chingController.resetCamera?.(),
    });
    tooltipApi.current = createTooltip(tooltipRef.current);

    if (!initialised.current) {
      initialised.current = true;
      // On mobile the inspector and controls start collapsed so the visualization stays unobstructed.
      if (window.matchMedia('(max-width: 780px), (max-height: 500px)').matches) {
        const current = chingStore.getState();
        if (!current.inspectorMinimized) chingStore.dispatch(chingActions.toggleInspectorMinimized());
        if (!current.controlsMinimized) chingStore.dispatch(chingActions.toggleControlsMinimized());
      }
    }

    return () => {
      inspectorApi.current = null;
      controlsApi.current = null;
      tooltipApi.current = null;
      flatApi.current?.dispose();
      flatApi.current = null;
      // StrictMode re-runs this effect in dev — drop the SVG the adapter appended
      // so the diagram is never mounted twice.
      flatEl?.replaceChildren();
    };
  }, [validation]);

  // Push state → inspector + flat diagram + tooltip on every store change.
  useEffect(() => {
    inspectorApi.current?.render(vm, state);
    controlsApi.current?.render(vm, state);
    if (state.viewMode === '2d') {
      // Built lazily so the 3D explore open doesn't pay for the 64-node SVG,
      // and only once for the lifetime of the overlay.
      if (!flatApi.current && flatRef.current) {
        flatApi.current = createFlatView({
          container: flatRef.current,
          model: chingModel,
          callbacks: {
            onHover: (id) => chingStore.dispatch(chingActions.hover(id)),
            onClick: handleChingClick,
          },
        });
      }
      flatApi.current?.update(vm, state);
    }
    flatRef.current?.classList.toggle('is-picking', Boolean(state.pickTarget));
    if (vm.hovered) tooltipApi.current?.show(vm.hovered, pointer.current.x, pointer.current.y);
    else tooltipApi.current?.hide();
  }, [vm, state]);

  useEffect(() => {
    const onMove = (e) => {
      pointer.current = { x: e.clientX, y: e.clientY };
      tooltipApi.current?.move(e.clientX, e.clientY);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  // Path playback timer (720 ms per step).
  useEffect(() => {
    if (!state.pathPlaying) return undefined;
    const timer = setInterval(() => {
      const current = chingStore.getState();
      const currentVm = selectChingViewModel(current);
      if (!currentVm.path) {
        chingStore.dispatch(chingActions.stopPath());
        return;
      }
      chingStore.dispatch(chingActions.advancePath(currentVm.path.steps.length, currentVm.paths.length));
    }, 720);
    return () => clearInterval(timer);
  }, [state.pathPlaying]);

  return (
    <div className={`ching-ui${vm.selected ? ' ching-ui--selected' : ''}`}>
      <button type="button" className="ching-ui__back" onClick={onClose}>
        ← Back to Galaxy
      </button>

      <div className="ching-ui__title">
        <h1>I Ching Sphere</h1>
        <p>64 hexagrams · six-dimensional hypercube projected into three dimensions</p>
      </div>

      {/* 3D sphere ↔ flat diagram switch */}
      <div className="view-switch" role="group" aria-label="Visualization view">
        <button
          type="button"
          data-view="3d"
          aria-pressed={state.viewMode === '3d'}
          onClick={() => chingStore.dispatch(chingActions.setViewMode('3d'))}
        >
          3D
        </button>
        <button
          type="button"
          data-view="2d"
          aria-pressed={state.viewMode === '2d'}
          onClick={() => chingStore.dispatch(chingActions.setViewMode('2d'))}
        >
          2D
        </button>
      </div>

      <div ref={flatRef} className="flat-view" hidden={state.viewMode !== '2d'} />

      <aside ref={controlsRef} className="panel controls" aria-label="View controls" />
      <aside ref={inspectorRef} className="panel inspector" aria-label="Hexagram inspector" />
      <div ref={tooltipRef} className="tooltip" hidden />
      <footer className="ching-ui__hint">{hintText(state, vm)}</footer>
    </div>
  );
}
