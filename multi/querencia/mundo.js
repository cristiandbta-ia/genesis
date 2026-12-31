// Mundo 3D: render, cámara, luz, terreno, mar, decorado fijo y modelos de cada objeto.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import * as L from './logica.js';
import { tipoDe, coordenadas } from './superficies.js';
import * as Mar from './mar.js';
export { THREE };

export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const tmpC = new THREE.Color(), gray = new THREE.Color('#8f8a80');

/* ---------- Render y cámara ---------- */
export const canvas = document.getElementById('c');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false; // el bucle las pide cada pocos cuadros: el sol se mueve despacio
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
export const scene = new THREE.Scene();
export const cam = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 200);
export const view = { target: new THREE.Vector3(0, 0, -3), az: Math.PI / 4, azGoal: Math.PI / 4, el: 0.62, zoom: 1, zoomGoal: 1, half: 10 };
if (innerWidth < innerHeight) { view.zoom = view.zoomGoal = 1.15; view.target.set(-1, 0, -3.5); } else { view.zoom = view.zoomGoal = 1.05; }
export function resize() {
  const w = innerWidth, h = innerHeight, a = w / h;
  renderer.setSize(w, h, false);
  view.half = a < 1 ? 9.5 / a : 9.5;
  cam.left = -view.half * a; cam.right = view.half * a; cam.top = view.half; cam.bottom = -view.half;
  cam.updateProjectionMatrix();
}
export function placeCam() {
  const d = 60, t = view.target;
  cam.position.set(t.x + Math.cos(view.el) * Math.sin(view.az) * d, t.y + Math.sin(view.el) * d, t.z + Math.cos(view.el) * Math.cos(view.az) * d);
  cam.lookAt(t); cam.zoom = view.zoom; cam.updateProjectionMatrix();
}
export const hemi = new THREE.HemisphereLight(0xffd6c2, 0x6a7a4a, 0.8);
export const sun = new THREE.DirectionalLight(0xffa45c, 2);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 80 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
scene.add(hemi, sun, sun.target);
const TACTIL = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches; // en un teléfono, menos de 1 ya se ve borroso
export function setQuality(q) { // Alta, Media y Baja; Minima es la del nivel Bajo rendimiento
  const dpr = window.devicePixelRatio || 1;
  renderer.setPixelRatio(Math.min(dpr, q === 'Alta' ? 2 : q === 'Media' ? 1.25 : q === 'Baja' || TACTIL ? 1 : .75)); sun.castShadow = q !== 'Minima';
  const s = q === 'Alta' ? 2048 : 1024; renderer.shadowMap.needsUpdate = true; sun.shadow.mapSize.set(s, s);
  if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  resize();
}

// Capas de dibujo: 1 = se refleja en el mar, 2 = deja oclusión de contacto en el suelo
export const enCapa = (o, n) => { o.traverse(x => x.layers.enable(n)); return o; };
/* ---------- Constructor de mallas ---------- */
export const G = {
  box: new THREE.BoxGeometry(1, 1, 1), ico0: new THREE.IcosahedronGeometry(1, 0), ico1: new THREE.IcosahedronGeometry(1, 1),
  sph: new THREE.SphereGeometry(1, 8, 6), quad: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
};
const cylCache = {};
export function cylG(rt, rb, seg = 8) { const k = rt + '_' + rb + '_' + seg; return cylCache[k] || (cylCache[k] = new THREE.CylinderGeometry(rt, rb, 1, seg)); }
export const coneG = seg => cylG(0, 1, seg);
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
export function M(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { _e.set(rx, ry, rz); _q.setFromEuler(_e); return new THREE.Matrix4().compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); }
export const matV = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
export class B {
  constructor(ruin = false) { this.p = []; this.n = []; this.c = []; this.s = []; this.ruin = ruin; }
  add(geo, m, color, jit = 0.035) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    // La forma sola con su tamaño real: de ahí salen las coordenadas de su textura
    const e = m.elements, sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]), F = g.attributes.position.array.slice();
    let mx = 0, my = 0, mz = 0; for (let i = 0; i < F.length; i += 3) { F[i] *= sx; F[i + 1] *= sy; F[i + 2] *= sz; mx = Math.max(mx, Math.abs(F[i])); my = Math.max(my, Math.abs(F[i + 1])); mz = Math.max(mz, Math.abs(F[i + 2])); }
    g.applyMatrix4(m);
    const P = g.attributes.position.array, N = g.attributes.normal.array;
    const orden = [mx, my, mz].sort((a, b) => b - a);
    coordenadas(P, F, tipoDe(color, orden[1] > .4, geo.type === 'ExtrudeGeometry'), [mx, my, mz], this.s);
    tmpC.set(color);
    if (jit) tmpC.offsetHSL(rnd(-jit, jit) * .3, rnd(-jit, jit), rnd(-jit, jit));
    if (this.ruin) { tmpC.lerp(gray, .62); tmpC.multiplyScalar(.82); }
    for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); }
    for (let i = 0; i < P.length / 3; i++) this.c.push(tmpC.r, tmpC.g, tmpC.b);
    return this;
  }
  quad(w, d, x, y, z, col, jit) { return this.add(G.quad, M(x, y, z, 0, 0, 0, w, 1, d), col, jit); }
  box(w, h, d, x, y, z, col, ry = 0, rx = 0, rz = 0, jit) { return this.add(G.box, M(x, y, z, rx, ry, rz, w, h, d), col, jit); }
  cyl(rt, rb, h, x, y, z, col, seg = 8, rx = 0, ry = 0, rz = 0, jit) { return this.add(cylG(rt, rb, seg), M(x, y, z, rx, ry, rz, 1, h, 1), col, jit); }
  ball(r, x, y, z, col, sy = 1, detail = 0, jit) { return this.add(detail ? G.ico1 : G.ico0, M(x, y, z, rnd(6), rnd(6), 0, r, r * sy, r), col, jit); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('sup', new THREE.Float32BufferAttribute(this.s, 3)); // textura: coordenadas y capa
    g.computeBoundingSphere(); return g;
  }
  mesh(shadow = true, recv = true, mat = matV) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = shadow; m.receiveShadow = recv; return m; }
}
export const P = {
  grass: ['#8cc84b', '#82c045', '#95cf52', '#88c34a'], lip: '#6fae3c', dirt: '#a0703c', dirt2: '#87592f',
  soil: '#7a4a2a', soil2: '#6a3e22', path: '#e6c88e', path2: '#d9b878',
  wood: '#a8743f', wood2: '#8a5c30', stone: '#d4cbb8', stone2: '#b9ae99',
  red: '#d9534a', trim: '#fff4e0', roof: '#6b4b45', wall: '#f6ead2', blue: '#4f86c6',
  leaf: '#4fa33a', leaf2: '#3f8f30', leaf3: '#62b544', pine: '#2f7d4a',
  wheat: '#f2c14e', wheat2: '#e0a93a', carrot: '#f08a2c', pumpkin: '#f28c28', sunP: '#ffd23f', sunC: '#6b3e1e', cab: '#8fd16a',
  flower: ['#ff7aa8', '#ffd23f', '#ffffff', '#b98cff', '#ff8a5c'],
};

/* ---------- Noche: ventanas, faroles y halos ---------- */
export const nightMats = [], halos = [];
export function glowMat(hex, emis = 0xffc861) { const m = new THREE.MeshLambertMaterial({ color: hex, emissive: new THREE.Color(emis), emissiveIntensity: 0 }); nightMats.push(m); return m; }
export const haloTex = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,220,140,1)'); gr.addColorStop(.35, 'rgba(255,190,90,.45)'); gr.addColorStop(1, 'rgba(255,170,60,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv);
})();
export function addHalo(parent, x, y, z, s = 2.4, pool = true) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  sp.position.set(x, y, z); sp.scale.set(s, s, 1); parent.add(sp); halos.push(sp);
  if (pool) { const p = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); p.rotation.x = -Math.PI / 2; p.position.set(x, .03, z); parent.add(p); halos.push(p); }
}
export function removeHalos(group) { group.traverse(o => { const i = halos.indexOf(o); if (i >= 0) halos.splice(i, 1); }); }

/* ---------- Tierra, carretera y mar ---------- */
export const PIER_X = 1.5;
const W = 34; export const WORLD = W;
const key = (i, j) => i + ',' + j;
const land = new Set(), roadTiles = new Set(), sandTiles = new Set();
for (let i = -W; i < W; i++) for (let j = -W; j < 18; j++) {
  if (j > 2 && j + 1 > Mar.zDe(i + .5, -3)) continue; // la arena que baja al agua es otra malla
  const k = key(i, j); land.add(k);
  if (j === 1 || j === 2) roadTiles.add(k); else if (j >= 3) sandTiles.add(k);
}
export const isLand = (i, j) => land.has(key(i, j));
{
  const top = new B(), side = new B(), road = new B();
  for (const k of land) {
    if (sandTiles.has(k)) continue;
    const [i, j] = k.split(',').map(Number);
    let col, jit = .05;
    if (roadTiles.has(k)) { col = (i + j) % 2 ? '#5f5b57' : '#67625d'; jit = .015; }
    else if (L.isPath(i, j)) { col = Math.random() < .5 ? P.path : P.path2; jit = .02; }
    else if (L.inBounds(i, j)) col = P.grass[(i * 7 + j * 13 + 400) % 4];
    else col = ['#7cb944', '#74b13f', '#82bd48'][(i + j * 5 + 300) % 3];
    top.quad(1, 1, i + .5, 0, j + .5, col, jit);
    if (Math.abs(i + .5) > W - 1 || j === -W) { // cantos del mapa; del lado del mar hay playa
      side.box(1, 0.35, 1, i + .5, -0.18, j + .5, P.lip, 0, 0, 0, .03);
      side.box(1, 0.9, 1, i + .5, -0.8, j + .5, P.dirt, 0, 0, 0, .05);
      side.box(0.96, 0.8, 0.96, i + .5, -1.6, j + .5, P.dirt2, 0, 0, 0, .05);
    }
  }
  road.box(2 * W, .012, .07, 0, .008, 1.1, '#f4f1e8', 0, 0, 0, 0).box(2 * W, .012, .07, 0, .008, 2.9, '#f4f1e8', 0, 0, 0, 0);
  for (let x = -W; x < W; x += 1.6) road.box(.85, .014, .08, x, .009, 2, '#f2c14e', 0, 0, 0, 0);
  road.box(2 * W, .07, .12, 0, .035, 3.02, '#cfc6b5', 0, 0, 0, .01);
  // piedras de los senderos
  for (const [i0, j0, i1, j1] of L.PATHS) for (let i = Math.min(i0, i1); i <= Math.max(i0, i1); i++) for (let j = Math.min(j0, j1); j <= Math.max(j0, j1); j++) if (Math.random() < .4) road.cyl(.16, .2, .06, i + rnd(.25, .75), .02, j + rnd(.25, .75), P.stone, 6, 0, rnd(3), 0, .04);
  scene.add(top.mesh(false, true), enCapa(side.mesh(false, true), 1), road.mesh(false, true));
}
export const uTime = { value: 0 };
const marU = { uTime, uEspuma: { value: null }, uAire: { value: new THREE.Color() }, uNoche: { value: 0 } };
export const waterMat = new THREE.MeshLambertMaterial({ color: 0x3fb8c8, transparent: true, opacity: .95 }), matArena = new THREE.MeshLambertMaterial({ vertexColors: true });
waterMat.onBeforeCompile = s => Mar.vestirMar(s, marU); matArena.onBeforeCompile = s => Mar.vestirArena(s, marU);
{
  const tx = marU.uEspuma.value = new THREE.DataTexture(Mar.pintarEspuma(), Mar.LADO_E, Mar.LADO_E); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.magFilter = THREE.LinearFilter; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.generateMipmaps = true; tx.needsUpdate = true;
  const malla = (datos, I) => { const g = new THREE.BufferGeometry(); for (const [k, v, n] of datos) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.setIndex(I); return g; };
  // rocas en la orilla: el agua les hace espuma alrededor
  const b = new B(), rocas = [[13.8, 7.6, 1.9]];
  for (let x = -W + 1; x < W - 1; x += rnd(1.6, 5)) { if (x > PIER_X - 3 && x < PIER_X + 6 || Math.abs(x - 13.8) < 3.5) continue; const n = Math.random() < .4 ? 3 : 1, s0 = rnd(-.7, 1.5); for (let k = 0; k < n; k++) { const r = k ? rnd(.18, .34) : rnd(.32, .6), rx = x + (k && rnd(-.8, .8)), rz = Mar.zDe(rx, s0 + (k && rnd(-.7, .7))); b.ball(r, rx, Math.max(Mar.alturaPlaya(rx, rz) + r * .2, Mar.NIVEL + r * .15), rz, Math.random() < .5 ? '#9aa3a8' : '#b4bcc0', .75, 0, .04); rocas.push([rx, rz, r]); } }
  const m = Mar.mallaMar(rocas), agua = new THREE.Mesh(malla([['position', m.P, 3], ['orilla', m.O, 2]], m.I), waterMat); agua.receiveShadow = true; agua.frustumCulled = false; scene.add(agua);
  const c1 = new THREE.Color('#f1dfae'), c2 = new THREE.Color('#e6cf97'), c3 = new THREE.Color('#cdb27a');
  const y = Mar.mallaPlaya((x, z, s) => { const n = .5 + .3 * Math.sin(x * .7 + z * 1.3) + .2 * Math.sin(x * 1.9 - z * .8); tmpC.copy(c1).lerp(c2, n); if (s > 0) tmpC.lerp(c3, Math.min(1, s * .3)); return [tmpC.r, tmpC.g, tmpC.b]; });
  const playa = new THREE.Mesh(malla([['position', y.P, 3], ['normal', y.N, 3], ['color', y.C, 3], ['sup', y.T, 3], ['aS', y.A, 1]], y.I), matArena); playa.receiveShadow = true; scene.add(playa);
  for (const k of sandTiles) { const [i, j] = k.split(',').map(Number); if (Math.random() < .12) for (let n = 0; n < 4; n++) b.box(.03, rnd(.2, .35), .03, i + rnd(.3, .7), .12, j + rnd(.3, .7), '#9fb85a', 0, rnd(-.4, .4), rnd(-.4, .4), .05); }
  scene.add(enCapa(b.mesh(true, true), 1));
}
// Bosque y montañas alrededor
{
  const b = new B();
  for (const k of land) {
    const [i, j] = k.split(',').map(Number); const x = i + .5, z = j + .5;
    if (roadTiles.has(k) || sandTiles.has(k) || z < -23) continue;
    if (!(x < L.ZONA.i0 - .3 || x > L.ZONA.i1 + .3 || z < L.ZONA.j0 - .3)) continue; // el bosque queda fuera de la granja
    if (Math.random() > .2) continue;
    const s = rnd(.8, 1.25), px = x + rnd(-.3, .3), pz = z + rnd(-.3, .3);
    if (Math.random() < .55) { b.cyl(.12 * s, .18 * s, .6 * s, px, .3 * s, pz, P.wood2, 6, 0, 0, 0, .03); for (let n = 0; n < 3; n++) b.add(coneG(7), M(px, (.95 + n * .62) * s, pz, 0, rnd(1), 0, (1 - n * .24) * s, s, (1 - n * .24) * s), n % 2 ? P.pine : '#358a52', .05); }
    else { b.cyl(.13 * s, .2 * s, 1.1 * s, px, .55 * s, pz, P.wood2, 6, 0, 0, 0, .03); b.ball(.85 * s, px, 1.55 * s, pz, P.leaf, .9, 0, .06); b.ball(.55 * s, px + .4 * s, 1.95 * s, pz, P.leaf3, .9, 0, .06); }
  }
  scene.add(enCapa(b.mesh(true, true), 2));
  const m = new B();
  for (let x = -42; x <= 42; x += rnd(5, 7)) { const z = rnd(-31, -26), r = rnd(5, 8), h = rnd(6, 13); m.add(coneG(7), M(x, h / 2, z, 0, rnd(1), 0, r, h, r), Math.random() < .5 ? '#7d9a74' : '#8a9a84', .04); if (h > 9) m.add(coneG(7), M(x, h - h * .14, z, 0, rnd(1), 0, r * .3, h * .28, r * .3), '#f4f6f8', .01); }
  scene.add(m.mesh(false, true));
}

