import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import Nav from './components/ui/Nav';
import NotFound from './pages/NotFound';
import CursorTrail from './components/ui/CursorTrail';
import ColorShift from './components/ui/ColorShift';
import TorusInfoPanel from './components/ui/TorusInfoPanel';
import TorusControlsPanel from './components/ui/TorusControlsPanel';
import ChingSphereUI from './components/ui/ChingSphereUI';
import { chingStore, chingActions } from './components/three/chingsphere/chingSphereStore';
import { PRESETS as TORUS_PRESETS } from './components/three/torus/TorusKnotData';
import { TorusProvider, useTorus } from './context/TorusContext';
import { ThemeProvider } from './context/ThemeContext';

// Route pages and the Three.js scene load on demand so text routes don't wait
// for three.js and the scene modules.
const Home = lazy(() => import('./pages/Home'));
const Work = lazy(() => import('./pages/Work'));
const Project = lazy(() => import('./pages/Project'));
const Creative = lazy(() => import('./pages/Creative'));
const About = lazy(() => import('./pages/About'));
const Album = lazy(() => import('./pages/Album'));
const ThreeBackground = lazy(() => import('./components/ThreeBackground'));

function PageWrapper({ children }) {
  const location = useLocation();
  return <div key={location.pathname} className="page-enter">{children}</div>;
}

