// Premios del arcade: los semanales se apagan desde la semana del 28 dic 2026 y los mensuales empiezan en enero de 2027.
// Usa el servidor de verdad (api/progreso.js, api/tabla.js y guardarMarca) con una base falsa y un reloj que se mueve. Datos inventados.
import assert from 'node:assert/strict';
Object.assign(process.env, { RETO_SECRETO: 'x'.repeat(40), SUPABASE_URL: 'https://sb.test', SUPABASE_SERVICE_ROLE_KEY: 'k', SUPABASE_ANON_KEY: 'a' });

// ---------- Reloj: ponemos el momento en hora de Ciudad de México
const Real = Date; let ahora = 0;
globalThis.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [ahora])); } static now() { return ahora; } };
const son = (t) => { ahora = Real.parse(`${t.replace(' ', 'T')}:00-06:00`); };
const momento = (t) => new Real(Real.parse(`${t.replace(' ', 'T')}:00-06:00`)).toISOString();

// ---------- Base falsa
const LLAVES = { progreso: ['usuario_id'], monedas: ['usuario_id'], premios_semana: ['semana', 'juego', 'usuario_id'], marcas: ['usuario_id', 'juego', 'semana'], titulos: ['usuario_id'] };
let T = {}; let falla = null; let nid = 1; const copia = (x) => JSON.parse(JSON.stringify(x));
const num = (x) => (/^\d{4}-\d\d-\d\dT/.test(x) ? Real.parse(x) : x);
const cumple = (f, k, v) => { const [, op, x] = /^(\w+)\.(.*)$/.exec(v); const y = f[k] ?? null; return op === 'eq' ? String(y) === x : op === 'neq' ? String(y) !== x : op === 'is' ? String(y) === x : op === 'lt' ? y !== null && num(y) < num(x) : op === 'gte' ? y !== null && num(y) >= num(x) : op === 'in' ? x.slice(1, -1).split(',').includes(String(y)) : true; };
const buscar = (t, q) => { const l = (T[t] || (T[t] = [])).filter((f) => [...q.entries()].every(([k, v]) => ['select', 'order', 'limit', 'on_conflict', 'or'].includes(k) || cumple(f, k, v))); return /^puntos\.desc/.test(q.get('order') || '') ? l.sort((a, b) => b.puntos - a.puntos || Real.parse(a.creado) - Real.parse(b.creado)).slice(0, Number(q.get('limit') || 1e9)) : l; };
globalThis.fetch = async (url, op = {}) => {
  await new Promise((r) => setTimeout(r, Math.random() * 3));
  const u = new URL(url); const m = op.method || 'GET'; const q = u.searchParams; const pref = (op.headers && op.headers.Prefer) || ''; const t = u.pathname.replace('/rest/v1/', ''); const cuerpo = op.body ? JSON.parse(op.body) : null; let x = [];
  if (falla && falla(m, t, q)) return { ok: false, status: 500, json: async () => ({}), text: async () => '{}' };
  if (u.pathname === '/auth/v1/user') x = { id: /tok-(.+)$/.exec(op.headers.Authorization)[1] };
  else if (t.startsWith('rpc/')) x = null;
  else if (m === 'GET') x = copia(buscar(t, q));
  else if (m === 'PATCH') { const l = buscar(t, q); l.forEach((f) => Object.assign(f, cuerpo)); x = copia(l); }
  else if (m === 'DELETE') { const l = buscar(t, q); T[t] = T[t].filter((f) => !l.includes(f)); }
  else for (const n of [].concat(cuerpo)) { const l = LLAVES[t]; const igual = l && (T[t] || (T[t] = [])).find((f) => l.every((k) => f[k] === n[k])); if (!igual) { (T[t] || (T[t] = [])).push({ id: nid++, ...copia(n) }); x.push(copia(n)); } else if (pref.includes('merge')) { Object.assign(igual, copia(n)); x.push(copia(igual)); } }
  if (m !== 'GET' && u.pathname.startsWith('/rest') && !pref.includes('representation')) x = null;
  return { ok: true, status: 200, json: async () => x, text: async () => (x === null ? '' : JSON.stringify(x)) };
};

