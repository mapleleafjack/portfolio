/**
 * HoverManager — raycaster-based hover detection across cubes, torus, ching sphere, saucer, theme toggle, slime, and black hole.
 *
 * Handles:
 *  - Shared raycaster hit-testing across all scene objects
 *  - Hover glow application on torus (preview mode only)
 *  - Hover glow application on ching sphere (preview mode only)
 *  - Hover glow application on flying saucer (preview mode only)
 *  - Hover glow application on the sun/moon theme toggle (preview mode only)
 *  - Hover glow application on the floating slime (preview mode only)
 *  - Hover activation on the black hole (preview mode only)
 *  - Cursor style management (pointer, grabbing, default)
 *
 * Does NOT own the raycaster (shared, created by orchestrator).
 */
export default class HoverManager {
  /**
   * @param {THREE.Raycaster} raycaster — shared raycaster
   * @param {import('./CubeField').default} cubeField
   * @param {import('./TorusKnot').default} torusKnot
   * @param {import('./FlyingSaucer').default} saucer
   * @param {import('./ChingSphere').default} [chingSphere]
   * @param {import('./Slime').default} [slime]
   * @param {import('../scene/AchievementGraph').default} [achievementGraph]
   * @param {import('../scene/ThemeToggle').default} [themeToggle]
   * @param {import('../scene/BlackHole').default} [blackHole]
   * @param {import('../realitypixel/RealityPixelField').default} [realityPixelField]
   */
  constructor(raycaster, cubeField, torusKnot, saucer, chingSphere = null, slime = null, achievementGraph = null, themeToggle = null, blackHole = null, realityPixelField = null) {
    this._raycaster = raycaster;
    this._cubeField = cubeField;
    this._torusKnot = torusKnot;
    this._saucer = saucer;
    this._chingSphere = chingSphere;
    this._slime = slime;
    this._achievementGateway = achievementGraph;
    this._themeToggle = themeToggle;
    this._blackHole = blackHole;
    this._realityPixelField = realityPixelField;
  }

