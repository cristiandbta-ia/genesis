// El Castillo (el hall): una calle de barrio latino con edificios elegantes, portales a otros mundos y rincones para juntarse.
// Aquí se arma y se mueve; los dibujos están en calle.js y las casas de las guilds en casas.js.
import { THREE, B, semilla, lerp, estrella, TAU } from '../perfil3d/formas.js';
import { ambiente, toon, contorno, pieza, C3 } from '../perfil3d/toon.js';
import { LARGO, LOTES, FAROLES, BARRA } from './mapa.js';
import { cielo, LUCES } from './sala.js';
import { casa, tienda, LETRERO_EN, lote, cupula, arco, EMBLEMA_EN, ORO, OROL, JADE, CORAL, CREMA, NOCHE, TALA, LUZ } from './casas.js';
import { calles, edificios, castillo, portal, mundoPortal, sodas, taller, mesitas, maquinasCalle, bancas, jacarandas, farol, papel, isla, globos, petalos } from './calle.js';

const PIEDRA = '#B9A9D3'; const PIEDRAO = '#9384B8';
function fondo(b) { // tablero de renombre bajo una portada de cantera, y los ascensores
  b.entra(0, 0, -LARGO + .6); b.torno([[4.6, 0], [4.6, .16], [4.3, .16], [4.3, .3], [0, .3]], 0, 0, 2.2, PIEDRAO, { seg: 36 });
  for (const s of [-1, 1]) { b.torno([[.56, 0], [.56, .4], [.4, .5], [.36, 5], [.52, 5.2], [.56, 5.6], [0, 5.6]], s * 4.5, 0, .5, CREMA, { seg: 14 }); b.dona(.4, .05, s * 4.5, .62, .5, ORO, { rx: Math.PI / 2, a: 5, b: 16, m: 2 }); }
  b.caja(10.6, .8, 1.1, 0, 6, .3, CREMA, { r: .04 }); b.placa([[-5.2, 0], [5.2, 0], [0, 2]], .5, 0, 6.4, .3, '#EBC7B4'); b.tubo([[-5.3, 6.42, .6], [0, 8.46, .6], [5.3, 6.42, .6]], .12, ORO, { seg: 6, m: 2 }); b.placa(estrella(8, .62, .3), .12, 0, 7.12, .6, ORO, { m: 2, jit: 0 });
  b.placa(arco(3.6, 1.9, 16), .3, 0, .3, .1, TALA); b.placa(arco(3.36, 1.84, 16), .3, 0, .42, .16, '#3E2C72'); b.tubo(arco(3.6, 1.9, 20).map(([x, y]) => [x, y + .3, .3]), .13, ORO, { seg: 7, m: 2 });
  for (const [x, h, c] of [[-2.1, .8, '#C9D3E6'], [0, 1.25, ORO], [2.1, .55, '#D08A5C']]) { b.torno([[.85, .3], [.85, .3 + h], [.95, .34 + h], [.95, .46 + h], [0, .46 + h]], x, 0, 2.6, PIEDRA, { seg: 20 }); b.dona(.88, .05, x, .4 + h, 2.6, c, { rx: Math.PI / 2, a: 6, b: 24, m: 2 }); }
  b.sale(); b.torno([[3.4, 0], [3.4, 1.6], [3.7, 1.8], [3.7, 2.1], [0, 2.1]], 0, 10.6, -LARGO - 3, '#F2DDB4', { seg: 24 }); cupula(b, 0, 12.6, -LARGO - 3, 3.2, true);
  for (const x of [-10.1, -6.7]) { b.entra(x, 0, -LARGO + .3); b.placa(arco(1.3, 2.4, 12), .4, 0, 0, .1, CREMA); b.placa(arco(1.08, 2.36, 12), .3, 0, .06, .2, x < -8 ? ORO : '#FFE6B4', { m: x < -8 ? 2 : 3 }); if (x < -8) { b.barra(0, .1, .38, 0, 3.3, .38, .03, NOCHE, { seg: 4, m: 0 }); for (const s of [-1, 1]) b.placa(estrella(4, .34, .12), .05, s * .5, 1.5, .38, CREMA, { jit: 0 }); } else { b.caja(1.9, .1, 1.1, 0, .08, .6, '#C95A48', { r: .03 }); for (const s of [-1, 1]) b.barra(s * .95, .1, .5, s * .95, 2.3, .5, .04, ORO, { seg: 6, m: 2 }); } b.sale(); }
  b.caja(.3, .55, .1, -8.4, 1.4, -LARGO + .55, NOCHE, { r: .03 }); b.bola(.07, -8.4, 1.52, -LARGO + .62, JADE, { m: 3, seg: 8, tapa: 6 }); b.bola(.07, -8.4, 1.28, -LARGO + .62, CORAL, { m: 3, seg: 8, tapa: 6 });
}
function registro(b) { // el quiosco de la plaza, con Saturno encima
  b.torno([[2.3, 0], [2.3, .14], [2.1, .18], [0, .18]], 0, 0, 0, CREMA, { seg: 32 }); b.torno([[1.7, .18], [1.62, .3], [1.62, 1.02], [1.86, 1.08], [1.86, 1.2], [1.3, 1.2]], 0, 0, 0, (s, k) => (k === 1 ? ['#F6EAD8', TALA, '#F6EAD8', '#3F7CC4'][s % 4] : k > 2 ? CREMA : NOCHE), { seg: 32 });
  for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * TAU; b.barra(Math.sin(a) * 1.72, 1.2, Math.cos(a) * 1.72, Math.sin(a) * 1.72, 2.72, Math.cos(a) * 1.72, .06, ORO, { seg: 7, m: 2 }); b.placa(estrella(4, .2, .08), .06, Math.sin(a - TAU / 16) * 1.66, .68, Math.cos(a - TAU / 16) * 1.66, OROL, { ry: a - TAU / 16, jit: 0 }); b.bola(.11, Math.sin(a) * 1.9, 2.5, Math.cos(a) * 1.9, LUZ, { m: 3, seg: 7, tapa: 5 }); }
  b.torno([[2.3, 2.62], [2.34, 2.8], [2.1, 2.96], [1.5, 3.3], [.7, 3.56], [.26, 3.62]], 0, 0, 0, (s) => (s % 4 < 2 ? '#D9674C' : CREMA), { seg: 32 }); for (let k = 0; k < 16; k++) { const a = (k + .5) / 16 * TAU; b.bola(.17, Math.sin(a) * 2.28, 2.64, Math.cos(a) * 2.28, k % 2 ? CREMA : '#D9674C', { seg: 7, tapa: 5 }); }
  b.torno([[.24, 3.6], [.12, 3.72], [.1, 3.95]], 0, 0, 0, ORO, { seg: 10, m: 2 });
  b.entra(-.62, 1.2, 1.46, -.3, -.4, 0); b.caja(.56, .04, .4, 0, .03, 0, '#C95A48', { r: .01 }); b.caja(.5, .05, .35, 0, .06, 0, CREMA, { r: .01 }); b.sale(); b.torno([[.08, 1.2], [.1, 1.28], [.07, 1.4]], .6, 0, 1.46, JADE, { seg: 10 }); b.barra(.6, 1.35, 1.46, .72, 1.72, 1.4, .014, CREMA, { seg: 4, m: 0 });
}
/** Saturno con su luna, sobre el quiosco. Gira. */
function saturno() {
  const b = new B({ jit: 0, ao: false }); b.torno(Array.from({ length: 13 }, (_, k) => { const a = -Math.PI / 2 + k / 12 * Math.PI; return [Math.cos(a) * .72 + .001, Math.sin(a) * .72]; }), 0, 0, 0, (s, k) => ['#F2A978', '#FFCF9A', '#EE9270', '#FFC58C'][k % 4], { seg: 26 });
  for (const [r0, r1, c] of [[.94, 1.14, CREMA], [1.2, 1.42, '#C89AC0']]) for (const s of [0, 1]) b.superficie(44, 1, (u, v) => { const a = u * TAU; const r = lerp(r0, r1, s ? v : 1 - v); return [Math.sin(a) * r, s ? -.02 : .02, Math.cos(a) * r]; }, c); return b.geo();
}

