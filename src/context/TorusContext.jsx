import { createContext, useCallback, useContext, useSyncExternalStore } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  torusStore,
  torusInitialState,
  torusActions,
} from '../components/three/torus/torusStore';

// React bridge over the external torus store (`src/torus/state/`): the store
// owns the state, this context exposes it via useSyncExternalStore and adds
// the React Router navigation glue.
const TorusContext = createContext(null);

export function TorusProvider({ children }) {
  const torusParams = useSyncExternalStore(torusStore.subscribe, torusStore.getState);
  const navigate = useNavigate();
  const location = useLocation();
  const pathname = location.pathname.replace(/\/+$/, '') || '/';

  // ── Torus explore is addressable at /torus ──
  const torusFocused = pathname === '/torus';
  const openTorus = useCallback(() => navigate('/torus'), [navigate]);
  const closeTorus = useCallback(() => navigate('/'), [navigate]);

  const updateTorusParams = useCallback((partial) => {
    torusStore.dispatch(torusActions.setParams(partial));
  }, []);

  const togglePreset = useCallback((index) => {
    torusStore.dispatch(torusActions.togglePreset(index, torusInitialState));
  }, []);

  const resetTorusParams = useCallback(() => {
    torusStore.dispatch(torusActions.reset(torusInitialState));
  }, []);

  const syncEngineParams = useCallback((params) => {
    torusStore.dispatch(torusActions.syncEngineParams(params));
  }, []);

  return (
    <TorusContext.Provider value={{
      torusFocused,
      torusParams,
      openTorus,
      closeTorus,
      updateTorusParams,
      togglePreset,
      resetTorusParams,
      syncEngineParams,
    }}>
      {children}
    </TorusContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTorus() {
  const ctx = useContext(TorusContext);
  if (!ctx) throw new Error('useTorus must be used within TorusProvider');
  return ctx;
}