const { default: progreso } = await import('../api/progreso.js'); const { default: tabla } = await import('../api/tabla.js'); const { guardarMarca } = await import('../api/partida/enviar.js');
const { estadoVacio, premioDeLugar, semanaConPremio, mesConPremio, sumarMes, JUEGOS_ARCADE, puntosDeRoles } = await import('../comun/progreso.js');
const { semanaDe, cruceDeMes, claveDeMes } = await import('../juegos/catalogo.js');
const id = (n) => `${n}${n}${n}${n}${n}${n}${n}${n}-1111-4111-8111-111111111111`; const [ANA, LEO, BETO, NIN] = [1, 2, 3, 4].map(id);
const llamar = async (fn, req) => { const r = { code: 0, status(c) { this.code = c; return this; }, json(b) { this.body = copia(b); return this; }, setHeader() {} }; await fn({ headers: {}, query: {}, ...req }, r); assert.equal(r.code, 200, JSON.stringify(r.body)); return r.body; };
const visita = (quien, host) => llamar(progreso, { method: 'POST', headers: { authorization: `Bearer tok-${quien}`, ...(host ? { host } : {}) }, body: { accion: 'visita' } });
const ver = (query) => llamar(tabla, { method: 'GET', query });
const estado = (quien) => T.progreso.find((p) => p.usuario_id === quien).estado;
// Plata de premios (la del día va en «saldo») y doradas.
const bolsa = (quien) => { const m = T.monedas.find((x) => x.usuario_id === quien); return [m.banco, m.doradas_extra]; };
function base(cuentas) {
  falla = null; T = { perfiles: [], progreso: [], monedas: [], marcas: [], premios_semana: [], titulos: [], vistas: [], seguidores: [] };
  for (const [quien, nombre, cont = {}, tipo = 'adulto'] of cuentas) {
    const s = estadoVacio(); s.cont = { ...s.cont, historicasCorregidas: true, mesRevisado: '2030-01', ...cont };
    T.perfiles.push({ id: quien, nombre_visible: nombre, tipo }); T.progreso.push({ usuario_id: quien, xp: 0, estado: s, actualizado: '2026-12-01T00:00:00.000Z' }); T.monedas.push({ usuario_id: quien, saldo: 0, banco: 0, doradas_extra: 0, semana_recarga: '2030-01-01' });
  }
}
const marca = (quien, juego, puntos, cuando) => T.marcas.push({ id: nid++, usuario_id: quien, nombre_visible: 'x', juego, version: 1, semana: semanaDe(cuando.slice(0, 10)), puntos, creado: momento(cuando) });
const jugar = (quien, juego, puntos, empezo) => guardarMarca({ id: quien }, 'x', { j: juego, v: 1, f: empezo, s: 7 }, { puntos, paso: 10 }, [[1, 'a']]);
const P = premioDeLugar;

// 1. El interruptor y las fechas.
assert.deepEqual(['2026-12-21', '2026-12-28', '2027-01-04', '2027-06-07'].map(semanaConPremio), [true, false, false, false]);
assert.deepEqual(['2026-12', '2027-01', '2027-02'].map(mesConPremio), [false, true, true]);
assert.equal(sumarMes('2026-12', 1), '2027-01'); assert.equal(sumarMes('2027-01', -1), '2026-12');
assert.equal(cruceDeMes('2026-12-29'), '2027-01-01'); assert.equal(cruceDeMes('2027-01-03'), '2027-01-01'); assert.equal(cruceDeMes('2027-01-31'), null, 'enero cierra en domingo'); assert.equal(cruceDeMes('2027-02-01'), null);
for (let m = '2027-01'; m < '2032-01'; m = sumarMes(m, 1)) assert.notEqual(semanaDe(claveDeMes(m)), claveDeMes(m), `la clave de ${m} no choca con una semana`);

// 2. La semana del 21 al 27 se paga; la del 28 y las que siguen, no. Rol, logro y Élite siguen contando.
base([[ANA, 'Ana', { semanaRevisada: '2026-12-21' }], [LEO, 'Leo', { semanaRevisada: '2026-12-28' }]]);
for (const j of JUEGOS_ARCADE) { marca(ANA, j, 90, '2026-12-23 12:00'); marca(ANA, j, 90, '2026-12-30 12:00'); marca(LEO, j, 80, '2026-12-30 13:00'); }
son('2026-12-30 20:00'); await visita(ANA); assert.deepEqual(bolsa(ANA), [5 * P(1).monedas, 5 * P(1).doradas], 'la última semana con premio se paga'); assert.equal(estado(ANA).cont.premiosSemana, 5);
son('2027-01-03 23:59'); await visita(ANA); await visita(LEO); assert.deepEqual(bolsa(LEO), [0, 0]);
son('2027-01-04 00:01'); const xpAntes = estado(ANA).xp; const lunes = await visita(ANA); await visita(LEO);
assert.deepEqual(bolsa(ANA), [5 * P(1).monedas, 5 * P(1).doradas], 'la del 28 no paga'); assert.deepEqual(bolsa(LEO), [0, 0]);
assert.ok(estado(ANA).xp - xpAntes < P(1).xp, 'ni XP por lugar'); assert.ok(!lunes.detalle.some(([t]) => /lugar de la semana|premio/.test(t)), 'ni avisos de premio');
assert.equal(estado(LEO).cont.premiosSemana, 5, 'el rol Competitivo sigue contando'); assert.ok(puntosDeRoles(estado(LEO)).competitivo >= 75); assert.ok(estado(LEO).insignias['top-semanal'], 'el logro también'); assert.equal(T.titulos.find((t) => t.usuario_id === LEO).elite, 'A');
son('2027-01-11 09:00'); marca(LEO, 'salto', 99, '2027-01-05 10:00'); await visita(LEO); assert.deepEqual(bolsa(LEO), [0, 0], 'la siguiente tampoco'); assert.ok(T.premios_semana.filter((x) => x.semana >= '2026-12-28').every((x) => x.xp === 0));