/* ---------- Muelle, faro, barco, bote, vehículos, faroles y tablero ---------- */
export const pier = new THREE.Group(); scene.add(pier);
export function setPier(broken) {
  while (pier.children.length) { const c = pier.children[0]; pier.remove(c); c.geometry?.dispose(); }
  const b = new B(broken), z0 = 4.6, z1 = 12, R = (p) => broken && Math.random() < p;
  const plank = (w, x, z, k) => { if (R(.32)) return; b.box(w, .1, .32, x, broken ? rnd(-.12, .03) : .03, z, k % 2 ? P.wood : '#b6814a', broken ? rnd(-.15, .15) : 0, broken ? rnd(-.12, .12) : 0, broken ? rnd(-.1, .1) : 0, .03); };
  for (let z = z0; z < z1; z += .36) plank(1.8, PIER_X, z, Math.round(z / .36));
  for (let z = z1; z < 13.3; z += .36) plank(6.4, PIER_X + 1.2, z, Math.round(z / .36));
  for (let z = z0 + 1; z < z1; z += 1.4) for (const dx of [-.95, .95]) b.cyl(.09, .09, 2.6, PIER_X + dx, -1.15, z, P.wood2, 6, broken ? rnd(-.2, .2) : 0, 0, broken ? rnd(-.2, .2) : 0, .02);
  for (const x of [-1.9, .2, 2.4, 4.6, 5.9]) for (const z of [12, 13.25]) b.cyl(.1, .1, 2.6, x, -1.15, z, P.wood2, 6, 0, 0, broken ? rnd(-.25, .25) : 0, .02);
  if (!broken) {
    for (let z = z0 + .5; z < z1; z += 1.1) for (const dx of [-.88, .88]) b.box(.06, .45, .06, PIER_X + dx, .3, z, P.wood2, 0, 0, 0, 0);
    for (const dx of [-.88, .88]) b.box(.05, .05, z1 - z0 - .5, PIER_X + dx, .5, (z0 + z1) / 2 + .2, P.wood, 0, 0, 0, 0);
    for (const x of [-1.5, 1.5, 4.5]) { b.cyl(.09, .11, .25, x, .2, 13.1, '#3a3a40', 8, 0, 0, 0, 0); b.cyl(.13, .13, .05, x, .34, 13.1, '#3a3a40', 8, 0, 0, 0, 0); }
    [[-1.2, 12.45, '#e67e22'], [-.55, 12.45, '#16a085'], [-.9, 12.45, '#f1c40f', .55]].forEach(([x, z, c, y = 0]) => b.box(.55, .5, .55, x, .33 + y, z, c, rnd(.3), 0, 0, .03));
    for (const [x, z] of [[3.6, 12.3], [3.95, 12.55], [3.7, 12.85]]) { b.cyl(.2, .2, .48, x, .32, z, '#8a5c30', 10, 0, 0, 0, .04); b.cyl(.205, .205, .05, x, .42, z, '#4a3a2e', 10, 0, 0, 0, 0); }
    b.box(.22, 2.6, .22, 5.2, 1.35, 12.5, P.wood2, 0, 0, 0, .02); b.box(2.2, .14, .14, 4.4, 2.55, 12.5, P.wood, 0, 0, .35, .02);
    b.box(.03, 1.1, .03, 3.45, 1.7, 12.5, '#e8dcc0', 0, 0, 0, 0); b.box(.5, .35, .5, 3.45, 1, 12.5, '#c95a4c', .4, 0, 0, .02);
  } else {
    b.box(.22, 1.4, .22, 5.2, .5, 12.5, P.wood2, 0, .5, .4, .02); b.box(1.2, .14, .14, 4.6, .1, 12.9, P.wood, .6, 0, 0, .02);
    for (const [x, z] of [[-1, 12.5], [3.7, 12.5]]) b.box(.5, .2, .4, x, .08, z, '#8a7a60', rnd(1), 0, .3, .03);
  }
  const m = b.mesh(true, true); m.userData.pier = true; pier.add(enCapa(m, 1));
}
setPier(false);
export let beam;
{
  const lx = 13.8, lz = 7.6, b = new B();
  for (let n = 0; n < 9; n++) { const a = n / 9 * 6.28; b.ball(rnd(.4, .8), lx + Math.cos(a) * 1.1, -.1, lz + Math.sin(a) * 1.1, n % 2 ? '#9aa3a8' : '#b4bcc0', .7, 0, .04); }
  for (let n = 0; n < 13; n++) { const a = n / 13 * 6.28 + .2, x = lx + Math.cos(a) * 1.75, z = lz + Math.sin(a) * 1.75; b.ball(rnd(.45, .75), x, Mar.alturaPlaya(x, z), z, n % 2 ? '#b4bcc0' : '#9aa3a8', .8, 0, .04); } b.cyl(1.2, 1.7, 1.6, lx, -.75, lz, '#9aa3a8', 9, 0, 0, 0, .03); // islote de piedra
  const segs = 6, H = 4.6;
  for (let n = 0; n < segs; n++) { const r0 = .8 - n * .07, r1 = .8 - (n + 1) * .07; b.cyl(r1, r0, H / segs, lx, n * H / segs + H / segs / 2, lz, n % 2 ? '#d9473f' : '#fbf6ee', 10, 0, 0, 0, .01); }
  b.cyl(.62, .62, .1, lx, H + .05, lz, '#3a3a40', 10, 0, 0, 0, 0);
  for (let n = 0; n < 10; n++) { const a = n / 10 * 6.28; b.box(.04, .3, .04, lx + Math.cos(a) * .6, H + .25, lz + Math.sin(a) * .6, '#3a3a40', 0, 0, 0, 0); }
  b.add(coneG(10), M(lx, H + 1.2, lz, 0, 0, 0, .5, .5, .5), '#d9473f', .01); b.box(.4, .6, .06, lx, .3, lz + .76, P.wood2, 0, 0, 0, 0);
  scene.add(enCapa(enCapa(b.mesh(), 1), 2));
  const room = new THREE.Mesh(cylG(.36, .36, 10), glowMat(0xdfe8ee)); room.position.set(lx, H + .55, lz); room.scale.y = .6; scene.add(room);
  const cone = new THREE.ConeGeometry(1.4, 14, 16, 1, true); cone.translate(0, -7, 0); cone.rotateZ(Math.PI / 2);
  beam = new THREE.Mesh(cone, new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const piv = new THREE.Group(); piv.position.set(lx, H + .55, lz); piv.add(beam); scene.add(piv); beam.userData.piv = piv;
}
export const ship = new THREE.Group();
{
  const b = new B(), Ln = 5;
  b.box(1.7, .7, Ln, 0, .05, 0, '#2f4a6e', 0, 0, 0, .01); b.box(1.72, .2, Ln + .02, 0, -.35, 0, '#c0392b', 0, 0, 0, 0);
  b.box(1.2, .7, 1.2, 0, .05, Ln / 2, '#2f4a6e', Math.PI / 4, 0, 0, .01); b.box(1.22, .2, 1.22, 0, -.35, Ln / 2, '#c0392b', Math.PI / 4, 0, 0, 0);
  b.box(1.62, .08, Ln + .3, 0, .42, .1, '#b0855a', 0, 0, 0, .01);
  b.box(1.4, .95, 1.1, 0, .92, -1.85, '#f6f3ec', 0, 0, 0, .01); b.box(1.6, .08, 1.3, 0, 1.43, -1.85, '#2f4a6e', 0, 0, 0, 0);
  b.cyl(.16, .2, .7, 0, 1.75, -2.2, '#c0392b', 8, 0, 0, 0, 0); b.cyl(.17, .17, .12, 0, 2.12, -2.2, '#2a2a2e', 8, 0, 0, 0, 0); b.box(.04, .9, .04, 0, 1.9, -1.5, '#3a3a40', 0, 0, 0, 0);
  ship.add(enCapa(b.mesh(true, false), 1));
  const win = new THREE.Mesh(G.box, glowMat(0x34495e)); win.scale.set(1.42, .2, 1.12); win.position.set(0, 1.12, -1.85); ship.add(win);
  const cargo = new THREE.Group(); ship.add(cargo); ship.userData.cargo = cargo;
  ship.rotation.y = -Math.PI / 2; ship.position.set(48, -.55, 14.2); scene.add(ship);
}
export function shipCargo(rows) { // contenedores: uno por fila cargada
  const c = ship.userData.cargo; while (c.children.length) c.remove(c.children[0]);
  const cols = ['#e67e22', '#16a085', '#f1c40f', '#8e44ad']; let z = 1.6;
  rows.forEach((r, k) => { const b = new B(); b.box(1.3, .6, .95, 0, .76, z, r.loaded ? cols[k % 4] : '#b8b0a2', 0, 0, 0, .02); if (!r.loaded) b.box(1.32, .04, .97, 0, 1.07, z, '#8e8676', 0, 0, 0, 0); c.add(enCapa(b.mesh(true, false), 1)); z -= 1.05; });
}
export const rowboat = (() => { const b = new B(); b.box(.9, .3, 1.7, 0, 0, 0, '#e9775a', 0, 0, 0, .02); b.box(.72, .08, 1.45, 0, .14, 0, P.wood, 0, 0, 0, .02); b.box(.8, .05, .18, 0, .2, .2, P.wood2, 0, 0, 0, 0); const m = enCapa(b.mesh(true, false), 1); m.position.set(4.3, -.62, 10.4); m.rotation.y = .5; m.userData.s = Mar.sDe(4.3, 10.4); scene.add(m); return m; })();
// El bote sube y se inclina con cada ola que le pasa por debajo
export function mecerBote(t) { const x = rowboat.position.x, s = rowboat.userData.s, a = Mar.alturaMar(x, s - .5, t), b = Mar.alturaMar(x, s + .5, t); rowboat.position.y = (a + b) / 2 + .13; rowboat.rotation.x = (a - b) * .55; rowboat.rotation.z = Math.sin(t * .9) * .04; }
export const cars = [];
function wheel(b, x, z, r = .2, w = .16) { b.cyl(r, r, w, x, r, z, '#26262a', 10, Math.PI / 2, 0, 0, 0); b.cyl(r * .45, r * .45, w + .02, x, r, z, '#bdbdbd', 8, Math.PI / 2, 0, 0, 0); }
function vehicle(kind, lane, dir, speed, x) {
  const b = new B(), g = new THREE.Group();
  if (kind === 'camion') {
    b.box(.9, .62, .92, .95, .55, 0, '#3a7bd5', 0, 0, 0, .02); b.box(.05, .3, .78, 1.41, .68, 0, '#2b3a4a', 0, 0, 0, 0); b.box(.92, .1, .94, .95, .9, 0, '#2e66b5', 0, 0, 0, 0);
    b.box(1.75, .2, .98, -.4, .42, 0, '#8a5c30', 0, 0, 0, .02); for (const dz of [-.47, .47]) b.box(1.75, .22, .05, -.4, .62, dz, P.wood, 0, 0, 0, 0); b.box(.05, .22, .98, -1.27, .62, 0, P.wood, 0, 0, 0, 0);
    for (const [wx, wz] of [[1, -.48], [1, .48], [-.8, -.48], [-.8, .48]]) wheel(b, wx, wz);
  } else if (kind === 'auto') {
    b.box(1.5, .34, .82, 0, .36, 0, '#e74c3c', 0, 0, 0, .02); b.box(.85, .3, .74, -.1, .68, 0, '#fbeee6', 0, 0, 0, .01); b.box(.05, .22, .62, .34, .68, 0, '#2b3a4a', 0, 0, 0, 0);
    for (const [wx, wz] of [[.5, -.42], [.5, .42], [-.5, -.42], [-.5, .42]]) wheel(b, wx, wz, .17, .14);
  } else {
    b.box(1, .45, .62, .2, .5, 0, '#2e9e4f', 0, 0, 0, .02); b.box(.5, .5, .55, -.25, .92, 0, '#2e9e4f', 0, 0, 0, .02); b.box(.55, .05, .6, -.25, 1.2, 0, '#f1c40f', 0, 0, 0, 0); b.cyl(.04, .04, .5, .55, 1, .18, '#333', 6, 0, 0, 0, 0);
    wheel(b, -.4, -.42, .36, .22); wheel(b, -.4, .42, .36, .22); wheel(b, .55, -.34, .2, .14); wheel(b, .55, .34, .2, .14);
  }
  g.add(b.mesh(true, false));
  const hl = new THREE.Mesh(G.box, glowMat(0xd8d2b0)); hl.scale.set(.05, .12, .7); hl.position.set(kind === 'camion' ? 1.42 : kind === 'auto' ? .76 : .72, kind === 'auto' ? .38 : .5, 0); g.add(hl);
  if (kind === 'camion') { const cg = new THREE.Group(); g.add(cg); g.userData.cargo = cg; }
  g.rotation.y = dir > 0 ? 0 : Math.PI; g.position.set(x, 0, lane); scene.add(g);
  const c = { g, dir, speed, kind, stop: null, wait: 0 }; cars.push(c); return c;
}
export const truck = vehicle('camion', 1.5, 1, 2.6, -20);
export const orderCar = vehicle('auto', 1.5, 1, 2.6, -24); // auto de un vecino que viene por un pedido mediano
orderCar.g.visible = false;
let truckN = -1;
export function truckLoad(n) { // bultos y cajas que se ven en la caja del camión
  n = Math.min(8, n); if (n === truckN) return; truckN = n;
  const cg = truck.g.userData.cargo; while (cg.children.length) { const c = cg.children[0]; cg.remove(c); c.geometry.dispose(); }
  if (!n) return; const b = new B();
  for (let k = 0; k < n; k++) { const x = -1.0 + (k % 4) * .4, z = k < 4 ? -.2 : .2, y = .64; if (k % 2) b.box(.32, .3, .32, x, y + .02, z, P.wood, rnd(.4), 0, 0, .04); else b.add(G.ico1, M(x, y, z, 0, rnd(3), 0, .2, .15, .17), '#f7f3ea', .02); }
  cg.add(b.mesh(true, false));
}
truckLoad(0);
vehicle('auto', 2.5, -1, 3.4, 8); vehicle('tractor', 1.5, 1, 1.2, 6);
{
  const b = new B(), lampMat = glowMat(0x8a7a5a);
  for (const [x, z] of L.LAMPS) {
    b.box(.1, 1.5, .1, x, .75, z, '#4a3a2e', 0, 0, 0, 0); b.box(.35, .06, .35, x, 1.52, z, '#4a3a2e', 0, 0, 0, 0); b.box(.3, .06, .3, x, 1.86, z, '#4a3a2e', 0, 0, 0, 0);
    const l = new THREE.Mesh(G.box, lampMat); l.scale.set(.22, .28, .22); l.position.set(x, 1.69, z); scene.add(l); addHalo(scene, x, 1.69, z);
  }
  scene.add(enCapa(enCapa(b.mesh(true, false), 1), 2));
  // tablero de pedidos junto a la carretera
  const bb = new B(), bx = L.BOARD.i + .5, bz = L.BOARD.j + .5;
  bb.box(.1, 1.3, .1, bx - .45, .65, bz, P.wood2, 0, 0, 0, 0).box(.1, 1.3, .1, bx + .45, .65, bz, P.wood2, 0, 0, 0, 0);
  bb.box(1.1, .75, .08, bx, 1.05, bz, P.wood, 0, 0, 0, .02); bb.box(1.2, .08, .14, bx, 1.46, bz, '#c95a4c', 0, 0, 0, 0);
  for (const [dx, dy, c] of [[-.28, 1.12, '#fff4e0'], [.02, 1.0, '#ffe6a8'], [.3, 1.1, '#fff4e0']]) bb.box(.24, .3, .02, bx + dx, dy, bz + .05, c, 0, 0, rnd(-.15, .15), 0);
  const bm = bb.mesh(true, false); bm.userData.board = true; scene.add(enCapa(bm, 2));
  // buzón
  const mb = new B(); mb.box(.08, .8, .08, -3.7, .4, .55, P.wood2, 0, 0, 0, 0); mb.box(.3, .25, .45, -3.7, .9, .55, '#3a7bd5', 0, 0, 0, .02); mb.box(.05, .2, .05, -3.52, 1.05, .7, '#d9473f', 0, 0, 0, 0); scene.add(enCapa(mb.mesh(), 2));
}
export const boardMesh = scene.children.find(o => o.userData.board);

/* ---------- Ciclo del día ---------- */
const KEYS = [
  [0.00, '#ffb38a', 1.2, '#ffd6c2', '#6a7a4a', .75, '#8fb8e8', '#ffc9a8', .25, '#4fb0c4'],
  [0.10, '#fff1d6', 2.2, '#d8ecff', '#6f8a4a', .95, '#6fb6ff', '#d8f0ff', 0, '#3fc0d0'],
  [0.32, '#ffffff', 2.6, '#e6f3ff', '#7a9450', 1.0, '#4aa3ff', '#c6e8ff', 0, '#3ac4d4'],
  [0.52, '#ffb070', 2.4, '#ffe0c4', '#7a7050', .95, '#ff8a6a', '#ffd590', 0, '#52bccf'],
  [0.64, '#ff8a70', 1.1, '#b8a6d8', '#4a4560', .8, '#4a4a8a', '#e07a8a', .55, '#4a8ab0'],
  [0.74, '#a7bbff', .55, '#5a6aa8', '#22263a', .5, '#0e1433', '#263a6e', 1, '#1e4f78'],
  [0.92, '#a7bbff', .55, '#5a6aa8', '#22263a', .5, '#0e1433', '#263a6e', 1, '#1e4f78'],
  [1.00, '#ffb38a', 1.2, '#ffd6c2', '#6a7a4a', .75, '#8fb8e8', '#ffc9a8', .25, '#4fb0c4'],
];
export const PHASES = [[0, 'Amanecer'], [0.06, 'Mañana'], [0.28, 'Mediodía'], [0.46, 'Atardecer'], [0.66, 'Noche'], [0.94, 'Amanecer']];
export const phaseOf = t => { let n = PHASES[0][1]; for (const [s, name] of PHASES) if (t >= s) n = name; return n; };
const cA = new THREE.Color(), cB = new THREE.Color(), lc = (a, b, t) => cA.set(a).lerp(cB.set(b), t);
export const day = { night: 0, warm: 0, arriba: new THREE.Color(), abajo: new THREE.Color(), mar: new THREE.Color() };
export function applyDay(t) {
  let k = 0; while (k < KEYS.length - 2 && t > KEYS[k + 1][0]) k++;
  const a = KEYS[k], b = KEYS[k + 1], f = (t - a[0]) / (b[0] - a[0]);
  sun.color.copy(lc(a[1], b[1], f)); sun.intensity = lerp(a[2], b[2], f);
  hemi.color.copy(lc(a[3], b[3], f)); hemi.groundColor.copy(lc(a[4], b[4], f)); hemi.intensity = lerp(a[5], b[5], f);
  const st = document.documentElement.style;
  st.setProperty('--top', '#' + day.arriba.copy(lc(a[6], b[6], f)).getHexString()); st.setProperty('--bot', '#' + day.abajo.copy(lc(a[7], b[7], f)).getHexString());
  const night = day.night = lerp(a[8], b[8], f);
  st.setProperty('--stars', night.toFixed(2));
  const warm = day.warm = Math.max(0, 1 - Math.abs(t - .57) / .09);
  st.setProperty('--tint', `rgba(${Math.round(lerp(255, 90, night))},${Math.round(lerp(175, 110, night))},${Math.round(lerp(120, 200, night))},${(warm * .16 + night * .22).toFixed(3)})`);
  st.setProperty('--vig', (.22 + night * .2).toFixed(2));
  waterMat.color.copy(day.mar.copy(lc(a[9], b[9], f))); marU.uAire.value.copy(day.abajo); marU.uNoche.value = night;
  const s = t < .68 ? t / .68 : (t - .68) / .32, ang = lerp(.15, Math.PI - .15, s);
  sun.position.set(Math.cos(ang) * -18 + view.target.x * 0, Math.pow(Math.sin(ang), 1.8) * 16 + 2.2, 9); sun.target.position.set(0, 0, 0);
  for (const m of nightMats) m.emissiveIntensity = night * 1.6;
  for (const h of halos) h.material.opacity = night * .95;
}

/* ---------- Modelos de los objetos de la granja (centrados en su huella) ---------- */
function gambrel(w, h1, h2, inset) { const s = new THREE.Shape(); s.moveTo(-w / 2 - .15, 0); s.lineTo(-w / 2 + inset, h1); s.lineTo(0, h1 + h2); s.lineTo(w / 2 - inset, h1); s.lineTo(w / 2 + .15, 0); s.lineTo(-w / 2 - .15, 0); return s; }
const tri = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(0, h); s.lineTo(w / 2, 0); s.lineTo(-w / 2, 0); return s; };
const ext = (shape, depth, x, y, z) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }); g.translate(x, y, z); return g; };
const I = new THREE.Matrix4();
function planks(b, w, h, z) { b.box(w, .14, .06, 0, h * .55, z, P.wood, 0, 0, .5, .03); b.box(w, .14, .06, 0, h * .45, z, P.wood2, 0, 0, -.45, .03); }

