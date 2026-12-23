// Ruta Neón: reglas (campeonato, eliminados, freno, rebufo, pits), garaje (compras, cajas, misiones, trofeos), garaje en la cuenta con el
// servidor de verdad (api/progreso.js y api/partida/enviar.js) y una base de datos falsa, y un recorrido por todas las pantallas y sonidos.
import assert from 'node:assert/strict';
import * as sim from '../juegos/ruta-neon/sim.js';
import { revisar } from '../herramientas/comprimir.mjs';
import { crearPiloto } from '../juegos/ruta-neon/piloto.js';
import * as G from '../juegos/ruta-neon/garaje.js';
import { banco } from '../juegos/ruta-neon/banco.js';
import { AUTOS, MAPAS } from '../juegos/ruta-neon/datos.js';
import { simular, entradasValidas, foto } from '../juegos/motor.js';

// Juega una partida entera con el piloto y la devuelve con sus entradas, como las guarda el salón.
function jugar(semilla, op = {}, alPaso = null) {
  const e = sim.crear(semilla), p = op.quieto ? null : crearPiloto(op), prep = sim.preparacion({ modo: 0, copa: 0, auto: 1, mapa: 0, ...op, mapa: op.pista || 0 }), ent = [];
  while (!e.fin) { const a = p ? p(e) : prep[e.cifras.length] && e.fase === 'listo' ? prep[e.cifras.length] : 0; if (a) ent.push([e.paso, a]); sim.avanzar(e, a); if (alPaso) alPaso(e, a); }
  return { e, ent };
}