function AppContent() {
  const {
    torusFocused,
    torusParams,
    openTorus,
    closeTorus,
    updateTorusParams,
    applyPreset,
    resetTorusParams,
  } = useTorus();

  const navigate = useNavigate();
  const location = useLocation();
  const pathname = location.pathname.replace(/\/+$/, '') || '/';

  // ── Nav hover preview of a 3D galaxy object ──────
  const [previewTarget, setPreviewTarget] = useState(null);
  useEffect(() => {
    setPreviewTarget(null);
  }, [pathname]);

  // ── I Ching Sphere explore is addressable at /chingsphere ──
  const chingFocused = pathname === '/chingsphere';
  const openChingSphere = useCallback(() => navigate('/chingsphere'), [navigate]);
  const closeChingSphere = useCallback(() => navigate('/'), [navigate]);

  // ── Flying saucer cockpit is addressable at /flyingsaucer ──
  const saucerFocused = pathname === '/flyingsaucer';
  const enterSaucerCockpit = useCallback(() => navigate('/flyingsaucer'), [navigate]);
  const exitSaucerCockpit = useCallback(() => navigate('/'), [navigate]);

  // ── Home/logo click: return to galaxy view ──────
  const handleHomeClick = useCallback(() => {
    if (window.location.pathname !== '/') {
      navigate('/');
    }
  }, [navigate]);

  // ── ESC key to exit torus focus / ching sphere explore ──────
  useEffect(() => {
    if (!torusFocused && !chingFocused) return;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (torusFocused) {
        closeTorus();
        return;
      }
      // Ching sphere Esc order (matches the standalone app):
      // cancel pick → clear selection → unlock level → leave explore.
      const state = chingStore.getState();
      if (state.pickTarget) chingStore.dispatch(chingActions.cancelPickTarget());
      else if (state.selectedId != null) chingStore.dispatch(chingActions.clearSelection());
      else if (state.levelLock != null) chingStore.dispatch(chingActions.setLevelLock(null));
      else closeChingSphere();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [torusFocused, closeTorus, chingFocused, closeChingSphere]);

  // ── Engine state sync callback ──────────────────────
  const handleEngineStateChange = useCallback((engineState) => {
    // Sync engine-driven state changes back to React (e.g. marker-driven geometry).
    // activePreset is a React-only UI concern — never synced from the engine.
    if (engineState) {
      updateTorusParams({
        p: engineState.p,
        q: engineState.q,
      });
    }
  }, [updateTorusParams]);

  // ── Preset selection handler ────────────────────────
  const handlePresetSelect = useCallback((idx) => {
    const presets = TORUS_PRESETS;
    if (idx < 0 || idx >= presets.length) return;
    if (idx === torusParams.activePreset) {
      // Deselect — reset to defaults
      resetTorusParams();
    } else {
      applyPreset(idx, presets[idx].params);
    }
  }, [torusParams.activePreset, applyPreset, resetTorusParams]);

  // ── Param change from controls (sliders, toggles) ───
  const handleParamsChange = useCallback((partial) => {
    // Mark preset as deselected when user manually changes params
    if (partial.p !== undefined || partial.q !== undefined
        || partial.radius !== undefined || partial.tube !== undefined
        || partial.color !== undefined) {
      updateTorusParams({ ...partial, activePreset: -1 });
    } else {
      updateTorusParams(partial);
    }
  }, [updateTorusParams]);

  return (
    <>
      <ColorShift />
      <Suspense fallback={null}>
        <ThreeBackground
          torusParams={torusParams}
          torusFocused={torusFocused}
          onTorusClick={openTorus}
          onTorusParamsChange={handleEngineStateChange}
          chingFocused={chingFocused}
          onChingClick={openChingSphere}
          saucerFocused={saucerFocused}
          onSaucerEnter={enterSaucerCockpit}
          onSaucerExit={exitSaucerCockpit}
          previewTarget={previewTarget}
        />
      </Suspense>
      {/* Subtle vignette behind torus in explore mode */}
      <div style={{
        position: 'fixed', inset: 0, zIndex: 0,
        background: 'radial-gradient(ellipse at center, var(--vignette-from) 0%, var(--vignette-to) 70%)',
        opacity: (torusFocused || chingFocused) ? 1 : 0,
        transition: 'opacity 0.35s',
        pointerEvents: 'none',
      }} />

      <CursorTrail />
      <div style={{
        opacity: (torusFocused || chingFocused || saucerFocused) ? 0 : 1,
        transition: 'opacity 0.35s',
        pointerEvents: (torusFocused || chingFocused || saucerFocused) ? 'none' : 'auto',
      }}>
        <Nav onHomeClick={handleHomeClick} onPreview={setPreviewTarget} />
      </div>

      {/* ── Torus Explore Overlays ────────────────────── */}
      {torusFocused && (
        <>
          {/* Back button */}
          <button
            onClick={closeTorus}
            style={{
              position: 'fixed', top: 12, left: 16, zIndex: 125,
              fontSize: 11, color: 'var(--overlay-text)',
              background: 'var(--overlay-bg)',
              border: '1px solid var(--border)',
              padding: '5px 12px', borderRadius: 8, cursor: 'pointer',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              transition: 'all 0.2s',
              fontFamily: "'Oxanium', sans-serif",
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = 'var(--overlay-bg-hover)';
              e.currentTarget.style.color = 'var(--overlay-text-hover)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'var(--overlay-bg)';
              e.currentTarget.style.color = 'var(--overlay-text)';
            }}
          >
            ← Back to Galaxy
          </button>

          {/* Hint */}
          <div style={{
            position: 'fixed', top: 48, left: 16,
            fontSize: 9.5, color: 'var(--hint-text)', letterSpacing: '0.03em',
            background: 'var(--hint-bg)',
            backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)',
            padding: '3px 14px', borderRadius: 20,
            pointerEvents: 'none', zIndex: 5, fontFamily: "'Oxanium', sans-serif",
            whiteSpace: 'nowrap', textAlign: 'left',
          }}>
            Drag to rotate · Scroll to zoom · Drag the glowing marker to edit
          </div>

          {/* Info panel */}
          <TorusInfoPanel
            params={torusParams}
            activePreset={torusParams.activePreset ?? -1}
          />

          {/* Controls panel */}
          <TorusControlsPanel
            params={torusParams}
            activePreset={torusParams.activePreset ?? -1}
            onParamsChange={handleParamsChange}
            onPresetSelect={handlePresetSelect}
            onReset={resetTorusParams}
          />
        </>
      )}

      {/* ── I Ching Sphere Explore Overlay ────────────── */}
      {chingFocused && <ChingSphereUI onClose={closeChingSphere} />}

      <div style={{
        opacity: (torusFocused || chingFocused || saucerFocused) ? 0 : 1,
        transition: 'opacity 0.35s',
        pointerEvents: (torusFocused || chingFocused || saucerFocused) ? 'none' : 'auto',
      }}>
        <Suspense fallback={null}>
        <Routes>
        <Route path="/" element={<PageWrapper><Home /></PageWrapper>} />
        <Route path="/chingsphere" element={<PageWrapper><Home /></PageWrapper>} />
        <Route path="/torus" element={<PageWrapper><Home /></PageWrapper>} />
        <Route path="/flyingsaucer" element={<PageWrapper><Home /></PageWrapper>} />
        <Route path="/work" element={<main className="max-w-5xl mx-auto px-6 py-8 sm:py-12"><PageWrapper><Work /></PageWrapper></main>} />
        <Route path="/work/:slug" element={<main className="max-w-5xl mx-auto px-6 py-8 sm:py-12"><PageWrapper><Project /></PageWrapper></main>} />
        <Route path="/about" element={<main className="max-w-5xl mx-auto px-6 py-8 sm:py-12"><PageWrapper><About /></PageWrapper></main>} />
        <Route path="/creative" element={<main className="max-w-5xl mx-auto px-6 py-8 sm:py-12"><PageWrapper><Creative /></PageWrapper></main>} />
        <Route path="/creative/:slug" element={<main className="max-w-5xl mx-auto px-6 py-8 sm:py-12"><PageWrapper><Album /></PageWrapper></main>} />
        <Route path="*" element={<main className="max-w-5xl mx-auto px-6 py-8 sm:py-12"><PageWrapper><NotFound /></PageWrapper></main>} />
      </Routes>
      </Suspense>
      </div>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <TorusProvider>
          <AppContent />
        </TorusProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
