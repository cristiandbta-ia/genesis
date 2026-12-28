// Avisos de seguidores nuevos y conexión: lo que calcula el servidor con una base falsa, y los textos.
import assert from 'node:assert/strict';
process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k'; process.env.SUPABASE_ANON_KEY = 'p';
const { hace, textoConexion } = await import('../comun/conexion.js');
const M = 60e3; const H = 60 * M; const D = 24 * H; const n = (t) => t.replace(/\u00a0/g, ' ');

// Regla: minutos si es menos de una hora, horas si es menos de un día, días si es menos de una semana, semanas si es menos de un mes.
for (const [ms, texto] of [[0, 'hace 1 minuto'], [M, 'hace 1 minuto'], [2 * M, 'hace 2 minutos'], [H - 1, 'hace 59 minutos'], [H, 'hace 1 hora'], [2 * H - 1, 'hace 1 hora'], [2 * H, 'hace 2 horas'],
  [D - 1, 'hace 23 horas'], [D, 'hace 1 día'], [2 * D, 'hace 2 días'], [7 * D - 1, 'hace 6 días'], [7 * D, 'hace 1 semana'], [14 * D, 'hace 2 semanas'], [30 * D - 1, 'hace 4 semanas'], [30 * D, 'hace más de un mes'], [400 * D, 'hace más de un mes'], [-5 * M, 'hace 1 minuto']]) assert.equal(n(hace(ms)), texto);
const ahora = new Date('2026-12-28T12:00:00');
assert.equal(textoConexion({ enLinea: true, visto: ahora.toISOString() }, ahora), 'En línea');
assert.equal(n(textoConexion({ visto: new Date(ahora - 5 * H).toISOString() }, ahora)), 'Última conexión: hace 5 horas');
assert.equal(n(textoConexion({ fecha: '2026-12-28' }, ahora)), 'Última conexión: hoy');
assert.equal(n(textoConexion({ fecha: '2026-12-26' }, ahora)), 'Última conexión: hace 2 días');
for (const nada of [null, undefined, {}, { oculta: true, visto: 'x' }, { visto: 'no' }]) assert.equal(textoConexion(nada, ahora), '');

// Servidor.
const id = (k) => `${String(k).repeat(8)}-1111-1111-1111-111111111111`; const [YO, BETO, CARO, NINO] = [1, 2, 3, 4].map(id);
const hoy = new Date(); const antes = (ms) => new Date(hoy - ms).toISOString(); const dia = (x) => new Date(x).toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });
const T = {
  perfiles: [[YO, 'Ana'], [BETO, 'Beto'], [CARO, 'Caro'], [NINO, 'Leo', 'nino']].map(([i, nombre_visible, t]) => ({ id: i, nombre_visible, tipo: t || 'adulto' })),
  progreso: [{ usuario_id: BETO, xp: 500, actualizado: antes(3 * D), estado: { ultimoDiaJuego: dia(antes(3 * D)), secreto: 1 } }, { usuario_id: CARO, xp: 0, actualizado: antes(0), estado: { ultimaVisita: dia(antes(5 * D)) } }],
  seguidores: [[BETO, YO, 2 * D], [CARO, YO, 20 * D], [NINO, YO, H], [YO, CARO, D]].map(([seguidor, seguido, ms]) => ({ seguidor, seguido, creado: antes(ms) })), presencia: [],
};
let conTabla = false; const escrituras = [];
const resp = (e, x) => ({ ok: e < 400, status: e, text: async () => (x === undefined ? '' : JSON.stringify(x)) });
globalThis.fetch = async (url, op = {}) => {
  const u = new URL(url); const tabla = u.pathname.split('/').pop(); const m = op.method || 'GET';
  if (tabla === 'presencia' && !conTabla) return resp(404, { code: 'PGRST205' });
  if (m === 'POST') { const f = JSON.parse(op.body); escrituras.push([tabla, f]); let y = T[tabla].find((x) => x.usuario_id === f.usuario_id); if (!y) T[tabla].push(y = { avisos_vistos: null, oculta: false }); Object.assign(y, f); return resp(201, [y]); }
  if (!T[tabla]) return resp(200, []);
  let r = T[tabla].filter((f) => [...u.searchParams].every(([k, v]) => {
    if (['select', 'order', 'limit'].includes(k)) return true; const p = v.indexOf('.'); const [o, x] = [v.slice(0, p), v.slice(p + 1)];
    if (o === 'eq') return f[k] === x; if (o === 'gt') return f[k] > x; if (o === 'in') return x.slice(1, -1).split(',').includes(f[k]); throw new Error(o);
  }));
  if (u.searchParams.get('order')) r = [...r].sort((a, b) => (a.creado < b.creado ? 1 : -1));
  return resp(200, r.map((f) => Object.fromEntries(u.searchParams.get('select').split(',').map((c) => { const [a, camino] = c.includes(':') ? c.split(':') : [c, c]; const q = camino.split(/->>?/); return [a, q.length > 1 ? (f[q[0]] || {})[q[1]] ?? null : f[camino] ?? undefined]; }))));
};
const { aqui, avisosDe, marcarVistos, mostrarConexion, conexiones, ultimaVez } = await import('../api/_lib/avisos.js');