// ---------- 1. Reglas
{
  const salidas = [], vistos = new Set(); const { e, ent } = jugar(4, { destreza: 1, auto: 1, look: [7, 0, 3, 0, 0, 0, 0, 0] }, (q) => { if (q.ultimo === 'largada' || (q.fase === 'cuenta' && q.faseT === 1)) vistos.add(`${q.ronda}:${sim.autosEnPista(q)}`); if (q.fase === 'cuenta' && q.faseT === 2) salidas.push([sim.autosEnPista(q), q.pos]); });
  assert.deepEqual(salidas.map((x) => x[0]), [30, 25, 20].slice(0, salidas.length), 'corren 30, 25 y 20 autos'); for (const [n, pos] of salidas) assert.equal(pos, n, 'siempre sales al final de la parrilla');
  assert.equal(new Set(e.mapas).size, 3, 'el campeonato son 3 pistas distintas'); assert.equal(e.look[0], 7, 'el auto corre con su pintura'); assert.ok(e.paso < 60 * 330, `un campeonato dura menos de 5 minutos y medio (${Math.round(e.paso / 60)} s)`);
  assert.ok(entradasValidas(ent, sim)); const otra = simular(sim, 4, ent); assert.equal(foto(otra), foto(e), 'el servidor repite el campeonato idéntico'); assert.equal(e.inicios.length, e.lugares.length, 'cada carrera sabe en qué paso empezó (para los videos)');
}
{ const { e } = jugar(9, { quieto: true }); assert.ok(e.eliminado && e.lugares.length === 1, 'quedar entre los últimos 5 te saca del campeonato'); assert.ok(sim.lugarFinal(e) > 25 && sim.lugarFinal(e) <= 30, `eliminado queda del 26 al 30: ${sim.lugarFinal(e)}`); }
{ // el sorteo reparte las seis pistas
  const n = new Array(MAPAS.length).fill(0); for (let s = 1; s <= 240; s += 1) { const e = sim.crear(s * 7919); for (const a of [...sim.preparacion({}), 0]) sim.avanzar(e, a); for (const k of e.mapas) n[k] += 1; } assert.ok(n.every((x) => x > 80 && x < 160), `el sorteo está cargado: ${n}`);
}
{ // el freno iguala la velocidad del de adelante y no lo choca; mantenerlo no frena más
  let choques = 0, juntos = 0, minimo = 99; const e = sim.crear(21), prep = sim.preparacion({ modo: 1, auto: 1, mapa: 0 }); for (const a of prep) sim.avanzar(e, a); while (e.fase !== 'carrera') sim.avanzar(e, e.fase === 'previa' ? sim.SEGUIR : 0); while (e.carreraT < 240) sim.avanzar(e, 0);
  const q = e.rivales.reduce((m, r) => (r.z > e.dist + 250 && (!m || r.z < m.z) ? r : m), null); if (q) { sim.avanzar(e, sim.FRENO); for (let k = 0; k < 220 && e.fase === 'carrera'; k += 1) { e.x = q.x; e.lat = 0; const antes = e.vidas; sim.avanzar(e, 0); if (e.vidas < antes) choques += 1; if (e.sigue) { juntos += 1; minimo = Math.min(minimo, e.vel - q.vel); } } }
  assert.equal(choques, 0, 'con el freno puesto no te estrellas con el de adelante'); assert.ok(juntos > 40, `el freno sigue al de adelante (${juntos} pasos)`); assert.ok(minimo > -9, 'no se detiene: solo iguala'); assert.ok(e.pts > 0 || e.carga > 0, 'pegado atrás junta rebufo');
}
{ // sin nadie adelante, el freno solo baja un poco y se estabiliza
  const e = sim.crear(3); for (const a of sim.preparacion({ modo: 1, auto: 1, mapa: 0 })) sim.avanzar(e, a); while (e.fase !== 'carrera') sim.avanzar(e, e.fase === 'previa' ? sim.SEGUIR : 0); while (e.carreraT < 200) { for (const r of e.rivales) { r.z = e.dist + 9000; r.x = 560; } sim.avanzar(e, 0); }
  const v0 = e.vel; sim.avanzar(e, sim.FRENO); const v = []; for (let k = 0; k < 160; k += 1) { for (const r of e.rivales) r.z = e.dist + 9000; e.x = 0; e.lat = 0; sim.avanzar(e, 0); v.push(e.vel); } assert.ok(v[60] < v0 && v[60] > v0 * 0.6, `freno ligero: de ${v0.toFixed(1)} a ${v[60].toFixed(1)}`); assert.ok(Math.abs(v[150] - v[60]) < 0.6, 'mantenerlo no frena más');
}
{ // pits: arreglo inmediato y sales cuando quieras
  let entro = 0, repara = 0, sale = 0, gas = 0; jugar(12, { modo: 1, destreza: 1, pista: 2 }, (q) => { if (q.ultimo === 'pits' && !entro) { entro = q.paso; } if (entro && !repara && q.vidas === 3) repara = q.paso; if (q.ultimo === 'listo' && !sale) { sale = q.paso; gas = q.gas; } });
  assert.ok(entro && sale, 'el piloto paró en pits'); assert.ok(repara - entro <= 60, 'el arreglo tarda menos de un segundo'); assert.ok(sale - entro < 60 * 5, `la parada es corta: ${((sale - entro) / 60).toFixed(1)} s`); assert.ok(gas > 20);
}
assert.deepEqual(AUTOS.map((a) => a.puntos), [100, 100, 102, 105, 115, 130], 'velocidades que pidió Cristian'); assert.deepEqual(AUTOS.filter((a) => a.rebufo === 3).map((a) => a.id), ['quetzal'], 'solo el más caro junta 3 puntos de rebufo'); assert.deepEqual(AUTOS.filter((a) => a.embiste).map((a) => a.id), ['mamut'], 'solo el monster embiste');

