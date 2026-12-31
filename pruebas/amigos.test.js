// Seguidores (fans), seguidos (siguiendo), amigos y recientes: lo que calcula el servidor con una base de datos falsa.
import assert from 'node:assert/strict';
process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k'; process.env.SUPABASE_ANON_KEY = 'p';
const id = (n) => `${String(n).repeat(8)}-1111-1111-1111-111111111111`;
const [ANA, BETO, CARO, NINO, DANI, EXTRA] = [1, 2, 3, 4, 5, 6].map(id);
const T = {
  perfiles: [[ANA, 'Ana'], [BETO, 'Beto'], [CARO, 'Caro'], [NINO, 'Leo', 'nino'], [DANI, 'Dani'], [EXTRA, 'Extra']].map(([i, n, t]) => ({ id: i, nombre_visible: n, tipo: t || 'adulto' })),
  progreso: [{ usuario_id: BETO, xp: 500, estado: { avatar: { cara: 3 }, secreto: 'x' } }],
  seguidores: [[ANA, BETO], [BETO, ANA], [CARO, ANA], [ANA, DANI], [NINO, ANA]].map(([seguidor, seguido], k) => ({ seguidor, seguido, creado: new Date(1e12 + k).toISOString() })),
  partidas_juntos: [],
};
let sinTabla = false; let reloj = Date.now(); const RealDate = Date;
const resp = (e, x) => ({ ok: e < 400, status: e, text: async () => (x === undefined ? '' : JSON.stringify(x)) });
globalThis.fetch = async (url, op = {}) => {
  const u = new URL(url); const tabla = u.pathname.split('/').pop(); const m = op.method || 'GET';
  if (tabla === 'partidas_juntos' && sinTabla) return resp(404, { code: 'PGRST205' });
  assert.ok(T[tabla], `tabla ${tabla}`);
  const pasa = (f) => [...u.searchParams].every(([k, v]) => {
    if (['select', 'order', 'limit', 'on_conflict'].includes(k)) return true;
    const p = v.indexOf('.'); const [o, x] = [v.slice(0, p), v.slice(p + 1)];
    if (o === 'eq') return String(f[k]) === x; if (o === 'neq') return String(f[k]) !== x; if (o === 'lt') return f[k] < x;
    if (o === 'in') return x.slice(1, -1).split(',').includes(String(f[k])); throw new Error(o);
  });
  if (m === 'POST') { const n = { creado: new RealDate(reloj).toISOString(), ...JSON.parse(op.body) }; if (!T[tabla].some((f) => f.partida === n.partida && f.usuario_id === n.usuario_id)) T[tabla].push(n); return resp(201); }
  if (m === 'DELETE') { T[tabla] = T[tabla].filter((f) => !pasa(f)); return resp(204); }
  let r = T[tabla].filter(pasa); const ord = u.searchParams.get('order'); if (ord === 'creado.desc') r = [...r].sort((a, b) => (a.creado < b.creado ? 1 : -1));
  const lim = Number(u.searchParams.get('limit')); if (lim) r = r.slice(0, lim);
  return resp(200, r.map((f) => Object.fromEntries(u.searchParams.get('select').split(',').map((c) => { const [a, camino] = c.includes(':') ? c.split(':') : [c, c]; return [a, camino.includes('->') ? camino.split('->').reduce((o, k) => (o ? o[k] : null) ?? null, f) : f[camino]]; }))));
};
const { socialDe, anotarPartida, claveDe, partidaValida } = await import('../api/_lib/amigos.js');

// Listas.
let s = await socialDe(ANA, ANA);
assert.deepEqual(s.amigos, [BETO], 'amigos: se siguen los dos'); assert.deepEqual(new Set(s.fans), new Set([BETO, CARO]), 'un niño no sale entre los seguidores; quien es amigo sigue contando como seguidor'); assert.deepEqual(s.totales, { amigos: 1, fans: 3, siguiendo: 2 });
assert.deepEqual(new Set(s.siguiendo), new Set([BETO, DANI])); assert.deepEqual(s.recientes, []);
assert.equal(s.personas[BETO].nivel > 1, true); assert.deepEqual(s.personas[BETO].avatar, { cara: 3 }); assert.ok(!JSON.stringify(s).includes('secreto'), 'no sale nada más del progreso');
assert.ok(!s.personas[NINO]);
// Quien mira a otra persona no ve sus recientes; las de un niño no se muestran.
s = await socialDe(ANA, CARO); assert.equal(s.recientes, null); assert.deepEqual(s.amigos, [], 'los amigos solo los ve su dueña'); assert.ok(s.fans.includes(BETO) && s.siguiendo.includes(BETO)); assert.deepEqual(s.sigo, []);
s = await socialDe(ANA, null); assert.equal(s.recientes, null);
s = await socialDe(NINO, ANA); assert.ok(s.nino && !s.fans.length && !s.siguiendo.length);
assert.equal(await socialDe(id(9), ANA), null);
// Un mutuo que se rompe: deja de ser amigo y sigue contando de un solo lado.
T.seguidores = T.seguidores.filter((f) => !(f.seguidor === BETO && f.seguido === ANA)); s = await socialDe(ANA, ANA);
assert.deepEqual(s.amigos, []); assert.deepEqual(s.fans, [CARO]); assert.ok(s.siguiendo.includes(BETO)); T.seguidores.push({ seguidor: BETO, seguido: ANA, creado: new Date(1e12 + 1).toISOString() });

