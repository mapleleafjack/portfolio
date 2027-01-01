// The two orbiting lights and their trails, sampled from the same periodic
// functions as their heads. No frame history is needed even when seeking
// backwards.
import * as THREE from 'three';
import { TAU, lightPosition, ease } from './geometry.js';
import { dustVertex, dustFragment } from './surfaces.js';

const { sin, cos, pow, sqrt } = Math;
const V = THREE.Vector3;
const amber = [1, .54, .183], frost = [.18, .76, 1], ivory = [1, .84, .58];
const pearl = [.65, .93, 1], white = [1, .975, .9];

function randomStream(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function specks(parent, capacity, uniforms, { depthTest = true, dynamic = false, sizeScale = 1 } = {}) {
  const geo = new THREE.BufferGeometry();
  const attrib = () => new THREE.BufferAttribute(new Float32Array(capacity * 3), 3)
    .setUsage(dynamic ? THREE.DynamicDrawUsage : THREE.StaticDrawUsage);
  const pos = attrib(), amp = attrib(), meta = attrib();
  geo.setAttribute('position', pos);
  geo.setAttribute('aData', meta);
  geo.setAttribute('aLight', amp);
  const mat = new THREE.ShaderMaterial({
    uniforms, vertexShader: dustVertex, fragmentShader: dustFragment, depthWrite: false,
    depthTest, blending: THREE.AdditiveBlending, transparent: true,
  });
  const object = new THREE.Points(geo, mat);
  object.frustumCulled = false;
  object.renderOrder = depthTest ? 5 : 8;
  parent.add(object);
  let i = 0;
  function push(p, rgb, intensity, d, kind = 0, phase = 0) {
    if (intensity < .00015 || d < .0001) return;
    pos.setXYZ(i, p.x, p.y, p.z);
    meta.setXYZ(i, d * sizeScale, phase, kind);
    amp.setXYZ(i, rgb[0] * intensity, rgb[1] * intensity, rgb[2] * intensity);
    ++i;
  }
  return {
    object, push, commit() {
      pos.needsUpdate = meta.needsUpdate = amp.needsUpdate = true;
      geo.setDrawRange(0, i); i = 0;
    },
  };
}

/**
 * @param {THREE.Object3D} parent — frame for the trails and flares
 * @param {THREE.Object3D} model — rotated/scaled jewel group (local node flares)
 * @param {object} uniforms — shared shader uniforms (uLampA/uLampB are updated)
 * @param {{ anchor?: THREE.Object3D, sizeScale?: number }} [opts] — anchor is
 *   the object whose local space the lamps live in; sizeScale keeps point
 *   sprites proportional when the object is scaled down for the galaxy.
 */
export function traces(parent, model, uniforms, { anchor = parent, sizeScale = 1 } = {}) {
  const trail = specks(parent, 1900, uniforms, { depthTest: true, dynamic: true, sizeScale });
  const flare = specks(parent, 72, uniforms, { depthTest: false, dynamic: true, sizeScale });
  const localFlare = specks(model, 62, uniforms, { depthTest: false, dynamic: true, sizeScale });
  const origin = new V(), p = new V();
  const lamps = [new V(), new V()];
  const rand = randomStream(17253);
  const motes = Array.from({ length: 328 }, () => {
    const az = TAU * rand(), h = rand() * 1.7 - .85;
    return {
      dir: new V(sqrt(1 - h * h) * sin(az), sqrt(1 - h * h) * cos(az), h),
      size: rand(), speed: rand(), tint: rand() < .45 ? pearl : ivory,
    };
  });
  return (t, s, nodes, camera) => {
    const { a, open, pulse } = s;
    for (let id = 0; id < 2; ++id) {
      const tint = id === 0 ? amber : frost, shine = id === 0 ? ivory : pearl;
      const head = lightPosition(t, id, lamps[id]);
      const length = 1.28 + .72 * open;
      for (let i = 0; i < 410; i++) {
        const f = i / 410, w = pow(1 - f, 2);
        lightPosition(t - length * f, id, p);
        const brightness = (.75 + .25 * open) * w * (.22 + .78 * ease(.1, .74, p.length()));
        trail.push(p, tint, brightness * .48, .0025 + .016 * w, 0);
        if (i % 5 === 0) trail.push(p, tint, brightness * .25, .085 * w + .027, 2);
        if (i % 2 === 0) {
          const d = (.007 + .100 * f) * sin(i * 71.45);
          p.x += d * cos(i * 3.25 + a); p.y += d * sin(i * 6.066 + a);
          p.z += d * sin(i * 32.58);
          trail.push(p, shine, w * (.38 + .3 * sin(i * 51.2)), .005 + .009 * w, 1, i);
        }
      }
      const gain = .86 + .14 * cos(a * 5 + id);
      flare.push(head, tint, .67 * gain, .62, 2);
      flare.push(head, tint, 1.18 * gain, .22, 2);
      flare.push(head, shine, .94 * gain, .153, 3);
      flare.push(head, white, 1.2, .028, 0);
    }
    uniforms.uLampA.value.copy(lamps[0]).applyMatrix4(anchor.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
    uniforms.uLampB.value.copy(lamps[1]).applyMatrix4(anchor.matrixWorld).applyMatrix4(camera.matrixWorldInverse);

    // A brief outward wave of sparks at each convergence.
    for (const instant of [3.3, 16.7]) {
      const u = (t - instant) / 3.18;
      if (u <= 0 || u >= 1) continue;
      const e = 1 - pow(1 - u, 2.65);
      for (const m of motes) {
        p.copy(m.dir).multiplyScalar((.22 + 1.27 * m.speed) * e);
        trail.push(p, m.tint, pow(1 - u, 1.55) * (.12 + .74 * m.size), .004 + .013 * m.size, 1, m.speed * 71);
      }
    }
    for (let i = 0; i < 12; i++) {
      const t0 = TAU * (i + (i % 2) * 3) / 12;
      const h = pow(.5 + .5 * cos(a * 3 - t0), 18);
      const pt = nodes[i];
      const base = i < 10 ? .15 : .12 * open;
      localFlare.push(pt, ivory, base + .55 * h, .125 + .16 * h, 2);
      localFlare.push(pt, ivory, .58 * h, .23, 3);
    }
    const glow = .41 + pulse * .58 + .49 * open;
    flare.push(origin, amber, .46 * glow, .90, 2);
    flare.push(origin, ivory, .64 * glow, .32, 2);
    flare.push(origin, white, .51 * glow, .16, 3);
    localFlare.commit(); trail.commit(); flare.commit();
  };
}
