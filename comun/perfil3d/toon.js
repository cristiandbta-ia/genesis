// Pintura en línea gruesa: la luz cae en tonos planos, con las mismas mezclas del avatar de Génesis (sombra a violeta, luz a crema),
// y cada pieza lleva su contorno. Los colores se escriben tal cual, en sRGB.
import { THREE } from './formas.js';
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C3 = h => { const n = parseInt(h.slice(1), 16); return V3((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
export const TINTA = '#170A2C', NF = 6, U = { uT: { value: 0 }, uPx: { value: 1 }, uDp: { value: 1 } };
/** La luz: la comparten todas las piezas de una figura */
export const ambiente = ({ sol = [.4, .8, .45], luz = '#fff3e0', som = '#2A1250', hon = '#200C42', bri = '#FFE9CF', nie = '#3a2166', nd = [22, 60], rim = '#FF8463', kr = .5, ks = .38 } = {}) => ({
  uSol: { value: V3(...sol).normalize() }, uLuz: { value: C3(luz) }, uSom: { value: C3(som) }, uHon: { value: C3(hon) }, uBri: { value: C3(bri) }, uNie: { value: C3(nie) }, uND: { value: new THREE.Vector2(...nd) }, uRim: { value: C3(rim) }, uKR: { value: kr }, uKS: { value: ks },
  uFP: { value: Array.from({ length: NF }, () => new THREE.Vector4(0, -99, 0, 1)) }, uFC: { value: Array.from({ length: NF }, () => V3()) }, uCorte: { value: new THREE.Vector4(0, 0, 0, 1) }, ...U,
});
const VS = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
attribute vec4 aCol; varying vec3 vC, vN, vW, vL; varying float vM; uniform float uT;
void main(){
  vC=aCol.rgb; vM=floor(aCol.a*10.2+.5); vL=position; vec3 transformed=position; vec3 objectNormal=normal;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec3 p=transformed; vec3 n=objectNormal;
  vec4 w=modelMatrix*vec4(p,1.);
  if(vM>3.5&&vM<4.5) w.xyz+=vec3(sin(uT*1.3+w.x*.7+w.z*.5),.4*sin(uT*1.7+w.x),cos(uT*1.1+w.z*.8))*.022;
  if(vM>4.5&&vM<5.5) w.xyz+=vec3(.3*sin(uT*2.1+w.x*2.3),0.,sin(uT*2.6+w.x*3.1+w.y*4.))*.035;
  vN=normalize(mat3(modelMatrix)*n); vW=w.xyz; vec3 transformedNormal=normalize(mat3(viewMatrix)*vN); vec4 worldPosition=w;
  #include <shadowmap_vertex>
  gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = /* glsl */`
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
// Sombra con 4 muestras y borde parejo: alcanza para tonos planos y pesa mucho menos que la de three
float sua(sampler2D m,vec2 s,vec4 c,float b){ vec3 p=c.xyz/c.w; p.z+=b; if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.) return 1.; vec2 u=p.xy*s-.5,f=fract(u),t=1./s,q=(floor(u)+.5)*t; float a=step(p.z,unpackRGBAToDepth(texture2D(m,q))),d=step(p.z,unpackRGBAToDepth(texture2D(m,q+vec2(t.x,0.)))),e=step(p.z,unpackRGBAToDepth(texture2D(m,q+vec2(0.,t.y)))),g=step(p.z,unpackRGBAToDepth(texture2D(m,q+t))); return mix(mix(a,d,f.x),mix(e,g,f.x),f.y); }
float sombra(){ float s=1.;
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  DirectionalLightShadow q;
  #pragma unroll_loop_start
  for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) { q = directionalLightShadows[ i ]; s *= receiveShadow ? smoothstep( .3, .7, sua( directionalShadowMap[ i ], q.shadowMapSize, vDirectionalShadowCoord[ i ], q.shadowBias ) ) : 1.; }
  #pragma unroll_loop_end
#endif
  return s; }
varying vec3 vC, vN, vW, vL; varying float vM;
uniform vec3 uSol,uLuz,uSom,uHon,uBri,uNie,uRim,uDes; uniform vec2 uND; uniform vec4 uFP[NF],uCorte; uniform vec3 uFC[NF]; uniform float uT,uKR,uKS,uKD;
#ifdef CARA
uniform sampler2D uCara; uniform vec4 uCaja; uniform float uZ;
#endif
#ifdef LADO
uniform sampler2D uLado; uniform vec4 uCajaL;
#endif
void main(){
  if(dot(vW,uCorte.xyz)>uCorte.w) discard;
  vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; vec3 V=normalize(cameraPosition-vW); vec3 b=vC; float ojo=0.,ojo2=0.;
  #ifdef CARA
  { vec2 q=(vL.xy-uCaja.xy)/uCaja.zw; if(vM>5.5&&vM<6.5&&vL.z>uZ&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ vec4 t=texture2D(uCara,q); b=mix(b,t.rgb/max(t.a,.001),t.a); ojo=t.a; } }
  #endif
  #ifdef LADO
  if(vM>6.5&&vM<7.5){ vec4 t=texture2D(uLado,(vL.zy-uCajaL.xy)/uCajaL.zw); b=mix(b,t.rgb/max(t.a,.001),t.a); }
  #endif
  float h=dot(N,uSol)*.5+.5,w=fwidth(h)+.01,s=sombra();
  float lit=smoothstep(.5-w,.5+w,h)*s, hondo=1.-smoothstep(.2-w,.2+w,h); if(vM>5.5&&vM<6.5){ lit=max(lit,.66); hondo*=.25; } lit=mix(lit,max(lit,.8),ojo);
  vec3 c=mix(b,uSom,uKS*(1.-ojo*.4)); c=mix(c,mix(b,uHon,.56),hondo*.65*(1.-ojo)); c=mix(c,b*uLuz,lit);
  c=mix(c,mix(b,uBri,.34),smoothstep(.9-w,.9+w,h)*lit*.75*(1.-ojo));
  vec3 H=normalize(V+uSol);
  if(vM>.5&&vM<1.5){ float e=dot(N,H); c=mix(c,mix(b,vec3(1.),.72),smoothstep(.972,.984,e)*(.35+.65*s)); }
  if(vM>1.5&&vM<2.5){ float e=dot(reflect(-V,N),normalize(vec3(.25,.9,.35))); c=mix(c,mix(b,uBri,.62),smoothstep(.62,.68,e)*(.45+.55*s)); c=mix(c,mix(b,uHon,.4),(1.-smoothstep(-.42,-.36,e))*.6); }
  for(int i=0;i<NF;i++){ vec3 l=uFP[i].xyz-vW; float d=length(l),a=clamp(1.-d/uFP[i].w,0.,1.); a*=a*(.4+.6*max(dot(N,l/max(d,.01)),0.)); a=smoothstep(.05,.11,a)*.4+smoothstep(.22,.30,a)*.6; c+=uFC[i]*a*(.18+b*.62)*(1.-.5*lit); }
  float f=1.-max(dot(N,V),0.),lado=dot(N,vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]));
  c=mix(c,uRim,smoothstep(.6,.68,f)*smoothstep(.1,.35,lado)*uKR*(1.-ojo));
  if(vM>2.5&&vM<3.5) c=b*(1.02+.06*sin(uT*2.3+vW.x*3.+vW.z*2.));
  c=mix(c,b,ojo2);
  c=mix(c,uDes,uKD);
  float n=smoothstep(uND.x,uND.y,length(vW-cameraPosition)); c=mix(c,uNie,n);
  gl_FragColor=vec4(c,1.); }`;
const LV = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
attribute vec4 aSua; attribute vec4 aCol; uniform float uG,uMin,uPx,uDp,uT; varying vec3 vW;
void main(){ vec3 transformed=position; vec3 objectNormal=aSua.xyz;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec3 p=transformed; float m=floor(aCol.a*10.2+.5); vec4 w=modelMatrix*vec4(p,1.);
  if(m>3.5&&m<4.5) w.xyz+=vec3(sin(uT*1.3+w.x*.7+w.z*.5),.4*sin(uT*1.7+w.x),cos(uT*1.1+w.z*.8))*.022;
  if(m>4.5&&m<5.5) w.xyz+=vec3(.3*sin(uT*2.1+w.x*2.3),0.,sin(uT*2.6+w.x*3.1+w.y*4.))*.035;
  vW=w.xyz; vec4 v=viewMatrix*w; vec3 n=normalize(mat3(viewMatrix)*(mat3(modelMatrix)*objectNormal)); float d=max(-v.z,.05); v.xyz+=n*max(uG,uMin*uDp*d/uPx); v.z-=.004*d; gl_Position=projectionMatrix*v; }`;
const LF = /* glsl */`uniform vec3 uCol,uNie; uniform vec2 uND; uniform vec4 uCorte; varying vec3 vW; void main(){ if(dot(vW,uCorte.xyz)>uCorte.w) discard; gl_FragColor=vec4(mix(uCol,uNie,smoothstep(uND.x,uND.y,length(vW-cameraPosition))),1.); }`;

export function toon(A, { cara, caja, desde = .02, perfil, cajaL, uni, lado } = {}) {
  const u = Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.lights), A, { uDes: { value: V3(1, 1, 1) }, uKD: { value: 0 } }), d = { NF }; if (cara) { u.uCara = { value: cara }; u.uCaja = { value: caja }; u.uZ = { value: desde }; d.CARA = 1; } if (perfil) { u.uLado = { value: perfil }; u.uCajaL = { value: cajaL }; d.LADO = 1; } if (uni) Object.assign(u, uni);
  return new THREE.ShaderMaterial({ uniforms: u, defines: d, vertexShader: VS, fragmentShader: FS, lights: true, side: lado || THREE.FrontSide });
}
export const contorno = (A, { g = .012, min = .9, color = TINTA } = {}) => new THREE.ShaderMaterial({ uniforms: { uCol: { value: C3(color) }, uNie: A.uNie, uND: A.uND, uCorte: A.uCorte, uG: { value: g }, uMin: { value: min }, ...U }, vertexShader: LV, fragmentShader: LF, side: THREE.BackSide });
/** Figura con huesos y su línea. Los vértices están en la pose de reposo */
export function figura(geo, mat, lin, esq) { const g = new THREE.Group(), I = new THREE.Matrix4(), pon = (m, s) => { const a = new THREE.SkinnedMesh(geo, m); a.castShadow = s; a.receiveShadow = s; a.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .8, 0), 1.5); a.bind(esq, I); g.add(a); return a; }; g.malla = pon(mat, true); if (lin) g.lin = pon(lin, false); return g; }
/** Pieza con su línea: dos mallas con la misma forma */
export function pieza(geo, mat, lin, { sombra = true, recibe = true } = {}) { const g = new THREE.Group(), a = new THREE.Mesh(geo, mat); a.castShadow = sombra; a.receiveShadow = recibe; g.add(a); g.malla = a; if (lin) { const b = new THREE.Mesh(geo, lin); b.castShadow = false; g.add(b); g.lin = b; } return g; }
