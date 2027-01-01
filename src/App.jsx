import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import Nav from './components/ui/Nav';
import NotFound from './pages/NotFound';
import CursorTrail from './components/ui/CursorTrail';
import ColorShift from './components/ui/ColorShift';
import TorusInfoPanel from './components/ui/TorusInfoPanel';
import TorusControlsPanel from './components/ui/TorusControlsPanel';
import ChingSphereUI from './components/ui/ChingSphereUI';
import AchievementsUI from './components/ui/AchievementsUI';
import RealityPixelUI from './components/ui/RealityPixelUI';
import { chingStore, chingActions } from './components/three/chingsphere/chingSphereStore';
import { ACHIEVEMENTS, ACHIEVEMENT_COMPANIES } from './data/achievements';
import { TorusProvider, useTorus } from './context/TorusContext';
import { ThemeProvider } from './context/ThemeContext';
import { isTextRoute, isWebGLAvailable } from './utils/webgl';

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

// Where Esc lands on a deep link with no in-app history to go back to:
// project and album pages step to their list, everything else to the galaxy.
function escapeFallback(pathname) {
  const parent = pathname.replace(/\/[^/]+\/?$/, '') || '/';
  if (parent === '/work' || parent === '/creative') return parent;
  return pathname === '/' ? null : '/';
}

