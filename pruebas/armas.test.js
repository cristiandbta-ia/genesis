// Armas: la Espada Astral se gana jugando de verdad, se entrega una sola vez, solo se equipa si es tuya y otros la ven con su rareza y nivel.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
process.env.RETO_SECRETO = 'x'.repeat(40); process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k'; process.env.SUPABASE_ANON_KEY = 'a';
const { ARMAS, armasDe, armaSiguiente, armaPorId, nombreRareza, NIVEL_MAX } = await import('../comun/armas.js'), { armaSVG } = await import('../comun/armas-dibujo.js');
const { COLECCIONABLES, estadoVacio } = await import('../comun/progreso.js'), { vitrinaDe, normalizarVitrina } = await import('../comun/vitrina.js');
const E = 'espada-astral', con = (l, mas = {}) => ({ ...estadoVacio(), insignias: Object.fromEntries(l.map((k) => [k, '2026-12-27'])), ...mas }), TRES = ['salto-plata', 'torre-plata', 'carrera-plata'];

// ---------- Catálogo: cada arma completa, con Logros que existen, dibujo plano y modelo 3D; sin ataque, precio ni venta
const modelos = readFileSync(new URL('../comun/perfil3d/arma.js', import.meta.url), 'utf8'), ids = new Set();
for (const a of ARMAS) {
  assert.ok(!ids.has(a.id) && /^[a-z-]+$/.test(a.id)); ids.add(a.id); assert.ok(a.nombre.length <= 40 && a.historia.length <= 200 && a.tipo && a.como && nombreRareza(a.rareza), a.id);
  assert.ok(a.cuantos >= 1 && a.cuantos <= a.logros.length && a.logros.every((l) => COLECCIONABLES.some((c) => c.id === l && c.grupo !== 'jugar')), `${a.id}: Logros que solo da el servidor`);
  assert.deepEqual(Object.keys(a).filter((k) => /ataque|precio|venta/.test(k)), []); assert.ok(modelos.includes(`'${a.id}': [`), `${a.id}: falta su modelo 3D`);
  const d1 = armaSVG(a.id, 1), d5 = armaSVG(a.id, NIVEL_MAX); assert.ok(d1 !== d5 && /viewBox="0 0 \d+ \d+"/.test(d1)); const [k1, k5] = [d1, d5].map((x) => x.match(/id="(arma\d+h)"/)[1]); assert.notEqual(k1, k5, 'dos dibujos en una página no comparten recorte');
}
assert.equal(armaSVG('no-existe'), null); assert.equal(armaPorId('no-existe'), null);

// ---------- Quién la tiene
assert.deepEqual(armasDe(con(TRES.slice(0, 2))), []); assert.deepEqual(armaSiguiente(con(TRES.slice(0, 2))), { id: E, nombre: 'Espada Astral', como: 'Gana plata en 3 de las 5 máquinas.', llevas: 2, de: 3 });
const [e] = armasDe(con(TRES)); assert.deepEqual([e.id, e.rareza, e.nivel], [E, 'epica', 1]); assert.equal(armaSiguiente(con(TRES)), null); assert.deepEqual(armasDe({}), []); assert.deepEqual(armasDe(null), []);
for (const [n, sale] of [[3, 3], [99, 5], [-4, 1], ['x', 1], [null, 1], [2.9, 2]]) assert.equal(armasDe(con(TRES, { armas: { [E]: { nivel: n } } }))[0].nivel, sale);
assert.deepEqual(armasDe(con([], { objetos: { armas: [{ id: E, nombre: 'Copia' }] }, armas: { [E]: { nivel: 5 } } })), [], 'un arma no se puede inventar desde los objetos');

// ---------- Equipar: solo lo tuyo, y cada parte sin borrar la otra
const taza = { decorativos: [{ id: 'taza', nombre: 'Taza', icono: '☕' }] }, s = con(TRES, { objetos: taza, vitrina: { decoracion: ['taza', null, null, null, null, null], arma: null } });
assert.equal(normalizarVitrina({ parte: 'arma', arma: E }, con([])).arma, null); s.vitrina = normalizarVitrina({ parte: 'arma', arma: E }, s); assert.equal(s.vitrina.arma, E); assert.equal(s.vitrina.decoracion[0], 'taza');
s.vitrina = normalizarVitrina({ parte: 'repisa', decoracion: [] }, s); assert.equal(s.vitrina.arma, E, 'cambiar la repisa no te quita el arma');
s.vitrina = normalizarVitrina({ decoracion: ['taza'], arma: null }, s); assert.equal(s.vitrina.arma, E, 'una página de antes tampoco'); assert.equal(vitrinaDe(s).arma.nivel, 1); assert.equal(vitrinaDe(s).decoracion[0].nombre, 'Taza');
s.vitrina = normalizarVitrina({ parte: 'arma', arma: null }, s); assert.equal(vitrinaDe(s).arma, null, 'tú sí te la quitas');