function fruitTree(g, col, round) {
  const b = new B(), s = rnd(.9, 1.05);
  b.cyl(.11 * s, .17 * s, .9 * s, 0, .45 * s, 0, P.wood2, 6); b.ball(.75 * s, 0, 1.3 * s, 0, round ? '#3f8f30' : P.leaf, .9, 1, .05); b.ball(.5 * s, .35 * s, 1.65 * s, .05, P.leaf3, .9, 0, .05);
  const m = b.mesh(); g.add(m); g.userData.sway = m; g.userData.fruitCol = col;
  g.userData.fruitSpots = Array.from({ length: 6 }, (_, k) => { const a = k / 6 * 6.28 + .3; return [Math.cos(a) * .62 * s, (1.05 + (k % 2) * .4) * s, Math.sin(a) * .62 * s]; });
  const f = new THREE.Group(); g.add(f); g.userData.fruits = f;
}
export function setFruits(g, n) { // fruta visible según lo que hay para cosechar
  const f = g.userData.fruits; if (!f || f.userData.n === n) return; f.userData.n = n;
  while (f.children.length) { const c = f.children[0]; f.remove(c); c.geometry.dispose(); }
  if (!n) return; const b = new B(); g.userData.fruitSpots.slice(0, n).forEach(([x, y, z]) => b.add(G.ico1, M(x, y, z, 0, 0, 0, .11, .12, .11), g.userData.fruitCol, .03)); f.add(b.mesh(true, false));
}
export function signTex(text) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 116; const x = cv.getContext('2d');
  if (x.fillText) { x.fillStyle = '#5a3b22'; x.fillRect(0, 0, 512, 116); x.fillStyle = '#ffe9b8'; x.font = '700 60px Fredoka, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(text).slice(0, 24), 256, 62, 490); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export const MAKERS = {
  casa(g) {
    const b = new B(), w = 3, d = 2.6, h = 1.7;
    b.box(w, .3, d + .1, 0, .15, 0, P.stone2, 0, 0, 0, .02); b.box(w, h, d, 0, .3 + h / 2, 0, P.wall, 0, 0, 0, .02);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(.16, h, .16, sx * w / 2, .3 + h / 2, sz * d / 2, P.wood, 0, 0, 0, 0);
    const rs = new THREE.Shape(); rs.moveTo(-w / 2 - .35, 0); rs.lineTo(0, 1.25); rs.lineTo(w / 2 + .35, 0); rs.lineTo(-w / 2 - .35, 0);
    b.add(ext(rs, d + .5, 0, .3 + h - .02, -d / 2 - .25), I, P.blue, .02);
    const fg = new THREE.ExtrudeGeometry(rs, { depth: d - .04, bevelEnabled: false }); fg.scale(.82, .82, 1); fg.translate(0, .3 + h, -d / 2 + .02); b.add(fg, I, P.wall, .02);
    b.box(.7, 1.1, .06, .6, .85, d / 2 + .03, P.wood2, 0, 0, 0, 0); b.box(.08, .08, .05, .82, .85, d / 2 + .08, '#f2c14e', 0, 0, 0, 0);
    b.box(.45, 1.2, .45, -.8, .3 + h + .9, -.4, '#b86b4b', 0, 0, 0, .03); b.box(.55, .15, .55, -.8, .3 + h + 1.5, -.4, '#9a5538', 0, 0, 0, 0);
    b.box(1.1, .25, .3, -.65, .45, d / 2 + .2, P.wood, 0, 0, 0, 0); for (let k = 0; k < 4; k++) b.ball(.14, -1.05 + k * .26, .66, d / 2 + .2, P.flower[k], 1, 0, .05);
    g.add(b.mesh());
    const wm = glowMat(0x5d7fa8); const w1 = new THREE.Mesh(G.box, wm); w1.scale.set(.75, .6, .05); w1.position.set(-.65, 1.35, d / 2 + .02); g.add(w1);
    const w2 = new THREE.Mesh(G.box, wm); w2.scale.set(.05, .6, .7); w2.position.set(w / 2 + .02, 1.35, 0); g.add(w2);
    g.userData.chimney = new THREE.Vector3(-.8, .3 + h + 1.7, -.4);
  },
  granero(g) {
    const b = new B(), w = 3.4, d = 4.2, h = 2.2, dz = d / 2 + .04;
    b.box(w, h, d, 0, h / 2, 0, P.red, 0, 0, 0, .02);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(.16, h, .16, sx * (w / 2), h / 2, sz * (d / 2), P.trim, 0, 0, 0, 0);
    b.box(w + .1, .14, .14, 0, h, d / 2, P.trim, 0, 0, 0, 0);
    b.box(1.5, 1.6, .06, 0, .8, dz, '#b8413a', 0, 0, 0, 0);
    b.box(1.66, .14, .1, 0, 1.62, dz, P.trim, 0, 0, 0, 0); b.box(1.66, .14, .1, 0, .05, dz, P.trim, 0, 0, 0, 0);
    for (const x of [-.78, 0, .78]) b.box(.14, 1.66, .1, x, .8, dz, P.trim, 0, 0, 0, 0);
    b.box(.1, 2.1, .08, -.38, .8, dz + .02, P.trim, 0, 0, .74, 0); b.box(.1, 2.1, .08, .38, .8, dz + .02, P.trim, 0, 0, -.74, 0);
    b.add(ext(gambrel(w - .3, .8, .7, .45), d - .02, 0, h, -d / 2 + .01), I, P.red, .02);
    b.add(ext(gambrel(w + .2, .95, .82, .5), d + .5, 0, h - .05, -d / 2 - .25), I, P.roof, .02);
    b.box(.86, .1, .08, 0, h + .96, dz, P.trim, 0, 0, 0, 0).box(.86, .1, .08, 0, h + .34, dz, P.trim, 0, 0, 0, 0).box(.08, .7, .08, 0, h + .65, dz, P.trim, 0, 0, 0, 0);
    g.add(b.mesh());
    const win = new THREE.Mesh(G.box, glowMat(0x4a3a2a)); win.scale.set(.7, .55, .05); win.position.set(0, h + .65, dz - .02); g.add(win);
  },
  silo(g) { const s = new B(); s.cyl(.85, .85, 3.6, 0, 1.8, 0, '#dfe3e8', 12, 0, 0, 0, .01); for (let k = 0; k < 4; k++) s.cyl(.88, .88, .08, 0, .6 + k * .85, 0, '#b8c0c8', 12, 0, 0, 0, 0); s.add(G.sph, M(0, 3.6, 0, 0, 0, 0, .87, .7, .87), '#c95a4c', .01); g.add(s.mesh()); },
  pozo(g) {
    const b = new B(); b.cyl(.42, .46, .55, 0, .28, 0, P.stone, 10, 0, 0, 0, .03); b.cyl(.32, .32, .05, 0, .52, 0, '#2e7fa8', 10, 0, 0, 0, 0);
    b.box(.07, 1, .07, -.38, .9, 0, P.wood, 0, 0, 0, 0); b.box(.07, 1, .07, .38, .9, 0, P.wood, 0, 0, 0, 0); b.box(.7, .05, .05, 0, 1.1, 0, P.wood2, 0, 0, 0, 0);
    b.add(ext(tri(1.1, .38), .7, 0, 1.32, -.35), I, '#c95a4c', .02); b.box(.18, .18, .18, 0, .8, 0, '#8a5c30', 0, 0, 0, 0); g.add(b.mesh());
  },
  heno(g) { const b = new B(); [[-.4, -.3], [.5, -.4], [0, .45]].forEach(([x, z]) => { b.cyl(.42, .42, .8, x, .42, z, P.wheat, 10, 0, 0, Math.PI / 2, .03); b.cyl(.43, .43, .06, x, .42, z, '#c9962e', 10, 0, 0, Math.PI / 2, 0); }); b.cyl(.4, .4, .75, .05, 1.1, -.35, P.wheat, 10, 0, 0, Math.PI / 2, .03); g.add(b.mesh()); },
  cajas(g) { const b = new B(); b.box(.55, .5, .55, -.1, .25, .05, P.wood, rnd(1), 0, 0, .04); b.box(.42, .42, .42, .12, .21, -.15, P.wood2, .5, 0, 0, .04); b.box(.4, .4, .4, -.05, .7, 0, P.wood, .3, 0, 0, .04); g.add(b.mesh()); },
  molino(g, e) {
    const r = !!e.broken, b = new B(r);
    b.cyl(.85, 1.3, 4.2, 0, 2.1, 0, '#efe2c8', 8, 0, 0, 0, .02);
    for (let k = 0; k < 3; k++) b.cyl(1.31 - k * .15 - .02, 1.31 - k * .15, .12, 0, .5 + k * 1.3, 0, P.stone2, 8, 0, 0, 0, 0);
    b.add(coneG(8), M(0, 4.75, 0, 0, Math.PI / 8, 0, 1.15, 1.2, 1.15), '#c95a4c', .02);
    b.box(.6, 1, .06, 0, .55, 1.2, P.wood2, 0, 0, 0, 0);
    if (r) { planks(b, .9, 1.1, 1.26); b.box(.5, .5, .06, .6, 2.6, .98, '#3a3530', .5, 0, 0, 0); }
    g.add(b.mesh());
    const a = new B(r); a.cyl(.22, .22, .5, 0, 0, 0, P.wood2, 8, Math.PI / 2, 0, 0, 0);
    for (let k = 0; k < 4; k++) {
      if (r && k % 2) continue;
      const ang = k * Math.PI / 2, c = Math.cos(ang), s = Math.sin(ang);
      a.box(.12, 2.6, .08, c * 1.3, s * 1.3, .12, P.wood, 0, 0, ang - Math.PI / 2, 0);
      if (!r) { a.box(.62, 1.9, .03, c * 1.55 - s * .38, s * 1.55 + c * .38, .18, '#fff8ea', 0, 0, ang - Math.PI / 2, .01); for (let q = 0; q < 4; q++) { const t = .75 + q * .45; a.box(.66, .04, .05, c * t - s * .38, s * t + c * .38, .2, P.wood2, 0, 0, ang - Math.PI / 2, 0); } }
    }
    const bl = a.mesh(true, false), piv = new THREE.Group(); piv.position.set(0, 4.1, 0); piv.rotation.y = .75; bl.position.z = 1.05; if (r) bl.rotation.z = .4; piv.add(bl); g.add(piv);
    g.userData.blades = bl;
  },
  gallinero(g, e) {
    const r = !!e.broken, b = new B(r), x0 = -2.5, x1 = 2.5, z0 = -1.5, z1 = 1.5;
    const post = (x, z) => { if (r && Math.random() < .3) return; b.box(.08, .5, .08, x, .25, z, P.trim, 0, r ? rnd(-.3, .3) : 0, r ? rnd(-.3, .3) : 0, .02); };
    for (let x = x0; x <= x1 + .01; x += .5) { post(x, z0); post(x, z1); }
    for (let z = z0 + .5; z < z1; z += .5) { post(x0, z); if (z < -.4 || z > .4) post(x1, z); }
    for (const y of [.18, .4]) { if (!r || y < .3) { b.box(x1 - x0, .06, .05, 0, y, z0, P.trim, 0, 0, 0, 0); b.box(x1 - x0, .06, .05, 0, y, z1, P.trim, 0, 0, 0, 0); b.box(.05, .06, z1 - z0, x0, y, 0, P.trim, 0, 0, 0, 0); } }
    const cx = x0 + .95, cz = z0 + .75;
    b.box(1.3, .9, 1, cx, .6, cz, '#e8b04a', 0, 0, 0, .03);
    for (const [dx, dz] of [[-.55, -.4], [.55, -.4], [-.55, .4], [.55, .4]]) b.box(.08, .3, .08, cx + dx, .15, cz + dz, P.wood2, 0, 0, 0, 0);
    b.add(ext(tri(1.6, .55), 1.2, cx, 1.05, cz - .6), I, P.red, .02);
    b.box(.35, .4, .05, cx, .55, cz + .51, '#5a3b22', 0, 0, 0, 0); b.box(.12, .55, .5, cx, .25, cz + .75, P.wood, 0, -.9, 0, 0);
    b.box(.9, .15, .3, x1 - 1, .12, z1 - .5, P.wood, 0, 0, 0, .02); b.box(.8, .05, .2, x1 - 1, .2, z1 - .5, r ? '#8a8070' : P.wheat, 0, 0, 0, .02);
    if (r) planks(b, 1.2, 1, cz + .56);
    g.add(b.mesh());
    g.userData.pen = { x0: x0 + 1.8, x1: x1 - .35, z0: z0 + .35, z1: z1 - .35 };
  },
  panaderia(g) {
    const b = new B(), w = 2.8, d = 2.6, h = 1.8;
    b.box(w, .25, d + .1, 0, .12, 0, P.stone2, 0, 0, 0, .02); b.box(w, h, d, 0, .25 + h / 2, 0, '#f3d9b8', 0, 0, 0, .02);
    for (let y = .4; y < h; y += .35) b.box(w + .02, .04, d + .02, 0, .25 + y, 0, '#e8c8a0', 0, 0, 0, 0);
    const rs = tri(w + .6, 1.1); b.add(ext(rs, d + .4, 0, .25 + h - .02, -d / 2 - .2), I, '#b5523b', .02);
    b.add((() => { const g2 = new THREE.ExtrudeGeometry(rs, { depth: d - .04, bevelEnabled: false }); g2.scale(.8, .8, 1); g2.translate(0, .25 + h, -d / 2 + .02); return g2; })(), I, '#f3d9b8', .02);
    b.box(.6, 1.1, .06, -.7, .8, d / 2 + .03, P.wood2, 0, 0, 0, 0);
    for (let k = 0; k < 6; k++) b.box(.44, .06, .5, -1.1 + k * .44 + .44 / 2 - .22 + .55, 1.62, d / 2 + .25, k % 2 ? '#fff4e0' : '#d9473f', 0, .45, 0, 0);
    b.box(1.1, .32, .06, .55, 2.0, d / 2 + .05, '#5a3b22', 0, 0, 0, 0); b.box(.9, .08, .07, .55, 2.0, d / 2 + .08, '#f2c14e', 0, 0, 0, 0);
    b.box(.5, 1.1, .5, .9, .25 + h + .75, -.5, '#a8543c', 0, 0, 0, .02);
    b.box(.5, .3, .35, -1.6, .3, .9, P.wood, 0, 0, 0, .02); b.cyl(.12, .12, .3, -1.6, .55, .9, '#d99a4e', 8, Math.PI / 2, 0, 0, .02);
    g.add(b.mesh());
    const win = new THREE.Mesh(G.box, glowMat(0x6a5a48)); win.scale.set(.9, .55, .05); win.position.set(.55, 1.05, d / 2 + .02); g.add(win);
    g.userData.chimney = new THREE.Vector3(.9, .25 + h + 1.4, -.5);
  },
  establo(g) {
    const b = new B(), x0 = -2.5, x1 = 2.5, z0 = -1.5, z1 = 1.5;
    for (let x = x0; x <= x1 + .01; x += .62) { b.box(.1, .62, .1, x, .31, z0, P.wood2, 0, 0, 0, .02); b.box(.1, .62, .1, x, .31, z1, P.wood2, 0, 0, 0, .02); }
    for (let z = z0 + .6; z < z1; z += .6) { b.box(.1, .62, .1, x0, .31, z, P.wood2, 0, 0, 0, .02); b.box(.1, .62, .1, x1, .31, z, P.wood2, 0, 0, 0, .02); }
    for (const y of [.25, .5]) { b.box(x1 - x0, .07, .05, 0, y, z0, P.wood, 0, 0, 0, 0); b.box(x1 - x0, .07, .05, 0, y, z1, P.wood, 0, 0, 0, 0); b.box(.05, .07, z1 - z0, x0, y, 0, P.wood, 0, 0, 0, 0); b.box(.05, .07, z1 - z0, x1, y, 0, P.wood, 0, 0, 0, 0); }
    const cx = x0 + 1.05, cz = 0;
    b.box(1.8, 1.3, 2.4, cx, .65, cz, '#a8553f', 0, 0, 0, .02); b.box(1.84, .1, 2.44, cx, 1.3, cz, P.trim, 0, 0, 0, 0);
    b.add(ext(gambrel(1.9, .45, .45, .3), 2.6, cx, 1.28, cz - 1.3), I, P.roof, .02);
    b.box(.06, .9, 1, cx + .91, .45, cz, '#7a3a2a', 0, 0, 0, 0); b.box(.07, .07, 1.1, cx + .93, .9, cz, P.trim, 0, 0, 0, 0); b.box(.07, 1.2, .07, cx + .93, .45, cz, P.trim, 0, 0, .7, 0);
    b.box(1, .22, .35, x1 - .8, .15, z1 - .45, P.wood, 0, 0, 0, .02); b.box(.9, .06, .25, x1 - .8, .26, z1 - .45, '#f5d547', 0, 0, 0, .02);
    b.cyl(.35, .35, .5, x1 - .5, .25, z0 + .5, P.wheat, 10, 0, 0, 0, .03);
    g.add(b.mesh());
    g.userData.pen = { x0: cx + 1.1, x1: x1 - .45, z0: z0 + .45, z1: z1 - .5 };
  },
  queseria(g) {
    const b = new B(), w = 2.7, d = 2.5, h = 1.7;
    b.box(w, .25, d + .1, 0, .12, 0, P.stone2, 0, 0, 0, .02); b.box(w, h, d, 0, .25 + h / 2, 0, '#fff1c9', 0, 0, 0, .02);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(.16, h, .16, sx * w / 2, .25 + h / 2, sz * d / 2, P.wood, 0, 0, 0, 0);
    b.add(ext(tri(w + .5, 1), d + .4, 0, .25 + h - .02, -d / 2 - .2), I, '#4f86c6', .02);
    b.add((() => { const g2 = new THREE.ExtrudeGeometry(tri(w + .5, 1), { depth: d - .04, bevelEnabled: false }); g2.scale(.8, .8, 1); g2.translate(0, .25 + h, -d / 2 + .02); return g2; })(), I, '#fff1c9', .02);
    b.box(.6, 1.05, .06, .6, .78, d / 2 + .03, P.wood2, 0, 0, 0, 0);
    b.cyl(.38, .38, .12, -.55, 1.95, d / 2 + .08, '#ffc94a', 12, Math.PI / 2, 0, 0, .02); for (const [x, y] of [[-.62, 2.02], [-.45, 1.88], [-.6, 1.85]]) b.cyl(.05, .05, .02, x, y, d / 2 + .15, '#e6a92a', 8, Math.PI / 2, 0, 0, 0);
    b.box(.6, .3, .4, 1.6, .2, .6, P.wood, 0, 0, 0, .02); b.cyl(.18, .18, .14, 1.6, .42, .6, '#ffc94a', 10, 0, 0, 0, .02); b.cyl(.18, .14, .3, 1.6, .2, -.3, '#c0c4c8', 10, 0, 0, 0, .02);
    g.add(b.mesh());
    const win = new THREE.Mesh(G.box, glowMat(0x6a7a8a)); win.scale.set(.7, .5, .05); win.position.set(-.55, 1.05, d / 2 + .02); g.add(win);
    g.userData.chimney = new THREE.Vector3(-.9, .25 + h + 1.0, -.6);
    const ch = new B(); ch.box(.4, .9, .4, -.9, .25 + h + .5, -.6, '#a8543c', 0, 0, 0, .02); g.add(ch.mesh());
  },
  casita(g) {
    const b = new B(), w = 1.8, d = 1.6, h = 1.2;
    b.box(w, .2, d + .1, 0, .1, 0, P.stone2, 0, 0, 0, .02); b.box(w, h, d, 0, .2 + h / 2, 0, '#f3e2c4', 0, 0, 0, .02);
    for (let y = .35; y < h; y += .28) b.box(w + .02, .04, d + .02, 0, .2 + y, 0, '#e2cba4', 0, 0, 0, 0);
    b.add(ext(tri(w + .45, .8), d + .35, 0, .2 + h - .02, -d / 2 - .18), I, '#3f9b3a', .02);
    b.add((() => { const g2 = new THREE.ExtrudeGeometry(tri(w + .45, .8), { depth: d - .04, bevelEnabled: false }); g2.scale(.8, .8, 1); g2.translate(0, .2 + h, -d / 2 + .02); return g2; })(), I, '#f3e2c4', .02);
    b.box(.45, .8, .05, .4, .6, d / 2 + .03, P.wood2, 0, 0, 0, 0); b.box(.06, .06, .04, .55, .6, d / 2 + .07, '#f2c14e', 0, 0, 0, 0);
    b.box(.7, .2, .25, -.45, .3, d / 2 + .15, P.wood, 0, 0, 0, 0); for (let k = 0; k < 3; k++) b.ball(.1, -.65 + k * .2, .46, d / 2 + .15, P.flower[k + 1], 1, 0, .05);
    b.box(.3, .6, .3, -.5, .2 + h + .45, -.3, '#b86b4b', 0, 0, 0, .02);
    g.add(b.mesh());
    const wm = glowMat(0x5d7fa8), w1 = new THREE.Mesh(G.box, wm); w1.scale.set(.45, .38, .05); w1.position.set(-.4, .95, d / 2 + .02); g.add(w1);
    g.userData.chimney = new THREE.Vector3(-.5, .2 + h + .8, -.3);
  },
  colmena(g) {
    const b = new B();
    b.box(1.6, .12, 1.6, 0, .06, 0, '#a8c96a', 0, 0, 0, .04);
    for (const [x, z] of [[-.4, -.3], [.45, .25]]) {
      b.box(.12, .35, .12, x - .2, .17, z - .2, P.wood2, 0, 0, 0, 0).box(.12, .35, .12, x + .2, .17, z + .2, P.wood2, 0, 0, 0, 0).box(.12, .35, .12, x - .2, .17, z + .2, P.wood2, 0, 0, 0, 0).box(.12, .35, .12, x + .2, .17, z - .2, P.wood2, 0, 0, 0, 0);
      for (let k = 0; k < 3; k++) b.box(.6, .22, .6, x, .45 + k * .23, z, k % 2 ? '#f2d17a' : '#f7e3a1', 0, 0, 0, .02);
      b.box(.7, .08, .7, x, .83, z, P.wood, 0, 0, 0, .02); b.box(.18, .04, .05, x, .38, z + .31, '#5a3b22', 0, 0, 0, 0);
    }
    for (let k = 0; k < 7; k++) b.ball(.07, rnd(-.7, .7), .16, rnd(-.7, .7), P.flower[k % 5], 1, 0, .04);
    g.add(b.mesh());
  },
  estanque(g) {
    const b = new B(), W = 3.6, D = 2.6;
    for (let k = 0; k < 26; k++) { const a = k / 26 * 6.28; b.ball(rnd(.2, .32), Math.cos(a) * W / 2, .05, Math.sin(a) * D / 2, k % 3 ? '#b4bcc0' : '#9aa3a8', .6, 0, .04); }
    b.add(G.sph, M(0, -.02, 0, 0, 0, 0, W / 2, .06, D / 2), '#6b5a3a', .02);
    for (let k = 0; k < 6; k++) { const a = rnd(6.28); b.box(.04, rnd(.3, .5), .04, Math.cos(a) * W * .46, .2, Math.sin(a) * D * .46, '#6aa83a', 0, rnd(-.3, .3), rnd(-.3, .3), .05); }
    for (const [x, z] of [[.9, -.5], [-1, .4]]) b.cyl(.2, .2, .02, x, .085, z, '#4fa33a', 8, 0, 0, 0, .04);
    b.box(.5, .4, .4, W / 2 + .2, .2, D / 2 - .1, P.wood, 0, 0, 0, .02); b.box(.5, .06, .4, W / 2 + .2, .42, D / 2 - .1, '#f5d547', 0, 0, 0, 0);
    g.add(b.mesh());
    const w = new THREE.Mesh(G.sph, new THREE.MeshLambertMaterial({ color: 0x3fb3c8, transparent: true, opacity: .78 })); w.scale.set(W / 2 - .12, .02, D / 2 - .12); w.position.y = .07; g.add(w);
    g.userData.pond = { rx: W / 2 - .45, rz: D / 2 - .4, y: .04 };
  },
  tienda(g, e) {
    const r = !!e?.broken, b = new B(r), w = 2.8, d = 2.4, h = 1.6;
    b.box(w, .22, d + .3, 0, .11, .1, P.stone2, 0, 0, 0, .02); b.box(w, h, d, 0, .22 + h / 2, 0, '#fdf0dd', 0, 0, 0, .02);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(.16, h, .16, sx * w / 2, .22 + h / 2, sz * d / 2, '#8a5c30', 0, 0, 0, 0);
    b.add(ext(tri(w + .5, 1), d + .4, 0, .22 + h - .02, -d / 2 - .2), I, '#c0504a', .02);
    b.add((() => { const g2 = new THREE.ExtrudeGeometry(tri(w + .5, 1), { depth: d - .04, bevelEnabled: false }); g2.scale(.8, .8, 1); g2.translate(0, .22 + h, -d / 2 + .02); return g2; })(), I, '#fdf0dd', .02);
    for (let k = 0; k < 7; k++) b.box(.42, .06, .55, -1.26 + k * .42, 1.45, d / 2 + .25, k % 2 ? '#fff4e0' : '#3f9b3a', 0, .45, 0, 0);
    b.box(1.6, .5, .3, -.3, .45, d / 2 + .25, P.wood, 0, 0, 0, .02);
    const goods = ['#e8384f', '#f5961f', '#d99a4e', '#ffc94a', '#8e44ad', '#b8763a'];
    if (!r) for (let k = 0; k < 6; k++) b.cyl(.07, .07, .16, -.9 + k * .24, .78, d / 2 + .25, goods[k], 8, 0, 0, 0, .02);
    else for (let k = 0; k < 5; k++) b.box(rnd(.3, .6), .08, rnd(.2, .4), rnd(-1.2, 1.2), .3, d / 2 + rnd(.4, 1), P.wood2, rnd(-.3, .3), rnd(3), rnd(-.3, .3), .03);
    b.box(.5, 1, .06, .95, .72, d / 2 + .03, P.wood2, 0, 0, 0, 0);
    g.add(b.mesh());
    if (r) return;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, .5), new THREE.MeshLambertMaterial({ map: signTex(e?.name || 'Mi tienda'), transparent: true })); sign.position.set(0, 2.05, d / 2 + .42); g.add(sign); g.userData.sign = sign;
    const sb = new B(); sb.box(2.35, .6, .06, 0, 2.05, d / 2 + .37, '#5a3b22', 0, 0, 0, 0); for (const x of [-1.05, 1.05]) sb.box(.08, .7, .08, x, 1.65, d / 2 + .37, P.wood2, 0, 0, 0, 0); g.add(sb.mesh(true, false));
  },
  corral(g) {
    const b = new B(), x0 = -2.5, x1 = 2.5, z0 = -1.5, z1 = 1.5;
    for (let x = x0; x <= x1 + .01; x += .62) { b.box(.1, .55, .1, x, .27, z0, '#f4efe4', 0, 0, 0, .02); b.box(.1, .55, .1, x, .27, z1, '#f4efe4', 0, 0, 0, .02); }
    for (let z = z0 + .6; z < z1; z += .6) { b.box(.1, .55, .1, x0, .27, z, '#f4efe4', 0, 0, 0, .02); b.box(.1, .55, .1, x1, .27, z, '#f4efe4', 0, 0, 0, .02); }
    for (const y of [.22, .45]) { b.box(x1 - x0, .06, .05, 0, y, z0, '#f4efe4', 0, 0, 0, 0); b.box(x1 - x0, .06, .05, 0, y, z1, '#f4efe4', 0, 0, 0, 0); b.box(.05, .06, z1 - z0, x0, y, 0, '#f4efe4', 0, 0, 0, 0); b.box(.05, .06, z1 - z0, x1, y, 0, '#f4efe4', 0, 0, 0, 0); }
    const cx = x0 + .9;
    b.box(1.4, 1, 2, cx, .5, 0, '#c9a27a', 0, 0, 0, .02); b.add(ext(tri(1.7, .7), 2.3, cx, 1, -1.15), I, '#6b4b45', .02);
    b.box(.06, .7, .8, cx + .71, .35, 0, '#7a5a3a', 0, 0, 0, 0);
    b.box(1, .22, .35, x1 - .8, .15, z1 - .45, P.wood, 0, 0, 0, .02); b.box(.9, .06, .25, x1 - .8, .26, z1 - .45, P.wheat, 0, 0, 0, .02);
    g.add(b.mesh());
    g.userData.pen = { x0: cx + .95, x1: x1 - .45, z0: z0 + .45, z1: z1 - .5 };
  },
  manzano(g, e) { fruitTree(g, '#d9473f'); },
  naranjo(g, e) { fruitTree(g, '#f5961f', true); },
  vid(g) {
    const b = new B();
    for (const x of [-.85, 0, .85]) b.box(.08, 1.1, .08, x, .55, 0, P.wood2, 0, 0, 0, 0);
    b.box(1.9, .05, .05, 0, 1.05, 0, P.wood2, 0, 0, 0, 0).box(1.9, .05, .05, 0, .7, 0, P.wood2, 0, 0, 0, 0);
    for (let k = 0; k < 9; k++) b.add(G.ico0, M(-.8 + k * .2, .9 + rnd(-.1, .15), rnd(-.1, .1), rnd(3), rnd(3), 0, .2, .14, .14), k % 2 ? P.leaf : P.leaf2, .05);
    g.add(b.mesh()); g.userData.fruitCol = '#8e44ad'; g.userData.fruitSpots = Array.from({ length: 6 }, (_, k) => [-.75 + k * .3, .72, .12]);
    const f = new THREE.Group(); g.add(f); g.userData.fruits = f;
  },
  ancla(g) { const b = new B(); b.box(.12, 1, .12, 0, .5, 0, '#4a5560', 0, 0, 0, .02); b.box(.6, .1, .12, 0, .85, 0, '#4a5560', 0, 0, 0, 0); b.cyl(.13, .13, .08, 0, 1.05, 0, '#4a5560', 10, Math.PI / 2, 0, 0, 0); b.box(.8, .12, .12, 0, .12, 0, '#4a5560', 0, 0, 0, 0); b.box(.12, .3, .12, -.38, .25, 0, '#4a5560', 0, 0, .4, 0).box(.12, .3, .12, .38, .25, 0, '#4a5560', 0, 0, -.4, 0); b.cyl(.45, .45, .06, 0, .03, 0, '#c9b58a', 10, 0, 0, 0, .03); g.add(b.mesh()); },
  barca(g) { const b = new B(); b.box(1.6, .35, .8, 0, .25, 0, '#e9775a', 0, 0, 0, .02); b.box(1.4, .06, .62, 0, .42, 0, P.wood, 0, 0, 0, .02); for (let k = 0; k < 10; k++) b.ball(.12, rnd(-.6, .6), .5, rnd(-.25, .25), P.flower[k % 5], 1, 0, .05); for (let k = 0; k < 6; k++) b.ball(.1, rnd(-.6, .6), .48, rnd(-.25, .25), P.leaf, 1, 0, .05); g.add(b.mesh()); },
  farolmar(g) { const b = new B(); b.box(.12, 1.3, .12, 0, .65, 0, '#2f4a6e', 0, 0, 0, 0); b.box(.36, .05, .36, 0, 1.33, 0, '#2f4a6e', 0, 0, 0, 0); b.add(coneG(6), M(0, 1.75, 0, 0, 0, 0, .25, .2, .25), '#2f4a6e', 0); b.box(.4, .3, .1, 0, .3, .08, '#c0392b', 0, 0, 0, 0); g.add(b.mesh(true, false)); const l = new THREE.Mesh(G.box, glowMat(0x8a9aaa)); l.scale.set(.26, .3, .26); l.position.y = 1.5; g.add(l); addHalo(g, 0, 1.5, 0); },
  boya(g) { const b = new B(); b.cyl(.3, .36, .5, 0, .35, 0, '#e94b3c', 10, 0, 0, 0, .02); b.cyl(.31, .31, .12, 0, .42, 0, '#fbfbf8', 10, 0, 0, 0, 0); b.cyl(.08, .08, .4, 0, .8, 0, '#4a5560', 6, 0, 0, 0, 0); b.ball(.1, 0, 1.03, 0, '#ffd23f'); b.cyl(.42, .45, .08, 0, .04, 0, '#c9b58a', 10, 0, 0, 0, .03); g.add(b.mesh()); },
  red(g) { const b = new B(); b.box(.08, 1.1, .08, -.38, .55, 0, P.wood2, 0, 0, 0, .02).box(.08, 1.1, .08, .38, .55, 0, P.wood2, 0, 0, 0, .02); b.box(.84, .06, .06, 0, 1.08, 0, P.wood, 0, 0, 0, 0); for (let k = 0; k < 5; k++) b.box(.72, .02, .02, 0, .35 + k * .17, 0, '#d9cfa8', 0, 0, 0, 0); for (let k = 0; k < 5; k++) b.box(.02, .7, .02, -.28 + k * .14, .7, 0, '#d9cfa8', 0, 0, 0, 0); b.ball(.07, -.2, .55, .04, '#e94b3c').ball(.07, .18, .8, .04, '#ffd23f'); g.add(b.mesh()); },
  caracolas(g) { const b = new B(); b.cyl(.42, .45, .06, 0, .03, 0, '#e8d7a8', 10, 0, 0, 0, .04); b.ball(.16, -.15, .13, .08, '#f7c6b5', .8, 1).ball(.12, .18, .1, -.1, '#fbe3d0', .8, 1).ball(.1, .05, .09, .2, '#f2a98f', .9, 1); b.add(coneG(6), M(-.15, .3, .08, 0, 0, .3, .08, .2, .08), '#f7c6b5', 0); g.add(b.mesh()); },
  timon(g) { const b = new B(); b.box(.1, .6, .1, 0, .3, 0, P.wood2, 0, 0, 0, .02); b.cyl(.38, .38, .06, 0, .85, 0, P.wood, 12, Math.PI / 2, 0, 0, .02); b.cyl(.26, .26, .07, 0, .85, 0, '#c9b58a', 12, Math.PI / 2, 0, 0, 0); b.cyl(.08, .08, .1, 0, .85, 0, '#8a5c30', 8, Math.PI / 2, 0, 0, 0); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; b.box(.05, .2, .05, Math.cos(a) * .48, .85 + Math.sin(a) * .48, 0, P.wood2, 0, 0, a + 1.57, 0); } g.add(b.mesh()); },
  bancamar(g) { const b = new B(); b.box(1.6, .08, .4, 0, .42, 0, '#2f6f9e', 0, 0, 0, .02); b.box(1.6, .3, .06, 0, .68, -.18, '#fbfbf8', 0, 0, 0, .02); b.box(1.6, .06, .07, 0, .62, -.18, '#2f6f9e', 0, 0, 0, 0); for (const x of [-.68, .68]) b.box(.1, .42, .36, x, .21, 0, P.wood2, 0, 0, 0, .02); b.cyl(.12, .12, .03, .45, .7, -.13, '#e94b3c', 10, Math.PI / 2, 0, 0, 0); g.add(b.mesh()); },
  faro(g) { const b = new B(); b.cyl(.42, .5, .25, 0, .12, 0, P.stone, 10, 0, 0, 0, .03); for (let k = 0; k < 4; k++) b.cyl(.34 - k * .03, .37 - k * .03, .45, 0, .48 + k * .45, 0, k % 2 ? '#e94b3c' : '#fbfbf8', 10, 0, 0, 0, 0); b.cyl(.3, .3, .06, 0, 2.2, 0, '#2f4a6e', 10, 0, 0, 0, 0); b.add(coneG(8), M(0, 2.75, 0, 0, 0, 0, .3, .3, .3), '#e94b3c', 0); for (let k = 0; k < 4; k++) { const a = k / 4 * 6.28; b.box(.04, .35, .04, Math.cos(a) * .22, 2.4, Math.sin(a) * .22, '#2f4a6e', 0, 0, 0, 0); } g.add(b.mesh(true, false)); const l = new THREE.Mesh(G.box, glowMat(0xffe48a)); l.scale.set(.3, .3, .3); l.position.y = 2.42; g.add(l); addHalo(g, 0, 2.42, 0); },
  tinaco(g) { // edificio blanco de granja: torre con tinaco, escalera y tubos
    const b = new B(); b.box(1.9, .2, 1.9, 0, .1, 0, P.stone2, 0, 0, 0, .02);
    for (const [x, z] of [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]]) b.box(.12, 1.5, .12, x, .95, z, '#d8dde2', 0, 0, 0, 0);
    for (const y of [.6, 1.3]) { b.box(1.32, .07, .07, 0, y, -.6, '#d8dde2', 0, 0, 0, 0).box(1.32, .07, .07, 0, y, .6, '#d8dde2', 0, 0, 0, 0); }
    b.box(1.5, .1, 1.5, 0, 1.75, 0, '#c9ced4', 0, 0, 0, 0);
    b.cyl(.72, .72, 1.2, 0, 2.4, 0, '#fbfbf8', 14, 0, 0, 0, .01); b.cyl(.74, .74, .06, 0, 2.1, 0, '#d8dde2', 14, 0, 0, 0, 0); b.cyl(.74, .74, .06, 0, 2.7, 0, '#d8dde2', 14, 0, 0, 0, 0);
    b.add(coneG(14), M(0, 3.15, 0, 0, 0, 0, .74, .3, .74), '#fbfbf8', 0); b.cyl(.12, .12, .1, 0, 3.3, 0, '#2e7fa8', 8, 0, 0, 0, 0);
    for (let k = 0; k < 6; k++) b.box(.36, .04, .04, .8, .3 + k * .27, .2, '#9aa3ab', 0, 0, 0, 0); b.box(.04, 1.6, .04, .62, .9, .2, '#9aa3ab', 0, 0, 0, 0).box(.04, 1.6, .04, .98, .9, .2, '#9aa3ab', 0, 0, 0, 0);
    b.cyl(.06, .06, 1.6, -.5, .95, .2, '#2e7fa8', 6, 0, 0, 0, 0); b.cyl(.06, .06, .9, -.95, .2, .2, '#2e7fa8', 6, 0, 0, Math.PI / 2, 0);
    g.add(b.mesh());
  },
  deposito(g) { // pila de agua de granja: sencilla, sin adornos
    const b = new B(); b.box(1.8, .5, 1.6, 0, .25, 0, P.stone, 0, 0, 0, .03); b.box(1.55, .05, 1.35, 0, .47, 0, '#3fa0c8', 0, 0, 0, 0);
    b.box(1.8, .08, .12, 0, .52, .74, P.stone2, 0, 0, 0, .02).box(1.8, .08, .12, 0, .52, -.74, P.stone2, 0, 0, 0, .02);
    b.box(.12, .9, .12, -.8, .7, 0, '#8a8f95', 0, 0, 0, 0); b.box(.5, .08, .08, -.6, 1.1, 0, '#8a8f95', 0, 0, 0, 0); b.box(.1, .14, .1, -.38, 1.02, 0, '#2e7fa8', 0, 0, 0, 0);
    b.box(.35, .3, .35, .55, .65, -.45, P.wood, 0, 0, 0, .03); g.add(b.mesh());
  },
  kiosco(g) {
    const b = new B(); b.cyl(.95, 1, .2, 0, .1, 0, P.stone, 10, 0, 0, 0, .02);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; b.box(.08, 1.3, .08, Math.cos(a) * .8, .85, Math.sin(a) * .8, P.trim, 0, 0, 0, 0); }
    b.add(coneG(6), M(0, 1.85, 0, 0, 0, 0, 1.15, .7, 1.15), '#ff7aa8', .02); b.add(G.sph, M(0, 2.25, 0, 0, 0, 0, .12, .12, .12), '#ffd23f', 0);
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28; b.box(.18, .14, .03, Math.cos(a) * 1.05, 1.45, Math.sin(a) * 1.05, P.flower[k % 5], -a + Math.PI / 2, 0, 0, 0); }
    g.add(b.mesh());
  },
  parcela(g) {
    const b = new B(); b.box(.96, .12, .96, 0, .02, 0, Math.random() < .5 ? P.soil : '#7f4d2c', 0, 0, 0, .03);
    b.box(.9, .05, .12, 0, .1, -.3, P.soil2, 0, 0, 0, .02); b.box(.9, .05, .12, 0, .1, .3, P.soil2, 0, 0, 0, .02);
    const m = b.mesh(false, true); g.add(m);
    const wet = new THREE.Mesh(G.quad, new THREE.MeshBasicMaterial({ color: 0x2a1608, transparent: true, opacity: .35, depthWrite: false })); wet.scale.set(.94, 1, .94); wet.position.y = .085; wet.visible = false; g.add(wet); g.userData.wet = wet;
  },
  arbol(g, e, fruit) {
    const b = new B(), s = rnd(.9, 1.1);
    b.cyl(.13 * s, .2 * s, 1.1 * s, 0, .55 * s, 0, P.wood2, 6); b.ball(.85 * s, 0, 1.55 * s, 0, P.leaf, .9, 0, .05); b.ball(.6 * s, .45 * s, 1.95 * s, .1 * s, P.leaf3, .9, 0, .05); b.ball(.55 * s, -.4 * s, 1.85 * s, -.2 * s, P.leaf2, .9, 0, .05);
    if (fruit) for (let k = 0; k < 8; k++) { const a = rnd(6.28); b.ball(.1 * s, Math.cos(a) * .8 * s, rnd(1.2, 2) * s, Math.sin(a) * .8 * s, Math.random() < .5 ? '#e8483b' : '#ffb03b', 1, 0, .03); }
    const m = b.mesh(); m.rotation.y = rnd(6.28); g.add(m); g.userData.sway = m;
  },
  frutal(g, e) { MAKERS.arbol(g, e, true); },
  pino(g) { const b = new B(), s = rnd(.85, 1.1); b.cyl(.12 * s, .18 * s, .6 * s, 0, .3 * s, 0, P.wood2, 6); for (let k = 0; k < 3; k++) b.add(coneG(7), M(0, (.95 + k * .62) * s, 0, 0, rnd(1), 0, (1 - k * .24) * s, s, (1 - k * .24) * s), k % 2 ? P.pine : '#358a52', .04); const m = b.mesh(); g.add(m); g.userData.sway = m; },
  macetas(g) { const b = new B(); [[-.25, -.2], [.25, -.15], [0, .25]].forEach(([x, z], k) => { b.cyl(.16, .12, .22, x, .11, z, '#c97a4c', 8, 0, 0, 0, .03); b.ball(.17, x, .3, z, P.leaf, .8, 0, .05); for (let n = 0; n < 3; n++) b.ball(.06, x + rnd(-.1, .1), .4, z + rnd(-.1, .1), P.flower[(k + n) % 5], 1, 0, .03); }); g.add(b.mesh()); },
  banca(g) { const b = new B(); b.box(.9, .06, .32, 0, .38, 0, P.wood, 0, 0, 0, .02); b.box(.9, .26, .05, 0, .6, -.15, P.wood, 0, -.15, 0, .02); for (const x of [-.38, .38]) { b.box(.06, .38, .06, x, .19, .1, '#3a3a40', 0, 0, 0, 0); b.box(.06, .5, .06, x, .3, -.12, '#3a3a40', 0, 0, 0, 0); } g.add(b.mesh()); },
  farol(g) { const b = new B(); b.box(.1, 1.5, .1, 0, .75, 0, '#4a3a2e', 0, 0, 0, 0); b.box(.35, .06, .35, 0, 1.52, 0, '#4a3a2e', 0, 0, 0, 0); b.box(.3, .06, .3, 0, 1.86, 0, '#4a3a2e', 0, 0, 0, 0); g.add(b.mesh(true, false)); const l = new THREE.Mesh(G.box, glowMat(0x8a7a5a)); l.scale.set(.22, .28, .22); l.position.y = 1.69; g.add(l); addHalo(g, 0, 1.69, 0); },
  espantapajaros(g) {
    const b = new B(); b.box(.08, 1.6, .08, 0, .8, 0, P.wood2, 0, 0, 0, 0); b.box(1.1, .08, .08, 0, 1.2, 0, P.wood2, 0, 0, 0, 0);
    b.box(.5, .55, .3, 0, 1.15, 0, '#4f86c6', 0, 0, 0, .03); b.box(.22, .3, .2, -.45, 1.15, 0, '#d9534a', 0, 0, 0, .03); b.box(.22, .3, .2, .45, 1.15, 0, '#d9534a', 0, 0, 0, .03);
    b.ball(.22, 0, 1.6, 0, '#f2d8a0', 1, 1, .02); b.add(coneG(8), M(0, 1.85, 0, 0, 0, 0, .35, .3, .35), P.wheat, .03); b.cyl(.42, .42, .03, 0, 1.75, 0, P.wheat, 10, 0, 0, 0, .02);
    g.add(b.mesh()); g.userData.sway = g.children[0];
  },
  fuente(g) {
    const b = new B(); b.cyl(.95, 1, .35, 0, .18, 0, P.stone, 12, 0, 0, 0, .02); b.cyl(.82, .82, .05, 0, .34, 0, '#3fb8d8', 12, 0, 0, 0, 0);
    b.cyl(.15, .2, .8, 0, .7, 0, P.stone, 8, 0, 0, 0, .02); b.cyl(.45, .3, .15, 0, 1.1, 0, P.stone, 10, 0, 0, 0, .02); b.cyl(.38, .38, .04, 0, 1.17, 0, '#3fb8d8', 10, 0, 0, 0, 0);
    g.add(b.mesh());
    const drops = new THREE.Group(); for (let k = 0; k < 8; k++) { const d = new THREE.Mesh(G.ico0, new THREE.MeshBasicMaterial({ color: 0xbff0ff, transparent: true, opacity: .8 })); d.scale.setScalar(.05); d.userData.t = k / 8; drops.add(d); } g.add(drops); g.userData.drops = drops;
  },
  estatua(g) {
    const b = new B(); b.box(.7, .5, .7, 0, .25, 0, P.stone, 0, 0, 0, .02); b.box(.78, .08, .78, 0, .52, 0, P.stone2, 0, 0, 0, 0);
    const gold = '#f2c14e'; b.add(G.ico1, M(0, .9, 0, 0, 0, 0, .3, .26, .36), gold, .02); b.add(G.ico1, M(0, 1.25, .2, 0, 0, 0, .17, .18, .17), gold, .02); b.add(coneG(4), M(0, 1.05, -.36, -1.1, 0, 0, .14, .26, .1), gold, .02); b.box(.07, .13, .15, 0, 1.45, .2, '#e8a92a', 0, 0, 0, 0);
    g.add(b.mesh());
  },
};