// Sin la tabla no se guarda nada y todo sigue: nuevos, los de la última semana o desde la marca del teléfono.
assert.deepEqual(await aqui({ id: YO }), { nuevos: 2, guarda: false });
assert.equal((await aqui({ id: YO }, antes(90 * M))).nuevos, 1); assert.equal((await aqui({ id: YO }, 'basura&seguido=x')).nuevos, 2);
let r = await avisosDe({ id: YO });
assert.deepEqual(r.avisos.map((x) => [x.nombre, x.nuevo, x.sigo]), [['Beto', true, false], ['Caro', false, true]], 'sin cuentas de niño');
assert.equal(r.avisos[0].linea.visto, antes(3 * D), 'la hora vale: es del mismo día en que jugó');
assert.deepEqual(r.avisos[1].linea, { fecha: dia(antes(5 * D)) }, 'solo el día: esa hora la movió otra persona');
assert.ok(!JSON.stringify(r).includes('secreto'));
assert.deepEqual([await marcarVistos({ id: YO }), escrituras.length], [{ guarda: false }, 0]);
await assert.rejects(mostrarConexion({ id: YO }, false));
assert.equal(ultimaVez(null, antes(0)), null);

// Con la tabla.
conTabla = true;
assert.deepEqual(await aqui({ id: YO }), { nuevos: 2, guarda: true });
await marcarVistos({ id: YO }); assert.equal((await aqui({ id: YO })).nuevos, 0);
assert.deepEqual((await avisosDe({ id: YO })).avisos.map((x) => x.nuevo), [false, false]);
await aqui({ id: BETO }); assert.equal((await avisosDe({ id: YO })).avisos[0].linea.enLinea, true);
T.presencia.find((x) => x.usuario_id === BETO).visto = antes(6 * M); assert.equal((await conexiones([BETO]))[BETO].enLinea, false);
await mostrarConexion({ id: BETO }, false); r = await avisosDe({ id: YO }); assert.deepEqual(r.avisos[0].linea, { oculta: true }, 'oculta: ni la hora ni el día');
await aqui({ id: BETO }); assert.equal(T.presencia.find((x) => x.usuario_id === BETO).oculta, true, 'seguir conectado no la vuelve a mostrar');
// El juego abierto solo sale en línea, y solo si existe.
await aqui({ id: CARO }, null, 'salto'); assert.equal((await conexiones([CARO]))[CARO].jugando, 'salto'); assert.ok(!('jugando' in (await conexiones([CARO], Date.now() + H))[CARO]));
await aqui({ id: CARO }, null, '<script>'); assert.ok(!('jugando' in (await conexiones([CARO]))[CARO]));
// Perfil público.
const { perfilPublico } = await import('../api/_lib/publico.js');
let p = await perfilPublico(CARO, YO); assert.deepEqual([p.linea.enLinea, p.jugando], [true, null]);
await aqui({ id: CARO }, null, 'salto'); p = await perfilPublico(CARO, YO); assert.ok(p.jugando.id === 'salto' && p.jugando.ahora && !p.puedeOcultar && p.sigo);
p = await perfilPublico(BETO, YO); assert.deepEqual(p.linea, { oculta: true }); assert.ok(!JSON.stringify(p).includes(dia(antes(3 * D))), 'oculta: el día no sale por ningún lado');
assert.ok((await perfilPublico(BETO, BETO)).puedeOcultar); p = await perfilPublico(NINO, YO); assert.ok(p.nino && p.linea === null);
conTabla = false; p = await perfilPublico(CARO, CARO); assert.deepEqual([p.linea, 'puedeOcultar' in p], [{ fecha: dia(antes(5 * D)) }, false]); conTabla = true;
// Las cuentas de niño ni avisan ni guardan su conexión.
const cuantas = escrituras.length; assert.deepEqual([await aqui({ id: NINO }), await avisosDe({ id: NINO }), await mostrarConexion({ id: NINO }, true)].map((x) => x.guarda), [false, false, false]); assert.equal(escrituras.length, cuantas);
console.log('Avisos y conexión: todo bien');