// 3. Quien no entró en dos semanas (o jugó sin que se anotara su visita) cobra la del 21 cuando vuelva, una sola vez.
base([[ANA, 'Ana', { semanaRevisada: '2026-12-21' }], [LEO, 'Leo'], [BETO, 'Beto', { semanaRevisada: '2026-12-28' }]]);
marca(ANA, 'salto', 90, '2026-12-23 12:00'); marca(LEO, 'salto', 80, '2026-12-25 12:00'); marca(BETO, 'salto', 70, '2026-12-25 13:00'); marca(ANA, 'salto', 95, '2026-12-28 12:00');
son('2027-01-13 10:00'); await visita(ANA); await visita(ANA); await visita(LEO); await visita(BETO);
assert.deepEqual([bolsa(ANA)[0], bolsa(LEO)[0], bolsa(BETO)[0]], [P(1).monedas, P(2).monedas, 0], 'y quien ya la cobró no la cobra otra vez');

// 4. La semana que cruza el año guarda una marca por mes, en el orden que sea.
const filas = (q) => T.marcas.filter((m) => m.usuario_id === q).map((m) => [m.semana, m.puntos, m.creado.slice(0, 10)]).sort();
base([[ANA, 'Ana'], [LEO, 'Leo'], [BETO, 'Beto']]);
son('2026-12-29 12:00'); await jugar(ANA, 'salto', 90, '2026-12-29'); assert.deepEqual(filas(ANA), [['2026-12-28', 90, '2026-12-29']]);
son('2027-01-01 12:00'); let g = await jugar(ANA, 'salto', 60, '2027-01-01'); assert.deepEqual(g, { mejora: false, anterior: 90 }, 'al jugador se le dice lo mismo');
son('2027-01-02 12:00'); await jugar(ANA, 'salto', 80, '2027-01-02'); await jugar(ANA, 'salto', 70, '2027-01-02'); assert.deepEqual(filas(ANA), [['2026-12-28', 90, '2026-12-29'], ['2027-01-01', 80, '2027-01-02']], 'la de diciembre no tapa la de enero');
son('2026-12-29 12:00'); await jugar(LEO, 'salto', 50, '2026-12-29'); son('2027-01-02 12:00'); await jugar(LEO, 'salto', 85, '2027-01-02'); assert.deepEqual(filas(LEO), [['2026-12-28', 85, '2027-01-02'], ['2027-01-01', 50, '2026-12-29']], 'ni la de enero borra la de diciembre');
await jugar(LEO, 'salto', 88, '2027-01-02'); assert.deepEqual(filas(LEO).map((f) => f[1]), [88, 50]);
son('2027-01-01 00:03'); await jugar(BETO, 'salto', 99, '2026-12-31'); assert.equal(filas(BETO)[0][2], '2027-01-01', 'en UTC ya es día 1');
son('2027-01-20 12:00'); let t = await ver({ juego: 'salto', tipo: 'mes' }); assert.deepEqual(t.filas.map((f) => [f.puntos, f.premio.monedas]), [[88, P(1).monedas], [80, P(2).monedas]], 'empezó el 31: cuenta en diciembre'); assert.ok(t.premios && t.mes === '2027-01' && t.filas.every((f) => !('id' in f) && !('semana' in f)));
t = await ver({ juego: 'salto', tipo: 'mes', cual: 'pasado' }); assert.deepEqual(t.filas.map((f) => [f.puntos, f.premio]), [[99, undefined], [90, undefined], [50, undefined]], 'diciembre no tiene premio'); assert.equal(t.premios, false);
son('2027-01-02 13:00'); t = await ver({ juego: 'salto', tipo: 'semana' }); assert.deepEqual(t.filas.map((f) => f.puntos), [99, 90, 88], 'la semana sigue igual, sin premio'); assert.ok(t.filas.every((f) => f.premio === undefined) && t.premios === false);
t = await ver({ juego: 'salto', tipo: 'libre' }); assert.deepEqual(t.filas.map((f) => f.puntos), [99, 90, 88], 'y Libre también');
t = await ver({ juego: 'salto', tipo: 'semana', cual: 'pasada' }); assert.equal(t.premios, true);