/* ---------- Cultivos ---------- */
function cropGeo(type, st) {
  const b = new B();
  b.ball(.16, 0, .02, 0, P.soil2, .4, 0, .02);
  if (st === 0) { for (let k = 0; k < 3; k++) b.ball(.04, rnd(-.15, .15), .06, rnd(-.15, .15), '#e9d7a6', 1, 0, 0); return b.geo(); }
  const sprout = (n, h, col) => { for (let k = 0; k < n; k++) { const a = k / n * 6.28 + rnd(.3); b.box(.05, h, .12, Math.cos(a) * .06, h / 2, Math.sin(a) * .06, col, -a, 0, Math.cos(a) * .35, .04); } };
  if (type === 'trigo') {
    if (st === 1) sprout(5, .22, P.leaf3);
    else for (let k = 0; k < 9; k++) { const H = st === 2 ? .55 : .85, x = rnd(-.28, .28), z = rnd(-.28, .28), lean = rnd(-.15, .15), hh = H * rnd(.85, 1.1); b.box(.035, hh, .035, x, hh / 2, z, st === 2 ? '#8fbd45' : P.wheat2, 0, lean, lean, .03); if (st === 3) b.box(.08, .22, .08, x + lean * hh * .5, hh + .08, z - lean * hh * .5, P.wheat, rnd(3), 0, 0, .05); }
  } else if (type === 'zanahoria') {
    if (st === 1) sprout(4, .18, P.leaf3);
    else { const n = st === 2 ? 6 : 9, h = st === 2 ? .3 : .45; for (let k = 0; k < n; k++) { const a = k / n * 6.28; b.add(coneG(4), M(Math.cos(a) * .07, h / 2 + .05, Math.sin(a) * .07, Math.sin(a) * .45, 0, -Math.cos(a) * .45, .07, h, .07), P.leaf, .06); } if (st === 3) b.add(coneG(6), M(0, .06, 0, Math.PI, 0, 0, .14, .22, .14), P.carrot, .02); }
  } else if (type === 'calabaza') {
    if (st === 1) sprout(3, .16, P.leaf3);
    else { for (let k = 0; k < 4; k++) { const a = k * 1.57 + .4; b.box(.26, .03, .2, Math.cos(a) * .26, .08, Math.sin(a) * .26, P.leaf, -a, 0, 0, .06); }
      if (st === 2) b.ball(.14, .05, .12, 0, '#9cc94a', .85, 1, .02);
      else { for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; b.add(G.ico1, M(Math.cos(a) * .12, .22, Math.sin(a) * .12, 0, -a, 0, .2, .2, .13), P.pumpkin, .03); } b.add(G.ico1, M(0, .22, 0, 0, 0, 0, .25, .21, .25), P.pumpkin, .02); b.cyl(.03, .045, .14, 0, .47, 0, '#6a8a2a', 5, 0, 0, .3, 0); } }
  } else if (type === 'girasol') {
    if (st === 1) sprout(3, .22, P.leaf3);
    else { const H = st === 2 ? .75 : 1.25; b.cyl(.035, .045, H, 0, H / 2, 0, '#5f9f35', 5, 0, 0, 0, .02); b.box(.28, .03, .12, .12, H * .4, 0, P.leaf, 0, 0, .3, .04); b.box(.28, .03, .12, -.12, H * .6, 0, P.leaf, 0, 0, -.3, .04);
      if (st === 2) b.ball(.09, 0, H + .05, 0, '#8fbd45', 1, 0, .02); else { for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28; b.box(.08, .2, .03, Math.cos(a) * .2, H + Math.sin(a) * .2, .05, P.sunP, 0, 0, a - Math.PI / 2, .04); } b.cyl(.13, .13, .08, 0, H, .07, P.sunC, 10, Math.PI / 2, 0, 0, .02); } }
  } else if (type === 'maiz') {
    if (st === 1) sprout(4, .22, P.leaf3);
    else { const H = st === 2 ? .7 : 1.15; for (const [x, z] of [[-.16, -.12], [.15, -.1], [0, .16]]) { b.cyl(.03, .04, H, x, H / 2, z, '#6aa83a', 5, 0, 0, 0, .03); for (let k = 0; k < 3; k++) { const a = rnd(6.28); b.box(.32, .025, .07, x + Math.cos(a) * .12, H * (.3 + k * .22), z + Math.sin(a) * .12, k % 2 ? P.leaf : P.leaf3, -a, 0, .4, .05); } if (st === 3) { b.add(G.ico1, M(x + .06, H * .62, z, 0, 0, .3, .055, .15, .055), '#f5d547', .03); b.box(.03, .14, .03, x, H + .05, z, '#c9a24a', 0, 0, 0, 0); } } }
  } else if (type === 'fresa') {
    if (st === 1) sprout(4, .12, P.leaf3);
    else { for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; b.add(G.ico0, M(Math.cos(a) * .16, .12, Math.sin(a) * .16, 0, -a, 0, .14, .07, .1), k % 2 ? P.leaf : P.leaf2, .05); }
      if (st === 2) for (let k = 0; k < 4; k++) b.ball(.035, rnd(-.18, .18), .2, rnd(-.18, .18), '#fffaf0', 1, 0, 0);
      else for (let k = 0; k < 7; k++) { const a = rnd(6.28), r = rnd(.08, .24); b.add(coneG(6), M(Math.cos(a) * r, .14, Math.sin(a) * r, Math.PI, 0, 0, .06, .1, .06), '#e8384f', .03); } }
  } else if (type === 'cana') {
    if (st === 1) sprout(5, .2, P.leaf3);
    else { const H = st === 2 ? .6 : 1.05; for (let k = 0; k < 5; k++) { const x = rnd(-.25, .25), z = rnd(-.25, .25); for (let q = 0; q < 3; q++) b.cyl(.035, .035, H / 3, x, H / 6 + q * H / 3, z, q % 2 ? '#a8c96a' : '#8fbd45', 6, 0, 0, 0, .02); b.box(.04, .3, .02, x + .08, H * .8, z, P.leaf, 0, 0, .6, .04); b.box(.04, .3, .02, x - .08, H * .9, z, P.leaf3, 0, 0, -.6, .04); } }
  } else if (type === 'espinaca') {
    if (st === 1) sprout(4, .12, P.leaf3);
    else { const n = st === 2 ? 5 : 9, r = st === 2 ? .14 : .22; for (let k = 0; k < n; k++) { const a = k / n * 6.28; b.add(G.ico0, M(Math.cos(a) * r * .6, .12, Math.sin(a) * r * .6, .5, -a, 0, r * .55, .05, r), k % 2 ? '#2f7d32' : '#3f9b3a', .05); } }
  } else if (type === 'flor') {
    if (st === 1) sprout(4, .14, P.leaf3);
    else for (let k = 0; k < 7; k++) { const x = rnd(-.28, .28), z = rnd(-.28, .28), H = st === 2 ? .25 : .42; b.box(.025, H, .025, x, H / 2, z, '#5f9f35', 0, 0, 0, .02); if (st === 3) { const c = P.flower[k % 5]; for (let q = 0; q < 5; q++) { const a = q / 5 * 6.28; b.ball(.045, x + Math.cos(a) * .05, H + .02, z + Math.sin(a) * .05, c, .6, 0, .03); } b.ball(.03, x, H + .04, z, '#ffd23f', 1, 0, 0); } else b.ball(.04, x, H, z, '#8fbd45', 1, 0, 0); }
  } else if (type === 'lavanda') {
    if (st === 1) sprout(5, .14, P.leaf3);
    else for (let k = 0; k < 9; k++) { const x = rnd(-.26, .26), z = rnd(-.26, .26), H = st === 2 ? .28 : .46; b.box(.022, H, .022, x, H / 2, z, '#7fa36a', 0, rnd(-.1, .1), rnd(-.12, .12), .02); if (st === 3) for (let q = 0; q < 5; q++) b.ball(.035, x, H - .02 + q * .045, z, q % 2 ? '#9b7fd1' : '#8a6cc4', .7, 0, .03); else b.ball(.03, x, H, z, '#a8c48a', 1, 0, 0); }
  } else if (type === 'col') {
    if (st === 1) sprout(4, .14, P.leaf3);
    else { const r = st === 2 ? .17 : .27; b.add(G.ico1, M(0, r * .85, 0, 0, 0, 0, r, r * .85, r), P.cab, .03); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28; b.add(G.ico0, M(Math.cos(a) * r * .8, r * .55, Math.sin(a) * r * .8, Math.cos(a) * .6, -a, Math.sin(a) * .6, r * .7, r * .35, r * .7), '#6fbf4e', .05); } }
  }
  return b.geo();
}
const geoCache = {};
export const getCropGeo = (t, s) => { const k = t + s; if (!geoCache[k]) geoCache[k] = [0, 1, 2].map(() => cropGeo(t, s)); return geoCache[k][Math.floor(Math.random() * 3)]; };