  /**
   * Run hover detection for the current frame.
   * @param {THREE.Vector2} pointer — NDC pointer position from SceneCamera
   * @param {THREE.Camera} camera
   * @param {boolean} isFocused — whether an explore mode (torus / ching sphere) is active
   * @param {boolean} isMarkerDragging — whether a marker drag is in progress
   * @param {boolean} isCockpitActive — whether cockpit mode is active
   * @param {string|null} [previewTarget] — key of an object previewed from the nav
   *   ('/chingsphere', '/torus', '/flyingsaucer' or 'theme')
   * @returns {{ hoveredCube: THREE.Object3D|null, hitTorus: boolean, hitChing: boolean, hitSaucer: boolean, hitToggle: boolean, hitSlime: boolean, hitAchievements: boolean, hitBlackHole: boolean, hitRealityPixel: boolean }}
   */
  update(pointer, camera, isFocused, isMarkerDragging, isCockpitActive, previewTarget = null) {
    this._raycaster.setFromCamera(pointer, camera);
    const visibleCubes = this._cubeField.getVisibleCubes();
    const saucerTargets = this._saucer.getRayTargets();
    const toggleTargets = this._themeToggle ? this._themeToggle.getRayTargets() : [];
    const chingTargets = this._chingSphere ? this._chingSphere.getRayTargets() : [];
    const slimeTargets = this._slime ? this._slime.getRayTargets() : [];
    const achievementTargets = this._achievementGateway ? this._achievementGateway.getRayTargets() : [];
    const blackHoleTargets = this._blackHole ? this._blackHole.getRayTargets() : [];
    const realityPixelTargets = this._realityPixelField ? this._realityPixelField.getRayTargets() : [];
    const rayTargets = [
      ...visibleCubes,
      ...this._torusKnot.getRayTargets(),
      ...chingTargets,
      ...saucerTargets,
      ...toggleTargets,
      ...slimeTargets,
      ...achievementTargets,
      ...blackHoleTargets,
      ...realityPixelTargets,
    ];
    const intersects = this._raycaster.intersectObjects(rayTargets);
    const firstHit = intersects.length > 0 ? intersects[0].object : null;

    const hitTorus = this._torusKnot.isHit(firstHit);
    const hitChing = this._chingSphere ? this._chingSphere.isHit(firstHit) : false;
    const hitSaucer = firstHit && firstHit.userData && firstHit.userData.isSaucer;
    const hitToggle = this._themeToggle ? toggleTargets.includes(firstHit) : false;
    const hitSlime = this._slime && slimeTargets.includes(firstHit);
    const hitAchievements = achievementTargets.includes(firstHit);
    const hitBlackHole = this._blackHole ? this._blackHole.isHit(firstHit) : false;
    const hitRealityPixel = this._realityPixelField ? this._realityPixelField.isHit(firstHit) : false;
    const hoveredCube = !hitTorus && !hitChing && !hitSaucer && !hitToggle && !hitSlime && !hitAchievements && !hitBlackHole && !hitRealityPixel && firstHit
      ? firstHit
      : null;

    // Nav hover preview lights up the matching object as if it were hovered.
    const activeTorus = (hitTorus || previewTarget === '/torus') && !isFocused;
    const activeChing = (hitChing || previewTarget === '/chingsphere') && !isFocused;
    const activeSaucer = (hitSaucer || previewTarget === '/flyingsaucer') && !isFocused && !isCockpitActive;
    const activeToggle = (hitToggle || previewTarget === 'theme') && !isFocused && !isCockpitActive;
    const activeSlime = (hitSlime || previewTarget === '/slime') && !isFocused && !isCockpitActive;
    const activeAchievements = (hitAchievements || previewTarget === '/achievements') && !isFocused && !isCockpitActive;
    const activeBlackHole = hitBlackHole && !isFocused && !isCockpitActive;
    // Nav hover preview lights up the first copy as if it were hovered.
    const activeRealityPixel = (hitRealityPixel || previewTarget === '/realitypixel')
      && !isFocused && !isCockpitActive;

    this._torusKnot.applyHover(activeTorus);
    if (this._chingSphere) this._chingSphere.applyHover(activeChing);
    this._saucer.applyHover(activeSaucer);
    if (this._themeToggle) this._themeToggle.applyHover(activeToggle);
    if (this._slime) this._slime.applyHover(activeSlime);
    if (this._achievementGateway) this._achievementGateway.applyHover(activeAchievements);
    if (this._blackHole) this._blackHole.applyHover(activeBlackHole);
    if (this._realityPixelField) {
      this._realityPixelField.applyHover(
        activeRealityPixel
          ? (hitRealityPixel
            ? this._realityPixelField.itemForHit(firstHit)
            : this._realityPixelField.previewItem)
          : null,
      );
    }

    // Cursor management (pointer hits only so a keyboard-focused nav link
    // doesn't change the cursor)
    if (isMarkerDragging) {
      document.body.style.cursor = 'grabbing';
    } else if (hitToggle && !isFocused && !isCockpitActive) {
      document.body.style.cursor = 'pointer';
    } else if (hitSaucer && !isFocused && !isCockpitActive) {
      document.body.style.cursor = 'pointer';
    } else if (hitChing && !isFocused && !isCockpitActive) {
      document.body.style.cursor = 'pointer';
    } else if (hitSlime && !isFocused && !isCockpitActive) {
      document.body.style.cursor = 'pointer';
    } else if (hitAchievements && !isFocused && !isCockpitActive) {
      document.body.style.cursor = 'pointer';
    } else if (hitRealityPixel && !isFocused && !isCockpitActive) {
      document.body.style.cursor = 'pointer';
    } else if (!hitTorus && !hoveredCube) {
      document.body.style.cursor = '';
    }

    return {
      hoveredCube,
      hitTorus: activeTorus,
      hitChing: activeChing,
      hitSaucer: activeSaucer,
      hitToggle: activeToggle,
      hitSlime: activeSlime,
      hitAchievements: activeAchievements,
      hitBlackHole: activeBlackHole,
      hitRealityPixel: activeRealityPixel,
    };
  }
}