// 5. Enero se paga una vez, al entrar en febrero: dos aparatos a la vez, empates, niños y cuentas nuevas.
base([[ANA, 'Ana'], [LEO, 'Leo'], [NIN, 'Nin', {}, 'nino'], [BETO, 'Beto']]);
marca(ANA, 'salto', 80, '2027-01-10 10:00'); marca(ANA, 'salto', 75, '2027-01-20 10:00'); marca(LEO, 'salto', 80, '2027-01-09 10:00'); marca(NIN, 'salto', 70, '2027-01-31 23:59'); marca(BETO, 'salto', 500, '2027-02-01 00:01'); marca(ANA, 'torre', 5, '2027-01-15 10:00');
son('2027-01-31 23:58'); await visita(ANA); await visita(ANA); assert.deepEqual(bolsa(ANA), [0, 0], 'en enero todavía no se paga');
son('2027-02-01 00:05'); const dos = await Promise.all([visita(ANA), visita(ANA), visita(ANA)]);
assert.deepEqual(bolsa(ANA), [P(2).monedas + P(1).monedas, P(2).doradas + P(1).doradas], 'una vez, y en el empate va arriba quien llegó primero'); const avisos = dos.flatMap((r) => r.detalle);
assert.equal(avisos.filter(([a]) => a === '2º lugar de enero en Salto').length, 1); assert.equal(avisos.filter(([a]) => /lugar de enero/.test(a)).reduce((s, [, xp]) => s + xp, 0), P(2).xp + P(1).xp);
await visita(LEO); await visita(NIN); await visita(BETO); assert.deepEqual([LEO, NIN, BETO].map((q) => bolsa(q)[0]), [P(1).monedas, P(3).monedas, 0], 'las cuentas de niño cobran como hasta hoy; quien llegó en febrero, no');
const juntas = copia([bolsa(ANA), bolsa(LEO)]); son('2027-02-15 10:00'); await visita(ANA); await visita(LEO); assert.deepEqual([bolsa(ANA), bolsa(LEO)], juntas, 'ni al día siguiente ni después');
son('2027-04-02 10:00'); marca(LEO, 'salto', 9, '2027-02-10 10:00'); marca(LEO, 'salto', 9, '2027-03-10 10:00'); const l0 = bolsa(LEO)[0]; await visita(LEO); assert.equal(bolsa(LEO)[0], l0 + P(2).monedas + P(1).monedas, 'si faltaste varios meses, se paga cada uno');
son('2027-04-10 10:00'); base([[ANA, 'Ana']]); marca(ANA, 'salto', 10, '2027-01-05 10:00'); await visita(ANA); await visita(ANA); assert.equal(bolsa(ANA)[0], P(1).monedas, 'enero se cobra aunque vuelvas en abril');

// 6. Si la base falla, no se pierde ni se paga dos veces.
base([[ANA, 'Ana']]); marca(ANA, 'salto', 10, '2027-01-05 10:00'); marca(ANA, 'torre', 10, '2027-01-05 10:00'); son('2027-02-01 09:00');
falla = (m, x, q) => x === 'marcas' && q.get('juego') === 'eq.torre' && q.has('creado'); await visita(ANA); assert.equal(bolsa(ANA)[0], P(1).monedas); falla = null; await visita(ANA); await visita(ANA); assert.equal(bolsa(ANA)[0], 2 * P(1).monedas, 'lo que faltó se paga después');
base([[ANA, 'Ana']]); marca(ANA, 'salto', 10, '2027-01-05 10:00'); T.monedas[0].banco = null; const real = globalThis.fetch;
globalThis.fetch = async (url, op = {}) => (op.method === 'PATCH' && /monedas\?.*banco/.test(url) ? { ok: true, status: 200, json: async () => [], text: async () => '[]' } : real(url, op));
await visita(ANA); assert.equal(T.premios_semana.length, 0, 'si la plata no entró, el premio se suelta'); T.monedas[0].banco = 0; globalThis.fetch = real; await visita(ANA); assert.equal(bolsa(ANA)[0], P(1).monedas); assert.equal(estado(ANA).cont.premiosMes, '2027-02');

// 7. La vista previa usa la misma base: ahí no se paga ni se da nada por revisado.
base([[ANA, 'Ana', { semanaRevisada: '2026-12-21' }]]); marca(ANA, 'salto', 10, '2026-12-23 10:00'); marca(ANA, 'salto', 10, '2027-01-05 10:00'); son('2027-02-01 09:00');
await visita(ANA, 'genesis-git-rama.vercel.app'); assert.deepEqual(bolsa(ANA), [0, 0]); assert.equal(T.premios_semana.length, 0); assert.equal(estado(ANA).cont.semanaRevisada, '2026-12-21'); await visita(ANA); assert.equal(bolsa(ANA)[0], 2 * P(1).monedas);
console.log('premios ok · semana apagada desde el 28 dic, enero se paga una vez en febrero, cruce de año, empates, niños, cuentas nuevas y fallas');
