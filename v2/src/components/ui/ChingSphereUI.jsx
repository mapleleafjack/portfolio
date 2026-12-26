// React overlay shown while the I Ching Sphere is in explore mode.
// The inspector and tooltip are the standalone chingsphere DOM adapters
// (they receive model + view model + dispatch and never compute semantics
// themselves), mounted into React-owned containers. Styles live in
// src/styles/chingSphere.css, scoped under `.ching-ui`.

import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { createInspector } from '../../../chingsphere/src/ui/inspector.js';
import { createTooltip } from '../../../chingsphere/src/ui/tooltip.js';
import {
  chingModel,
  chingStore,
  chingActions,
  selectChingViewModel,
  getChingValidation,
  chingController,
} from '../three/chingsphere/chingSphereStore';
import '../../styles/chingSphere.css';

function hintText(state, vm) {
  if (state.pickTarget) return 'Click a hexagram to choose the destination · Esc to cancel';
  if (state.pathPlaying) return 'Playing mutation path · drag to rotate · scroll to zoom';
  if (vm.selected) return 'Toggle lines in the inspector to transform · click another hexagram to select · Esc to clear';
  return 'Drag to rotate · Scroll to zoom · Hover to preview · Click a hexagram to select · Esc to exit';
}

export default function ChingSphereUI({ onClose }) {
  const state = useSyncExternalStore(chingStore.subscribe, chingStore.getState);
  const vm = useMemo(() => selectChingViewModel(state), [state]);
  const validation = useMemo(() => getChingValidation(), []);

  const inspectorRef = useRef(null);
  const tooltipRef = useRef(null);
  const inspectorApi = useRef(null);
  const tooltipApi = useRef(null);
  const pointer = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const initialised = useRef(false);

  // Mount the DOM adapters once, mirroring chingsphere/src/main.js.
  useEffect(() => {
    inspectorApi.current = createInspector({
      container: inspectorRef.current,
      model: chingModel,
      validation,
      dispatch: (action) => chingStore.dispatch(action),
      getState: () => chingStore.getState(),
      resetCamera: () => chingController.resetCamera?.(),
    });
    tooltipApi.current = createTooltip(tooltipRef.current);

    if (!initialised.current) {
      initialised.current = true;
      // On mobile the inspector starts collapsed so the sphere stays unobstructed.
      if (window.matchMedia('(max-width: 780px)').matches && !chingStore.getState().inspectorMinimized) {
        chingStore.dispatch(chingActions.toggleInspectorMinimized());
      }
    }

    return () => {
      inspectorApi.current = null;
      tooltipApi.current = null;
    };
  }, [validation]);

  // Push state → inspector + tooltip on every store change.
  useEffect(() => {
    inspectorApi.current?.render(vm, state);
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

  // Path playback timer (720 ms per step, same as the standalone app).
  useEffect(() => {
    if (!state.pathPlaying) return undefined;
    const timer = setInterval(() => {
      const current = chingStore.getState();
      const currentVm = selectChingViewModel(current);
      if (!currentVm.path) {
        chingStore.dispatch(chingActions.stopPath());
        return;
      }
      chingStore.dispatch(chingActions.advancePath(currentVm.path.steps.length));
    }, 720);
    return () => clearInterval(timer);
  }, [state.pathPlaying]);

  return (
    <div className="ching-ui">
      <button type="button" className="ching-ui__back" onClick={onClose}>
        ← Back to Galaxy
      </button>

      <div className="ching-ui__title">
        <h1>I Ching Sphere</h1>
        <p>64 hexagrams · six-dimensional hypercube projected into three dimensions</p>
      </div>

      <aside ref={inspectorRef} className="panel inspector" aria-label="Hexagram inspector" />
      <div ref={tooltipRef} className="tooltip" hidden />
      <footer className="ching-ui__hint">{hintText(state, vm)}</footer>
    </div>
  );
}