/* ---------- Gallina ---------- */
export function makeHen() {
  const g = new THREE.Group(), body = new B();
  body.add(G.ico1, M(0, .26, 0, 0, 0, 0, .2, .17, .25), '#fffaf0', .01); body.add(coneG(4), M(0, .34, -.24, -1.1, 0, 0, .1, .18, .07), '#f4ede0', .01);
  body.box(.04, .14, .04, -.07, .08, 0, '#f5a623', 0, 0, 0, 0).box(.04, .14, .04, .07, .08, 0, '#f5a623', 0, 0, 0, 0);
  body.box(.06, .14, .18, -.19, .27, 0, '#efe6d6', 0, 0, .15, 0).box(.06, .14, .18, .19, .27, 0, '#efe6d6', 0, 0, -.15, 0);
  g.add(body.mesh(true, false));
  const head = new THREE.Group(); head.position.set(0, .4, .17); const h = new B();
  h.add(G.ico1, M(0, .06, .02, 0, 0, 0, .11, .12, .11), '#fffaf0', .01); h.box(.05, .09, .1, 0, .18, .01, '#e03b3b', 0, 0, 0, 0).box(.04, .06, .06, 0, .02, .13, '#e03b3b', 0, 0, 0, 0);
  h.add(coneG(4), M(0, .07, .15, Math.PI / 2, 0, 0, .04, .08, .04), '#f5a623', 0); h.box(.025, .025, .02, -.07, .09, .09, '#222', 0, 0, 0, 0).box(.025, .025, .02, .07, .09, .09, '#222', 0, 0, 0, 0);
  head.add(h.mesh(true, false)); g.add(head);
  return { g, head, state: 'idle', timer: rnd(2), hop: 0, ph: rnd(6), tx: 0, tz: 0 };
}