// Recientes: solo si las dos cuentas avisan la misma partida.
const P = 'ABCD-00k3j2';
assert.ok(await anotarPartida({ id: ANA }, 'rebote', P)); assert.deepEqual((await socialDe(ANA, ANA)).recientes, [], 'avisar sola no inventa un rival');
assert.ok(await anotarPartida({ id: BETO }, 'rebote', P)); s = await socialDe(ANA, ANA);
assert.equal(s.recientes.length, 1); assert.equal(s.recientes[0].id, BETO); assert.equal(s.recientes[0].como, 'rival'); assert.equal(s.recientes[0].juego, 'rebote');
// Otra semilla, otro juego o una clave rara no cuentan.
await anotarPartida({ id: CARO }, 'rebote', 'ABCD-99k3j2'); await anotarPartida({ id: CARO }, 'frente', P);
assert.equal((await socialDe(ANA, ANA)).recientes.length, 1);
for (const mala of [undefined, '', 'abcd-1234', 'ABCD-1', "ABCD-1234'--", 'ABCD-' + 'a'.repeat(40)]) assert.ok(!partidaValida(mala) && !(await anotarPartida({ id: CARO }, 'rebote', mala)));
assert.ok(!(await anotarPartida({ id: ANA }, 'querencia', P)), 'un juego de una persona no anota');
// Un niño no se guarda ni sale.
assert.ok(!(await anotarPartida({ id: NINO }, 'rebote', P))); assert.ok(!T.partidas_juntos.some((f) => f.usuario_id === NINO));
// Avisar horas después la partida de otros no cuenta.
reloj += 3 * 36e5; await anotarPartida({ id: DANI }, 'galactica', 'WXYZ-aaaa11'); reloj += 3 * 36e5; await anotarPartida({ id: ANA }, 'galactica', 'WXYZ-aaaa11');
assert.equal((await socialDe(ANA, ANA)).recientes.length, 1, 'avisos a distinta hora no se juntan');
// En equipo son compañeros; la última partida con cada quien, una sola vez.
reloj += 1000; for (const x of [ANA, BETO, CARO]) await anotarPartida({ id: x }, 'banda', 'QRST-bbbb22');
s = await socialDe(ANA, ANA); assert.deepEqual(new Set(s.recientes.map((x) => x.id)), new Set([BETO, CARO])); assert.ok(s.recientes.every((x) => x.como === 'companero' && x.juego === 'banda'));
// Más cuentas que lugares en la sala: esa partida no cuenta.
reloj += 1000; for (const x of [ANA, DANI, EXTRA]) await anotarPartida({ id: x }, 'rebote', 'LMNP-cccc33');
assert.ok(!(await socialDe(ANA, ANA)).recientes.some((x) => [DANI, EXTRA].includes(x.id)));
// Lo de hace más de 90 días se borra; solo lo propio.
T.partidas_juntos.push({ partida: claveDe('banda', 'AAAA-viejo1'), usuario_id: ANA, juego: 'banda', creado: '2026-01-01T00:00:00Z' }, { partida: claveDe('banda', 'AAAA-viejo1'), usuario_id: BETO, juego: 'banda', creado: '2026-01-01T00:00:00Z' });
await anotarPartida({ id: ANA }, 'banda', 'AAAA-nuevo1'); assert.equal(T.partidas_juntos.filter((f) => f.creado.startsWith('2026-01-01')).length, 1);
// Sin la tabla todo lo demás sigue igual y nada falla.
sinTabla = true; assert.equal(await anotarPartida({ id: ANA }, 'banda', P), false); s = await socialDe(ANA, ANA); assert.equal(s.recientes, null); assert.deepEqual(s.amigos, [BETO]);
console.log('amigos ok · listas, partidas confirmadas por las dos cuentas, niños fuera y sin tabla');
