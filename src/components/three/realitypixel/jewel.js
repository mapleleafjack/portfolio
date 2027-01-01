import * as THREE from 'three';
import { geometryAt } from './geometry.js';
import { goldVertex, goldFragment } from './surfaces.js';

const V = THREE.Vector3;
const Y = new V(0,1,0);
const Z = new V(0,0,1);
const { cos, sin }=Math;

function wire() {
  // A round wire with a short, turned shoulder on either end.
  const shoulder=[[.94,0],[.94,.029],[1.25,.036],[1.27,.044],[1,.052],[.96,.09]];
  const profile=shoulder.concat(shoulder.slice().reverse().map(([r,t])=>[r,1-t]));
  return new THREE.LatheGeometry(profile.map(([r,t]) => new THREE.Vector2(r,t-.5)),16);
}

function batch(parent,geometry,amount,material) {
  const finish=new THREE.InstancedBufferAttribute(new Float32Array(amount*3),3);
  geometry.setAttribute('aFinish',finish);
  const group=new THREE.InstancedMesh(geometry,material,amount);
  group.frustumCulled=false;
  group.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  parent.add(group);
  const scratch=new THREE.Object3D(), dir=new V();
  return {
    reset(){ group.count=0; },
    put(center,x,y,z,normal,kind,metal,axis=Y) {
      scratch.position.copy(center);
      scratch.scale.set(x,y,z);
      scratch.quaternion.setFromUnitVectors(axis,normal);
      scratch.updateMatrix();
      const i=group.count++;
      group.setMatrixAt(i,scratch.matrix);
      finish.setXYZ(i,metal,i+1.37,kind);
    },
    link(a,b,r,metal) {
      dir.subVectors(b,a);
      const length=dir.length();
      if(length<.00001 || r<.00001) return;
      const mid=scratch.position.lerpVectors(a,b,.5);
      this.put(mid,r,length,r,dir.normalize(),0,metal);
    },
    bead(p,r,metal=1) {this.put(p,r,r,r,Y,1,metal);},
    commit() {group.instanceMatrix.needsUpdate=true;finish.needsUpdate=true;}
  };
}

export function jewel(parent,uniforms) {
  const start=Array.from({length:35},()=>new THREE.Vector4());
  const end=Array.from({length:35},()=>new THREE.Vector4());
  const metal = new THREE.ShaderMaterial({
    vertexShader:goldVertex, fragmentShader:goldFragment,
    uniforms:{ ...uniforms,uStart:{value:start},uEnd:{value:end} }
  });
  const bars=batch(parent,wire(),76,metal);
  const beads=batch(parent,new THREE.SphereGeometry(1,18,12),58,metal);
  const rings=batch(parent,new THREE.TorusGeometry(1,.16,8,32),12,metal);
  const gems=batch(parent,new THREE.IcosahedronGeometry(1,0),16,metal);
  const inner=geometryAt({open:1,shift:1,lobe:.5});
  const q=new THREE.Quaternion(), unit=new V();
  const mini=inner.nodes.map(()=>new V());

  return function draw(s){
    const {nodes,segments,tips}=geometryAt(s);
    bars.reset();beads.reset();rings.reset();gems.reset();
    segments.forEach(({a,b,r,kind},i) => {
      const warmth={spoke:.50,rim:.83,star:.72,pentagram:1};
      bars.link(a,b,r,warmth[kind]);
      start[i].set(a.x,a.y,a.z,r*r);
      end[i].set(b.x,b.y,b.z,1/Math.max(.0000001,a.distanceToSquared(b)));
    });
    for (let j=segments.length;j<35;j++){
      start[j].set(0,0,0,0); end[j].set(0,0,0,0);
    }

    nodes.forEach((p,i)=>{
      const polar=i>9, face=i%2?-1:1;
      // The ten small finials become the vertices when the lattice opens.
      unit.set(0,0,face).lerp(p.clone().normalize(),s.open).normalize();
      const d=polar? .043-.010*s.open : .031;
      beads.bead(p,d,polar ? .97:.79);
      const offset=p.clone().addScaledVector(unit,.005);
      rings.put(offset,d*1.04,d*1.04,d*1.04,unit,1,.55,Z);
      gems.put(p.clone().addScaledVector(unit,d*.80),d*.63,d*.63,d*.63,unit,1,1);
    });
    for(const p of tips) beads.bead(p,.018*Math.sqrt(sin(Math.PI*s.shift)),1);

    // One miniature repeating cell, with an independent orientation.
    if (s.core>.001) {
      q.setFromEuler(new THREE.Euler(s.a*2,-s.a*3,s.a));
      const size=.31*s.core;
      mini.forEach((v,i)=>{
        v.copy(inner.nodes[i]).multiplyScalar(size).applyQuaternion(q);
        beads.bead(v,.012*s.core);
      });
      inner.segments.forEach((seg,i)=>{
        const a=mini[inner.nodes.indexOf(seg.a)];
        const b=i%3===2 ? mini[(Math.floor(i/3)+1)%10] : mini[inner.nodes.indexOf(seg.b)];
        bars.link(a,b,.0059*s.core,.97);
      });
      const r=.092*s.core;
      gems.put(new V(),r,r,r,unit.set(.5*sin(s.a),cos(s.a),1).normalize(),1,1);
    }
    bars.commit();beads.commit();rings.commit();gems.commit();
    return nodes;
  };
}

