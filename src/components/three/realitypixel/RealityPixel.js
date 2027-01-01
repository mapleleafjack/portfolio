import * as THREE from 'three';
import { DURATION, EXPLODED_TIME, pose } from './geometry.js';
import { jewel } from './jewel.js';
import { traces } from './traces.js';
import { createLoopPlayback } from './playback.js';

export { DURATION, EXPLODED_TIME };

// Canonical explore camera direction: face-on, as the piece was authored.
export const EXPLORE_CAMERA_DIR = new THREE.Vector3(0, 0, 1);
// Outer extent of the pendant plus its orbiting lights, used to frame it.
export const EXPLORE_RADIUS = 1.4;
// The piece is authored at unit scale; the explore camera is framed around it
// so the lighting distances in the gold shader match the original piece.
const SCALE = 1;

const _worldPos = new THREE.Vector3();

/**
 * Reality Pixel in its focused explore view.
 *
 * The galaxy idle view shows the scattered wireframe field instead; this
 * golden pendant is only visible while exploring. It starts at the exploded
 * icosahedron (the geometry that was clicked) and loops the full 20 s
 * animation between its two orbiting lights.
 */
export default class RealityPixel {
  /**
   * @param {THREE.Group} parentGroup — sceneGroup to add the pendant to
   */
  constructor(parentGroup) {
    this.parentGroup = parentGroup;

    this.group = new THREE.Group();
    this.group.visible = false;
    this.group.scale.setScalar(SCALE);
    parentGroup.add(this.group);

    this._model = new THREE.Group();
    this.group.add(this._model);

    this._uniforms = {
      uPhase: { value: 0 },
      uOpen: { value: 0 },
      uPulse: { value: 0 },
      uPixels: { value: 1 },
      uDepthRef: { value: 5.2 },
      uLampA: { value: new THREE.Vector3() },
      uLampB: { value: new THREE.Vector3() },
    };

    this._drawJewel = jewel(this._model, this._uniforms);
    this._drawTraces = traces(this.group, this._model, this._uniforms, {
      anchor: this.group,
    });

    // Starting at the exploded pose continues from the clicked wireframe.
    this._playback = createLoopPlayback(DURATION, { startAt: EXPLODED_TIME });
  }

  get time() { return this._playback.time; }

  getWorldPosition() {
    return this.group.getWorldPosition(new THREE.Vector3());
  }

  setVisible(visible) {
    this.group.visible = visible;
  }

  /**
   * Advance the full loop and redraw the jewel and its orbiting lights.
   * @param {THREE.Camera} camera
   * @param {number} dt — delta time in seconds
   * @param {THREE.WebGLRenderer} renderer — for the drawing-buffer height
   */
  update(camera, dt, renderer) {
    if (!this.group.visible) return;
    this._playback.advance(dt);

    const t = this._playback.time;
    const s = pose(t);
    this._model.rotation.copy(s.rotation);
    this._model.scale.setScalar(s.size);

    // The composer renders at the drawing-buffer resolution, which is what
    // gl_PointSize is measured in.
    const halfFov = THREE.MathUtils.degToRad(camera.fov) / 2;
    this._uniforms.uPixels.value =
      (renderer.domElement.height * camera.zoom) / (2 * Math.tan(halfFov));
    this._uniforms.uPhase.value = s.a;
    this._uniforms.uOpen.value = s.open;
    this._uniforms.uPulse.value = s.pulse;

    const nodes = this._drawJewel(s);
    // Lamps are positioned in the pendant's frame; world matrices must be
    // current before projecting them into the shader's view space and depth.
    this.group.updateWorldMatrix(true, false);
    camera.updateMatrixWorld();
    this.group.getWorldPosition(_worldPos);
    this._uniforms.uDepthRef.value = camera.position.distanceTo(_worldPos);
    this._drawTraces(t, s, nodes, camera);
  }

  dispose() {
    const resources = new Set();
    this.group.traverse((object) => {
      if (object.geometry) resources.add(object.geometry);
      if (object.material) resources.add(object.material);
      if (object.isInstancedMesh) resources.add(object);
    });
    for (const resource of resources) resource.dispose();
    this.parentGroup.remove(this.group);
  }
}
