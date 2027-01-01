// Shader colours are authored in display space like the standalone Reality
// Pixel piece. The galaxy scene renders through a linear EffectComposer and
// OutputPass encodes to sRGB, so every fragment decodes back to linear first.

export const goldVertex = `
  attribute vec3 aFinish;
  varying vec3 vN, vView, vFinish, vLocal;
  varying vec2 vUv;
  void main() {
    vec4 p=instanceMatrix*vec4(position,1.);
    vLocal=p.xyz;
    vUv=uv;
    vFinish=aFinish;
    mat3 basis=mat3(instanceMatrix);
    vec3 n=normal/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
    vN=normalMatrix*(basis*n);
    vec4 mv=modelViewMatrix*p;
    vView=-mv.xyz;
    gl_Position=projectionMatrix*mv;
  }`;

// Reflections from long softboxes, a cool rim, warm flags and two moving
// points of light. aFinish = (metal tint, highlight phase, kind).
export const goldFragment = `
  varying vec3 vN,vView,vFinish,vLocal;
  varying vec2 vUv;
  uniform float uPhase,uOpen,uPulse,uDepthRef;
  uniform vec3 uLampA,uLampB;
  uniform vec4 uStart[35], uEnd[35];
  float raised(float x, float n) {return pow(max(0.,x),n);}
  vec3 displayToLinear(vec3 c) {
    c=max(c,vec3(0.));
    return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));
  }
  vec3 studio(vec3 d) {
    vec3 amb=mix(vec3(.053,.035,.024),vec3(.44,.417,.38),.5+.5*d.y);
    float key=dot(d,vec3(-.41,.71,.572));
    float edge=dot(d,vec3(.84,.25,-.48));
    float strip=dot(d,vec3(.53,-.788,.313));
    float rim=dot(d,vec3(-.82,-.16,-.55));
    float h=dot(d,vec3(.25,.932,.262));
    float band=smoothstep(.07,.16,h)*(1.-smoothstep(.26,.37,h));
    float broad=raised(key,3.)*1.7+raised(strip,8.)*1.65;
    vec3 warm=vec3(1.,.935,.834);
    vec3 col=amb+warm*(broad+8.*raised(key,19.)+7.*raised(strip,33.)+2.8*band);
    col+=vec3(.36,1.32,2.)*(6.*raised(edge,13.)+2.*raised(rim,18.));
    float rail=abs(dot(d,vec3(.91,.379,-.174)));
    col+=vec3(3.1,2.6,2.2)*(1.-smoothstep(.012,.092,rail))*smoothstep(-.25,.62,d.z);
    col+=vec3(1.,.78,.48)*raised(-d.y,9.)*2.2;
    float flag=abs(d.y+.35+.325*d.x);
    return col*(.14+.86*smoothstep(.014,.20,flag));
  }
  float shadowing(vec3 p){
    float occ=0.;
    // A soft capsule shadow at every crossing. Distances are measured in
    // object space so the setting and shadows rotate as one piece.
    for (int i=0;i<35;i++) {
      vec3 ab=uEnd[i].xyz-uStart[i].xyz;
      vec3 ap=p-uStart[i].xyz;
      float along=clamp(dot(ab,ap)*uEnd[i].w,0.,1.);
      vec3 diff=ap-ab*along;
      float d2=dot(diff,diff);
      float v=uStart[i].w/(.00014+d2);
      occ+=min(.87,v);
    }
    return 1./(1.+.80*max(0.,occ-.68));
  }
  vec3 lamp(vec3 p,vec3 n,vec3 eye,vec3 source,vec3 tint) {
    vec3 l=source-p;
    float r2=dot(l,l);
    vec3 ld=normalize(l);
    float spec=raised(dot(normalize(ld+eye), n),31.);
    return tint*(.0019+.008*max(0.,dot(n,ld))+.17*spec)/(.009+r2);
  }
  void main() {
    vec3 n=normalize(vN), eye=normalize(vView);
    vec3 ref=reflect(-eye,n);
    float sn=sin(uPhase*2.+.4)*.32, cs=sqrt(1.-sn*sn);
    ref.xz=mat2(cs,sn,-sn,cs)*ref.xz;
    float fres=raised(1.-max(0.,dot(eye,n)),3.);
    float tint=vFinish.x;
    vec3 metal=mix(vec3(.75,.232,.035),vec3(1.,.591,.188),tint);
    vec3 f=mix(metal,vec3(1.),.35*fres);
    vec3 reflected=studio(ref);
    float ao=shadowing(vLocal);
    float drift=sin(uPhase*2.+vFinish.y*2.13+vUv.y*4.)*.18;
    float etch=1.;
    if (vFinish.z<.5) {
      // Two fine turned bands near each end of the gold wire.
      float d=min(vUv.y,1.-vUv.y);
      float ink=abs(d-.070);
      etch-=.43*(1.-smoothstep(.001,.006,ink));
      etch+=.42*(1.-smoothstep(.002,.007,abs(d-.061)));
    }
    vec3 color=reflected*f*(.66+drift)*etch;
    color+=f*vec3(.048,.047,.042);
    vec3 spark=lamp(-vView,n,eye,uLampA,vec3(1.3,.67,.23))+
               lamp(-vView,n,eye,uLampB,vec3(.36,1.,1.38));
    color+=spark+f*(.11+.41*uPulse)*exp(-4.3*length(vLocal));
    float depth=smoothstep(-.87,.81,uDepthRef-vView.z);
    float phase=vFinish.y+vUv.y*.52;
    float gleam=sin(phase+3.*uPhase);
    float distanceToCenter=length(vLocal);
    float wave=exp(-65.*pow(abs(distanceToCenter-(uPulse*.15+1.29*(1.-uPulse))),2.));
    color+=f*(.88*wave+.35*raised(gleam,14.));
    float pool=sin(2.*uPhase-.86)+vView.x*.54+vView.y*.83;
    color*=.60+(.49+.12*cos(phase))*smoothstep(-.52,.58,pool);
    color*=mix(.28,1.33,depth)*ao;
    color+=reflected*vec3(.024,.063,.097)*(1.-depth)*uOpen*ao;
    // Display-referred highlight rolloff retains the colour of the gold.
    color=pow(color/(.92+color),vec3(.54));
    gl_FragColor=vec4(displayToLinear(color),1.);
  }`;