/* ---------- Granjeros ---------- */
export function makeFarmer(kind) {
  const g = new THREE.Group(), woman = kind === 'm', third = kind === 'r', skin = woman ? '#f2c3a0' : third ? '#c98d62' : '#d9a07a', root = new THREE.Group();
  const OV = third ? '#7a5a3a' : '#3f6fb0', OV2 = third ? '#6a4a2e' : '#35609c', SH = third ? '#3f9b3a' : '#d9534a', SH2 = third ? '#2f7d32' : '#b8403a';
  root.scale.setScalar(.82); g.add(root);
  const torso = new THREE.Group(); torso.position.y = .42; root.add(torso);
  const b = new B();
  if (woman) {
    const W = '#fbf9f3', W2 = '#ece6da';
    b.cyl(.13, .29, .5, 0, .08, 0, W, 12, 0, 0, 0, .01);                       // falda
    b.cyl(.295, .3, .05, 0, -.15, 0, W2, 12, 0, 0, 0, 0);                        // orilla
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28; b.ball(.035, Math.cos(a) * .29, -.18, Math.sin(a) * .29, W, .7, 0, 0); } // olanes
    b.cyl(.14, .13, .22, 0, .4, 0, W, 12, 0, 0, 0, .01);                         // corpiño
    b.cyl(.145, .145, .05, 0, .3, 0, '#8fc6e8', 12, 0, 0, 0, 0); b.box(.08, .06, .04, 0, .3, .145, '#8fc6e8', 0, 0, 0, 0); // listón azul
    b.cyl(.06, .06, .05, 0, .52, 0, skin, 8, 0, 0, 0, 0);                        // cuello
  } else {
    b.box(.3, .3, .22, 0, .1, 0, OV, 0, 0, 0, .02); b.box(.32, .2, .24, 0, .34, 0, SH, 0, 0, 0, .02);
    for (let k = 0; k < 3; k++) b.box(.33, .02, .245, 0, .27 + k * .06, 0, SH2, 0, 0, 0, 0);
    b.box(.06, .2, .02, -.08, .32, .125, OV, 0, 0, 0, 0).box(.06, .2, .02, .08, .32, .125, OV, 0, 0, 0, 0); b.box(.12, .1, .02, 0, .14, .115, OV2, 0, 0, 0, 0);
    b.box(.03, .03, .02, -.08, .4, .135, '#f2c14e', 0, 0, 0, 0).box(.03, .03, .02, .08, .4, .135, '#f2c14e', 0, 0, 0, 0);
    b.cyl(.06, .06, .05, 0, .46, 0, skin, 8, 0, 0, 0, 0);
  }
  // cabeza
  b.add(G.ico1, M(0, .64, 0, 0, 0, 0, .18, .19, .18), skin, .01);
  b.box(.04, .05, .02, -.065, .655, .17, '#2a1e18', 0, 0, 0, 0).box(.04, .05, .02, .065, .655, .17, '#2a1e18', 0, 0, 0, 0);
  b.box(.012, .012, .01, -.055, .67, .182, '#ffffff', 0, 0, 0, 0).box(.012, .012, .01, .075, .67, .182, '#ffffff', 0, 0, 0, 0);
  b.box(.045, .025, .015, -.11, .6, .155, '#f39a9a', 0, 0, 0, 0).box(.045, .025, .015, .11, .6, .155, '#f39a9a', 0, 0, 0, 0);
  b.add(G.ico0, M(0, .6, .18, 0, 0, 0, .03, .028, .03), woman ? '#eaa882' : '#c98a64', 0);
  if (woman) {
    const H = '#f4d46a', H2 = '#e8c055';
    b.add(G.ico1, M(0, .7, -.03, 0, 0, 0, .195, .16, .19), H, .02);            // casco del pelo
    b.box(.34, .06, .1, 0, .74, .1, H2, 0, -.25, 0, .02);                        // fleco
    b.box(.3, .3, .08, 0, .55, -.14, H, 0, 0, 0, .02);                          // pelo largo atrás
    b.add(G.ico1, M(0, .4, -.17, 0, 0, 0, .1, .08, .06), H2, .02);              // puntas
    b.box(.06, .22, .06, -.18, .58, -.02, H, 0, 0, .1, .02).box(.06, .22, .06, .18, .58, -.02, H, 0, 0, -.1, .02); // mechones
    b.ball(.045, .13, .8, .06, '#ff7aa8', 1, 0, 0); b.ball(.025, .13, .8, .1, '#ffd23f', 1, 0, 0); // flor
    b.box(.07, .02, .015, 0, .555, .17, '#d9534a', 0, 0, 0, 0);                  // boca
  } else {
    if (third) { b.box(.07, .02, .015, 0, .555, .17, '#7a3a2a', 0, 0, 0, 0); b.add(G.ico1, M(0, .73, -.02, 0, 0, 0, .19, .1, .19), '#e67e22', .02); b.box(.22, .03, .16, 0, .7, .2, '#d35400', 0, 0, 0, 0); b.add(G.ico1, M(0, .66, -.12, 0, 0, 0, .15, .1, .1), '#2a1e18', .02); }
    else {
    b.box(.14, .035, .03, 0, .565, .17, '#5a3a24', 0, 0, 0, 0);                  // bigote
    b.add(G.ico1, M(0, .7, -.05, 0, 0, 0, .17, .12, .16), '#4a3020', .02);
    b.cyl(.34, .34, .035, 0, .78, 0, '#e9c46a', 14, 0, 0, 0, .03); b.cyl(.15, .18, .17, 0, .87, 0, '#e2b85a', 12, 0, 0, 0, .03); b.cyl(.185, .185, .045, 0, .81, 0, '#c0392b', 12, 0, 0, 0, 0); }
  }
  torso.add(b.mesh(true, false));
  const limb = (x, y, w, h, col, end, endCol) => { const p = new THREE.Group(); p.position.set(x, y, 0); const lb = new B(); lb.box(w, h, w, 0, -h / 2, 0, col, 0, 0, 0, .02); if (end === 'foot') lb.box(w + .03, .06, w + .08, 0, -h + .02, .03, endCol, 0, 0, 0, 0); if (end === 'hand') lb.ball(w * .7, 0, -h - .02, 0, endCol, 1, 1, 0); p.add(lb.mesh(true, false)); return p; };
  const legL = limb(-.08, .42, .085, .4, woman ? skin : OV, 'foot', woman ? '#c9a27a' : '#5a3a24'), legR = limb(.08, .42, .085, .4, woman ? skin : OV, 'foot', woman ? '#c9a27a' : '#5a3a24');
  const sleeve = woman ? '#fbf9f3' : SH;
  const armL = limb(woman ? -.17 : -.2, .4, .07, .26, sleeve, 'hand', skin), armR = limb(woman ? .17 : .2, .4, .07, .26, sleeve, 'hand', skin);
  root.add(legL, legR); torso.add(armL, armR);
  const sack = new THREE.Group(); const sb = new B();
  sb.add(G.ico1, M(0, 0, 0, 0, 0, 0, .17, .14, .13), '#f7f3ea', .02); sb.add(G.ico1, M(.06, .15, -.02, 0, .4, 0, .13, .11, .11), '#fffdf6', .02); sb.box(.05, .05, .05, -.02, .09, .1, '#d8c9a8', 0, 0, 0, 0);
  sack.add(sb.mesh(true, false)); sack.position.set(0, .22, .26); sack.visible = false; torso.add(sack);
  const barrow = makeBarrow(); barrow.position.set(0, 0, .55); barrow.visible = false; root.add(barrow);
  return { g, torso, legL, legR, armL, armR, sack, barrow, ph: rnd(6) };
}