// ---------- 2. Garaje
{
  const p = G.nuevo(); assert.deepEqual(p.autos, ['colibri', 'neon'], 'solo dos autos gratis'); assert.ok(G.comprar(p, 'ocelote').error, 'sin neones no se compra'); p.neones = 2000; assert.equal(G.comprar(p, 'ocelote').cuesta, 2000); assert.equal(p.neones, 0); assert.ok(G.comprar(p, 'ocelote').error, 'no se compra dos veces');
  assert.equal(G.precio(p, 'mamut').cuesta, 15000); p.cont.rebases = 1800; assert.equal(G.precio(p, 'mamut').cuesta, 12000, 'la misión de rebases baja 20 % el monster'); assert.equal(G.precio(p, 'quetzal').cuesta, 130000); p.cont.rebufos = 1300; assert.equal(G.precio(p, 'quetzal').cuesta, 97500, 'la misión de rebufos baja 25 % el más veloz');
  p.neones = 1e6; for (const id of ['jabali', 'mamut']) G.comprar(p, id); assert.equal(p.copa, 0); assert.ok(G.comprar(p, 'quetzal', 77).copa); assert.equal(p.copa, 77, 'comprar todos los autos da la copa especial');
  assert.ok(G.poner(p, 'neon', 4, 12).error, 'no te pones lo que no tienes'); assert.deepEqual(G.lookDe(G.normalizar({ ...p, look: { neon: [22, 0, 0, 0, 12, 0, 0, 0] } }), 'neon'), [1, 0, 0, 0, 0, 0, 0, 0], 'un garaje alterado pierde lo que no es suyo');
}
{ // cajas: mejores mientras más arriba; nunca repite mientras falte algo; con todo, da neones
  assert.deepEqual([1, 2, 3, 4, 10, 11, 20, 21, 30].map((n) => G.cajaDe(n)), [3, 2, 2, 1, 1, 0, 0, -1, -1]); assert.equal(G.cajaDe(1, 1), 4);
  const p = G.nuevo(); for (let k = 0; k < 400 && G.cuantasCosas(p) < G.N_ADORNOS; k += 1) { p.cajas = [[k % 5, 1 + k * 7919]]; const n = G.cuantasCosas(p), r = G.abrir(p); assert.ok(r.repetida ? r.neones > 0 : G.cuantasCosas(p) === n + 1, 'cada caja da algo'); } assert.ok(G.cuantasCosas(p) > 75, `las cajas llegan a dar casi todo: ${G.cuantasCosas(p)}/${G.N_ADORNOS}`); assert.ok(G.abrir(p).error);
}
{ // premio, casco y una partida se cobra una sola vez
  const p = G.nuevo(), x = { modo: 0, copa: 0, auto: 'neon', lugar: 1, lugares: [1, 2, 1], pistas: ['costa', 'noche', 'feria'], tiempos: [4000, 4100, 4200], vuelta: 700, campeon: true, eliminado: false, rebases: 80, rebufos: 5, embestidas: 0 }, r = G.cobrar(p, x, 55, 9); assert.equal(r.neones, 1000 + 150 + 100 + 150); assert.ok(r.casco && p.casco === 9, 'el primer campeonato da el casco dorado'); assert.equal(p.cajas.length, 1); assert.ok(G.cobrar(p, x, 55).repetida); assert.ok(!G.cobrar(p, x, 56).casco, 'el casco se gana una vez'); assert.ok(G.cobrar(p, { ...x, auto: 'quetzal' }, 57).error, 'no cobras con un auto que no tienes'); assert.ok(G.cuadra(p) && !G.cuadra({ ...p, neones: 99999 }), 'cuadra detecta neones inventados');
}

