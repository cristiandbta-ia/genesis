// Las personas del club: el avatar 3D del Perfil de cada cuenta y su mascota, caminando.
// De lejos se dibujan con menos caras y sin contorno, para que quepan más personas en un teléfono.
import { THREE, clamp, lerp } from '../perfil3d/formas.js';
import { Personaje } from '../perfil3d/personaje.js';
import { Alebrije } from '../perfil3d/alebrije.js';
import { normalizar } from '../avatar.js';
import { LUCES } from './sala.js';
import { camino, rumbo, libre } from './mapa.js';

/** Los mismos vértices con menos caras: junta los que caen en la misma celda. */
function ligera(geo, paso) {
  const p = geo.attributes.position; const c = geo.attributes.aCol; const w = geo.attributes.skinIndex; const n = p.count; const a = new Uint32Array(n); const m = new Map();
  for (let k = 0; k < n; k++) { const q = `${Math.round(p.getX(k) / paso)},${Math.round(p.getY(k) / paso)},${Math.round(p.getZ(k) / paso)},${c.array[k * 4] >> 5},${c.array[k * 4 + 1] >> 5},${c.array[k * 4 + 2] >> 5},${c.array[k * 4 + 3]},${w ? w.array[k * 4] : 0}`; const v = m.get(q); if (v === undefined) { m.set(q, k); a[k] = k; } else a[k] = v; }
  const i = geo.index.array; const I = []; for (let k = 0; k < i.length; k += 3) { const x = a[i[k]]; const y = a[i[k + 1]]; const z = a[i[k + 2]]; if (x !== y && y !== z && x !== z) I.push(x, y, z); }
  const g = new THREE.BufferGeometry(); for (const [k, v] of Object.entries(geo.attributes)) g.setAttribute(k, v); g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(I), 1) : new THREE.BufferAttribute(new Uint16Array(I), 1)); g.boundingSphere = geo.boundingSphere; return g;
}
const tapete = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
const pinturaSombra = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; void main(){ gl_FragColor=vec4(.09,.04,.18,.42*smoothstep(1.,.35,length(u))); }' });
const sombra = (r) => { const s = new THREE.Mesh(tapete, pinturaSombra); s.scale.set(r, 1, r); s.position.y = .012; s.renderOrder = 1; return s; };
const gira = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return [a + d * k, d]; };
/** Sin sombra propia y con dos versiones de su malla. */
function prepara(f) { f.malla.castShadow = false; f.cerca = f.malla.geometry; f.lejos = ligera(f.cerca, .034); }
function detalle(f, d, linea) { const cerca = d < 6.5; const g = cerca ? f.cerca : f.lejos; if (f.malla.geometry !== g) { f.malla.geometry = g; if (f.lin) f.lin.geometry = g; } if (f.lin) f.lin.visible = linea && d < 15; }

/* ---------- La mascota ---------- */
class Mascota {
  constructor(dueno) { this.d = dueno; this.a = new Alebrije({ luz: LUCES }); this.g = this.a.g; this.g.add(sombra(.26)); this.v = 0; this.t = 0; this.pose = 'pie'; this.a.fig.malla.castShadow = false; prepara(this.a.fig); this.x = dueno.x - .7; this.z = dueno.z + .5; }
  avanza(dt, dist, linea) {
    const d = this.d; const s = Math.sin(d.ry - 2.3); const c = Math.cos(d.ry - 2.3); const tx = d.x + s * .82; const tz = d.z + c * .82; const dx = tx - this.x; const dz = tz - this.z; const l = Math.hypot(dx, dz);
    if (l > 7) { this.x = tx; this.z = tz; }
    const meta = l > .9 || (this.v > .05 && l > .16) ? clamp(l * 2.4, .5, 4.4) : 0; this.v += (meta - this.v) * Math.min(1, dt * 7);
    if (this.v > .04 && l > .01) { const p = Math.min(l, this.v * dt); this.x += dx / l * p; this.z += dz / l * p; this.a.ryA = gira(this.a.ryA, Math.atan2(dx, dz), Math.min(1, dt * 8))[0]; this.t = 0; } else this.t += dt;
    const pose = this.t < 2.4 ? 'pie' : this.t < 15 ? 'sentado' : 'echado'; if (pose !== this.pose) { this.pose = pose; this.a.postura(pose); }
    this.g.position.set(this.x, d.y, this.z); detalle(this.a.fig, dist * 1.5, linea); this.a.avanza(dt, this.v);
  }
}

