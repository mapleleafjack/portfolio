// Reality Pixel • all positions are in units of the photographed outer radius.
import * as THREE from 'three';

export const DURATION = 20;
// Midpoint of the loop: the fully opened ("exploded") icosahedron.
export const EXPLODED_TIME = DURATION / 2;
export const TAU = 2 * Math.PI;
export const phaseOf = t => ((t % DURATION) + DURATION) % DURATION / DURATION;
export const ease = (a,b,x) => {
  const u = THREE.MathUtils.clamp((x-a)/(b-a), 0, 1);
  return u*u*(3-2*u);
};
const { sin, cos, PI, sqrt } = Math;
const V = THREE.Vector3;

export function pose(t) {
  const f = phaseOf(t), a = TAU*f;
  const lobe = Math.min(f,1-f);
  const open = ease(.162,.378,lobe);
  const shift = ease(.182,.355,lobe);
  const core = ease(.216,.379,lobe);
  const arc = ease(.093,.907,f);
  const angle = TAU*arc + .195*sin(a) + .036*sin(2*a);
  const rotation = new THREE.Euler(
    -.055 + .111*sin(2*a) + open*(.42 + .21*sin(3*a+.35)),
    angle,
    .088*sin(a) + .26*open*sin(a-.8), 'YXZ'
  );
  const pulse = Math.exp(-Math.pow((lobe-.165)/.024,2));
  return { f,a,lobe,open,shift,core,rotation,pulse,
    size: (1-.105*open)*(1+.013*sin(2*a)) };
}

// Vertex 0 points up. Even/odd vertices form the two staggered pentagons.
// With ring radius 1, heights ±1/2 and poles ±sqrt(5)/2 give a regular
// icosahedron. Pairing every 3rd point slides to every 1st during the lift.
export function geometryAt(s) {
  const { open, shift } = s;
  const z = .016 + .484*open;
  const polarZ = .027 + (sqrt(5)/2-.027)*open;
  const nodes = [];
  for (let i=0; i<10; ++i) {
    const a = i*PI/5;
    nodes.push(new V(sin(a),cos(a),i%2 ? -z : z));
  }
  nodes.push(new V(0,0,polarZ), new V(0,0,-polarZ));
  const segments = [];
  const tips = [];
  const add = (a,b,r,kind) => segments.push({a,b,r,kind});
  for(let i=0;i<10;i++) {
    add(nodes[i],nodes[(i+2)%10],.015,'rim');
    add(nodes[i],nodes[10+(i%2)], .011+.0035*open,'spoke');
    // The joint rides along the opposite rail, never leaving the frame.
    const end = new V().lerpVectors(nodes[(i+3)%10],nodes[(i+1)%10],shift);
    add(nodes[i],end,.0135+.001*open,'star');
    if (shift>0 && shift<1) tips.push(end);
  }
  // Release the five-pointed star into the bright core, bringing it back
  // along the same paths as the two pentagons align again.
  const dissolve = ease(.168,.32,s.lobe);
  const innerR = 1-dissolve;
  if (innerR>.0001) {
    const p = [];
    for (let j=0;j<5;j++) {
      const a = (j+dissolve)*TAU/5;
      p.push(new V(innerR*sin(a),innerR*cos(a),.033*innerR));
    }
    for (let j=0;j<5;j++) add(p[j],p[(j+2)%5],.015*Math.sqrt(innerR),'pentagram');
  }
  return {nodes,segments,tips};
}

// Two paths through a single point. The exact 20 s period keeps the trails
// continuous across the loop boundary, including when time is scrubbed.
export function lightPosition(t,id,out = new V()) {
  const u=phaseOf(t), p=u*TAU, l=Math.min(u,1-u);
  const blend = ease(.165,.32,l);
  const r = (1-ease(.008,.165,l))*(1.02+.025*cos(10*p))
          + blend*(1.19+.055*sin(p*6+id*.5));
  const a = 2*p + .52*sin(2*p) + id*PI + .13*blend*sin(3*p+id);
  const q = .24 + .62*blend;
  out.set(r*sin(a), r*cos(a)*cos(q), r*cos(a)*sin(q));
  out.applyAxisAngle(zAxis,.15+blend*.46*sin(p*2+id*1.8));
  out.z += .09*(1-blend);
  return out;
}
const zAxis = new V(0,0,1);