// ---------- Servidor de verdad, con una base falsa
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222'; let fila = null, escrituras = 0;
globalThis.fetch = async (url, op = {}) => {
  const u = new URL(url), m = op.method || 'GET', b = op.body ? JSON.parse(op.body) : null; let x = [];
  if (u.pathname === '/auth/v1/user') x = { id: /tok-(.+)$/.exec(op.headers.Authorization)[1] };
  else if (u.pathname.endsWith('/progreso')) { if (m === 'GET') x = u.searchParams.get('usuario_id') === `eq.${A}` && fila ? [fila] : []; else if (m === 'PATCH' && u.searchParams.get('actualizado') === `eq.${fila.actualizado}`) { escrituras += 1; fila = b; x = [{}]; } else if (m === 'POST') x = [{}]; }
  else if (u.pathname.endsWith('/perfiles')) x = [{ id: A, nombre_visible: 'Ana', tipo: 'jugador', intereses: [], creado: '2026-12-01' }];
  return { ok: true, status: 200, text: async () => JSON.stringify(x) };
};
const { default: progreso } = await import('../api/progreso.js'), { default: enviar } = await import('../api/partida/enviar.js'), { emitirPartida, leerPartida } = await import('../api/_lib/firma.js');
const llamar = async (fn, body, { query = {}, id = A, method = 'POST', headers = {} } = {}) => { const r = { status() { return this; }, json(j) { this.b = JSON.parse(JSON.stringify(j)); return this; }, setHeader() {} }; await fn({ method, headers: { ...headers, ...(id ? { authorization: `Bearer tok-${id}` } : {}) }, query, body }, r); return r.b; };
const pon = (st) => { fila = { estado: st, actualizado: '2026-12-01T00:00:00.000Z' }; escrituras = 0; }, publico = (id) => llamar(progreso, undefined, { method: 'GET', query: { publico: A }, id });

// Tres platas: la tercera se gana jugando una partida completa de Ritmo que el servidor vuelve a jugar.
pon(con(TRES.slice(0, 2), { cont: { ...estadoVacio().cont, historicasCorregidas: true } })); assert.deepEqual((await publico(A)).perfil.armaSiguiente.llevas, 2);
const { JUEGOS } = await import('../juegos/catalogo.js'), sim = await import('../juegos/ritmo/sim.js'), { simular } = await import('../juegos/motor.js'), v = JUEGOS.find((j) => j.id === 'ritmo').version;
const jugar = async () => {
  const t = emitirPartida('ritmo', 'libre', v).token, semilla = leerPartida(t).s, g = sim.crear(semilla), entradas = [];
  while (!g.fin && g.paso < 60000) {
    let a = 0; if (g.seccion < 8) { const n = g.notas.find((q) => q.j === 0 && Math.abs(q.p - g.paso) <= 3 && q.tipo !== 'moneda'), k = g.sosten.findIndex((q) => q && g.paso >= q.p + q.dur - 2); if (k >= 0) a = sim.soltar(k + 1); else if (n) a = sim.accion(n.c + 1, sim.FRANJA_LINEA); }
    if (a) entradas.push([g.paso, a]); sim.avanzar(g, a);
  }
  return { token: t, entradas, puntos: simular(sim, semilla, entradas).puntos };
};
const partida = await jugar(), r = await llamar(enviar, partida); assert.ok(r.valido && r.progreso, JSON.stringify(r)); assert.ok(r.progreso.insignias.some((i) => i.id === 'ritmo-plata'));
assert.deepEqual(r.progreso.detalle.filter(([x]) => /Nueva arma/.test(x)), [['Nueva arma: Espada Astral. Está en tu Perfil', 0]]); assert.equal(armasDe(fila.estado).length, 1);
assert.equal((await llamar(enviar, partida)).progreso, null, 'la misma partida no cuenta dos veces'); const otra = await llamar(enviar, await jugar()); assert.ok(otra.progreso && !JSON.stringify(otra).includes('Nueva arma'), 'se entrega una sola vez');

// Equiparla y verla: tú y los demás.
let q = await llamar(progreso, { accion: 'vitrina', parte: 'arma', arma: E }); assert.equal(q.vitrina.arma.id, E); assert.equal(fila.estado.vitrina.arma, E);
const deOtro = (await publico(B)).perfil, mio = (await publico(A)).perfil; for (const p of [deOtro, mio, (await publico(null)).perfil]) assert.deepEqual([p.arma.nombre, p.arma.rareza, p.arma.nivel], ['Espada Astral', 'epica', 1]);
assert.ok(!('armas' in deOtro) && !('armaSiguiente' in deOtro), 'cuántas tienes y cuál sigue solo lo ves tú'); assert.equal(mio.armas, 1); assert.ok(!/ataque|precio/i.test(JSON.stringify([deOtro.arma, mio.arma])));
// Sin los Logros no se equipa, ni pidiéndolo directo ni trayéndolos «de cuando jugabas sin cuenta».
pon(con([])); q = await llamar(progreso, { accion: 'vitrina', parte: 'arma', arma: E }); assert.equal(q.vitrina.arma, null); assert.equal(fila.estado.vitrina.arma, null);
await llamar(progreso, { accion: 'unir', invitado: { insignias: Object.fromEntries(TRES.map((k) => [k, 'x'])), objetos: { armas: [{ id: E }] }, armas: { [E]: { nivel: 5 } } } }); assert.deepEqual(armasDe(fila.estado), []); assert.ok(!fila.estado.armas);
// Vista previa: se prueba, pero no se escribe en la cuenta (usa la misma base que la oficial).
for (const [env, host] of [['preview', 'x'], ['', 'genesis-git-rama-home.vercel.app']]) { process.env.VERCEL_ENV = env; pon(con(TRES)); q = await llamar(progreso, { accion: 'vitrina', parte: 'arma', arma: E }, { headers: { host } }); assert.ok(q.prueba && q.vitrina.arma.id === E); assert.equal(escrituras, 0); }
process.env.VERCEL_ENV = 'production'; q = await llamar(progreso, { accion: 'vitrina', parte: 'arma', arma: E }, { headers: { host: 'genesis-git-x' } }); assert.ok(!q.prueba && escrituras > 0);
console.log(`Armas: ${ARMAS.length} en el catálogo; se gana jugando, una sola vez, y se equipa solo si es tuya. Bien.`);
