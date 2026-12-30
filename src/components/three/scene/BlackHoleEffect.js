import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const vertexShader = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const fragmentShader = /* glsl */ `
#include <packing>

varying vec2 vUv;

uniform sampler2D uScene, uDepth;
uniform vec2 uCenter, uDiskUp;

uniform float uRadius, uAspect, uNear, uFar;
uniform float uDistance, uWorldRadius;
uniform float uInclination, uFrontSign;
uniform float uTime, uActive, uStrength;
uniform float uIntensity, uVisible;

float hash(vec2 p) {
  return fract(
    sin(dot(p, vec2(127.1, 311.7))) * 43758.5453
  );
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);

  return mix(
    mix(hash(i), hash(i+vec2(1.,0.)), f.x),
    mix(hash(i+vec2(0.,1.)), hash(i+vec2(1.,1.)), f.x),
    f.y
  );
}

float gauss(float x, float w) {
  return exp(-x*x/(w*w));
}

float viewDistance(vec2 uv) {
  return -perspectiveDepthToViewZ(
    texture2D(uDepth, uv).r,
    uNear,
    uFar
  );
}

vec3 hotColor(float heat) {
  vec3 red = vec3(1.0, .12, .025);
  vec3 amber = vec3(1.0, .42, .07);
  vec3 whiteHot = vec3(1.0, .87, .62);

  return mix(
    mix(red, amber, smoothstep(0., .6, heat)),
    whiteHot,
    smoothstep(.5, 1., heat)
  );
}

vec3 blackHole(vec3 original) {
  if (uVisible < .5) return original;

  vec2 metric = vec2(uAspect, 1.);
  vec2 q = (vUv - uCenter) * metric / max(uRadius, .00001);

  float r = length(q);

  if (r > 5.) return original;

  // Foreground occlusion
  float surfaceDepth = uDistance - uWorldRadius *
    sqrt(max(0., 1. - r*r));

  if (viewDistance(vUv) < surfaceDepth - .015*uWorldRadius)
    return original;

  // Gravitational lensing
  float falloff = 1. - smoothstep(2.0, 4.8, r);

  float bend =
    1.46 * uStrength * falloff / max(r*r, .28);

  vec2 source = q * (1. - bend);

  // Frame-dragging approximation
  float twist =
    .14 * uStrength * falloff / max(r, .65);

  mat2 spin = mat2(
    cos(twist),
    sin(twist),
    -sin(twist),
    cos(twist)
  );

  vec2 warpedUV =
    uCenter + spin * source * uRadius / metric;

  warpedUV = clamp(
    warpedUV,
    vec2(.001),
    vec2(.999)
  );

  vec3 bg = texture2D(uScene, warpedUV).rgb;

  if (viewDistance(warpedUV) < uDistance - uWorldRadius)
    bg = original;

  // Disk orientation
  vec2 axis = vec2(uDiskUp.y, -uDiskUp.x);

  vec2 d = vec2(
    dot(q, axis),
    dot(q, uDiskUp)
  );

  float angle = atan(d.y, d.x);

  // Event horizon
  float horizon = 1. - smoothstep(.985, 1.012, r);

  vec3 c = mix(
    bg,
    vec3(.0002),
    horizon
  );

  // IDLE: subtle photon ring and turbulent dust

  float rim = gauss(r - 1.034, .027);

  float wisps = noise(
    vec2(
      angle * 19. + uTime * .1,
      r * 47.
    )
  );

  float haze =
    gauss(r - 1.19, .23) * (.32 + .68 * wisps);

  c += (rim * .055 + haze * .028)
    * vec3(.60, .65, .70)
    * (1. - horizon);

  // ACTIVE: gravitationally lensed photon ring

  float side = d.y / max(r, .01) * uFrontSign;

  float upper = smoothstep(-.45, .65, side);

  float beaming = .83 + .32 * cos(angle + .7);

  float arcR =
    1.075 + .17 * pow(abs(side), 1.35);

  float arcFine = .65 + .35 * noise(
    vec2(
      angle * 15. - uTime * .27,
      r * 85.
    )
  );

  float arcCore = gauss(
    r - arcR,
    .035 + .035 * upper
  );

  float arcLayers =
    gauss(r - arcR - .085, .095)
    * (.33 + .67 * arcFine);

  float arcGlow = gauss(
    r - arcR,
    .25 + .14 * upper
  );

  vec3 arcColor = hotColor(.17 + .83 * upper);

  vec3 arc = arcColor * (
    arcCore * (2.9 + 3.1 * upper)
    + arcLayers * (.6 + 1.2 * upper)
    + arcGlow * (.13 + .48 * upper)
  ) * beaming;

  c += arc
    * uActive
    * uIntensity
    * (1. - horizon);

  // ACTIVE: tilted accretion disk

  float inclination = max(.075, uInclination);

  vec2 diskPlane = vec2(
    d.x,
    d.y / inclination
  );

  float dr = length(diskPlane);

  float da = atan(
    diskPlane.y,
    diskPlane.x
  );

  float front = smoothstep(
    -.03,
    .03,
    -d.y * uFrontSign
  );

  float occlusion = mix(
    1. - horizon,
    1.,
    front
  );

  float diskMask =
    smoothstep(1.17, 1.35, dr)
    * (1. - smoothstep(2.9, 3.75, dr));

  // Rotating plasma turbulence

  float shear =
    da * 2. - uTime * .75 + dr * 6.;

  float streak = noise(
    vec2(dr * 48., shear * 2.0)
  );

  float fine = noise(
    vec2(dr * 112., shear)
  );

  float bands =
    .52 + .28 * streak + .20 * fine;

  float heat =
    1. - smoothstep(1.25, 3.5, dr);

  float density =
    exp(-max(dr - 1.3, 0.) * 1.25);

  float asymmetry =
    .7 + .6 * smoothstep(-2.3, 2.3, d.x);

  vec3 disk = hotColor(pow(heat, .62))
    * diskMask
    * density
    * bands
    * asymmetry
    * (2.4 + 4.0 * heat);

  // Soft light bleed around the disk

  float belt =
    gauss(d.y, .12 + .14 * abs(d.x))
    * exp(-abs(d.x) * .51)
    * (1. - smoothstep(2.8, 4.6, abs(d.x)));

  vec3 diskGlow =
    vec3(1., .32, .075)
    * belt
    * (.17 + .12 * wisps);

  // Front side of the disk crosses the event horizon

  c = mix(
    c,
    c * (1. - .72 * diskMask * front * occlusion),
    uActive
  );

  c += (
    disk + diskGlow * (1. - horizon * .55)
  ) * occlusion * uActive * uIntensity;

  // Ambient warm glow

  c += hotColor(.44)
    * gauss(r - 1.25, .72)
    * .06
    * uActive
    * uIntensity
    * (1. - horizon);

  return max(c, vec3(0.));
}

void main() {
  vec3 original = texture2D(uScene, vUv).rgb;

  gl_FragColor = vec4(blackHole(original), 1.);

  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// The lensing extent in the shader reaches 5× the event-horizon radius.
const LENS_RADIUS = 5;

/**
 * Black hole screen-space post-processing pass.
 *
 * Inserted after the scene RenderPass (so it can read the scene colour and
 * depth) and before bloom (so the accretion disk glows). The anchor is a
 * Three.js Object3D; its local +Y axis represents the disk normal.
 */
export default class BlackHoleEffect extends Pass {
  constructor() {
    super();
    this.enabled = false;

    const U = (value) => ({ value });

    this.uniforms = {
      uScene: U(null),
      uDepth: U(null),

      uCenter: U(new THREE.Vector2(0.5, 0.5)),
      uDiskUp: U(new THREE.Vector2(0, 1)),

      uRadius: U(0.12),
      uAspect: U(1),

      uNear: U(0.1),
      uFar: U(100),

      uDistance: U(8),
      uWorldRadius: U(1),

      uInclination: U(0.2),
      uFrontSign: U(1),

      uTime: U(0),
      uActive: U(0),
      uStrength: U(1),
      uIntensity: U(1),
      uVisible: U(0),
    };

    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      toneMapped: true,
    });

    this._fsQuad = new FullScreenQuad(this.material);

    this.world = new THREE.Vector3();
    this.view = new THREE.Vector3();
    this.projected = new THREE.Vector3();
    this.normal = new THREE.Vector3();
    this.scale = new THREE.Vector3();
    this.rotation = new THREE.Quaternion();

    this.active = 0;
  }

  /**
   * Update the screen-space anchor uniforms from the 3D camera and object.
   * Call once per frame before the composer renders.
   */
  update(
    camera,
    anchor,
    {
      delta = 1 / 60,
      time = 0,
      radius = 1,
      active = false,
      strength = 1,
      intensity = 1,
      transitionSpeed = 4.5,
    } = {},
  ) {
    if (!anchor || !camera.isPerspectiveCamera) {
      this.enabled = false;
      return;
    }

    camera.updateMatrixWorld();
    anchor.updateWorldMatrix(true, false);

    anchor.getWorldPosition(this.world);
    anchor.getWorldScale(this.scale);
    anchor.getWorldQuaternion(this.rotation);

    const wr = radius * Math.max(
      Math.abs(this.scale.x),
      Math.abs(this.scale.y),
      Math.abs(this.scale.z),
    );

    this.view.copy(this.world).applyMatrix4(camera.matrixWorldInverse);
    this.projected.copy(this.world).project(camera);

    this.normal
      .set(0, 1, 0)
      .applyQuaternion(this.rotation)
      .transformDirection(camera.matrixWorldInverse);

    const dist = -this.view.z;
    const U = this.uniforms;

    const visible = dist > wr && wr > 0;
    U.uVisible.value = visible ? 1 : 0;

    U.uCenter.value.set(
      this.projected.x * 0.5 + 0.5,
      this.projected.y * 0.5 + 0.5,
    );

    U.uRadius.value =
      0.5 *
      camera.projectionMatrix.elements[5] *
      wr /
      Math.sqrt(Math.max(dist * dist - wr * wr, 0.0001));

    U.uAspect.value = camera.aspect;

    U.uDistance.value = dist;
    U.uWorldRadius.value = wr;

    U.uNear.value = camera.near;
    U.uFar.value = camera.far;

    U.uDiskUp.value.set(this.normal.x, this.normal.y);
    if (U.uDiskUp.value.lengthSq() < 0.00001) {
      U.uDiskUp.value.set(0, 1);
    } else {
      U.uDiskUp.value.normalize();
    }

    U.uInclination.value = Math.abs(this.normal.z);
    U.uFrontSign.value = this.normal.z >= 0 ? 1 : -1;

    U.uTime.value = time;
    U.uStrength.value = strength;
    U.uIntensity.value = intensity;

    this.active = THREE.MathUtils.damp(
      this.active,
      active ? 1 : 0,
      transitionSpeed,
      delta,
    );
    U.uActive.value = this.active;

    // Skip the full-screen pass when the lensing area is off-screen.
    const cx = U.uCenter.value.x;
    const cy = U.uCenter.value.y;
    const dx = cx < 0 ? -cx : cx > 1 ? cx - 1 : 0;
    const dy = cy < 0 ? -cy : cy > 1 ? cy - 1 : 0;
    const minR =
      Math.hypot(dx * camera.aspect, dy) /
      Math.max(U.uRadius.value, 0.00001);

    this.enabled = visible && minR <= LENS_RADIUS;
  }

  render(renderer, writeBuffer, readBuffer) {
    const U = this.uniforms;
    U.uScene.value = readBuffer.texture;
    U.uDepth.value = readBuffer.depthTexture;
    U.uAspect.value = readBuffer.width / Math.max(1, readBuffer.height);

    this._fsQuad.material = this.material;

    if (this.renderToScreen) {
      renderer.setRenderTarget(null);
    } else {
      renderer.setRenderTarget(writeBuffer);
      if (this.clear) {
        renderer.clear(
          renderer.autoClearColor,
          renderer.autoClearDepth,
          renderer.autoClearStencil,
        );
      }
    }

    this._fsQuad.render(renderer);
  }

  dispose() {
    this.material.dispose();
    this._fsQuad.dispose();
  }
}