/* ---------- Vaca ---------- */
export function makeCow() {
  const g = new THREE.Group(), b = new B();
  b.box(.42, .34, .7, 0, .42, 0, '#fbf8f2', 0, 0, 0, .01);
  for (const [x, y, z, s] of [[.15, .5, .1, .14], [-.12, .45, -.18, .16], [.05, .58, -.25, .1]]) b.box(s * 2, s * 1.4, s * 2, x + Math.sign(x) * .07, y, z, '#2a2a2e', 0, 0, 0, 0);
  for (const [x, z] of [[-.14, .24], [.14, .24], [-.14, -.24], [.14, -.24]]) b.box(.09, .28, .09, x, .14, z, '#f2ece2', 0, 0, 0, 0);
  b.box(.24, .2, .2, 0, .32, .08, '#f4b8c0', 0, 0, 0, 0); b.cyl(.025, .03, .24, 0, .4, -.38, '#f2ece2', 5, .5, 0, 0, 0);
  g.add(b.mesh(true, false));
  const head = new THREE.Group(); head.position.set(0, .55, .38); const h = new B();
  h.box(.26, .26, .26, 0, 0, .08, '#fbf8f2', 0, 0, 0, .01); h.box(.27, .14, .12, 0, -.06, .24, '#f4b8c0', 0, 0, 0, 0);
  h.box(.03, .03, .02, -.07, .05, .22, '#222', 0, 0, 0, 0).box(.03, .03, .02, .07, .05, .22, '#222', 0, 0, 0, 0);
  h.add(coneG(5), M(-.13, .15, .06, 0, 0, .5, .03, .1, .03), '#f2e6c8', 0).add(coneG(5), M(.13, .15, .06, 0, 0, -.5, .03, .1, .03), '#f2e6c8', 0);
  h.box(.12, .05, .08, -.17, .08, .02, '#2a2a2e', 0, 0, .3, 0).box(.12, .05, .08, .17, .08, .02, '#2a2a2e', 0, 0, -.3, 0);
  head.add(h.mesh(true, false)); g.add(head);
  return { g, head, state: 'idle', timer: rnd(2), hop: 0, ph: rnd(6), tx: 0, tz: 0, cow: true };
}