// ---------- 3. Garaje en la cuenta: servidor real, base falsa
process.env.RETO_SECRETO = 'x'.repeat(40); process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k'; process.env.SUPABASE_ANON_KEY = 'a';
const filas = [], U1 = '11111111-1111-1111-1111-111111111111', U2 = '22222222-2222-2222-2222-222222222222', U3 = '33333333-3333-3333-3333-333333333333'; let base = true, demora = 0;
const filtrar = (q) => filas.filter((f) => [...q.entries()].every(([k, v]) => !['usuario_id', 'juego', 'ranura', 'version'].includes(k) || String(f[k]) === v.replace(/^eq\./, ''))), cols = (f, s) => (s ? Object.fromEntries(s.split(',').map((c) => [c, f[c]])) : f);
globalThis.fetch = async (url, op = {}) => {
  const resp = (s, x) => ({ ok: s < 400, status: s, json: async () => x, text: async () => JSON.stringify(x) }), u = new URL(url), q = u.searchParams, m = op.method || 'GET'; if (demora) await new Promise((r) => setTimeout(r, demora)); if (!base) return resp(500, { message: 'caída' });
  if (u.pathname === '/auth/v1/user') { const id = /^Bearer tok-(.+)$/.exec(op.headers.Authorization || ''); return id ? resp(200, { id: id[1] }) : resp(401, {}); }
  if (u.pathname === '/rest/v1/marcas' && m === 'GET') return resp(200, [{ id: 1, usuario_id: U1, juego: 'ruta-neon', puntos: 1 }]); if (u.pathname !== '/rest/v1/guardados') return resp(200, []); if (m === 'GET') return resp(200, filtrar(q).map((f) => cols(f, q.get('select')))); if (m === 'PATCH') { const r = filtrar(q); r.forEach((f) => Object.assign(f, JSON.parse(op.body))); return resp(200, r.map((f) => cols(f, q.get('select')))); }
  const n = JSON.parse(op.body); if (filas.some((f) => f.usuario_id === n.usuario_id && f.juego === n.juego && f.ranura === n.ranura)) return resp(201, []); filas.push(n); return resp(201, [cols(n, q.get('select'))]);
};
const { default: progreso } = await import('../api/progreso.js'), { default: enviar } = await import('../api/partida/enviar.js'), { emitirPartida } = await import('../api/_lib/firma.js'), { nube } = await import('../api/_lib/nube.js');
const llamar = async (fn, body, id) => { const r = { code: 0, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = JSON.parse(JSON.stringify(b)); return this; }, setHeader() {} }; await fn({ method: 'POST', headers: id ? { authorization: `Bearer tok-${id}` } : {}, query: {}, body }, r); return r.body; }, pedir = (id, accion, datos = {}) => llamar(progreso, { accion, ...datos }, id);
{
  const a = await pedir(U1, 'ruta-leer'); assert.ok(a.activo && a.nuevo && a.garaje.neones === 0); assert.ok((await pedir(U1, 'ruta-comprar', { auto: 'quetzal' })).error, 'sin neones no compra');
  const t = emitirPartida('ruta-neon', 'libre', 1, 20), { e, ent } = jugar(t.semilla, { destreza: 1, auto: 1 }), manda = (id, x = {}) => llamar(enviar, { token: t.token, entradas: ent, puntos: e.puntos, ...x }, id);
  assert.ok(!(await manda(U1, { puntos: e.puntos + 50 })).valido, 'un puntaje inflado no pasa'); assert.equal((await pedir(U1, 'ruta-leer')).garaje.neones, 0, 'y no cobra'); const v = await manda(U1), gana = v.garaje.r.neones; assert.ok(v.valido && gana > 0, `el servidor paga el campeonato: ${gana} neones`); assert.equal(v.garaje.garaje.cont.rebases, e.rebases); assert.ok(v.progreso.xp > 0 && !v.progreso.insignias.some((i) => i.id === 'podio' || i.id === 'record-semana'), 'sin tabla no hay insignias de podio');
  assert.ok((await manda(U1)).garaje.r.repetida, 'la misma partida no se cobra dos veces'); const g = (await pedir(U1, 'ruta-leer')).garaje; assert.equal(g.neones, gana); assert.equal((await pedir(U2, 'ruta-leer')).garaje.neones, 0, 'cada cuenta tiene su garaje');
  const tq = emitirPartida('ruta-neon', 'libre', 1, 20), q = jugar(tq.semilla, { destreza: 1, auto: 5 }), vq = await llamar(enviar, { token: tq.token, entradas: q.ent, puntos: q.e.puntos }, U1); assert.ok(vq.garaje.r.error, 'correr con un auto que no tienes no paga');
  if (g.cajas.length) { const c = await pedir(U1, 'ruta-abrir', { caja: 0 }); assert.ok(c.r.nombre && c.garaje.cajas.length === g.cajas.length - 1); const look = [...G.lookDe(c.garaje, 'neon')]; look[c.r.ranura] = c.r.n; assert.deepEqual((await pedir(U1, 'ruta-vestir', { auto: 'neon', look })).garaje.look.neon, look); } assert.ok((await pedir(U1, 'ruta-vestir', { auto: 'neon', look: [23, 11, 8, 7, 12, 10, 6, 7] })).error, 'no viste lo que no tiene');
  const f = filas.find((x) => x.usuario_id === U1); f.datos = JSON.stringify({ ...JSON.parse(f.datos), neones: 9000 }); demora = 3; const dos = await Promise.all([pedir(U1, 'ruta-comprar', { auto: 'ocelote' }), pedir(U1, 'ruta-comprar', { auto: 'jabali' })]); demora = 0; assert.ok(dos.every((x) => !x.error)); const fin = (await pedir(U1, 'ruta-leer')).garaje; assert.equal(fin.neones, 2000, 'dos compras a la vez se cobran las dos'); assert.equal(fin.autos.length, 4);
  let r = null; await nube({ body: { accion: 'nube-escribir', juego: 'ruta-neon', ranura: 'garaje', datos: '{}', base: 0 } }, { status(c) { r = c; return this; }, json() { return this; } }, { id: U1 }); assert.ok(r >= 400, 'el garaje no se puede escribir desde el teléfono');
}