function AppContent() {
  const {
    torusFocused,
    torusParams,
    openTorus,
    closeTorus,
    updateTorusParams,
    togglePreset,
    resetTorusParams,
    syncEngineParams,
  } = useTorus();

  const navigate = useNavigate();
  const location = useLocation();
  const pathname = location.pathname.replace(/\/+$/, '') || '/';
  const webglAvailable = isWebGLAvailable();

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

  // ── Reality Pixel explore is addressable at /realitypixel ──
  const realityPixelFocused = pathname === '/realitypixel';
  const openRealityPixel = useCallback(() => navigate('/realitypixel'), [navigate]);
  const closeRealityPixel = useCallback(() => navigate('/'), [navigate]);

  // ── Achievements mode is addressable at /achievements ──
  const achievementsFocused = pathname === '/achievements';
  const [achievementTheme, setAchievementTheme] = useState(null);
  const [achievementCompany, setAchievementCompany] = useState(null);
  const [achievementSelected, setAchievementSelected] = useState(null);
  const [achievementView, setAchievementView] = useState('graph');

  useEffect(() => {
    if (!achievementsFocused) {
      setAchievementTheme(null);
      setAchievementCompany(null);
      setAchievementSelected(null);
      setAchievementView('graph');
    }
  }, [achievementsFocused]);

  const openAchievements = useCallback(() => navigate('/achievements'), [navigate]);
  const closeAchievements = useCallback(() => navigate('/'), [navigate]);
  const handleAchievementThemeSelect = useCallback((themeId) => {
    setAchievementTheme(themeId);
    setAchievementCompany(null);
    setAchievementSelected(null);
  }, []);
  const handleAchievementCompanySelect = useCallback((companyId) => {
    setAchievementTheme(null);
    setAchievementSelected(null);
    setAchievementCompany((current) => (current === companyId ? null : companyId));
  }, []);
  const handleAchievementSelect = useCallback((achievementId) => {
    setAchievementSelected(achievementId);
    setAchievementCompany((current) => {
      if (!current) return current;
      const achievement = ACHIEVEMENTS.find((item) => item.id === achievementId);
      const company = ACHIEVEMENT_COMPANIES.find((item) => item.id === current);
      if (company && achievement && achievement.company !== company.name) return null;
      return current;
    });
  }, []);
  const handleAchievementBack = useCallback(() => {
    if (achievementSelected) {
      setAchievementSelected(null);
      return;
    }
    if (achievementCompany) {
      setAchievementCompany(null);
      return;
    }
    if (achievementTheme) setAchievementTheme(null);
  }, [achievementSelected, achievementCompany, achievementTheme]);
  const handleAchievementBackToThemes = useCallback(() => {
    setAchievementTheme(null);
    setAchievementCompany(null);
    setAchievementSelected(null);
  }, []);
  const handleAchievementClearSelection = useCallback(() => {
    setAchievementSelected(null);
  }, []);

  // ── Home/logo click: return to galaxy view ──────
  const handleHomeClick = useCallback(() => {
    // Without WebGL the home route is the static fallback, so reload into it.
    if (!webglAvailable) {
      window.location.assign('/');
      return;
    }
    if (window.location.pathname !== '/') {
      navigate('/');
    }
  }, [navigate, webglAvailable]);

  // 3D-only routes have no React UI without WebGL — send them to the fallback.
  useEffect(() => {
    if (!webglAvailable && !isTextRoute(pathname)) {
      window.location.assign('/');
    }
  }, [webglAvailable, pathname]);

  // ── ESC steps back in the navigation (explore overlays unwind first) ──────
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.repeat) return;
      // React Router tracks the history index in history.state: idx > 0 means
      // there is an in-app entry to go back to, otherwise use a fallback.
      const navigateBack = (fallback) => {
        if (window.history.state?.idx > 0) navigate(-1);
        else if (fallback) navigate(fallback, { replace: true });
      };
      if (torusFocused) {
        navigateBack('/');
        return;
      }
      if (chingFocused) {
        // Ching sphere Esc order:
        // cancel pick → clear selection → unlock level → leave explore.
        const state = chingStore.getState();
        if (state.pickTarget) chingStore.dispatch(chingActions.cancelPickTarget());
        else if (state.selectedId != null) chingStore.dispatch(chingActions.clearSelection());
        else if (state.levelLock != null) chingStore.dispatch(chingActions.setLevelLock(null));
        else navigateBack('/');
        return;
      }
      if (realityPixelFocused) {
        navigateBack('/');
        return;
      }
      if (achievementsFocused) {
        // Achievements Esc order: detail card → company → theme → back.
        if (achievementSelected) setAchievementSelected(null);
        else if (achievementCompany) setAchievementCompany(null);
        else if (achievementTheme) setAchievementTheme(null);
        else navigateBack('/');
        return;
      }
      if (saucerFocused) return; // the cockpit handles its own Escape
      navigateBack(escapeFallback(pathname));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate, pathname, torusFocused, chingFocused, achievementsFocused, realityPixelFocused, saucerFocused, achievementSelected, achievementCompany, achievementTheme]);

  // ── Engine state sync callback ──────────────────────
  const handleEngineStateChange = useCallback((engineState) => {
    // Sync engine-driven state changes back to the store (e.g. marker-driven
    // geometry). activePreset is a UI concern — never synced from the engine.
    if (engineState) syncEngineParams({ p: engineState.p, q: engineState.q });
  }, [syncEngineParams]);

  // ── Preset selection handler ────────────────────────
  const handlePresetSelect = useCallback((idx) => {
    togglePreset(idx);
  }, [togglePreset]);

  return (
    <>
      <ColorShift />
      {webglAvailable && (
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
            achievementsFocused={achievementsFocused}
            onAchievementsClick={openAchievements}
            achievementTheme={achievementTheme}
            achievementCompany={achievementCompany}
            achievementSelected={achievementSelected}
            achievementView={achievementView}
            onAchievementThemeSelect={handleAchievementThemeSelect}
            onAchievementCompanySelect={handleAchievementCompanySelect}
            onAchievementSelect={handleAchievementSelect}
            onAchievementBack={handleAchievementBack}
            realityPixelFocused={realityPixelFocused}
            onRealityPixelClick={openRealityPixel}
            previewTarget={previewTarget}
          />
        </Suspense>
      )}
      {/* Subtle vignette behind torus in explore mode */}
      <div style={{
        position: 'fixed', inset: 0, zIndex: 0,
        background: 'radial-gradient(ellipse at center, var(--vignette-from) 0%, var(--vignette-to) 70%)',
        opacity: (torusFocused || chingFocused || achievementsFocused || realityPixelFocused) ? 1 : 0,
        transition: 'opacity 0.35s',
        pointerEvents: 'none',
      }} />

      <CursorTrail />
      <div style={{
        opacity: (torusFocused || chingFocused || saucerFocused || achievementsFocused || realityPixelFocused) ? 0 : 1,
        transition: 'opacity 0.35s',
        pointerEvents: (torusFocused || chingFocused || saucerFocused || achievementsFocused || realityPixelFocused) ? 'none' : 'auto',
      }}>
        <Nav onHomeClick={handleHomeClick} onPreview={setPreviewTarget} webglAvailable={webglAvailable} />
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
            onParamsChange={updateTorusParams}
            onPresetSelect={handlePresetSelect}
            onReset={resetTorusParams}
          />
        </>
      )}

      {/* ── I Ching Sphere Explore Overlay ────────────── */}
      {chingFocused && <ChingSphereUI onClose={closeChingSphere} />}

      {/* ── Reality Pixel Explore Overlay ─────────────── */}
      {realityPixelFocused && <RealityPixelUI onClose={closeRealityPixel} />}

      {/* ── Achievements Overlay ──────────────────────── */}
      {achievementsFocused && (
        <AchievementsUI
          themeId={achievementTheme}
          companyId={achievementCompany}
          selectedId={achievementSelected}
          view={achievementView}
          onViewChange={setAchievementView}
          onBackToGalaxy={closeAchievements}
          onBackToThemes={handleAchievementBackToThemes}
          onAchievementSelect={handleAchievementSelect}
          onClearSelection={handleAchievementClearSelection}
        />
      )}

      <div style={{
        opacity: (torusFocused || chingFocused || saucerFocused || achievementsFocused || realityPixelFocused) ? 0 : 1,
        transition: 'opacity 0.35s',
        pointerEvents: (torusFocused || chingFocused || saucerFocused || achievementsFocused || realityPixelFocused) ? 'none' : 'auto',
      }}>
        <Suspense fallback={null}>
        <Routes>
        <Route path="/" element={<PageWrapper><Home /></PageWrapper>} />
        <Route path="/chingsphere" element={<PageWrapper><Home /></PageWrapper>} />
        <Route path="/torus" element={<PageWrapper><Home /></PageWrapper>} />
        <Route path="/flyingsaucer" element={<PageWrapper><Home /></PageWrapper>} />
        <Route path="/achievements" element={<PageWrapper><Home /></PageWrapper>} />
        <Route path="/realitypixel" element={<PageWrapper><Home /></PageWrapper>} />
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