// Stars, dust and moving glints use the same circular distance field.
// aData.x is the diameter, measured at the origin in scene units.
export const dustVertex = `
  attribute vec3 aData;
  attribute vec3 aLight;
  varying vec3 vLight;
  varying float vKind;
  uniform float uPhase,uPixels;
  void main() {
    vec4 p=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*p;
    float sz=aData.x*uPixels/max(.15,-p.z);
    gl_PointSize=max(1.,sz);
    float cycle=floor(mod(aData.y*127.,4.))+1.;
    float shimmer=1.;
    if (aData.z<1.5) shimmer=.73+.27*sin(aData.y+uPhase*cycle);
    vLight=aLight*shimmer*min(1.,sz);
    vKind=aData.z;
  }`;

export const dustFragment = `
  varying vec3 vLight;
  varying float vKind;
  vec3 displayToLinear(vec3 c) {
    c=max(c,vec3(0.));
    return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));
  }
  void main() {
    vec2 p=gl_PointCoord*2.-1.;
    float r2=dot(p,p);
    if (r2>1.) discard;
    float v=1.-r2;
    float f;
    if (vKind<.5) f=v*v;
    else if(vKind<1.5) f=.46*v*v*v+.82*exp(-17.*r2);
    else if (vKind<2.5) f=v*v*exp(-6.*sqrt(r2));
    else {
      float r=sqrt(r2);
      float crossglint=exp(-92.*abs(p.x*p.y))*exp(-5.7*r);
      f= v*v*(.95*crossglint+2.1*exp(-132.*r2)+.22*exp(-5.*r));
    }
    gl_FragColor=vec4(displayToLinear(vLight*f),1.);
  }`;
