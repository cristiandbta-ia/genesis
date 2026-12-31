// Prueba de concepto · Banda en 3D: notas musicales que salen de los instrumentos y flotan junto a los músicos. Todo va en un solo dibujo.
import { THREE, TAU } from '../../comun/perfil3d/formas.js';
import { C3 } from '../../comun/perfil3d/toon.js';
const N = 120;
/** Cuatro figuras en una imagen: corchea, dos corcheas, dos semicorcheas y destello. Rojo: figura · verde: resplandor · azul: orilla */
function figuras() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 128); g.lineJoin = g.lineCap = 'round';
  const cabeza = (p, x, y) => p.addPath(new Path2D('M15 0C15 8 5 12 -4 11C-13 10 -17 4 -15 -3C-13 -10 -4 -13 4 -12C11 -11 15 -7 15 0Z'), new DOMMatrix().translate(x, y).rotate(-12));
  const F = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
  cabeza(F[0], 54, 90); F[0].addPath(new Path2D('M61 28H69V90H61ZM69 28C72 44 92 46 88 70C84 58 78 54 69 53Z'));
  for (const k of [1, 2]) { cabeza(F[k], 38, 94); cabeza(F[k], 82, 86); F[k].addPath(new Path2D('M45 38H52V94H45ZM89 30H96V86H89ZM45 36L96 27V42L45 51Z')); } F[2].addPath(new Path2D('M45 57L96 48V58L45 67Z'));
  F[3].addPath(new Path2D('M64 26C67 54 74 61 102 64C74 67 67 74 64 102C61 74 54 67 26 64C54 61 61 54 64 26Z'));
  F.forEach((p, k) => { g.save(); g.beginPath(); g.rect(k * 128, 0, 128, 128); g.clip(); g.translate(k * 128, 0); g.shadowColor = '#0f0'; g.shadowBlur = 22; g.fillStyle = '#0f0'; g.fill(p); g.fill(p); g.shadowBlur = 0; if (k < 3) { g.globalCompositeOperation = 'lighter'; g.strokeStyle = '#00f'; g.lineWidth = 9; g.stroke(p); } g.globalCompositeOperation = 'lighter'; g.fillStyle = '#f00'; g.fill(p); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
export class Magia {
  constructor() {
    const q = new THREE.PlaneGeometry(1, 1); const g = this.g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.instanceCount = 0;
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.c = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); for (const [n, at] of [['iA', this.a], ['iB', this.b], ['iC', this.c]]) { at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, at); }
    this.malla = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uM: { value: figuras() } },
      vertexShader: 'attribute vec4 iA,iB; attribute vec3 iC; varying vec2 u; varying vec3 c; varying float o; void main(){ u=vec2((uv.x+iB.y)*.25,uv.y); c=iC; o=iB.z; float s=sin(iB.x),k=cos(iB.x); vec2 p=mat2(k,s,-s,k)*position.xy*iA.w; vec4 m=modelViewMatrix*vec4(iA.xyz,1.); m.xy+=p; gl_Position=projectionMatrix*m; }',
      fragmentShader: 'uniform sampler2D uM; varying vec2 u; varying vec3 c; varying float o; void main(){ vec3 t=texture2D(uM,u).rgb; float r=smoothstep(.35,.65,t.r),b=smoothstep(.35,.65,t.b); vec3 k=mix(c,vec3(.10,.05,.18),b); k=mix(k,mix(c,vec3(1.,.97,.9),.5),r); float a=max(max(r,b),t.g*.55)*o; if(a<.01) discard; gl_FragColor=vec4(k,a); }' }));
    this.malla.frustumCulled = false; this.malla.renderOrder = 5; this.v = []; this.tinta = new Map();
  }
  color(c) { if (!this.tinta.has(c)) this.tinta.set(c, C3(c)); return this.tinta.get(c); }
  /** Suelta una figura en (x, y, z). Se abre a un lado del músico (cx, cz), sin taparle la cara, y sube meciéndose. */
  suelta(x, y, z, cx, cz, color, { destello = false, fuerza = 1 } = {}) {
    if (this.v.length >= N) this.v.shift(); const r = Math.random; this.lado = -(this.lado || 1); const lado = this.lado;
    this.v.push({ x, y, z, cx, cz, lejos: cx + lado * (.52 + r() * .3), fondo: cz + (r() - .6) * .5, sube: (.38 + r() * .28) * fuerza, tam: destello ? .11 + r() * .09 : .27 + r() * .11, tipo: destello ? 3 : Math.floor(r() * 3), t: 0, dura: destello ? 1 + r() * .7 : 2.3 + r() * 1, c: this.color(color), f: r() * TAU });
  }
  avanza(dt) {
    let n = 0; this.v = this.v.filter((p) => (p.t += dt) < p.dura);
    for (const p of this.v) { const k = p.t / p.dura; const u = Math.min(1, dt * 3.4); p.x += (p.lejos - p.x) * u; p.z += (p.fondo - p.z) * u; p.y += p.sube * dt; const s = Math.min(1, p.t * 6); const rebote = s * (1 + .3 * Math.sin(Math.min(1, p.t * 3) * Math.PI)); this.a.setXYZW(n, p.x + Math.sin(p.t * 2.2 + p.f) * .07 * s, p.y + Math.sin(p.t * 3 + p.f) * .04, p.z, p.tam * rebote); this.b.setXYZW(n, p.tipo === 3 ? p.t * 2 : Math.sin(p.t * 2.6 + p.f) * .28, p.tipo, (1 - Math.max(0, k - .6) / .4) * (p.tipo === 3 ? .65 + .35 * Math.sin(p.t * 14 + p.f) : 1), 0); this.c.setXYZ(n, p.c.r ?? p.c.x, p.c.g ?? p.c.y, p.c.b ?? p.c.z); n += 1; }
    this.g.instanceCount = n; for (const q of [this.a, this.b, this.c]) q.needsUpdate = true;
  }
}