/* ---------- Una persona ---------- */
export class Persona {
  /** datos: { id, nombre, avatar, mascota, … }. mundo: { A } para que le lleguen los faroles. */
  constructor(datos) { this.datos = datos; this.x = 0; this.z = 0; this.y = 0; this.ry = 0; this.v = 0; this.ruta = []; this.que = 'quieto'; this.espera = 1 + Math.random() * 4; this.bur = null; this.pos = null; this.giro = 0; this.salta = 0; this.g = new THREE.Group(); this.baila = 0; this.choca = 0; this.juega = false; }
  async arma() {
    const p = this.p = new Personaje(normalizar(this.datos.avatar, this.datos.id), { luz: LUCES }); prepara(p.fig); this.g.add(p.g, sombra(.42)); await p.lista;
    p.anima = (R, dt, q, k) => this.pose(R, k); for (let i = 0; i < 6; i++) p.avanza(1 / 30, 0); if (this.datos.mascota) { this.mas = new Mascota(this); await this.mas.a.lista; } return this;
  }
  /** Cambia de lugar: escena y luces. */
  entra(m, escena, A, x, z, ry = 0) { this.m = m; [this.x, this.z] = libre(m, x, z); this.ry = ry; this.ruta = []; this.para(); this.alLlegar = null; if (this.p) { this.p.A.uFP.value = A.uFP.value; this.p.A.uFC.value = A.uFC.value; } escena.add(this.g); if (this.mas) { this.mas.x = this.x - .8; this.mas.z = this.z + .3; this.mas.a.A.uFP.value = A.uFP.value; this.mas.a.A.uFC.value = A.uFC.value; escena.add(this.mas.g); } }
  sale() { this.g.removeFromParent(); if (this.mas) this.mas.g.removeFromParent(); }
  suelta() { this.sale(); for (const f of [this.p && this.p.fig, this.mas && this.mas.a.fig]) if (f) { f.cerca.dispose(); f.lejos.dispose(); } }
  /** Sentado o bailando: corrige los huesos sobre la marcha normal. */
  pose(R, k) {
    if (this.silla) { for (const s of ['D', 'I']) { R[`mu${s}`] = [-1.5, s === 'D' ? .14 : -.14, 0]; R[`ro${s}`] = [1.45, 0, 0]; } R.torso[0] = .05; R.brI[0] -= .5; R.brD[0] -= .5; R.coI[0] = -.7; R.coD[0] = -.7; return; }
    if (this.choca > 0) { const w = Math.min(1, this.choca * 4); const e = this.choca > .7 ? 0 : 1; R.brD = [lerp(R.brD[0], -2.1 - e * .25, w), 0, lerp(R.brD[2], -.1, w)]; R.coD = [lerp(R.coD[0], -.5 + e * .35, w), 0, 0]; R.torso[0] += .1 * e * w; return; }
    if (this.juega && k < .3) { const t = this.p.t; for (const [q, f] of [['D', 13], ['I', 9]]) { R[`br${q}`] = [-.95, 0, q === 'D' ? .12 : -.12]; R[`co${q}`] = [-.55 + Math.max(0, Math.sin(t * f)) * .16, 0, 0]; } R.torso = [.1, Math.sin(t * 1.7) * .06, 0]; R.cabeza[0] += .08; return; }
    if (this.baila > 0 && k < .3) { const t = this.p.t * 5.4; const s = Math.sin(t); const o = Math.sin(t * 2); const w = Math.min(1, this.baila * 3); const m = (n, a) => { const b = R[n]; R[n] = [lerp(b[0], a[0], w), lerp(b[1], a[1], w), lerp(b[2], a[2], w)]; };
      m('cadera', [0, s * .3, s * .12]); m('torso', [.04, -s * .34, -s * .16]); m('cabeza', [.05 * o, s * .18, s * .12]); m('muD', [-.1 - Math.max(0, s) * .55, 0, .08]); m('roD', [Math.max(0, s) * .9 + .1, 0, 0]); m('muI', [-.1 - Math.max(0, -s) * .55, 0, -.08]); m('roI', [Math.max(0, -s) * .9 + .1, 0, 0]);
      m('brD', [-1.1 + s * .5, 0, -.9]); m('coD', [-1.1, 0, 0]); m('brI', [-1.1 - s * .5, 0, .9]); m('coI', [-1.1, 0, 0]); }
  }
  hace(g) { if (this.silla && g !== 'saluda') return; if (g === 'baila') { this.baila = 7; return; } if (g === 'choca') { this.choca = 1.15; this.baila = 0; return; } this.baila = 0; if (this.p) this.p.hace(g, g === 'festeja' ? 1.8 : 1.6); }
  mira(x, z) { this.ryMeta = Math.atan2(x - this.x, z - this.z); }
  ve(x, z, alLlegar = null) { this.para(); this.ruta = camino(this.m, this.x, this.z, x, z); this.alLlegar = alLlegar; this.atora = 0; }
  /** Deja la silla o la máquina. */
  para() { this.silla = null; this.va = null; this.juega = false; }
  sienta(s) { this.para(); this.silla = s; this.x = s.x; this.z = s.z; this.ry = s.ry; this.ruta = []; this.v = 0; }
  /** dir: [x, z] si lo manejas tú; si no, sigue su ruta. */
  avanza(dt, { dir = null, tope = 3.5, dist = 0, linea = true, cuadro = 0 } = {}) {
    if (!this.p) return; let d = dir; let fuerza = 1; if (dir) { fuerza = Math.min(1, Math.hypot(dir[0], dir[1])); if (fuerza > .05) { this.ruta = []; this.para(); this.alLlegar = null; this.baila = 0; d = [dir[0] / fuerza, dir[1] / fuerza]; } else d = null; }
    if (!d && this.ruta.length) { const [tx, tz] = this.ruta[0]; d = rumbo(this.m, this.x, this.z, tx, tz, this.ruta.length > 1 ? .5 : .18); if (!d) { this.ruta.shift(); if (!this.ruta.length) { const f = this.alLlegar; this.alLlegar = null; if (f) f(); } } else this.baila = 0; }
    const meta = d ? tope * fuerza : 0; this.v += (meta - this.v) * Math.min(1, dt * 9); let giro = 0;
    if (d) { const [r, q] = gira(this.ry, Math.atan2(d[0], d[1]), Math.min(1, dt * 11)); this.ry = r; giro = clamp(q * 3, -4, 4); this.ryMeta = null; const x0 = this.x; const z0 = this.z; [this.x, this.z] = libre(this.m, this.x + d[0] * this.v * dt, this.z + d[1] * this.v * dt);
      if (this.ruta.length) { const real = Math.hypot(this.x - x0, this.z - z0); this.atora = real < this.v * dt * .25 ? (this.atora || 0) + dt : 0; if (this.atora > .7) { this.ruta = []; const f = this.alLlegar; this.alLlegar = null; const [tx, tz] = [this.x, this.z]; if (f && tx === this.x && tz === this.z) f(); } } }
    else if (this.ryMeta != null) { const [r, q] = gira(this.ry, this.ryMeta, Math.min(1, dt * 7)); this.ry = r; if (Math.abs(q) < .02) this.ryMeta = null; }
    if (this.baila > 0) this.baila -= dt; if (this.choca > 0) this.choca -= dt; this.y = this.m.piso ? this.m.piso(this.x, this.z) : 0; this.g.position.set(this.x, this.y + (this.silla ? this.silla.y ?? .16 : 0), this.z); this.p.g.rotation.y = this.ry; detalle(this.p.fig, dist, linea);
    // De lejos se anima un cuadro sí y otro no.
    this.deuda = (this.deuda || 0) + dt; if (dist < 9 || (cuadro + (this.par || 0)) % 2 === 0) { this.p.avanza(this.deuda, this.silla ? 0 : this.v, giro); if (this.mas) this.mas.avanza(this.deuda, dist, linea); this.deuda = 0; }
  }
}
/** El lugar donde pararse antes de sentarse: el más cercano a la silla que se puede pisar. */
export function orilla(m, s, x, z) { let r = null; let md = 1e9; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; const [px, pz] = libre(m, s.x + Math.sin(a) * .78, s.z + Math.cos(a) * .78); const d = Math.hypot(px - s.x, pz - s.z); if (d > 1.15) continue; const q = d * 3 + Math.hypot(px - x, pz - z) * .4; if (q < md) { md = q; r = [px, pz]; } } return r || libre(m, s.x, s.z); }
export const tomado = (s, todos, yo = null) => todos.some((p) => p !== yo && (p.silla === s || p.va === s));
/** Camina a una silla y se sienta, si sigue libre. */
export function aSentarse(p, s, todos, listo = null) { const [x, z] = orilla(p.m, s, p.x, p.z); p.ve(x, z, () => { if (tomado(s, todos, p)) { p.va = null; return; } p.sienta(s); if (listo) listo(); }); p.va = s; }
const PLATICA = ['¿Ya viste el portal?', 'Yo pago la horchata', 'Hoy ganamos, seguro', '¿Otra partida?', 'Qué bonita casa tienen', 'Me falta una carta', 'Jaja, no puede ser', 'Mañana hay cacería', 'Traje a mi mascota', '¿Quién se anota?'];
const uno = (L) => L[Math.floor(Math.random() * L.length)];
/** Lo que hacen los personajes inventados cuando nadie los maneja: pasear, sentarse, platicar, jugar y bailar. */
export function vida(p, dt, todos, dice = () => {}) {
  if (p.fijo || p.sigue || p.ruta.length || (p.ocupa = (p.ocupa || 0) - dt) > 0 || (p.espera -= dt) > 0) return; const m = p.m; const r = Math.random(); const junto = todos.find((q) => q !== p && Math.hypot(q.x - p.x, q.z - p.z) < 3.4);
  if (p.silla || p.juega) { p.rato = (p.rato || 0) + 1; p.espera = 4 + Math.random() * 7; if (p.rato > 5 && r < .4) { p.rato = 0; const [x, z] = uno(m.paseo); p.ve(x, z); } else if (p.juega) { if (r < .3) dice(p, uno(['¡Casi!', '¡Nuevo récord!', 'Una más'])); } else if (junto && r < .75) dice(p, uno(PLATICA)); return; }
  p.rato = 0; const S = (m.asientos || []).filter((s) => !tomado(s, todos)); const Q = (m.maquinas || []).filter((q) => !todos.some((o) => Math.hypot(o.x - q.px, o.z - q.pz) < 1.1));
  if (r < .3 && S.length) { aSentarse(p, uno(S), todos); p.espera = 5; }
  else if (r < .42 && Q.length) { const q = uno(Q); p.ve(q.px + (q.x - q.px) * .35, q.pz + (q.z - q.pz) * .35, () => { p.mira(q.x, q.z); p.juega = true; }); p.espera = 6; }
  else if (r < .72) { const [x, z] = uno(m.paseo); p.ve(x + (Math.random() - .5) * 1.6, z + (Math.random() - .5) * 1.6); p.espera = 3 + Math.random() * 6; }
  else if (r < .88 && junto) { p.mira(junto.x, junto.z); p.hace('saluda'); if (r < .8) dice(p, uno(['¡Hola!', '¿Qué cuentas?', '¡Qué gusto!'])); p.espera = 4 + Math.random() * 4; }
  else { p.hace(r < .95 ? 'baila' : 'festeja'); p.espera = 8 + Math.random() * 5; }
}
