// Prueba de concepto · Banda en 3D: el escenario, los instrumentos y los músicos.
// Los músicos son los avatares del Perfil (comun/perfil3d), sin mascota ni arma. Aquí no hay reglas: solo se mira la partida y se actúa.
import { THREE, B, lerp, clamp, suave, semilla, estrella, TAU } from '../../comun/perfil3d/formas.js';
import { ambiente, toon, contorno, pieza, C3, U } from '../../comun/perfil3d/toon.js';
import { Personaje } from '../../comun/perfil3d/personaje.js';
import { publico } from './publico.js';
import { Magia } from './magia.js';
import { Camara } from './camara.js';

export const COLOR = ['#FF8463', '#63D4AA', '#F0CF8E', '#B694F0']; // uno por músico y por carril: coral, jade, dorado y lila
const NOCHE = '#1A0F2E', MADERA = '#5A3A6B', ORO = '#F2B544', CREMA = '#FFF6E6', METAL = '#CFC6E6';
const LUZ = { sol: [-.35, .7, .62], luz: '#FFF3E0', som: '#2A1250', hon: '#200C42', bri: '#FFE9CF', nie: NOCHE, nd: [22, 46], rim: '#F0CF8E', kr: .5, ks: .4 };
const ORO_LUZ = '#FFDF8A', RISER = 1.3, FOV = 26;
const nuevo = () => new B({ jit: 0, ao: false });
const arma = (b, A, g = .0115) => pieza(b.geo(), toon(A), contorno(A, { g, min: 1 }), { sombra: false, recibe: false }).children[0].parent;