// ---------- 4. El teléfono: se ve al instante y luego lo confirma el servidor
const telefono = (id, mem = {}) => { const ctx = { mem, senal: true, ninos: false, telefono: { leer: (k, d) => (k in mem && mem[k] !== null ? JSON.parse(JSON.stringify(mem[k])) : d), escribir: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)); } }, plata: () => 50, cuenta: () => (id ? { id, nombre: 'Ana' } : null), pedir: async (a, d) => (ctx.senal ? pedir(id, a, d) : null) }; return ctx; }, rato = (ms) => new Promise((r) => setTimeout(r, ms));
{
  const A = telefono(U1), a = banco(A); await a.cargar(); assert.equal(a.p.autos.length, 4); assert.equal(a.elegir('ocelote').auto, 'ocelote'); assert.equal(a.p.auto, 'ocelote', 'se ve de una vez'); await rato(10); const B = telefono(U1), b = banco(B); await b.cargar(); assert.equal(b.p.auto, 'ocelote', 'otro teléfono con la misma cuenta ve el mismo garaje');
  A.senal = false; a.elegir('neon'); await rato(10); assert.equal(a.p.auto, 'ocelote', 'sin señal vuelve a lo confirmado'); assert.ok(a.avisa); const C = telefono(U1, A.mem); C.senal = false; const c = banco(C); await c.cargar(); assert.equal(c.p.autos.length, 4, 'sin señal se ve el garaje guardado');
  const S = telefono(null), s = banco(S), { e } = jugar(77, { destreza: 1 }); await s.cargar(); const r = s.cobrar({ e, semilla: 77, conCuenta: false, envio: Promise.resolve(null) }); assert.ok(r.r.neones > 0 && s.p.neones === r.r.neones); const N = telefono(U3, S.mem), n = banco(N); await n.cargar(); assert.equal(n.p.neones, r.r.neones, 'lo jugado sin cuenta pasa a la cuenta nueva'); const otro = banco(telefono(U2, S.mem)); await otro.cargar(); assert.equal(otro.p.neones, 0, 'y pasa una sola vez');
}