/** Un letrero pintado. */
function letrero(texto, w, h, fondo = TALA) { const l = document.createElement('canvas'); l.width = 512; l.height = Math.round(512 * h / w); const x = l.getContext('2d'); x.fillStyle = fondo; x.fillRect(0, 0, l.width, l.height); x.fillStyle = '#FFE9C4'; x.font = `700 ${Math.round(l.height * .62)}px Rubik,system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texto, 256, l.height * .54, 480); const T = new THREE.CanvasTexture(l); T.colorSpace = THREE.NoColorSpace; T.anisotropy = 4; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: T, toneMapped: false })); }
export { EMBLEMA_EN };
/** Arma el hall. guilds: hasta 12, en orden de lote: { nivel, colores: { fondo, tinta } } o null si está libre. */
export function hall({ linea = true, guilds = [] } = {}) {
  semilla(2027); const G = new THREE.Group(); const A = ambiente({ ...LUCES, sol: [.35, .86, .42], nie: '#A86A9C', nd: [46, 130] }); const mat = toon(A); const lin = contorno(A, { g: .022, min: 1 });
  const pon = (f, { con = linea, sombra = true, en = G } = {}) => { const b = new B({ jit: .012 }); f(b); const p = pieza(b.geo(), mat, con ? lin : null, { sombra }); en.add(p); return p; };
  pon(calles, { con: false, sombra: false }); for (let k = 0; k < 4; k++) pon((b) => edificios(b, k), { con: false, sombra: false }); pon(castillo, { con: false, sombra: false }); pon(fondo); pon(registro); pon((b) => { FAROLES.forEach(([x, z]) => farol(b, x, z)); bancas(b); });
  pon((b) => { sodas(b); taller(b); }); pon((b) => { mesitas(b); maquinasCalle(b); }); pon(jacarandas, { con: false });
  const L = letrero('Fuente de sodas', 3.1, .48); L.position.set(BARRA.x, 3.82, BARRA.z + 1.29); G.add(L);
  const telas = new B({ jit: 0, ao: false }); const papeles = [pon((b) => papel(b, telas), { sombra: false, con: false })]; papeles.push(pieza(telas.geo(), toon(A, { lado: THREE.DoubleSide }), null, { sombra: false })); G.add(papeles[1]);
  [-1, 1].forEach((s, k) => { const P = new THREE.Group(); P.position.set(s * 23.1, 0, 0); P.rotation.y = -s * Math.PI / 2; pon((b) => portal(b, k), { en: P }); const m = mundoPortal(k); m.position.set(0, 3.3, .06); P.add(m); G.add(P); });
  const S = pieza(saturno(), mat, linea ? lin : null, { sombra: false }); S.position.set(0, 4.75, 0); S.rotation.z = .38; const giro = new THREE.Group(); giro.add(S); G.add(giro);
  const luna = pieza((() => { const b = new B({ jit: 0, ao: false }); b.bola(.2, 0, 0, 0, '#F3EAFF', { seg: 12, tapa: 9 }); return b.geo(); })(), mat, linea ? lin : null, { sombra: false }); G.add(luna);
  const flota = [0, 1].map((k) => pon((b) => globos(b, k), { con: false, sombra: false })); semilla(88); const islas = [[-15, 17, -48], [17, 20, -52], [-42, 19, -14], [41, 18, 4], [-40, 21, 20], [6, 27, -60]].map(([x, y, z], k) => { const p = pon((b) => isla(b, k), { sombra: false, con: false }); p.position.set(x, y, z); return p; }); G.add(petalos());
  // Adentro de las tiendas la luz es cálida y no entra la sombra de la calle.
  const I = ambiente({ ...LUCES, sol: [.1, .5, .86], luz: '#FFF2D2', som: '#8A4632', hon: '#5C2A3A', bri: '#FFF0C8', nie: '#A86A9C', nd: [46, 130], ks: .3, kr: 0 }); const calida = toon(I);
  const casas = LOTES.map((l, k) => { const H = new THREE.Group(); H.position.set(l.x, 0, l.z); H.rotation.y = l.ry; G.add(H); return { H, l, k }; });
  /** Dibuja (o vuelve a dibujar) un lote. */
  const levanta = (k, guild) => { const c = casas[k]; for (const o of [...c.H.children]) { c.H.remove(o); o.traverse((m) => m.geometry && m.geometry.dispose()); } semilla(500 + k); pon((b) => (guild ? casa(b, guild.nivel, guild.colores) : lote(b)), { en: c.H }); if (guild) { const b = new B({ jit: .012, ao: false }); semilla(700 + k); tienda(b, guild.nivel, guild.colores); const p = pieza(b.geo(), calida, null, { sombra: false, recibe: false }); c.H.add(p); c.dentro = p; if (guild.nombre) { const [x, y, z, w, h] = LETRERO_EN; const l = letrero(guild.nombre, w, h, '#2A1A4E'); l.position.set(x, y, z); c.H.add(l); } } c.guild = guild; return c; };
  casas.forEach((c, k) => levanta(k, guilds[k] || null)); G.add(cielo());
  // Una taza o vaso sobre la barra, frente a quien pidió.
  const vasos = new Map(); const sirve = (x, y, z, c) => { const k = x.toFixed(1); if (vasos.has(k)) G.remove(vasos.get(k)); const v = pon((b) => { b.torno([[.055, 0], [.08, .2], [.085, .2]], 0, 0, 0, c, { seg: 10 }); b.torno([[.087, .2], [.087, .225], [0, .225]], 0, 0, 0, CREMA, { seg: 10 }); b.barra(.02, .2, 0, .06, .36, 0, .011, CORAL, { seg: 5, m: 0 }); }, { sombra: false }); v.position.set(x, y, z); vasos.set(k, v); };
  /** De lejos, las casas van sin contorno. */
  const detalla = (x, z, con, lejos = 21) => { for (const c of casas) { const cerca = con && Math.hypot(c.l.x - x, c.l.z - z) < lejos; for (const o of c.H.children) if (o.lin) o.lin.visible = cerca; if (c.dentro) c.dentro.visible = Math.hypot(c.l.x - x, c.l.z - z) < 34; } };
  const F = [[0, 3.4, 2.2, 7, '#FFB870'], [0, 3.4, 15, 8, '#FFB870'], [0, 3.4, -15, 8, '#FFB870'], [-10.6, 2.4, -3.8, 6.5, '#FFB870'], [10.6, 2.4, -3.8, 6.5, '#FFB870'], [0, 3, -27, 7, '#FFC98A']]; F.forEach(([x, y, z, r, c], k) => { A.uFP.value[k].set(x, y, z, r); A.uFC.value[k].copy(C3(c)).multiplyScalar(.5); });
  return { G, A, mat, lin, papeles, casas, levanta, sirve, detalla, vive(t) { S.rotation.y = t * .35; luna.position.set(Math.sin(t * .5) * 1.9, 4.95 + Math.sin(t * .5) * .4, Math.cos(t * .5) * 1.9); flota.forEach((o, k) => o.position.set(Math.sin(t * .17 + k * 2) * .8, Math.sin(t * .3 + k * 3) * .5, Math.cos(t * .13 + k) * .8)); islas.forEach((o, k) => { o.position.y += Math.sin(t * .4 + k) * .004; o.rotation.y = Math.sin(t * .1 + k) * .2; }); } };
}
