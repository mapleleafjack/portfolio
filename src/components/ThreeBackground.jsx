import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { getAccentColor, paramsChanged, cycleGalaxyColor, onThemeChange } from './three/shared';
import CubeField from './three/scene/CubeField';
import LogoTrio from './three/scene/LogoTrio';
import TorusKnot from './three/torus/TorusKnot';
import ChingSphere, { EXPLORE_SCALE } from './three/chingsphere/ChingSphere';
import {
  chingModel,
  chingStore,
  chingActions,
  selectChingViewModel,
  getChingValidation,
  handleChingClick,
  chingController,
} from './three/chingsphere/chingSphereStore';
import SceneCamera from './three/scene/SceneCamera';
import GalaxyManager from './three/scene/GalaxyEffect';
import FlyingSaucer from './three/scene/FlyingSaucer';
import AchievementGraph, {
  themeLabelKey,
  achievementLabelKey,
  conceptLabelKey,
  GRAPH_RADIUS as ACHIEVEMENT_GRAPH_RADIUS,
} from './three/scene/AchievementGraph';
import { ACHIEVEMENT_COMPANIES, ACHIEVEMENT_GROUPS, ACHIEVEMENTS, ACHIEVEMENT_SKILLS } from '../data/achievements';
import CockpitController from './three/scene/CockpitController';
import ZoomTransition from './three/interaction/ZoomTransition';
import HoverManager from './three/interaction/HoverManager';
import LabelManager from './three/interaction/LabelManager';
import CompanyBadgeLayer from './three/interaction/CompanyBadgeLayer';
import ThemeToggle from './three/scene/ThemeToggle';
import BlackHole from './three/scene/BlackHole';
import RealityPixel, {
  EXPLORE_CAMERA_DIR as REALITY_PIXEL_CAMERA_DIR,
  EXPLORE_RADIUS as REALITY_PIXEL_RADIUS,
} from './three/realitypixel/RealityPixel';
import RealityPixelField from './three/realitypixel/RealityPixelField';
import { useTheme } from '../context/ThemeContext';
import useThreeScene from '../hooks/useThreeScene';
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion';
import { WORLD_RADIUS } from '../chingsphere/view/theme.js';

// Canonical explore-camera directions — open on a 3/4 view.
const CHING_CAMERA_DIR = new THREE.Vector3(10.4, 6.8, 14.6).normalize();
const ACHIEVEMENT_CAMERA_DIR = new THREE.Vector3(3.4, 2.7, 8.2).normalize();
// Keep the flat graph within a comfortable tilt (camera never goes edge-on).
const ACHIEVEMENT_POLAR_MIN = 0.2;
const ACHIEVEMENT_POLAR_MAX = Math.PI - 0.2;

// The explore sphere renders at EXPLORE_SCALE × the model sphere radius.
const CHING_EXPLORE_RADIUS = WORLD_RADIUS * EXPLORE_SCALE;

// Explore-stage framing: centred in the viewport and filling 80% of its
// smaller dimension.
function measureChingStage() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  return { vw, vh, cx: vw / 2, cy: vh / 2, radius: Math.min(vw, vh) * 0.4 };
}

// Camera distance at which a sphere of the given radius projects to the
// stage's radius for the given vertical field of view.
function fitDistance(exploreRadius, stage, fov) {
  const tanHalfFov = Math.tan((fov * Math.PI) / 360);
  const tanAlpha = (stage.radius / (stage.vh / 2)) * tanHalfFov;
  return exploreRadius / Math.sin(Math.atan(tanAlpha));
}

function chingFitDistance(stage, fov) {
  return fitDistance(CHING_EXPLORE_RADIUS, stage, fov);
}

function achievementFitDistance(stage, fov) {
  return fitDistance(ACHIEVEMENT_GRAPH_RADIUS, stage, fov);
}

function realityPixelFitDistance(stage, fov) {
  return fitDistance(REALITY_PIXEL_RADIUS, stage, fov);
}

// Orbit-control limits for the Reality Pixel explore view (camera stands close
// to the unit-scale pendant so the gold shader lighting matches the piece).
const REALITY_PIXEL_MIN_DISTANCE = 1.5;
const REALITY_PIXEL_MAX_DISTANCE = 7;

/**
 * ThreeBackground — thin orchestrator for the full-screen 3D scene.
 *
 * Responsibilities:
 *  - Create scene, camera, renderer, and sceneGroup
 *  - Wire together all managers (CubeField, LogoTrio, TorusKnot,
 *    ChingSphere, SceneCamera, GalaxyManager, FlyingSaucer,
 *    CockpitController, ZoomTransition, HoverManager)
 *  - Run the animation loop, calling each manager's update()
 *  - Handle click → zoom-in / saucer entry / marker drag
 *  - Detect torus param changes and trigger rebuild
 *  - Handle window resize
 *  - Clean up all resources on unmount
 */