// ---------- 5. Todas las pantallas se dibujan y todos los sonidos se programan bien (con un reloj que no empieza en cero)
class Nodo { constructor(c) { this.c = c; } connect(x) { assert.ok(x, 'conexión a nada'); return x; } disconnect() {} }
const par = () => { const v = (...l) => { for (const n of l) assert.ok(Number.isFinite(n), `parámetro de sonido inválido: ${l}`); }; return { value: 0, setValueAtTime: v, setTargetAtTime: v, linearRampToValueAtTime: v, exponentialRampToValueAtTime(a, t) { v(a, t); assert.ok(a > 0, 'rampa exponencial a cero'); } }; };
class Fuente extends Nodo { constructor(c) { super(c); this.frequency = par(); this.playbackRate = par(); this.detune = par(); this.ini = false; } start(t = 0) { assert.ok(!this.ini && Number.isFinite(t) && t >= 0); this.ini = true; this.c.notas += 1; } stop(t) { assert.ok(this.ini, 'se detuvo un sonido antes de empezarlo'); assert.ok(Number.isFinite(t)); } }
class Audio { constructor() { this.currentTime = 0; this.sampleRate = 22050; this.notas = 0; this.destination = new Nodo(this); } nodo(o) { return Object.assign(new Nodo(this), o); } createGain() { return this.nodo({ gain: par() }); } createBiquadFilter() { return this.nodo({ frequency: par(), Q: par(), gain: par() }); } createDynamicsCompressor() { return this.nodo({ threshold: par(), knee: par(), ratio: par(), attack: par(), release: par() }); } createStereoPanner() { return this.nodo({ pan: par() }); } createConvolver() { return this.nodo({}); } createDelay() { return this.nodo({ delayTime: par() }); } createOscillator() { return new Fuente(this); } createBufferSource() { return new Fuente(this); } createBuffer(n, l) { const d = Array.from({ length: n }, () => new Float32Array(l)); return { duration: l / 22050, getChannelData: (k) => d[k] }; } }
{
  const B = await import('../juegos/ruta-neon/arte/almacen.js'); B.enSincronia(true); const D = await import('../juegos/ruta-neon/dibujo.js'), M = await import('../juegos/ruta-neon/arte/marco.js'), { AJ } = await import('../juegos/ruta-neon/arte/ajustes.js'), g = { fillRect() {}, save() {}, restore() {}, fillText() {} }, au = new Audio(); M.configurar(1);
  const mem = { 'genesis.rutaneon.garaje': { ...G.nuevo(), neones: 2400, cajas: [[3, 99], [0, 5]], cont: { ...G.nuevo().cont, campeonatos: 9, titulos: 1, ganados: 9000 } } }, v = D.vestibulo(telefono(null, mem)); let sale = null, ms = 733000; v.abrir().then((x) => { sale = x; }); await rato(5); const cuadros = (n) => { for (let k = 0; k < n; k += 1) { ms += 33; au.currentTime += 0.033; v.dibujar(g, ms); v.sonar(au); } };
  const toca = (x, y, n = 6) => { v.puntero('baja', x, y, 1); cuadros(1); v.puntero('sube', x, y, 1); cuadros(n); };
  cuadros(3); toca(180, 512); assert.equal(v.V.pantalla, 'menu'); for (const p of ['ajustes', 'ayuda', 'misiones', 'rapida', 'campeonato', 'garaje']) { v.V.ir(p); cuadros(6); } toca(14 + 56 * 2 + 26, 460); toca(180, 526); toca(180, 526); assert.ok(v.V.banco.p.autos.includes('ocelote'), 'comprar en el garaje'); toca(180, 526); assert.equal(v.V.pantalla, 'taller'); cuadros(4);
  v.V.ir('cajas'); cuadros(4); toca(180, 526, 50); assert.ok(v.V.sale && v.V.sale.nombre, 'la caja se abre'); toca(180, 460); assert.ok(v.V.sale.puesta, 'lo que salió se puede poner'); toca(180, 520); assert.equal(v.V.sale, null); v.V.ir('campeonato'); cuadros(4); toca(180, 555); await rato(0); assert.equal(sale.length, 20, 'la parrilla recibe las 20 cifras'); v.pagando(); cuadros(2);
  for (const [sem, op, de] of [[3, { destreza: 1, auto: 1 }, 'fiesta o cierre'], [9, { quieto: true }, 'eliminado']]) {
    const nb = au.notas; let k = 0; const { e } = jugar(sem, op, (q) => { k += 1; au.currentTime += 1 / 60; D.sonar(q, au); if (k % 90 === 0 || (q.faseT < 90 && k % 30 === 0 && q.fase !== 'carrera')) { D.dibujar(g, q, {}, '', 0.5); assert.ok(D.rotulos(q) !== undefined); } }); assert.ok(au.notas > nb + 400, `la partida suena (${de})`);
    const c = D.clips(e); assert.equal(c.length, 1 + e.lugares.length); assert.equal(c[0].desde, e.inicios[0], 'el video del campeonato empieza en la primera carrera'); assert.ok(c.every((x) => x.hasta > x.desde && x.hasta <= e.paso)); assert.ok(D.resumen(e).length > 8); D.dibujar(g, e, {}, '', 0); D.sello(g, e);
    let visto = false; const cobra = v.terminar({ e, semilla: sem, conCuenta: false, envio: Promise.resolve(null) }).then(() => { visto = true; }); await rato(2); cuadros(60); toca(v.V.cobro.r.caja >= 0 ? 280 : 180, 590); await cobra; assert.ok(visto && v.V.pantalla === 'recuerdo'); cuadros(4);
  }
  D.pausa.dibujar(g, sim.crear(1), 1000, 0); AJ.musica = 0; AJ.efectos = 0; D.sonar(jugar(5, { modo: 1, destreza: 0.5 }).e, au); D.sonar(sim.crear(1), null);
}
{ // música: compases completos y con instrumentos que existen
  const { TEMAS, compas, instrumentosDe } = await import('../juegos/ruta-neon/musica.js'), { SINTES } = await import('../juegos/ruta-neon/sintes.js'); assert.equal(MAPAS.filter((m) => TEMAS[m.id]).length, 6, 'cada pista tiene su tema');
  for (const [id, T] of Object.entries(TEMAS)) { for (const [i] of instrumentosDe(T)) assert.ok(SINTES[i], `${id}: falta ${i}`); for (let n = 0; n < 48; n += 1) for (const en of [1, 2]) for (const q of compas(T, n, en, n > 30 ? 1 : 0)) { assert.ok(q.p >= 0 && q.p < (T.pasos || 16), `${id}: nota fuera del compás`); assert.ok(SINTES[q.i] && q.v > 0 && (q.m === null || (q.m > 20 && q.m < 110)), `${id}: ${JSON.stringify(q)}`); } }
}
assert.equal(revisar('ruta-neon'), '', 'lo publicado corresponde a fuentes/ruta-neon');
console.log('ruta-neon ok · campeonato, freno, pits, garaje, cajas, misiones, cuenta con dos teléfonos, trampas, pantallas, sonido y música'); process.exit(0);