/* ---------- Instrumentos ---------- */
function silueta(puntos) {
  const c = new THREE.CatmullRomCurve3(puntos.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getSpacedPoints(20); const P = c.map((v) => [v.x, v.y]);
  for (let k = c.length - 2; k > 0; k -= 1) P.push([-c[k].x, c[k].y]); return P;
}
/** Guitarra o bajo: el cuerpo queda en el origen y el brazo sube por +y. */
function cuerdas(A, { cuerpo, color, brazo, clavijas, cuerdasN }) {
  const b = nuevo(); const P = silueta(cuerpo); const fin = .15 + brazo;
  b.placa(P, .075, 0, 0, 0, color, { m: 1 }); b.placa(P.map(([x, y]) => [x * .78, y * .8 - .008]), .012, 0, 0, .04, CREMA);
  for (const y of [-.1, -.03]) b.caja(.1, .032, .016, 0, y, .05, '#2A1A4E', { r: .004 }); b.caja(.11, .022, .022, 0, -.165, .05, ORO, { r: .004, m: 2 });
  for (const [x, y] of [[.085, -.15], [.1, -.1]]) b.cil(.015, .015, .02, x, y, .05, ORO, { rx: Math.PI / 2, seg: 8, m: 2 });
  b.caja(.052, brazo, .032, 0, .15 + brazo / 2, .03, '#8A5230', { r: .01 }); for (let k = 0; k < 9; k += 1) b.caja(.052, .006, .006, 0, .22 + k * (brazo - .1) / 9, .048, '#FFE28A', { r: 0 });
  b.placa([[-.035, 0], [.035, 0], [.06, .13], [0, .17], [-.045, .12]], .035, 0, fin - .01, .025, color, { m: 1 });
  for (let k = 0; k < clavijas; k += 1) for (const s of [-1, 1]) b.bola(.012, s * .056, fin + .03 + k * .042, .025, ORO, { m: 2, seg: 6, tapa: 5 });
  for (let k = 0; k < cuerdasN; k += 1) { const x = (k - (cuerdasN - 1) / 2) * .012; b.barra(x, -.16, .062, x * .8, fin, .05, .0024, '#FFFFFF', { seg: 4, m: 0 }); }
  return arma(b, A);
}
const guitarra = (A) => cuerdas(A, { color: '#E8623F', brazo: .5, clavijas: 3, cuerdasN: 4, cuerpo: [[0, .2], [.075, .185], [.12, .12], [.1, .045], [.115, -.02], [.165, -.1], [.15, -.19], [.075, -.235], [0, -.24]] });
const bajo = (A) => cuerdas(A, { color: '#7B5FC7', brazo: .66, clavijas: 2, cuerdasN: 3, cuerpo: [[0, .15], [.06, .17], [.13, .25], [.15, .19], [.105, .06], [.12, -.03], [.16, -.12], [.13, -.22], [0, -.24]] });
/** Flauta de bambú: la boquilla en el origen, baja por −y. */
function flauta(A) {
  const b = nuevo(); b.torno([[.019, -.5], [.03, -.5], [.026, -.44], [.021, -.36], [.02, 0], [.014, .012], [0, .012]], 0, 0, 0, (s, k) => (k < 1 ? '#B5823A' : '#E9C56B'), { seg: 12, m: 1 });
  for (const y of [-.08, -.22, -.36]) b.dona(.0215, .0045, 0, y, 0, '#8A5230', { rx: Math.PI / 2, a: 5, b: 14 }); for (const y of [-.13, -.17, -.27, -.31]) b.bola(.0075, 0, y, .019, '#2A1A4E', { seg: 6, tapa: 5 }); b.dona(.023, .009, 0, -.03, 0, '#63D4AA', { rx: Math.PI / 2, a: 6, b: 14 });
  return arma(b, A, .009);
}
const baqueta = (A) => { const b = nuevo(); b.barra(0, .1, 0, 0, -.27, 0, .0115, '#F0D9A8', { seg: 7, m: 1 }); b.bola(.021, 0, -.285, 0, CREMA, { seg: 8, tapa: 6 }); return arma(b, A, .009); };
// Los 4 tambores que se golpean, uno por carril: lugar del parche medido desde el banco.
const PARCHES = [[-.4, .6, .36], [-.18, .72, .53], [.18, .72, .53], [.42, .56, .34]];
function bateria(b) {
  const R = '#D9523B', tambor = (x, y, z, r, h, rx) => { b.cil(r, r, h, x, y - h / 2, z, R, { seg: 20, m: 1, rx }); b.cil(r * .95, r * .95, h + .02, x, y - h / 2, z, CREMA, { seg: 20, rx }); for (const q of [0, -h]) b.dona(r, .016, x, y + q, z, ORO, { rx: Math.PI / 2 + rx, a: 5, b: 22, m: 2 }); };
  b.cil(.36, .36, .36, 0, .38, .72, R, { rx: Math.PI / 2, seg: 26, m: 1 }); b.cil(.32, .32, .38, 0, .38, .72, CREMA, { rx: Math.PI / 2, seg: 26 }); b.dona(.36, .024, 0, .38, .9, ORO, { b: 30, m: 2 }); b.placa(estrella(5, .17, .08), .02, 0, .38, .915, '#7B5FC7');
  tambor(PARCHES[0][0], PARCHES[0][1], PARCHES[0][2], .2, .15, .1); tambor(PARCHES[1][0], PARCHES[1][1], PARCHES[1][2], .155, .17, .28); tambor(PARCHES[2][0], PARCHES[2][1], PARCHES[2][2], .155, .17, .28); tambor(PARCHES[3][0], PARCHES[3][1], PARCHES[3][2], .23, .38, .1);
  for (const [x, z, h, r] of [[-.72, .5, 1.12, .25], [.74, .5, 1.18, .27]]) { b.barra(x, 0, z, x, h, z, .015, METAL, { m: 2 }); for (let k = 0; k < 3; k += 1) { const a = k / 3 * TAU; b.barra(x, .14, z, x + Math.sin(a) * .15, .01, z + Math.cos(a) * .15, .012, METAL, { m: 0 }); } b.torno([[0, .03], [.08, .018], [r, 0], [r, -.01], [0, -.01]], x, h, z, '#FFD98A', { seg: 22, rx: .24, m: 2 }); }
  b.cil(.15, .15, .07, 0, .33, 0, '#3B2A6E', { seg: 18 }); b.cil(.03, .05, .3, 0, .15, 0, METAL, { seg: 10, m: 2 });
}

/* ---------- Lo que hacen las manos. Medido desde la cintura del personaje. a: ánimo de la nota, 1 al tocar y baja a 0 ---------- */
const POSE = {
  koto(R, q, m) { const w = m.lado * m.a; q.d = [-.115 - .01 * w, .115 - .075 * w, .235]; q.i = [.27 + .035 * Math.sin(m.mastil), .21 + .01 * Math.sin(m.mastil), .21]; R.torso[1] += .12; },
  bajo(R, q, m) { q.d = [-.1, .1 - .03 * m.a, .24]; q.i = [.285 + .03 * Math.sin(m.mastil), .2, .205]; R.torso[1] -= .1; },
  shaku(R, q, m) { q.d = [-.03, .25 + .008 * m.a * m.lado, .295]; q.i = [.035, .145 - .008 * m.a * m.lado, .315]; R.cabeza[0] += .1 - .16 * m.larga; R.torso[0] -= .08 * m.larga; },
  taiko(R, q, m) {
    const mano = (k, s) => { const g = m.manos[k]; const [x, y, z] = PARCHES[g.c]; const sube = (1 - g.a) * .16 + .05; return [clamp(x * .62, s < 0 ? -.33 : .02, s < 0 ? -.02 : .33), y - .57 - m.asiento + sube, z * .52 + .02]; };
    q.d = mano(0, -1); q.i = mano(1, 1); for (const s of ['D', 'I']) { R[`mu${s}`] = [-1.32, 0, s === 'D' ? -.24 : .24]; R[`ro${s}`] = [1.3, 0, 0]; } R.torso[0] += .06;
  },
};

class Musico {
  constructor(e, j, cfg, instrumento) {
    this.e = e; this.j = j; this.instrumento = instrumento; this.a = 0; this.lado = 1; this.mastil = j; this.larga = 0; this.falla = 0; this.fuera = 0; this.foco = 0; this.tocando = 0; this.asiento = .06; this.entra = 0; this.fase = 0; this.vida = 0;
    this.nace = 0; this.manos = [{ a: 0, c: 0 }, { a: 0, c: 3 }]; this.turno = 0; this.g = new THREE.Group(); this.g.visible = false; e.escena.add(this.g);
    const p = this.p = new Personaje(cfg, { luz: LUZ }); p.fig.malla.castShadow = false; this.g.add(p.g, e.sombra(.42)); p.mat.uniforms.uDes.value = C3('#24153F');
    if (instrumento === 'taiko') { const b = nuevo(); bateria(b); this.g.add(arma(b, p.A, .013)); p.g.position.y = this.asiento; for (const h of ['maD', 'maI']) { const v = baqueta(p.A); v.position.set(0, -.06, .02); v.rotation.x = -1.15; p.h[h].add(v); } }
    else { const o = this.o = { koto: guitarra, bajo, shaku: flauta }[instrumento](p.A); p.h.torso.add(o); if (instrumento === 'shaku') { o.position.set(0, .425, .235); o.rotation.set(-.32, 0, 0); } else { o.position.set(-.1, .11, .175); o.rotation.set(0, .1, -1.3); o.scale.setScalar(instrumento === 'bajo' ? .92 : .95); } }
    p.anima = (R, dt, q) => this.pose(R, q);
  }
  async lista() { await this.p.lista; for (let k = 0; k < 8; k += 1) this.p.avanza(1 / 30); }
  /** Lo que le pasó en este paso de la partida. */
  suceso(que, c) {
    if (['exacto', 'bien', 'tomada', 'estrella', 'mantener', 'larga', 'moneda'].includes(que)) { this.a = 1; this.lado *= -1; this.mastil += .9; this.tocando = 1.2; this.turno ^= 1; this.manos[this.turno] = { a: 1, c: c ?? 0 }; this.notas(que === 'estrella' ? 4 : 1, que === 'estrella' || que === 'moneda'); }
    if (que === 'fallo' || que === 'cortada') { this.falla = 1; this.a = 0; }
  }
  /** De qué parte del instrumento salen las notas, en el escenario */
  boca() { const [x, y, z] = { koto: [-.1, .75, .28], bajo: [-.1, .72, .28], shaku: [.04, .62, .42], taiko: [(Math.random() - .5) * .8, .8, .5] }[this.instrumento]; const a = this.g.rotation.y; const p = this.g.position; return [p.x + x * Math.cos(a) + z * Math.sin(a), p.y + y, p.z + z * Math.cos(a) - x * Math.sin(a)]; }
  notas(n, oro) { const c = oro || this.doble ? ORO_LUZ : COLOR[this.j]; const p = this.g.position; for (let k = 0; k < n; k += 1) this.e.magia.suelta(...this.boca(), p.x, p.z, c); for (let k = 0; k < n + 1; k += 1) this.e.magia.suelta(...this.boca(), p.x, p.z, c, { destello: true, fuerza: 1.4 }); }
  llega() { this.g.visible = true; this.entra = 1; this.foco = 1.6; }
  pose(R, q) {
    const f = this.fuera; const m = this; if (f < .6) POSE[this.instrumento](R, q, m); else if (this.instrumento === 'taiko') { POSE.taiko(R, q, m); q.d = q.i = null; }
    const ritmo = Math.sin(this.fase * Math.PI) ** 2; const v = (1 - f) * this.vida; R.cabeza[0] += (.16 * ritmo - .04) * v; R.torso[2] += Math.sin(this.fase * Math.PI / 2 + this.j) * .05 * v;
    if (this.falla > 0) { const s = Math.sin(this.falla * 16) * this.falla; R.cabeza[1] += s * .35; R.cabeza[0] += .16 * this.falla; R.torso[2] += s * .05; }
    if (f > 0) { R.cabeza[0] += .5 * f; R.torso[0] += .26 * f; }
  }
  avanza(dt, fase, vida, est) {
    this.fase = fase; this.vida = vida; const u = 1 - Math.exp(-dt * 6);
    this.a = Math.max(0, this.a - dt * 7); for (const g of this.manos) g.a = Math.max(0, g.a - dt * 7.5); this.falla = Math.max(0, this.falla - dt * 1.7); this.tocando = Math.max(0, this.tocando - dt); this.entra = Math.max(0, this.entra - dt * 1.6);
    this.doble = est.doble; this.nace += dt * (est.fuera ? 0 : est.larga ? 3.5 : est.doble ? 1.4 : est.racha > 5 ? .9 : .6); if (this.nace > 1) { this.nace -= 1; const p = this.g.position; this.e.magia.suelta(...this.boca(), p.x, p.z, est.doble ? ORO_LUZ : COLOR[this.j], { destello: Math.random() < .3 }); }
    this.larga += ((est.larga ? 1 : 0) - this.larga) * u; this.fuera += ((est.fuera ? 1 : 0) - this.fuera) * (1 - Math.exp(-dt * 3)); if (est.larga) this.mastil += dt * 9;
    this.foco += ((est.fuera ? 0 : est.doble ? 1.5 : .62 + Math.min(.4, est.racha * .02)) - this.foco) * u;
    const salto = this.instrumento === 'taiko' ? 0 : Math.abs(Math.sin(fase * Math.PI)) * (.012 + Math.min(.05, est.racha * .0025)) * vida * (1 - this.fuera); this.p.g.position.y = (this.instrumento === 'taiko' ? this.asiento : 0) + salto + this.entra * this.entra * 1.1;
    this.p.mat.uniforms.uKD.value = this.fuera * .62; this.p.miraA.set(0, 0); this.p.avanza(dt);
  }
}

/* ---------- El escenario ---------- */
export class Escenario {
  constructor(lienzo, calma = false) {
    const R = this.R = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); R.outputColorSpace = THREE.LinearSRGBColorSpace; R.setClearColor(new THREE.Color(...C3(NOCHE).toArray()), 1);
    this.escena = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(FOV, 1, .5, 120); this.camara = new Camara(this.cam, calma); this.A = ambiente(LUZ); this.musicos = []; this.t = 0; this.fase = 0; this.vida = .5; this.abre = 1; this.mira = 0;
    const tapete = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); const mancha = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; void main(){ gl_FragColor=vec4(.09,.04,.17,.5*(1.-smoothstep(.6,1.,length(u)))); }' });
    this.sombra = (r) => { const s = new THREE.Mesh(tapete, mancha); s.scale.set(r, 1, r * .8); s.position.y = .012; s.renderOrder = 1; return s; };
    this.arma();
  }
  arma() {
    semilla(12); const { escena, A } = this; const b = nuevo(); const pinta = (k, linea = true, g = .016) => { const m = linea ? arma(k, A, g) : new THREE.Mesh(k.geo(), toon(A)); escena.add(m); return m; };
    // Piso de tablas y filo del escenario
    const piso = nuevo(); for (let k = -40; k < 40; k += 1) piso.caja(.4, .1, 8.6, k * .41 + .2, -.05, -1.7, k % 3 ? (k % 2 ? MADERA : '#634174') : '#51335F', { r: .008 }); pinta(piso, false);
    b.caja(32, .5, .16, 0, -.3, 2.62, '#3B2358', { r: .03 }); for (let k = -25; k <= 25; k += 1) b.bola(.05, k * .62, -.14, 2.72, k % 2 ? '#FFE2A8' : '#FFC79A', { m: 3, seg: 8, tapa: 6 });
    // Tarima de la batería
    b.cil(1.35, 1.45, RISER, 0, RISER / 2, -2.35, '#4B2F78', { seg: 36 }); b.dona(1.36, .035, 0, RISER, -2.35, ORO, { rx: Math.PI / 2, b: 48, m: 2 }); for (let k = 0; k < 9; k += 1) { const a = -1.2 + k * .3; b.placa(estrella(5, .12, .055), .02, Math.sin(a) * 1.42, .85, -2.35 + Math.cos(a) * 1.42, k % 2 ? '#F0CF8E' : '#FF8463', { ry: a }); }
    // Bocinas
    const bocina = (x, y, z, w, h, c, ry) => { b.entra(x, y, z, 0, ry, 0); b.caja(w, h, .6, 0, h / 2, 0, '#33225C', { r: .05 }); const n = h > 1 ? 2 : 1; const r = w * .33; for (let k = 0; k < n; k += 1) { const q = h * (k + .5) / n; b.cil(r, r, .05, 0, q, .31, '#4E3C80', { rx: Math.PI / 2, seg: 20 }); b.dona(r, .026, 0, q, .33, c, { a: 5, b: 24 }); b.esf(r * .42, r * .42, .06, 0, q, .33, '#170A2C', { seg: 12, tapa: 7 }); } b.sale(); };
    for (const s of [-1, 1]) { bocina(s * 2.7, 0, -2.3, 1.05, 1.7, '#FF8463', -s * .25); bocina(s * 2.7, 1.72, -2.3, .9, .8, '#63D4AA', -s * .25); bocina(s * 5.4, 0, -2, 1.05, 1.7, '#B694F0', -s * .35); bocina(s * 5.4, 1.72, -2, .9, .8, '#F0CF8E', -s * .35); }
    // Barra de luces
    for (const y of [4.5, 4.8]) b.tubo([[-8, y, -2.6], [8, y, -2.6]], .035, '#8E7FC4', { m: 0, seg: 5 }); for (let k = 0; k < 23; k += 1) b.barra(-8 + k * .7, 4.5, -2.6, -7.65 + k * .7, 4.8, -2.6, .02, '#8E7FC4', { m: 0, seg: 4 }); pinta(b);
    // Papel picado: dos hileras que se mecen
    const pp = nuevo(); for (const [y0, z, n] of [[3.55, -1.1, 15], [3.95, -3.2, 17]]) { const cae = (q) => y0 - Math.sin(((q % 5) / 5) * Math.PI) * .22; pp.tubo(Array.from({ length: n * 4 + 1 }, (_, k) => { const q = k / 4; return [(q - n / 2) * .72, cae(q), z]; }), .009, CREMA, { m: 0, seg: 4 }); for (let k = 0; k < n; k += 1) { const x = (k + .5 - n / 2) * .72; const y = cae(k + .5); const w = .28; const F = [[-w, 0], [w, 0], [w, -.36]]; for (let q = 0; q <= 6; q += 1) F.push([w - q * w / 3, q % 2 ? -.46 : -.36]); pp.placa(F, .008, x, y, z, COLOR[(k + (z < -2 ? 2 : 0)) % 4], { m: 5 }); pp.placa(estrella(4, .1, .04), .012, x, y - .19, z + .05, NOCHE, { m: 5 }); } } pinta(pp, false);
    // Telón con las barras de la canción
    const vert = 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
    this.telon = new THREE.ShaderMaterial({ uniforms: { uF: { value: 0 }, uV: { value: 0 }, ...U }, vertexShader: vert, fragmentShader: `varying vec2 u; uniform float uF,uV,uT; float h(float n){ return fract(sin(n*91.7)*4375.5); }
      void main(){ vec2 p=(u-.5)*vec2(46.,15.)+vec2(0.,3.); vec3 c=mix(vec3(.24,.14,.40),vec3(.12,.07,.22),u.y); c*=.92+.08*sin(p.x*5.); vec2 q=vec2(p.x/.42,(p.y+2.6)/.2); float i=floor(q.x); float b=pow(1.-fract(uF),2.); float a=(3.+9.*h(i)*(.45+.55*sin(uT*(1.2+h(i+7.)*2.)+i))*uV+3.*b*uV)*exp(-abs(p.x)*.05);
      float on=step(floor(q.y),a)*step(0.,q.y)*step(.16,fract(q.x))*step(.2,fract(q.y)); vec3 k=mix(vec3(.62,.35,.42),vec3(.34,.56,.55),smoothstep(-6.,6.,p.x)); c=mix(c,k,on*.6); float r=length(p-vec2(0.,1.1)); c=mix(c,vec3(.55,.42,.62),(1.-smoothstep(1.75,1.79,r))*.5); c=mix(c,vec3(.94,.81,.56),(1.-smoothstep(.03,.06,abs(r-1.8-.08*b*uV)))*.8); gl_FragColor=vec4(c,1.); }` });
    const te = new THREE.Mesh(new THREE.PlaneGeometry(46, 15), this.telon); te.position.set(0, 5.6, -5.4); escena.add(te);
    // Público
    this.publico = publico(ambiente({ ...LUZ, luz: '#CDB4E6', kr: .38, ks: .15 })); escena.add(this.publico.grupo); this.animo = 0;
    this.magia = new Magia(); escena.add(this.magia.malla);
    // Un haz de luz por músico
    this.haces = COLOR.map((c, j) => { const h = new THREE.Mesh(new THREE.ConeGeometry(.95, 1, 28, 1, true).translate(0, -.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: C3(c) }, uK: { value: 0 } }, vertexShader: vert, fragmentShader: 'varying vec2 u; uniform vec3 uC; uniform float uK; void main(){ gl_FragColor=vec4(uC*uK*(.03+.2*pow(u.y,1.3)),1.); }' })); h.visible = false; escena.add(h); return h; });
    this.discos = COLOR.map((c) => { const d = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: C3(c) }, uK: { value: 0 } }, vertexShader: vert, fragmentShader: 'varying vec2 u; uniform vec3 uC; uniform float uK; void main(){ float r=length(u*2.-1.); gl_FragColor=vec4(uC*uK*.34*(1.-smoothstep(.86,.92,r)),1.); }' })); d.visible = false; d.scale.set(.85, 1, .7); escena.add(d); return d; });
  }
  async pon(j, cfg, instrumento) { const m = new Musico(this, j, cfg, instrumento); this.musicos[j] = m; this.acomoda(); await m.lista(); return m; }
  /** Dónde va cada quien: tres al frente y la batería atrás, en alto. En pantallas anchas se separan. */
  acomoda() {
    const s = this.abre; const L = [[-1.28 * s, 0, 0, .1], [0, 0, .25, 0], [0, RISER, -2.55, 0], [1.24 * s, 0, 0, -.5]];
    this.musicos.forEach((m, j) => { const [x, y, z, ry] = L[j]; m.g.position.set(x, y, z); m.g.rotation.y = ry; const h = this.haces[j]; const alto = 4.5 - y; h.position.set(x * 1.12, 4.5, -2.6); const v = new THREE.Vector3(x - h.position.x, y - 4.5, z + 2.6 + .05); h.scale.set(1, v.length(), 1); h.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), v.normalize()); if (j === 2) { h.position.z = -2.4; h.quaternion.identity(); h.scale.set(1, alto, 1); } this.discos[j].position.set(x, y + .016, z); });
  }
  /** banda: cuántos pixeles de alto, desde arriba, ocupa la banda. El resto de la pantalla sigue siendo escenario. */
  mide(w, h, dpr, arriba, banda) {
    this.w = w; this.h = h; this.R.setPixelRatio(dpr); this.R.setSize(w, h, false); const a = w / banda; this.abre = clamp(a * .78, 1, 1.9); this.acomoda();
    const alto = Math.max(4.05, (2.56 * this.abre + 1.35) / a); const T = Math.tan(FOV * Math.PI / 360); const D = alto / 2 / T; this.cam.aspect = a; const cy = alto / 2 - .32;
    this.base = { D, cy, alto }; this.cam.setViewOffset(w, banda, 0, -arriba, w, h); this.px = banda * dpr / (2 * T); this.dpr = dpr;
  }
  /** e: la partida, o null en la sala */
  cuadro(dt, e) {
    this.t += dt; U.uT.value = this.t; let fase = this.t * 1.1; let vida = .45;
    if (e) { const x = e.secciones[Math.max(0, e.seccion)]; const q = Math.max(0, e.paso - x.desde) / x.pulso; fase = e.paso < x.desde ? 0 : q + e.seccion * 32; vida = e.paso < x.desde ? .2 : 1; }
    this.vida += (vida - this.vida) * Math.min(1, dt * 4); this.telon.uniforms.uF.value = fase; this.telon.uniforms.uV.value = this.vida; const racha = e ? e.jug.reduce((a, p) => a + (p.fuera ? 0 : Math.min(1, p.combo / 20) + (p.doble > 0 ? .5 : 0)), 0) / 4 : .3; this.animo += (racha - this.animo) * Math.min(1, dt * 2); this.publico.avanza(fase, Math.max(.45, this.vida), this.animo);
    this.musicos.forEach((m, j) => { if (!m || !m.g.visible) return; const p = e && e.jug[j]; m.avanza(dt, fase, this.vida, p ? { larga: p.sosten.some(Boolean), fuera: p.fuera && !e.fin, doble: p.doble > 0 && !e.fin, racha: p.combo } : { racha: 0 }); const h = this.haces[j]; h.visible = this.discos[j].visible = true; const k = m.foco * (m.foco > 1.2 ? 1 + .15 * Math.sin(this.t * 9) : 1); h.material.uniforms.uK.value = k; this.discos[j].material.uniforms.uK.value = k; });
    const entrada = e ? suave(0, 1, e.paso / 150) : 1; const golpe = e && fase ? Math.max(0, 1 - (fase % 1) * 3) : 0; this.camara.elige(e, fase, this.t, this.musicos); this.camara.avanza(dt, this.base, this.t, this.musicos, e, entrada, golpe); this.magia.avanza(dt); U.uPx.value = this.px; U.uDp.value = this.dpr; this.R.render(this.escena, this.cam);
  }
  /** Dónde queda, en la pantalla, un punto sobre la cabeza de un músico */
  sobre(j, alto = 1.72) { const v = this.musicos[j].g.position.clone(); v.y += alto; v.project(this.cam); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; }
}