export default function ThreeBackground({
  torusParams = null,
  torusFocused = false,
  onTorusClick = null,
  onTorusParamsChange = null,
  chingFocused = false,
  onChingClick = null,
  saucerFocused = false,
  onSaucerEnter = null,
  onSaucerExit = null,
  achievementsFocused = false,
  onAchievementsClick = null,
  achievementTheme = null,
  achievementCompany = null,
  achievementSelected = null,
  achievementView = 'graph',
  onAchievementThemeSelect = null,
  onAchievementCompanySelect = null,
  onAchievementSelect = null,
  onAchievementBack = null,
  realityPixelFocused = false,
  onRealityPixelClick = null,
  previewTarget = null,
}) {
  const containerRef = useRef(null);
  const resourcesRef = useThreeScene(containerRef);
  const { toggleTheme } = useTheme();

  // Reduced motion: no camera drift, no auto-rotation and a frozen ambient
  // preview scene. User-driven interaction (explore / cockpit) still runs.
  const prefersReducedMotion = usePrefersReducedMotion();
  const reducedMotionRef = useRef(prefersReducedMotion);
  reducedMotionRef.current = prefersReducedMotion;

  const toggleThemeRef = useRef(toggleTheme);
  toggleThemeRef.current = toggleTheme;

  // ── Stable refs (avoid re-running the Three.js effect) ──
  const onTorusClickRef = useRef(onTorusClick);
  const torusParamsRef = useRef(torusParams);
  const torusFocusedRef = useRef(torusFocused);
  const onTorusParamsChangeRef = useRef(onTorusParamsChange);
  const chingFocusedRef = useRef(chingFocused);
  const onChingClickRef = useRef(onChingClick);
  const saucerFocusedRef = useRef(saucerFocused);
  const onSaucerEnterRef = useRef(onSaucerEnter);
  const onSaucerExitRef = useRef(onSaucerExit);
  const achievementsFocusedRef = useRef(achievementsFocused);
  const onAchievementsClickRef = useRef(onAchievementsClick);
  const achievementThemeRef = useRef(achievementTheme);
  const achievementCompanyRef = useRef(achievementCompany);
  const achievementSelectedRef = useRef(achievementSelected);
  const onAchievementThemeSelectRef = useRef(onAchievementThemeSelect);
  const onAchievementCompanySelectRef = useRef(onAchievementCompanySelect);
  const onAchievementSelectRef = useRef(onAchievementSelect);
  const onAchievementBackRef = useRef(onAchievementBack);
  const achievementViewRef = useRef(achievementView);
  const realityPixelFocusedRef = useRef(realityPixelFocused);
  const onRealityPixelClickRef = useRef(onRealityPixelClick);
  const previewTargetRef = useRef(previewTarget);

  if (onTorusClickRef.current !== onTorusClick) onTorusClickRef.current = onTorusClick;
  if (onChingClickRef.current !== onChingClick) onChingClickRef.current = onChingClick;
  torusParamsRef.current = torusParams;
  torusFocusedRef.current = torusFocused;
  onTorusParamsChangeRef.current = onTorusParamsChange;
  chingFocusedRef.current = chingFocused;
  saucerFocusedRef.current = saucerFocused;
  onSaucerEnterRef.current = onSaucerEnter;
  onSaucerExitRef.current = onSaucerExit;
  achievementsFocusedRef.current = achievementsFocused;
  onAchievementsClickRef.current = onAchievementsClick;
  achievementThemeRef.current = achievementTheme;
  achievementCompanyRef.current = achievementCompany;
  achievementSelectedRef.current = achievementSelected;
  onAchievementThemeSelectRef.current = onAchievementThemeSelect;
  onAchievementCompanySelectRef.current = onAchievementCompanySelect;
  onAchievementSelectRef.current = onAchievementSelect;
  onAchievementBackRef.current = onAchievementBack;
  achievementViewRef.current = achievementView;
  realityPixelFocusedRef.current = realityPixelFocused;
  onRealityPixelClickRef.current = onRealityPixelClick;
  previewTargetRef.current = previewTarget;

  useEffect(() => {
    const container = containerRef.current;
    const resources = resourcesRef.current;
    if (!container || !resources) return;

    const {
      scene,
      bloomScene,
      camera,
      renderer,
      css2DRenderer,
      orbitControls,
      sceneGroup,
      clock,
      raycaster,
      postProcessing,
    } = resources;

    // ── Instantiate all managers ────────────────────────
    // Everything belonging to the ambient floating galaxy sits under one
    // group, so explore overlays can swap it for a plain backdrop in one go.
    const galaxyGroup = new THREE.Group();
    sceneGroup.add(galaxyGroup);

    const cubeField = new CubeField(galaxyGroup);
    const logoTrio = new LogoTrio(scene);
    const torusKnot = new TorusKnot(galaxyGroup, torusParamsRef.current || {});
    const chingSphere = new ChingSphere(sceneGroup, chingModel);
    // Warm up the explore geometry once the scene has settled so the first
    // click opens the sphere without a build hitch.
    const _chingWarmTimer = setTimeout(() => {
      chingSphere.prewarm();
      getChingValidation(); // cached — avoids the ~100 ms validation pass on first open
    }, 1200);
    const galaxyManager = new GalaxyManager(galaxyGroup);
    const saucer = new FlyingSaucer(galaxyGroup, cubeField.getCubes(), galaxyManager);
    const themeToggle = new ThemeToggle(galaxyGroup, () => toggleThemeRef.current?.());
    const blackHole = new BlackHole(galaxyGroup, postProcessing.blackHole);
    const realityPixelField = new RealityPixelField(galaxyGroup);
    // Focused explore pendant: lives outside galaxyGroup so the galaxy can
    // step aside for the looping piece.
    const realityPixel = new RealityPixel(sceneGroup);
    const achievementGraph = new AchievementGraph(sceneGroup, camera);
    const previewObjects = {
      '/chingsphere': chingSphere.group,
      '/torus': torusKnot.group,
      '/flyingsaucer': saucer.group,
      '/achievements': achievementGraph.group,
      '/realitypixel': realityPixelField.previewItem?.group ?? realityPixelField.group,
      theme: themeToggle.group,
    };

    // ── Theme-aware scene background + bloom params ─────
    const _applyBgAndBloom = () => {
      const s = getComputedStyle(document.documentElement);
      const bg = s.getPropertyValue('--bg').trim();
      const dark = document.documentElement.classList.contains('dark');
      if (bg) bloomScene.background = new THREE.Color(bg);
      // Light mode: raise threshold so white bg doesn't trigger bloom
      postProcessing.setBloomThreshold(dark ? 0.75 : 1.0);
      postProcessing.setBloomStrength(dark ? 0.30 : 0.15);
    };
    _applyBgAndBloom();
    const _themeCleanup = onThemeChange(() => _applyBgAndBloom());

    // ── Score system + logo hit tracking ────────────────
    let _score = 0;
    let _scoreEl = null;
    let _logoUnderCrosshair = false;

    saucer.setOnCubeDestroyed((cube) => {
      _score += cube.userData.pointValue || 10;
      if (_scoreEl) {
        _scoreEl.textContent = String(_score);
        // Brief pop animation
        _scoreEl.classList.add('cockpit-score-pop');
        clearTimeout(_scoreEl._popTimeout);
        _scoreEl._popTimeout = setTimeout(() => {
          _scoreEl?.classList.remove('cockpit-score-pop');
        }, 150);
      }
    });

    saucer.setOnPlayerLaserFired((_targetWorldPos, hitCube) => {
      if (!hitCube && _logoUnderCrosshair && logoTrio.ready) {
        // Laser hit the logo — trigger dramatic spin
        const saucerWorldPos = new THREE.Vector3();
        saucer.group.getWorldPosition(saucerWorldPos);
        const hitDir = _targetWorldPos.clone().sub(saucerWorldPos).normalize();
        logoTrio.hit(hitDir);
      }
    });

    // ── Galaxy boundary crossing (colour switch) ────────
    saucer.setOnGalaxyBoundaryCrossed((worldPos) => {
      cycleGalaxyColor();

      // Convert world position to sceneGroup local space for explosions
      const localPos = sceneGroup.worldToLocal(worldPos.clone());

      // Dramatic burst at the transition point
      galaxyManager.spawnAt(localPos, 4.0);
      for (let i = 0; i < 3; i++) {
        const offset = new THREE.Vector3(
          (Math.random() - 0.5) * 2.5,
          (Math.random() - 0.5) * 2.0,
          (Math.random() - 0.5) * 2.5,
        );
        galaxyManager.spawnAt(localPos.clone().add(offset), 1.5);
      }
    });

    const cockpit = new CockpitController({
      rendererDomElement: renderer.domElement,
      saucer,
      camera,
    });
    const zoomTransition = new ZoomTransition();

    // ── I Ching Sphere state sync (store → scene graph) ──
    let _chingState = chingStore.getState();
    let _chingVm = selectChingViewModel(_chingState);
    let _chingHoverId = null;
    const _chingUnsubscribe = chingStore.subscribe((next) => {
      _chingState = next;
      _chingVm = selectChingViewModel(next);
      chingSphere.applyState(_chingVm, _chingState);
    });
    chingSphere.applyState(_chingVm, _chingState);

    window.__chingDebug = { chingSphere, achievementGraph, orbitControls, camera, sceneGroup, blackHole, realityPixel, realityPixelField, getSceneCamera: () => sceneCamera };
    chingController.resetCamera = () => {
      if (!chingFocusedRef.current) return;
      const center = chingSphere.getWorldPosition();
      camera.position.copy(center).addScaledVector(CHING_CAMERA_DIR, chingFitDistance(measureChingStage(), camera.fov));
      orbitControls.target.copy(center);
      orbitControls.update();
    };

    const realityPixelLabel = {
      get group() { return realityPixelField.labelGroup; },
    };
    const hoverManager = new HoverManager(raycaster, cubeField, torusKnot, saucer, chingSphere, null, achievementGraph, themeToggle, blackHole, realityPixelField);
    const labelManager = new LabelManager(torusKnot, saucer, scene, camera, chingSphere, null, achievementGraph, themeToggle, blackHole, realityPixelLabel);

    // Register labels for the achievement graph nodes.
    const themeLabelKeys = ACHIEVEMENT_GROUPS.map((group) => themeLabelKey(group.id));
    for (const group of ACHIEVEMENT_GROUPS) {
      const node = achievementGraph.getThemeNode(group.id);
      if (!node) continue;
      labelManager.register(themeLabelKey(group.id), { group: node }, {
        name: group.name,
        sub: `${group.achievements.length} achievement${group.achievements.length === 1 ? '' : 's'}`,
        offsetY: -0.44,
        hOffset: 0,
      });
    }
    for (const achievement of ACHIEVEMENTS) {
      const node = achievementGraph.getAchievementNode(achievement.id);
      if (!node) continue;
      labelManager.register(achievementLabelKey(achievement.id), { group: node }, {
        name: achievement.title,
        sub: achievement.metric,
        offsetY: -0.3,
        hOffset: 0,
      });
    }
    for (const concept of ACHIEVEMENT_SKILLS) {
      const node = achievementGraph.getConceptNode(concept.id);
      if (!node) continue;
      labelManager.register(conceptLabelKey(concept.id), { group: node }, {
        name: concept.name,
        sub: concept.kind === 'skill' ? 'skill' : 'notion',
        offsetY: -0.26,
        hOffset: 0,
      });
    }

    const companyBadges = new CompanyBadgeLayer(ACHIEVEMENT_COMPANIES, achievementGraph, {
      onSelect: (companyId) => onAchievementCompanySelectRef.current?.(companyId),
    });
    if (window.__chingDebug) window.__chingDebug.companyBadges = companyBadges;

    // ── Wire cockpit callbacks ──────────────────────────
    cockpit.setOnRequestExit(() => onSaucerExitRef.current?.());
    cockpit.setOnExitTransitionStart(() => {
      sceneCamera.setZoomTarget(5);
      zoomTransition.startZoomOut(camera.position, zoomTransition.smoothLookTarget);
    });

    // ── Click / marker-drag handling ────────────────────
    let _markerDragging = false;
    let _chingPointerDown = null;
    let _achievementPointerDown = null;
    let _pointerOverAchievementUI = false;
    let _orbiting = false;

    const _rayAt = (e) => {
      const mx = (e.clientX / window.innerWidth) * 2 - 1;
      const my = -(e.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(new THREE.Vector2(mx, my), camera);
    };

    // Pointer-down interactions that must win over orbiting: cockpit pointer
    // lock, hexagram pick arming, and torus marker dragging.
    const handlePointerDown = (e) => {
      if (cockpit.isActive) {
        if (!cockpit.isMobile && document.pointerLockElement !== renderer.domElement) {
          renderer.domElement.requestPointerLock();
        }
        return true;
      }

      if (achievementsFocusedRef.current) {
        if (e.button !== 0) return true;
        // Overlay UI (back button, detail card) and company badges own their clicks.
        if (e.target?.closest?.('.achievements-ui') || e.target?.closest?.('.company-badge')) return true;
        _achievementPointerDown = { x: e.clientX, y: e.clientY };
        return true;
      }

      if (chingFocusedRef.current) {
        // Explore mode — ignore overlay UI clicks; resolve hexagram picks on
        // pointerup so orbiting the camera never selects a hexagram.
        if (e.target === renderer.domElement) {
          _chingPointerDown = { x: e.clientX, y: e.clientY };
        }
        return true;
      }

      if (torusFocusedRef.current) {
        // Explore mode — try marker drag on torus
        if (e.target !== renderer.domElement) return true;
        const targets = torusKnot.getRayTargets();
        if (targets.length > 0) {
          _rayAt(e);
          const hits = raycaster.intersectObjects(targets);
          if (hits.length > 0) {
            e.preventDefault();
            e.stopPropagation();
            _markerDragging = torusKnot.startMarkerDrag(hits[0].point);
            if (_markerDragging) orbitControls.enabled = false;
          }
        }
        return true;
      }

      return false;
    };

    // Preview clicks fire on pointerup (after the drag threshold) so left-drag
    // can orbit without accidentally opening whatever was under the cursor.
    const handlePreviewClick = (e) => {
      _rayAt(e);

      const toggleTargets = themeToggle.getRayTargets();
      const toggleHits = toggleTargets.length > 0 ? raycaster.intersectObjects(toggleTargets) : [];
      if (toggleHits.length > 0) {
        e.preventDefault();
        e.stopPropagation();
        labelManager.dismissAll();
        themeToggle.handleClick();
        return;
      }

      const previewTargets = achievementGraph.getRayTargets();
      const previewHits = previewTargets.length > 0 ? raycaster.intersectObjects(previewTargets) : [];
      if (previewHits.length > 0) {
        e.preventDefault();
        e.stopPropagation();
        labelManager.dismissAll();
        onAchievementsClickRef.current?.();
        return;
      }

      const saucerTargets = saucer.getRayTargets();
      const saucerHits = saucerTargets.length > 0 ? raycaster.intersectObjects(saucerTargets) : [];
      if (saucerHits.length > 0) {
        e.preventDefault();
        e.stopPropagation();
        labelManager.dismissAll();
        // Request pointer lock (desktop only — mobile enters directly)
        if (!cockpit.isMobile) {
          renderer.domElement.requestPointerLock();
        }
        onSaucerEnterRef.current?.();
        return;
      }

      const chingTargets = chingSphere.getRayTargets();
      if (chingTargets.length > 0) {
        const chingHits = raycaster.intersectObjects(chingTargets);
        if (chingHits.length > 0) {
          e.preventDefault();
          e.stopPropagation();
          labelManager.dismissAll();
          onChingClickRef.current?.();
          return;
        }
      }

      const pixelTargets = realityPixelField.getRayTargets();
      const pixelHits = pixelTargets.length > 0 ? raycaster.intersectObjects(pixelTargets) : [];
      if (pixelHits.length > 0) {
        e.preventDefault();
        e.stopPropagation();
        labelManager.dismissAll();
        onRealityPixelClickRef.current?.();
        return;
      }

      if (!onTorusClickRef.current) return;
      const torusTargets = torusKnot.getRayTargets();
      if (torusTargets.length === 0) return;
      const torusHits = raycaster.intersectObjects(torusTargets);
      if (torusHits.length > 0) {
        e.preventDefault();
        e.stopPropagation();
        labelManager.dismissAll();
        onTorusClickRef.current();
      }
    };

    // ── Marker drag pointer handlers ────────────────────
    const handlePointerMove = (e) => {
      _pointerOverAchievementUI = Boolean(
        e.target?.closest?.('.achievements-ui') || e.target?.closest?.('.company-badge'),
      );
      if (!_markerDragging) return;
      const mx = (e.clientX / window.innerWidth) * 2 - 1;
      const my = -(e.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(new THREE.Vector2(mx, my), camera);
      const targets = torusKnot.getRayTargets();
      if (targets.length === 0) return;
      const hits = raycaster.intersectObjects(targets);
      if (hits.length > 0) {
        torusKnot.updateMarkerDrag(hits[0].point);
      }
    };

    const handlePointerUp = (e) => {
      if (_achievementPointerDown) {
        const down = _achievementPointerDown;
        _achievementPointerDown = null;
        if (achievementsFocusedRef.current && e) {
          const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
          if (moved <= 6) {
            _rayAt(e);
            const targets = achievementGraph.getRayTargets();
            const hits = targets.length > 0 ? raycaster.intersectObjects(targets) : [];
            if (hits.length > 0) {
              const { achievementStageType, id } = hits[0].object.userData || {};
              if (achievementStageType === 'theme') onAchievementThemeSelectRef.current?.(id);
              else if (achievementStageType === 'achievement') onAchievementSelectRef.current?.(id);
            } else {
              onAchievementBackRef.current?.();
            }
          }
        }
      }
      if (_chingPointerDown) {
        const down = _chingPointerDown;
        _chingPointerDown = null;
        if (chingFocusedRef.current && e) {
          const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
          if (moved <= 6) {
            _rayAt(e);
            handleChingClick(chingSphere.pickHexagram(raycaster));
          }
        }
      }
      if (_markerDragging) {
        torusKnot.endMarkerDrag();
        _markerDragging = false;
        if (torusFocusedRef.current) {
          orbitControls.enabled = true;
        }
      }
    };

    // Track OrbitControls drags so hover picking ignores the pointer while the
    // view is being rotated.
    const _onOrbitStart = () => { _orbiting = true; };
    const _onOrbitEnd = () => { _orbiting = false; };
    orbitControls.addEventListener('start', _onOrbitStart);
    orbitControls.addEventListener('end', _onOrbitEnd);

    // Hexagram hover picking only applies while the pointer is over the canvas
    // (not over the inspector panel / back button).
    let _chingPointerOnCanvas = false;
    const _onCanvasPointerEnter = () => { _chingPointerOnCanvas = true; };
    const _onCanvasPointerLeave = () => { _chingPointerOnCanvas = false; };
    renderer.domElement.addEventListener('pointerenter', _onCanvasPointerEnter);
    renderer.domElement.addEventListener('pointerleave', _onCanvasPointerLeave);

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);

    const sceneCamera = new SceneCamera(camera, {
      onPointerDown: handlePointerDown,
      onClick: handlePreviewClick,
    });

    // ── Animation loop ──────────────────────────────────
    let animationId;
    let t = 0;
    const _initialParams = torusParamsRef.current || {};
    let prevParams = { ..._initialParams };
    const _initialFocused = torusFocusedRef.current;
    const _initialChingFocused = chingFocusedRef.current;
    const _initialAchievementsFocused = achievementsFocusedRef.current;
    const _initialRealityPixelFocused = realityPixelFocusedRef.current;
    let _wasFocused = _initialFocused;
    let _wasChingFocused = _initialChingFocused;
    let _wasAchievementsFocused = _initialAchievementsFocused;
    let _wasRealityPixelFocused = _initialRealityPixelFocused;
    let _wasAchievementTheme = achievementThemeRef.current;
    let _wasChing2d = false;
    let _chingZoomDone = _initialChingFocused;
    let _lastChingCursor = '';

    // Deep links (/torus, /chingsphere, /achievements) open straight into the
    // settled view — the transition only plays when arriving from the galaxy.
    if (_initialAchievementsFocused) {
      achievementGraph.setMode('explore', { instant: true });
      camera.position
        .copy(ACHIEVEMENT_CAMERA_DIR)
        .multiplyScalar(achievementFitDistance(measureChingStage(), camera.fov));
      orbitControls.target.set(0, 0, 0);
      zoomTransition.smoothLookTarget.set(0, 0, 0);
      orbitControls.minDistance = 2.8;
      orbitControls.maxDistance = 14;
      orbitControls.minPolarAngle = ACHIEVEMENT_POLAR_MIN;
      orbitControls.maxPolarAngle = ACHIEVEMENT_POLAR_MAX;
      orbitControls.enabled = true;
      orbitControls.update();
      sceneCamera.resetRotation();
      sceneGroup.rotation.set(0, 0, 0);
      renderer.domElement.style.pointerEvents = 'auto';
    } else if (_initialChingFocused) {
      chingSphere.setMode('explore', { instant: true });
      const center = chingSphere.getWorldPosition();
      camera.position.copy(center).addScaledVector(
        CHING_CAMERA_DIR,
        chingFitDistance(measureChingStage(), camera.fov),
      );
      orbitControls.target.copy(center);
      zoomTransition.smoothLookTarget.copy(center);
      orbitControls.minDistance = 2.8;
      orbitControls.maxDistance = 16;
      orbitControls.enabled = true;
      orbitControls.update();
      renderer.domElement.style.pointerEvents = 'auto';
      chingSphere.update(0, 0, camera);
    } else if (_initialRealityPixelFocused) {
      realityPixel.setVisible(true);
      const center = realityPixel.getWorldPosition();
      camera.position.copy(center).addScaledVector(
        REALITY_PIXEL_CAMERA_DIR,
        realityPixelFitDistance(measureChingStage(), camera.fov),
      );
      orbitControls.target.copy(center);
      zoomTransition.smoothLookTarget.copy(center);
      orbitControls.minDistance = REALITY_PIXEL_MIN_DISTANCE;
      orbitControls.maxDistance = REALITY_PIXEL_MAX_DISTANCE;
      orbitControls.enabled = true;
      orbitControls.update();
      sceneCamera.resetRotation();
      sceneGroup.rotation.set(0, 0, 0);
      renderer.domElement.style.pointerEvents = 'auto';
      realityPixel.update(camera, 0, renderer);
    } else if (_initialFocused) {
      torusKnot.setMode('explore', { instant: true });
      const center = torusKnot.getWorldPosition();
      camera.position.set(center.x, center.y, center.z + 4.5);
      orbitControls.target.copy(center);
      zoomTransition.smoothLookTarget.copy(center);
      orbitControls.enabled = true;
      orbitControls.update();
      renderer.domElement.style.pointerEvents = 'auto';
    }

    const animate = () => {
      animationId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.1);
      // Capped timestep for exponential transitions — a long frame (e.g. overlay
      // mount) shouldn't advance them in one visible jump.
      const stepDt = Math.min(dt, 0.033);
      t += dt;

      const focused = torusFocusedRef.current;
      const chingFocused = chingFocusedRef.current;
      const ching2d = chingFocused && _chingState.viewMode === '2d';
      const saucerFoc = saucerFocusedRef.current;
      const achievementsFocused = achievementsFocusedRef.current;
      const realityPixelFocused = realityPixelFocusedRef.current;
      const achievementThemeId = achievementThemeRef.current;
      const achievementCompanyId = achievementCompanyRef.current;
      const achievementSelectedId = achievementSelectedRef.current;
      const reducedMotion = reducedMotionRef.current;
      const ambientPaused = reducedMotion && !focused && !chingFocused && !achievementsFocused && !realityPixelFocused && !cockpit.isActive;
      const zoomingOut = zoomTransition.isExiting;

      // Exploring the I Ching Sphere, Achievements or Reality Pixel hides the
      // floating galaxy behind a plain backdrop; the staged object takes over.
      galaxyGroup.visible = !chingFocused && !achievementsFocused && !realityPixelFocused;

      // ── Cockpit mode transition ───────────────────
      if (saucerFoc !== cockpit.isActive) {
        if (saucerFoc) {
          // Enter cockpit
          sceneCamera.setDriftEnabled(false);
          sceneCamera.setOrbitEnabled(false);
          orbitControls.enabled = false;

          // Save cube positions so we can restore on exit
          cubeField.saveOriginalState();

          cockpit.enter();
          // Capture exit-start state for smooth return
          zoomTransition.startZoomOut(camera.position, zoomTransition.smoothLookTarget);

          // ── Score HUD ──────────────────────────────
          _score = 0;
          _logoUnderCrosshair = false;
          _scoreEl = document.createElement('div');
          _scoreEl.className = 'cockpit-score';
          _scoreEl.textContent = '0';
          document.body.appendChild(_scoreEl);
        } else {
          // Exit cockpit
          cockpit.exit();
          sceneCamera.setDriftEnabled(!reducedMotionRef.current);
          sceneCamera.setZoomTarget(5);
          sceneCamera.resetRotation();

          // ── Remove score HUD ───────────────────────
          if (_scoreEl) { _scoreEl.remove(); _scoreEl = null; }
          _score = 0;
          _logoUnderCrosshair = false;

          // Reset logo to default pose
          logoTrio.reset();

          // Restore cube field to original positions (in case
          // galaxy switches moved them during the session)
          cubeField.restoreOriginals();
        }
      }

      // ── Torus focus transition ────────────────────
      if (focused !== _wasFocused) {
        _wasFocused = focused;
        sceneCamera.setDriftEnabled(!focused && !chingFocused && !cockpit.isActive && !reducedMotionRef.current);
        torusKnot.setMode(focused ? 'explore' : 'preview');
        if (focused) {
          orbitControls.enabled = false;
          zoomTransition.startZoomIn(camera.position, torusKnot.getWorldPosition());
          renderer.domElement.style.pointerEvents = 'auto';
        } else {
          orbitControls.enabled = false;
          renderer.domElement.style.pointerEvents = cockpit.isActive ? 'auto' : 'none';
          sceneCamera.setZoomTarget(5);
          zoomTransition.startZoomOut(camera.position, zoomTransition.smoothLookTarget);
        }
        if (_markerDragging) {
          torusKnot.endMarkerDrag();
          _markerDragging = false;
        }
      }

      // ── I Ching Sphere focus transition ───────────
      if (chingFocused !== _wasChingFocused) {
        _wasChingFocused = chingFocused;
        sceneCamera.setDriftEnabled(!focused && !chingFocused && !cockpit.isActive && !reducedMotionRef.current);
        chingSphere.setMode(chingFocused ? 'explore' : 'preview');
        if (chingFocused) {
          orbitControls.enabled = false;
          orbitControls.autoRotate = false;
          orbitControls.minDistance = 2.8;
          orbitControls.maxDistance = 16;
          _chingZoomDone = false;
          zoomTransition.startZoomIn(
            camera.position,
            chingSphere.getWorldPosition(),
            CHING_CAMERA_DIR,
            chingFitDistance(measureChingStage(), camera.fov),
          );
          renderer.domElement.style.pointerEvents = 'auto';
        } else {
          _chingZoomDone = false;
          orbitControls.enabled = false;
          orbitControls.autoRotate = false;
          orbitControls.minDistance = 2.8;
          orbitControls.maxDistance = 12;
          orbitControls.minPolarAngle = 0;
          orbitControls.maxPolarAngle = Math.PI;
          renderer.domElement.style.pointerEvents = cockpit.isActive ? 'auto' : 'none';
          renderer.domElement.style.cursor = '';
          _lastChingCursor = '';
          sceneCamera.setZoomTarget(5);
          zoomTransition.startZoomOut(camera.position, zoomTransition.smoothLookTarget);
          _chingPointerDown = null;
          _chingHoverId = null;
          _chingPointerOnCanvas = false;
          chingStore.dispatch(chingActions.hover(null));
          chingStore.dispatch(chingActions.stopPath());
        }
      }

      // ── Reality Pixel focus transition ────────────
      if (realityPixelFocused !== _wasRealityPixelFocused) {
        _wasRealityPixelFocused = realityPixelFocused;
        sceneCamera.setDriftEnabled(!focused && !chingFocused && !realityPixelFocused && !cockpit.isActive && !reducedMotionRef.current);
        realityPixel.setVisible(realityPixelFocused);
        if (realityPixelFocused) {
          orbitControls.enabled = false;
          orbitControls.autoRotate = false;
          orbitControls.minDistance = REALITY_PIXEL_MIN_DISTANCE;
          orbitControls.maxDistance = REALITY_PIXEL_MAX_DISTANCE;
          orbitControls.minPolarAngle = 0;
          orbitControls.maxPolarAngle = Math.PI;
          zoomTransition.startZoomIn(
            camera.position,
            realityPixel.getWorldPosition(),
            REALITY_PIXEL_CAMERA_DIR,
            realityPixelFitDistance(measureChingStage(), camera.fov),
          );
          renderer.domElement.style.pointerEvents = 'auto';
          labelManager.dismissAll();
        } else {
          orbitControls.enabled = false;
          orbitControls.autoRotate = false;
          orbitControls.minDistance = 2.8;
          orbitControls.maxDistance = 12;
          orbitControls.minPolarAngle = 0;
          orbitControls.maxPolarAngle = Math.PI;
          renderer.domElement.style.pointerEvents = cockpit.isActive ? 'auto' : 'none';
          renderer.domElement.style.cursor = '';
          sceneCamera.setZoomTarget(5);
          zoomTransition.startZoomOut(camera.position, zoomTransition.smoothLookTarget);
        }
      }

      // ── 3D / 2D switch inside explore mode ────────
      if (ching2d !== _wasChing2d) {
        _wasChing2d = ching2d;
        if (ching2d) {
          // Flat diagram replaces the 3D sphere — freeze the camera.
          orbitControls.enabled = false;
          orbitControls.autoRotate = false;
        } else if (chingFocused) {
          if (_chingZoomDone) {
            orbitControls.target.copy(chingSphere.getWorldPosition());
            orbitControls.enabled = true;
            orbitControls.update();
          } else {
            // The zoom-in was paused by 2D mode — run it from the canonical angle.
            orbitControls.enabled = false;
            zoomTransition.startZoomIn(
              camera.position,
              chingSphere.getWorldPosition(),
              CHING_CAMERA_DIR,
              chingFitDistance(measureChingStage(), camera.fov),
            );
          }
        }
      }

      // ── Achievements focus transition ─────────────
      if (achievementsFocused !== _wasAchievementsFocused) {
        _wasAchievementsFocused = achievementsFocused;
        achievementGraph.setMode(achievementsFocused ? 'explore' : 'preview');
        if (achievementsFocused) {
          orbitControls.enabled = false;
          orbitControls.autoRotate = false;
          orbitControls.minDistance = 2.8;
          orbitControls.maxDistance = 14;
          orbitControls.minPolarAngle = ACHIEVEMENT_POLAR_MIN;
          orbitControls.maxPolarAngle = ACHIEVEMENT_POLAR_MAX;
          zoomTransition.smoothLookTarget.copy(achievementGraph.getWorldPosition());
          zoomTransition.startZoomIn(
            camera.position,
            achievementGraph.getWorldPosition(),
            ACHIEVEMENT_CAMERA_DIR,
            achievementFitDistance(measureChingStage(), camera.fov),
          );
          sceneCamera.resetRotation();
          renderer.domElement.style.pointerEvents = 'auto';
          labelManager.dismissAll();
        } else {
          orbitControls.enabled = false;
          orbitControls.autoRotate = false;
          orbitControls.minDistance = 2.8;
          orbitControls.maxDistance = 12;
          orbitControls.minPolarAngle = 0;
          orbitControls.maxPolarAngle = Math.PI;
          renderer.domElement.style.pointerEvents = cockpit.isActive ? 'auto' : 'none';
          renderer.domElement.style.cursor = '';
          sceneCamera.setZoomTarget(5);
          zoomTransition.startZoomOut(camera.position, zoomTransition.smoothLookTarget);
          _achievementPointerDown = null;
          _pointerOverAchievementUI = false;
          labelManager.dismissAll();
        }
      }
      if (achievementThemeId !== _wasAchievementTheme) {
        _wasAchievementTheme = achievementThemeId;
        labelManager.dismissAll();
      }

      // ═══════════════════════════════════════════════════
      //  COCKPIT MODE — first-person flight
      // ═══════════════════════════════════════════════════
      if (cockpit.isActive) {
        cockpit.update(dt);
        saucer.applyGameCamera(camera);

        // Scene group stays neutral (cockpit camera owns orientation)
        sceneGroup.rotation.x = 0;
        sceneGroup.rotation.y = 0;

        // ── Crosshair raycast for laser targeting ──────
        const mx = (cockpit.cursorX / window.innerWidth) * 2 - 1;
        const my = -(cockpit.cursorY / window.innerHeight) * 2 + 1;
        raycaster.setFromCamera(new THREE.Vector2(mx, my), camera);

        // Check cubes first (priority over logo)
        const cockpitCubes = cubeField.getVisibleCubes();
        const crosshairHits = raycaster.intersectObjects(cockpitCubes);
        if (crosshairHits.length > 0 && crosshairHits[0].object.visible) {
          saucer.setPlayerCrosshairTarget(crosshairHits[0].point, true, crosshairHits[0].object);
          _logoUnderCrosshair = false;
        } else {
          // Check logo meshes
          const logoTargets = logoTrio.getRayTargets();
          const logoHits = logoTargets.length > 0 ? raycaster.intersectObjects(logoTargets) : [];
          if (logoHits.length > 0 && logoTrio.group.visible) {
            saucer.setPlayerCrosshairTarget(logoHits[0].point, true, null);
            _logoUnderCrosshair = true;
          } else {
            // Compute far point from saucer (not camera) so laser fires toward cursor
            const saucerWorldPos = new THREE.Vector3();
            saucer.group.getWorldPosition(saucerWorldPos);
            const farPoint = saucerWorldPos.clone()
              .addScaledVector(raycaster.ray.direction, saucer.getLaserRange());
            saucer.setPlayerCrosshairTarget(farPoint, false, null);
            _logoUnderCrosshair = false;
          }
        }

        // Logo stays visible in cockpit — update game-mode spin physics
        logoTrio.updateGameMode(dt);

        // Update subsystems
        const currentAccent = getAccentColor();
        cubeField.update(t, dt, null, currentAccent);

        // ── Circular cube recycling — cubes behind the saucer
        //     are silently moved ahead for an infinite galaxy feel
        const saucerLocalPos = saucer.group.position;
        const saucerLocalFwd = new THREE.Vector3(0, 0, 1)
          .applyQuaternion(saucer.group.quaternion).normalize();
        cubeField.recycleAroundSaucer(saucerLocalPos, saucerLocalFwd);

        galaxyManager.update(t, dt);
        torusKnot.update(t, dt);
        chingSphere.update(t, dt, camera);
        saucer.update(t, dt);
        themeToggle.group.visible = false; // hide in cockpit
        themeToggle.update(dt);
        achievementGraph.update(dt);
        blackHole.applyHover(false);
        blackHole.update(camera, dt, { animate: !reducedMotionRef.current });
        // The galaxy-only Reality Pixel field hides in the cockpit.
        realityPixelField.setVisible(false);
        realityPixel.setVisible(false);

        // Render with shake + bloom
        postProcessing.render(galaxyManager.getShake());

        // Composite logo scene on top (no bloom)
        // Clear depth only — color buffer has the bloom output
        renderer.autoClear = false;
        renderer.clearDepth();
        renderer.render(scene, camera);
        renderer.autoClear = true;

        document.body.style.cursor = '';

        return; // skip normal mode logic
      }

      // ═══════════════════════════════════════════════════
      //  NORMAL MODE — galaxy view / torus explore
      // ═══════════════════════════════════════════════════

      // ── Input & drift ──
      const galaxyOrbitEnabled = !focused && !chingFocused && !achievementsFocused && !realityPixelFocused && !cockpit.isActive;
      sceneCamera.setOrbitEnabled(galaxyOrbitEnabled);
      if (galaxyOrbitEnabled) {
        sceneCamera.update(t, dt, !zoomingOut);
      } else if (focused && !reducedMotionRef.current) {
        sceneCamera.sceneRotation.y += 0.00015;
      }

      // ── Nav hover preview: rotate the scene to bring the hovered object into view ──
      const previewKey = !focused && !chingFocused && !achievementsFocused && !realityPixelFocused && !sceneCamera.isInteracting
        ? previewTargetRef.current
        : null;
      const previewObject = previewObjects[previewKey];
      if (previewObject) sceneCamera.aimAt(previewObject.position);

      // ── Camera transition ──
      if (focused || chingFocused || achievementsFocused || realityPixelFocused) {
        if (!ching2d) {
          const focusPos = chingFocused
            ? chingSphere.getWorldPosition()
            : achievementsFocused
              ? achievementGraph.getWorldPosition()
              : realityPixelFocused
                ? realityPixel.getWorldPosition()
                : torusKnot.getWorldPosition();

          // Track lookAt toward the focused object
          zoomTransition.smoothLookTarget.lerp(focusPos, Math.min(4.5 * dt, 0.3));
          if (!orbitControls.enabled && !_markerDragging) {
            orbitControls.target.copy(zoomTransition.smoothLookTarget);
          }

          if (!orbitControls.enabled && !_markerDragging) {
            const done = zoomTransition.updateZoomIn(dt, focusPos, camera);
            if (done && !_markerDragging) {
              orbitControls.target.copy(focusPos);
              if (chingFocused) _chingZoomDone = true;
              orbitControls.enabled = true;
              orbitControls.update();
            }
          } else if (orbitControls.enabled) {
            // Keep the orbit pivot locked on the focused object's centre — the
            // lerped smoothLookTarget lags behind and would leave it off-axis.
            orbitControls.target.copy(focusPos);
            orbitControls.autoRotate = chingFocused ? Boolean(_chingState.autoRotate) : false;
            orbitControls.update();
          }
        }
      } else {
        orbitControls.autoRotate = false;
        zoomTransition.updateZoomOut(dt, camera);
        logoTrio.update(sceneCamera.smoothUserRotation);
      }

      // ── Scene group rotation ──
      // The I Ching Sphere and Achievements open in their canonical upright
      // pose: the scene eases back to identity while exploring, then eases out
      // to the galaxy rotation again on exit.
      const sceneRotLerp = Math.min(6 * stepDt, 1);
      const upright = chingFocused || achievementsFocused;
      sceneGroup.rotation.x += ((upright ? 0 : sceneCamera.smoothRotation.x) - sceneGroup.rotation.x) * sceneRotLerp;
      sceneGroup.rotation.y += ((upright ? 0 : sceneCamera.smoothRotation.y) - sceneGroup.rotation.y) * sceneRotLerp;

      // Hide logo when zoomed into torus, the ching sphere or achievements
      logoTrio.group.visible = !focused && !chingFocused && !achievementsFocused && !realityPixelFocused;

      // ── Hover detection ──
      const { hoveredCube, hitTorus, hitChing, hitSaucer, hitToggle, hitSlime, hitAchievements, hitBlackHole, hitRealityPixel } = hoverManager.update(
        sceneCamera.pointer, camera, focused || chingFocused || achievementsFocused || realityPixelFocused, _markerDragging, cockpit.isActive, previewKey,
      );

      // ── Achievement graph hover ──
      let achievementHoverKey = null;
      if (achievementsFocused) {
        let stageHit = null;
        if (!_pointerOverAchievementUI) {
          raycaster.setFromCamera(sceneCamera.pointer, camera);
          const stageTargets = achievementGraph.getRayTargets();
          const stageHits = stageTargets.length > 0 ? raycaster.intersectObjects(stageTargets) : [];
          if (stageHits.length > 0) stageHit = stageHits[0].object;
        }
        achievementHoverKey = stageHit?.userData?.labelKey || null;
        document.body.style.cursor = achievementHoverKey ? 'pointer' : '';
      }

      // ── 3D hover labels (star-map style) ──
      if (achievementsFocused) {
        const activeKeys = new Set();
        // Theme labels orient the overview; once a theme is focused the UI
        // heading names it, so hide the floating label to keep the view clean.
        if (!achievementThemeId && window.innerWidth >= 720) {
          themeLabelKeys.forEach((key) => activeKeys.add(key));
        }
        if (achievementHoverKey) activeKeys.add(achievementHoverKey);
        labelManager.update({ activeKeys }, dt, false);
      } else {
        labelManager.update(
          { hitTorus, hitChing, hitSaucer, hitToggle, hitSlime, hitAchievements, hitBlackHole, hitRealityPixel },
          dt,
          focused || chingFocused || cockpit.isActive || realityPixelFocused,
        );
      }

      // ── I Ching Sphere explore hover (hexagram picking, 3D only) ──
      if (chingFocused && !ching2d) {
        raycaster.setFromCamera(sceneCamera.pointer, camera);
        const hexId = !_orbiting && _chingPointerOnCanvas
          ? chingSphere.pickHexagram(raycaster)
          : null;
        if (hexId !== _chingHoverId) {
          _chingHoverId = hexId;
          chingStore.dispatch(chingActions.hover(hexId));
        }
        const cursor = hexId != null ? 'pointer' : _chingState.pickTarget ? 'crosshair' : 'grab';
        if (cursor !== _lastChingCursor) {
          _lastChingCursor = cursor;
          renderer.domElement.style.cursor = cursor;
        }
      } else {
        if (_lastChingCursor) {
          _lastChingCursor = '';
          renderer.domElement.style.cursor = '';
        }
        if (_chingHoverId !== null) {
          _chingHoverId = null;
          if (chingFocused) chingStore.dispatch(chingActions.hover(null));
        }
      }

      // ── Update subsystems ──
      if (!ambientPaused) {
        const currentAccent = getAccentColor();
        cubeField.update(t, dt, hoveredCube, currentAccent);
        realityPixelField.update(t, dt, currentAccent);
        realityPixel.update(camera, dt, renderer);
        galaxyManager.update(t, dt);
        torusKnot.update(t, dt);
        chingSphere.update(t, dt, camera);
        saucer.update(t, dt);
        themeToggle.update(dt);
        const hoveredCompanyId = companyBadges.hoveredId;
        achievementGraph.update(dt, {
          themeId: achievementThemeId,
          companyId: achievementCompanyId,
          hoveredCompanyId,
          hoveredKey: achievementHoverKey,
          selectedId: achievementSelectedId,
          view: achievementViewRef.current,
          reducedMotion,
        });
      }
      blackHole.update(camera, dt, { animate: !ambientPaused });
      const badgeVisible = achievementsFocused && achievementGraph.modeProgress > 0.55;
      const hoveredCompanyId = companyBadges.hoveredId;
      const activeCompanyId = badgeVisible
        ? (hoveredCompanyId
          || achievementGraph.getCompanyIdForAchievementKey(achievementHoverKey)
          || (achievementSelectedId ? achievementGraph.getCompanyIdForAchievement(achievementSelectedId) : null)
          || achievementCompanyId)
        : null;
      companyBadges.update(dt, {
        visible: badgeVisible,
        activeCompanyId,
        dimOthers: badgeVisible && Boolean(
          achievementThemeId
          || achievementCompanyId
          || achievementHoverKey
          || achievementSelectedId
          || hoveredCompanyId,
        ),
        camera,
      });
      torusKnot.setPreviewVisible(!chingFocused && !achievementsFocused && !realityPixelFocused);
      chingSphere.setPreviewVisible(!focused && !achievementsFocused && !realityPixelFocused);
      achievementGraph.setPreviewVisible(!focused && !chingFocused && !cockpit.isActive && !realityPixelFocused);
      themeToggle.group.visible = !focused && !chingFocused && !achievementsFocused;
      realityPixelField.setVisible(!focused && !chingFocused && !achievementsFocused && !realityPixelFocused);
      realityPixel.setVisible(realityPixelFocused && !cockpit.isActive);

      // ── Torus params change detection ──
      const current = torusParamsRef.current;
      if (current && paramsChanged(current, prevParams)) {
        prevParams = { ...current };
        torusKnot.rebuild(current);
        onTorusParamsChangeRef.current?.(torusKnot.getState());
      }

      // ── Render with shake + bloom ──
      postProcessing.render(galaxyManager.getShake());

      // Composite logo scene on top (no bloom)
      // Clear depth only — color buffer has the bloom output
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(scene, camera);
      renderer.autoClear = true;

      css2DRenderer.render(labelManager.getScene(), camera);
      css2DRenderer.render(companyBadges.getScene(), camera);
    };

    animate();

    // ── Cleanup ─────────────────────────────────────────
    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      orbitControls.removeEventListener('start', _onOrbitStart);
      orbitControls.removeEventListener('end', _onOrbitEnd);
      renderer.domElement.removeEventListener('pointerenter', _onCanvasPointerEnter);
      renderer.domElement.removeEventListener('pointerleave', _onCanvasPointerLeave);
      _chingUnsubscribe();
      chingController.resetCamera = null;
      chingSphere.dispose();
      cockpit.dispose();
      sceneCamera.dispose();
      galaxyManager.dispose();
      saucer.dispose();
      achievementGraph.dispose();
      cubeField.dispose();
      logoTrio.dispose();
      torusKnot.dispose();
      labelManager.dispose();
      companyBadges.dispose();
      themeToggle.dispose();
      blackHole.dispose();
      realityPixel.dispose();
      realityPixelField.dispose();
      clearTimeout(_chingWarmTimer);
      if (_themeCleanup) _themeCleanup();
      if (_scoreEl) { _scoreEl.remove(); _scoreEl = null; }
      sceneGroup.remove(galaxyGroup);
    };
  }, [resourcesRef]);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
      }}
    />
  );
}