/* ---------- Flecha que guía al jugador ---------- */
export const arrow = (() => {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0xff7a1a, emissive: 0x803000, emissiveIntensity: .35 });
  const c = new THREE.Mesh(coneG(12), m); c.scale.set(.32, .5, .32); c.rotation.x = Math.PI; c.position.y = .25;
  const s = new THREE.Mesh(cylG(.1, .1, 10), m); s.scale.set(1, .5, 1); s.position.y = .7;
  const ring = new THREE.Mesh(new THREE.RingGeometry(.38, .5, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: .8, depthWrite: false }));
  g.add(c, s); g.userData.ring = ring; scene.add(g, ring); g.visible = ring.visible = false; return g;
})();

/* ---------- Oveja ---------- */
export function makeSheep() {
  const g = new THREE.Group(), b = new B();
  for (let k = 0; k < 7; k++) b.add(G.ico1, M(rnd(-.12, .12), .45 + rnd(-.05, .08), rnd(-.22, .22), 0, 0, 0, .2, .18, .2), '#fbf8f2', .02);
  for (const [x, z] of [[-.12, .18], [.12, .18], [-.12, -.18], [.12, -.18]]) b.box(.07, .26, .07, x, .13, z, '#3a3030', 0, 0, 0, 0);
  g.add(b.mesh(true, false));
  const head = new THREE.Group(); head.position.set(0, .52, .3); const h = new B();
  h.box(.18, .2, .22, 0, 0, .06, '#3a3030', 0, 0, 0, 0); h.add(G.ico1, M(0, .1, .0, 0, 0, 0, .13, .08, .12), '#fbf8f2', .02);
  h.box(.12, .04, .07, -.12, .03, .02, '#3a3030', 0, 0, .4, 0).box(.12, .04, .07, .12, .03, .02, '#3a3030', 0, 0, -.4, 0);
  h.box(.03, .03, .02, -.05, .03, .17, '#fff', 0, 0, 0, 0).box(.03, .03, .02, .05, .03, .17, '#fff', 0, 0, 0, 0);
  head.add(h.mesh(true, false)); g.add(head);
  return { g, head, state: 'idle', timer: rnd(2), hop: 0, ph: rnd(6), tx: 0, tz: 0, cow: true, sheep: true };
}
/* ---------- Gente del pueblo (festival y tienda) ---------- */
export function makeVillager(seed = Math.random()) {
  const g = new THREE.Group(), b = new B(), cols = ['#4f86c6', '#e67e22', '#8e44ad', '#16a085', '#d9534a', '#f2c14e', '#ff7aa8'], hair = ['#4a3020', '#f4d46a', '#2a1e18', '#a0522d', '#d9d9d9'];
  const c = cols[Math.floor(seed * 7)], hc = hair[Math.floor(seed * 37) % 5], skin = ['#f2c3a0', '#d9a07a', '#b97f55', '#f6d2b5'][Math.floor(seed * 13) % 4];
  b.cyl(.12, .2, .42, 0, .4, 0, c, 8, 0, 0, 0, .02); b.box(.07, .2, .07, -.07, .1, 0, '#3a3a40', 0, 0, 0, 0).box(.07, .2, .07, .07, .1, 0, '#3a3a40', 0, 0, 0, 0);
  b.add(G.ico1, M(0, .78, 0, 0, 0, 0, .15, .16, .15), skin, .01); b.add(G.ico1, M(0, .85, -.03, 0, 0, 0, .16, .11, .15), hc, .02);
  b.box(.03, .04, .02, -.05, .79, .14, '#222', 0, 0, 0, 0).box(.03, .04, .02, .05, .79, .14, '#222', 0, 0, 0, 0);
  g.add(b.mesh(true, false)); g.scale.setScalar(.9); return g;
}
/* ---------- Abeja y pez ---------- */
export const beeGeo = (() => { const b = new B(); b.add(G.ico1, M(0, 0, 0, 0, 0, 0, .06, .05, .08), '#f2c14e', 0); b.box(.125, .02, .03, 0, 0, 0, '#2a2a2e', 0, 0, 0, 0); b.box(.06, .01, .05, -.05, .05, 0, '#ffffff', 0, 0, .4, 0).box(.06, .01, .05, .05, .05, 0, '#ffffff', 0, 0, -.4, 0); return b.geo(); })();
export const fishGeo = col => { const b = new B(); b.add(G.ico1, M(0, 0, 0, 0, 0, 0, .07, .05, .16), col, .02); b.add(coneG(4), M(0, 0, -.18, Math.PI / 2, 0, 0, .07, .1, .02), col, .02); return b.geo(); };
/* ---------- Carretilla ---------- */
export function makeBarrow() {
  const b = new B(); b.box(.5, .22, .38, 0, .32, .1, '#8a5c30', 0, 0, 0, .02); b.box(.46, .03, .34, 0, .44, .1, '#6b4426', 0, 0, 0, 0);
  b.cyl(.13, .13, .06, 0, .13, .42, '#3a3a40', 10, 0, 0, Math.PI / 2, 0); b.box(.04, .04, .55, -.18, .36, -.35, P.wood2, 0, -.2, 0, 0).box(.04, .04, .55, .18, .36, -.35, P.wood2, 0, -.2, 0, 0);
  b.add(G.ico1, M(-.08, .52, .1, 0, 0, 0, .14, .1, .12), '#f7f3ea', .02); b.add(G.ico1, M(.1, .5, .08, 0, 0, 0, .12, .09, .1), '#fffdf6', .02);
  return b.mesh(true, false);
}
/* ---------- Adornos del festival ---------- */
export function makeFestival(cx, cz) {
  const g = new THREE.Group(), b = new B();
  const posts = [[-4, -4], [4, -4], [4, 4], [-4, 4]].map(([x, z]) => [cx + x, cz + z]);
  for (const [x, z] of posts) b.box(.1, 2.2, .1, x, 1.1, z, P.wood2, 0, 0, 0, 0);
  for (let k = 0; k < 4; k++) { const [x0, z0] = posts[k], [x1, z1] = posts[(k + 1) % 4]; for (let q = 0; q <= 12; q++) { const t = q / 12, sag = Math.sin(t * Math.PI) * .45; b.add(coneG(3), M(x0 + (x1 - x0) * t, 2.05 - sag - .12, z0 + (z1 - z0) * t, Math.PI, 0, 0, .12, .22, .03), P.flower[q % 5], 0); } }
  for (const [x, z, c] of [[cx - 2.5, cz + 2.8, '#ff7aa8'], [cx + 2.5, cz + 2.8, '#7fd36b']]) { b.box(1.2, .7, .6, x, .35, z, P.wood, 0, 0, 0, .02); for (let k = 0; k < 4; k++) b.box(.28, .06, .7, x - .45 + k * .3, 1.25, z, k % 2 ? '#fff4e0' : c, 0, 0, 0, 0); for (const dx of [-.55, .55]) b.box(.06, .9, .06, x + dx, .8, z - .25, P.wood2, 0, 0, 0, 0); for (let k = 0; k < 3; k++) b.cyl(.13, .13, .14, x - .35 + k * .35, .78, z, ['#ff9fb8', '#d99a4e', '#f5d547'][k], 10, 0, 0, 0, .02); }
  for (let k = 0; k < 7; k++) { const x = cx + rnd(-4, 4), z = cz + rnd(-4, 4); b.box(.01, 1.4, .01, x, .7, z, '#ffffff', 0, 0, 0, 0); b.add(G.sph, M(x, 1.55, z, 0, 0, 0, .2, .24, .2), P.flower[k % 5], .02); }
  g.add(b.mesh(true, false)); scene.add(g); return g;
}

// Escenario del concurso de calabazas: podio de tres escalones, calabaza gigante y banderines
// Plaza de eventos: piso de piedra con bancas y faroles; en ruinas, piedras rotas, hierba y escombro
export function makePlaza(PL, broken) {
  const g = new THREE.Group(), b = new B(), cx = (PL.i0 + PL.i1) / 2, cz = (PL.j0 + PL.j1) / 2, w = PL.i1 - PL.i0, d = PL.j1 - PL.j0;
  for (let i = PL.i0; i < PL.i1; i++) for (let j = PL.j0; j < PL.j1; j++) {
    if (broken && Math.random() < .35) continue;
    const c = (i + j) % 2 ? '#d9cbb0' : '#cdbd9e';
    b.box(.96, .06, .96, i + .5, broken ? rnd(.0, .05) : .03, j + .5, c, broken ? rnd(-.12, .12) : 0, broken ? rnd(-.05, .05) : 0, broken ? rnd(-.05, .05) : 0, .02);
  }
  b.box(w + .1, .1, .12, cx, .05, PL.j0, P.stone2, 0, 0, 0, .02).box(w + .1, .1, .12, cx, .05, PL.j1, P.stone2, 0, 0, 0, .02);
  b.box(.12, .1, d, PL.i0, .05, cz, P.stone2, 0, 0, 0, .02).box(.12, .1, d, PL.i1, .05, cz, P.stone2, 0, 0, 0, .02);
  if (broken) {
    for (let k = 0; k < 18; k++) b.ball(rnd(.12, .3), cx + rnd(-w / 2, w / 2), .1, cz + rnd(-d / 2, d / 2), Math.random() < .5 ? '#9aa3a8' : '#b4a88e', .6, 0, .05);
    for (let k = 0; k < 30; k++) b.box(.03, rnd(.15, .3), .03, cx + rnd(-w / 2, w / 2), .12, cz + rnd(-d / 2, d / 2), '#8fbd45', 0, rnd(-.4, .4), rnd(-.4, .4), .05);
    b.box(.14, .5, .14, cx - w / 2 + .6, .25, cz - d / 2 + .6, P.wood2, 0, 0, .5, .03); b.box(1.2, .1, .3, cx + w / 2 - 1.2, .05, cz + d / 2 - .8, P.wood, .4, 0, 0, .03);
    g.add(b.mesh(true, true)); return g;
  }
  for (const [x, z] of [[PL.i0 + .7, PL.j0 + .7], [PL.i1 - .7, PL.j0 + .7], [PL.i0 + .7, PL.j1 - .7], [PL.i1 - .7, PL.j1 - .7]]) {
    b.box(.12, 1.5, .12, x, .75, z, '#3a3a40', 0, 0, 0, 0); b.box(.3, .06, .3, x, 1.52, z, '#3a3a40', 0, 0, 0, 0);
    const l = new THREE.Mesh(G.box, glowMat(0xfff1c2)); l.scale.set(.2, .22, .2); l.position.set(x, 1.4, z); g.add(l); addHalo(g, x, 1.4, z, 1.8, false);
  }
  for (const z of [PL.j0 + .55, PL.j1 - .55]) { b.box(1.3, .08, .36, cx, .4, z, P.wood, 0, 0, 0, .02); b.box(.1, .4, .3, cx - .55, .2, z, P.wood2, 0, 0, 0, 0).box(.1, .4, .3, cx + .55, .2, z, P.wood2, 0, 0, 0, 0); }
  for (let k = 0; k < 8; k++) b.ball(.18, PL.i0 + .45, .2, PL.j0 + 1.3 + k * .8, P.flower[k % 5], 1, 0, .05);
  g.add(b.mesh(true, true)); return g;
}
export function makeCalStage(cx, cz) {
  const g = new THREE.Group(), b = new B();
  b.box(1.1, .55, 1, cx, .28, cz, P.wood, 0, 0, 0, .02); b.box(1, .35, .9, cx - 1.05, .18, cz + .05, P.wood2, 0, 0, 0, .02); b.box(1, .22, .9, cx + 1.05, .11, cz + .05, P.wood2, 0, 0, 0, .02);
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; b.add(G.ico1, M(cx + Math.cos(a) * .3, .95, cz + Math.sin(a) * .3, 0, -a, 0, .46, .44, .3), P.pumpkin, .03); } b.add(G.ico1, M(cx, .95, cz, 0, 0, 0, .56, .46, .56), P.pumpkin, .02); b.cyl(.05, .08, .26, cx, 1.45, cz, '#6a8a2a', 5, 0, 0, .3, 0);
  b.ball(.22, cx - 1.05, .5, cz + .05, P.pumpkin, 1, 0, .02); b.ball(.16, cx + 1.05, .34, cz + .05, P.pumpkin, 1, 0, .02);
  for (const dx of [-1.9, 1.9]) b.box(.08, 2.1, .08, cx + dx, 1.05, cz - .4, P.wood2, 0, 0, 0, 0);
  for (let q = 0; q <= 10; q++) { const t = q / 10, sag = Math.sin(t * Math.PI) * .3; b.add(coneG(3), M(cx - 1.9 + 3.8 * t, 1.95 - sag - .12, cz - .4, Math.PI, 0, 0, .12, .22, .03), q % 2 ? '#f28c28' : '#7fd36b', 0); }
  g.add(b.mesh(true, false)); scene.add(g); return g;
}
