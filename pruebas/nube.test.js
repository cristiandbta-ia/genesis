// Guardados por cuenta: dos teléfonos simulados con la misma cuenta, un servidor de Génesis real (api/_lib/nube.js)
// y una base de datos falsa que entiende lo que usa el servidor. Revisa que la granja, Mis granjas, las repeticiones
// y los ajustes sigan a la cuenta, que un teléfono viejo no pise lo nuevo, que sin señal no se pierda nada,
// que dos cuentas en el mismo teléfono no se mezclen y que cada cuenta solo toque lo suyo.
import assert from 'node:assert/strict';
import * as R from '../multi/querencia/ranuras.js';
import * as L from '../multi/querencia/logica.js';

// ---------- Teléfonos ----------
class Almacen {
  constructor() { this.m = new Map(); }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
  key(i) { return [...this.m.keys()][i] ?? null; }
  get length() { return this.m.size; }
}
const oyentes = [];
globalThis.window = globalThis;
globalThis.addEventListener = (t, f) => { if (t === 'pagehide') oyentes.push(f); };
globalThis.location = { search: '', pathname: '/', hash: '', reload() {} };
const sesion = (id) => JSON.stringify({ access_token: `tok-${id}`, refresh_token: 'r', expires_at: Date.now() / 1000 + 36000, perfil: { id, nombre: id } });
const telefonos = {};
function telefono(nombre, cuentaId) {
  const st = new Almacen(); if (cuentaId) st.setItem('genesis.sesion', sesion(cuentaId));
  return (telefonos[nombre] = st);
}
const usar = (nombre) => { globalThis.localStorage = telefonos[nombre]; };
// Cada teléfono carga su propia copia del módulo (cada uno con su almacén).
async function nubeDe(nombre) { usar(nombre); return import(`../comun/nube.js?tel=${nombre}&n=${Math.random()}`); }

// ---------- Base de datos falsa (solo lo que usa el servidor) ----------
const filas = []; // { usuario_id, juego, ranura, datos, version, actualizado }
const U1 = '11111111-1111-1111-1111-111111111111', U2 = '22222222-2222-2222-2222-222222222222';
function filtrar(q) {
  return filas.filter((f) => [...q.entries()].every(([k, v]) => {
    if (!['usuario_id', 'juego', 'ranura', 'version'].includes(k)) return true;
    const [op, val] = [v.slice(0, v.indexOf('.')), v.slice(v.indexOf('.') + 1)];
    assert.equal(op, 'eq'); return String(f[k]) === decodeURIComponent(val);
  }));
}
const proyectar = (f, sel) => (sel ? Object.fromEntries(sel.split(',').map((c) => [c, f[c]])) : f);
let caido = false; let pedidos = 0;
const { nube } = await import('../api/_lib/nube.js');
process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
globalThis.fetch = async (url, op = {}) => {
  const resp = (estado, x) => ({ ok: estado < 400, status: estado, json: async () => x, text: async () => JSON.stringify(x) });
  if (url === '/api/progreso') {
    if (caido) throw new Error('sin señal');
    pedidos += 1;
    const tok = /^Bearer tok-(.+)$/.exec(op.headers.Authorization || '');
    const u = tok ? { id: tok[1] } : null; assert.ok(u, 'la nube solo se usa con cuenta');
    let estado = 0, json = null; const res = { status(s) { estado = s; return this; }, json(j) { json = j; return this; } };
    await nube({ body: JSON.parse(op.body) }, res, u);
    return resp(estado, json);
  }
  const u = new URL(url); assert.equal(u.pathname, '/rest/v1/guardados'); const q = u.searchParams; const m = op.method || 'GET';
  if (m === 'GET') {
    let r = filtrar(q); if (q.get('limit')) r = r.slice(0, Number(q.get('limit')));
    return resp(200, r.map((f) => proyectar(f, q.get('select'))));
  }
  if (m === 'PATCH') {
    const cambio = JSON.parse(op.body); const r = filtrar(q); r.forEach((f) => Object.assign(f, cambio));
    return resp(200, r.map((f) => proyectar(f, q.get('select'))));
  }
  if (m === 'POST') {
    const nueva = JSON.parse(op.body);
    if (filas.some((f) => f.usuario_id === nueva.usuario_id && f.juego === nueva.juego && f.ranura === nueva.ranura)) return resp(201, []);
    filas.push(nueva); return resp(201, [proyectar(nueva, q.get('select'))]);
  }
  if (m === 'DELETE') {
    const r = filtrar(q); for (const f of r) filas.splice(filas.indexOf(f), 1);
    return resp(200, r.map((f) => proyectar(f, q.get('select'))));
  }
  throw new Error(`método ${m}`);
};
const enServidor = (uid, ranura, juego = 'querencia') => filas.find((f) => f.usuario_id === uid && f.juego === juego && f.ranura === ranura);

// Una «partida» de Querencia de verdad, con o sin nombre.
const partida = (nivel, granja) => { const S = L.newGame(0); S.level = nivel; if (granja) S.granja = granja; return { S, dayT: 0.2, at: Date.now() }; };

// ---------- 1. Teléfono A: con cuenta, juega y guarda; lo jugado antes sin cuenta pasa a la cuenta ----------
telefono('A', U1);
telefonos.A.setItem('genesis.querencia', JSON.stringify(partida(7))); // granja de antes, cuando todo vivía en el teléfono
let nA = await nubeDe('A');
let qA = await nA.abrirNube('querencia', 'genesis.querencia');
assert.equal(qA.conCuenta, true);
assert.equal(qA.base, `genesis.querencia.u.${U1}`, 'cada cuenta guarda en su propio espacio del teléfono');
assert.ok(qA.invitado && qA.invitado.actual, 'ofrece pasar a la cuenta la granja jugada sin cuenta');
assert.equal(R.adoptar(qA.st, qA.base, qA.invitado, L.leerPartida), true); qA.marcarAdoptado();
assert.equal(L.leerPartida(qA.st.getItem(qA.base)).S.level, 7, 'la granja del teléfono es ahora la de la cuenta');
// Le pone nombre y juega: se guarda en su espacio y en Mis granjas.
let d = partida(8, { id: 'g1', nombre: 'La Querencia', creada: Date.now() });
qA.st.setItem(qA.base, JSON.stringify(d)); R.guardar(qA.st, qA.base, d);
const p0 = pedidos; await qA.empujar();
assert.equal(pedidos - p0, 1, 'la granja, Mis granjas y la granja con nombre suben en un solo pedido');
assert.equal(L.leerPartida(enServidor(U1, 'actual').datos).S.level, 8, 'la partida actual está en la cuenta');
assert.ok(enServidor(U1, 'granjas'), 'la lista de Mis granjas está en la cuenta');
assert.ok(enServidor(U1, 'granja.g1'), 'la granja con nombre está en la cuenta');
// Lo que es solo del teléfono no sube.
qA.st.setItem(`${qA.base}.respaldo`, 'x'); await qA.empujar();
assert.ok(!enServidor(U1, 'respaldo'), 'el respaldo se queda en el teléfono');
// La granja de invitado no se ofrece dos veces.
nA = await nubeDe('A'); qA = await nA.abrirNube('querencia', 'genesis.querencia');
assert.equal(qA.invitado, null, 'lo jugado sin cuenta pasa a una cuenta una sola vez');

// ---------- 2. Teléfono B: misma cuenta, otro dispositivo: carga lo último ----------
telefono('B', U1);
let nB = await nubeDe('B');
let qB = await nB.abrirNube('querencia', 'genesis.querencia');
assert.equal(qB.invitado, null, 'B no tenía nada sin cuenta');
assert.equal(L.leerPartida(qB.st.getItem(qB.base)).S.level, 8, 'en el otro teléfono se carga la granja de la cuenta');
assert.deepEqual(R.lista(qB.st, qB.base).map((g) => g.nombre), ['La Querencia'], 'y también Mis granjas');
assert.ok(R.cargar(qB.st, qB.base, 'g1'), 'la granja con nombre se puede abrir en el otro teléfono');

// ---------- 3. B juega más; A, que se quedó atrás, no puede pisar lo nuevo ----------
d = partida(9, { id: 'g1', nombre: 'La Querencia', creada: Date.now() });
qB.st.setItem(qB.base, JSON.stringify(d)); await qB.empujar();
assert.equal(L.leerPartida(enServidor(U1, 'actual').datos).S.level, 9);
usar('A'); qA.st.setItem(qA.base, JSON.stringify(partida(5))); // A sigue con su versión vieja abierta
let avisos = 0; globalThis.document = { getElementById: () => null, createElement: () => ({ style: {}, setAttribute() {}, addEventListener() {}, append() {} }), body: { append: () => { avisos += 1; } } };
await qA.empujar();
assert.equal(L.leerPartida(enServidor(U1, 'actual').datos).S.level, 9, 'el teléfono viejo no pisa la partida más nueva');
assert.equal(qA.pausada, true, 'el teléfono viejo deja de guardar en la cuenta');
assert.equal(avisos, 1, 'y avisa que hay que cargar la versión más reciente');
nA = await nubeDe('A'); qA = await nA.abrirNube('querencia', 'genesis.querencia'); // «Cargar la más reciente» recarga la página
// (al recargar: la copia del teléfono cambió y el servidor también; gana la cuenta y la de aquí queda como copia)
assert.equal(L.leerPartida(qA.st.getItem(qA.base)).S.level, 9, 'al recargar, A tiene la granja más reciente');
assert.equal(L.leerPartida(qA.st.getItem(`${qA.base}.anterior`)).S.level, 5, 'lo que se reemplazó queda como copia en el teléfono');

// ---------- 4. Sin señal: se guarda en el teléfono y sube después ----------
usar('A'); caido = true;
qA.st.setItem(qA.base, JSON.stringify(partida(10))); await qA.empujar();
assert.equal(L.leerPartida(enServidor(U1, 'actual').datos).S.level, 9, 'sin señal no sube');
nA = await nubeDe('A'); qA = await nA.abrirNube('querencia', 'genesis.querencia');
assert.equal(qA.enLinea, false); assert.equal(L.leerPartida(qA.st.getItem(qA.base)).S.level, 10, 'sin señal se juega con la copia del teléfono');
caido = false; await qA.empujar();
assert.equal(L.leerPartida(enServidor(U1, 'actual').datos).S.level, 10, 'cuando vuelve la señal, sube lo jugado');
// Al salir de la página (urgente) también sube.
qA.st.setItem(qA.base, JSON.stringify(partida(11))); qA.empujar(true); await new Promise((r) => setTimeout(r, 20));
assert.equal(L.leerPartida(enServidor(U1, 'actual').datos).S.level, 11, 'al salir del juego se sube lo último');

// ---------- 5. Borrar una granja en un teléfono la borra en el otro ----------
usar('A'); R.borrar(qA.st, qA.base, 'g1'); await qA.empujar();
assert.ok(!enServidor(U1, 'granja.g1'), 'la granja borrada sale de la cuenta');
nB = await nubeDe('B'); qB = await nB.abrirNube('querencia', 'genesis.querencia');
assert.equal(qB.st.getItem(`${qB.base}.granja.g1`), null, 'y del otro teléfono');
assert.deepEqual(R.lista(qB.st, qB.base), []);

// ---------- 6. Otra cuenta en el mismo teléfono: no se mezclan ----------
telefonos.A.setItem('genesis.sesion', sesion(U2));
nA = await nubeDe('A'); const q2 = await nA.abrirNube('querencia', 'genesis.querencia');
assert.notEqual(q2.base, qA.base);
assert.equal(q2.st.getItem(q2.base), null, 'la otra cuenta empieza sin la granja de la primera');
assert.equal(q2.invitado, null, 'la granja sin cuenta ya pasó a la primera cuenta y no se repite');
q2.st.setItem(q2.base, JSON.stringify(partida(2))); await q2.empujar();
assert.equal(L.leerPartida(enServidor(U2, 'actual').datos).S.level, 2);
assert.equal(L.leerPartida(enServidor(U1, 'actual').datos).S.level, 11, 'la granja de la primera cuenta no cambió');
// Sin cuenta: todo como antes, solo en el teléfono.
telefonos.A.removeItem('genesis.sesion');
nA = await nubeDe('A'); const q0 = await nA.abrirNube('querencia', 'genesis.querencia');
assert.equal(q0.conCuenta, false); assert.equal(q0.base, 'genesis.querencia');
const antes = pedidos; q0.st.setItem('genesis.querencia', 'x'); await q0.empujar(); assert.equal(pedidos, antes, 'sin cuenta no se pide nada al servidor');
telefonos.A.setItem('genesis.sesion', sesion(U1));

// ---------- 7. Invitado que ya tenía granja con nombre y la cuenta ya tiene granja ----------
telefono('C', U1);
telefonos.C.setItem('genesis.querencia', JSON.stringify(partida(4)));
const dc = partida(6, { id: 'gc', nombre: 'Rancho C', creada: Date.now() }); const tc = new Almacen(); R.guardar(tc, 'genesis.querencia', dc);
telefonos.C.setItem('genesis.querencia.granjas', tc.getItem('genesis.querencia.granjas')); telefonos.C.setItem('genesis.querencia.granja.gc', tc.getItem('genesis.querencia.granja.gc'));
const nC = await nubeDe('C'); const qC = await nC.abrirNube('querencia', 'genesis.querencia');
assert.equal(qC.invitado.granjas.length, 1);
assert.equal(R.adoptar(qC.st, qC.base, qC.invitado, L.leerPartida), true); qC.marcarAdoptado();
assert.equal(L.leerPartida(qC.st.getItem(qC.base)).S.level, 11, 'la granja de la cuenta sigue siendo la principal');
assert.deepEqual(R.lista(qC.st, qC.base).map((g) => g.nombre).sort(), ['Granja de este teléfono', 'Rancho C'], 'lo del teléfono entra a Mis granjas sin quitar nada');
await qC.empujar();
assert.ok(enServidor(U1, 'granja.gc'), 'y sube a la cuenta');

// ---------- 7b. Dos granjas en el mismo perfil: la de mayor nivel queda como principal en todos los dispositivos ----------
{
  const U4 = '44444444-4444-4444-4444-444444444444';
  // La tableta subió primero su granja (nivel 6, con nombre).
  telefono('T', U4);
  const nT = await nubeDe('T'); const qT = await nT.abrirNube('querencia', 'genesis.querencia');
  const querida = partida(6, { id: 'gq', nombre: 'La Querida', creada: Date.now() });
  qT.st.setItem(qT.base, JSON.stringify(querida)); R.guardar(qT.st, qT.base, querida); await qT.empujar();
  // El celular tenía su granja sin cuenta (nivel 9, sin nombre) y entra con la misma cuenta.
  telefono('P', U4); telefonos.P.setItem('genesis.querencia', JSON.stringify(partida(9)));
  const nP = await nubeDe('P'); const qP = await nP.abrirNube('querencia', 'genesis.querencia');
  assert.equal(L.leerPartida(qP.st.getItem(qP.base)).S.level, 6, 'antes de juntar, el celular ve la granja de la cuenta');
  assert.equal(R.adoptar(qP.st, qP.base, qP.invitado, L.leerPartida), true); qP.marcarAdoptado();
  assert.equal(L.leerPartida(qP.st.getItem(qP.base)).S.level, 9, 'la granja de mayor nivel queda como la principal');
  assert.deepEqual(R.lista(qP.st, qP.base).map((g) => g.nombre).sort(), ['Granja de este teléfono', 'La Querida'], 'y la otra sigue en Mis granjas');
  await qP.empujar();
  const nT2 = await nubeDe('T'); const qT2 = await nT2.abrirNube('querencia', 'genesis.querencia');
  assert.equal(L.leerPartida(qT2.st.getItem(qT2.base)).S.level, 9, 'la tableta abre la granja del celular');
  assert.ok(R.cargar(qT2.st, qT2.base, 'gq'), 'y La Querida se puede abrir desde Mis granjas');
  // Una copia que se apartó en un dispositivo (porque otro guardó después) vuelve a la cuenta si va más adelante.
  usar('T'); qT2.st.setItem(`${qT2.base}.anterior`, JSON.stringify(partida(12)));
  const nT3 = await nubeDe('T'); const qT3 = await nT3.abrirNube('querencia', 'genesis.querencia');
  assert.equal(qT3.invitado.anteriores.length, 1);
  assert.equal(R.adoptar(qT3.st, qT3.base, qT3.invitado, L.leerPartida), true); qT3.marcarAdoptado();
  assert.equal(L.leerPartida(qT3.st.getItem(qT3.base)).S.level, 12, 'la copia apartada de mayor nivel vuelve como principal');
  assert.equal(qT3.st.getItem(`${qT3.base}.anterior`), null, 'y deja de estar apartada');
  assert.equal(R.lista(qT3.st, qT3.base).length, 3, 'ninguna granja se pierde');
  // Una copia apartada con menos nivel entra a Mis granjas sin quitar la principal.
  usar('T'); qT3.st.setItem(`${qT3.base}.anterior`, JSON.stringify(partida(3)));
  const nT4 = await nubeDe('T'); const qT4 = await nT4.abrirNube('querencia', 'genesis.querencia');
  R.adoptar(qT4.st, qT4.base, qT4.invitado, L.leerPartida); qT4.marcarAdoptado();
  assert.equal(L.leerPartida(qT4.st.getItem(qT4.base)).S.level, 12);
  assert.equal(R.lista(qT4.st, qT4.base).length, 4);
  // La misma granja (mismo nombre) con más avance reemplaza su copia más vieja, sin duplicarse.
  const masAdelante = partida(7, { id: 'gq', nombre: 'La Querida', creada: Date.now() });
  const q5 = R.adoptar(qT4.st, qT4.base, { granjas: [JSON.stringify(masAdelante)] }, L.leerPartida);
  assert.equal(q5, true); assert.equal(L.leerPartida(R.cargar(qT4.st, qT4.base, 'gq')).S.level, 7); assert.equal(R.lista(qT4.st, qT4.base).length, 4);
}

// ---------- 7c. El caso que separó las granjas: el celular abrió sin señal, juntó su granja y luego recargó ----------
{
  const U5 = '55555555-5555-5555-5555-555555555555';
  telefono('T5', U5);
  const nT = await nubeDe('T5'); const qT = await nT.abrirNube('querencia', 'genesis.querencia');
  const querida = partida(6, { id: 'gq5', nombre: 'La Querida', creada: Date.now() });
  qT.st.setItem(qT.base, JSON.stringify(querida)); R.guardar(qT.st, qT.base, querida); await qT.empujar();
  telefono('P5', U5); telefonos.P5.setItem('genesis.querencia', JSON.stringify(partida(9)));
  caido = true; const nP = await nubeDe('P5'); const qP = await nP.abrirNube('querencia', 'genesis.querencia'); caido = false;
  R.adoptar(qP.st, qP.base, qP.invitado, L.leerPartida); qP.marcarAdoptado(); // sin señal: su granja queda como principal aquí
  await qP.empujar(); assert.equal(qP.pausada, true, 'la cuenta ya tenía otra granja: pide cargar la más reciente');
  // «Cargar la más reciente» (lo que hace el botón del aviso) y la página se vuelve a abrir.
  usar('P5'); assert.equal(await qP.recargar(), true);
  assert.equal(L.leerPartida(qP.st.getItem(qP.base)).S.level, 6, 'al cargar la más reciente se ve la de la cuenta');
  const nP2 = await nubeDe('P5'); const qP2 = await nP2.abrirNube('querencia', 'genesis.querencia');
  assert.ok(qP2.invitado && qP2.invitado.anteriores.length >= 1, 'la granja del celular quedó apartada, no perdida');
  R.adoptar(qP2.st, qP2.base, qP2.invitado, L.leerPartida); qP2.marcarAdoptado(); await qP2.empujar();
  assert.equal(L.leerPartida(enServidor(U5, 'actual').datos).S.level, 9, 'al volver a abrir, la de mayor nivel queda como principal en la cuenta');
  assert.ok(enServidor(U5, 'granja.gq5'), 'y La Querida sigue en Mis granjas');
}
// ---------- 7d. Teléfonos con la marca vieja: su granja sin cuenta vuelve solo si va más adelante ----------
{
  const U6 = '66666666-6666-6666-6666-666666666666';
  telefono('V', U6); telefonos.V.setItem('genesis.querencia', JSON.stringify(partida(4))); telefonos.V.setItem('genesis.querencia.adoptada', U6);
  const nV = await nubeDe('V'); const qV = await nV.abrirNube('querencia', 'genesis.querencia');
  assert.equal(qV.invitado.soloSiMayor, true);
  qV.st.setItem(qV.base, JSON.stringify(partida(5, { id: 'gv', nombre: 'Mía', creada: Date.now() })));
  R.adoptar(qV.st, qV.base, qV.invitado, L.leerPartida); qV.marcarAdoptado();
  assert.equal(L.leerPartida(qV.st.getItem(qV.base)).S.level, 5, 'si ya está en la cuenta (va más atrás), no se duplica');
  assert.equal(R.lista(qV.st, qV.base).length, 0);
  assert.equal(telefonos.V.getItem('genesis.querencia.adoptada'), `${U6}|2`, 'y no se vuelve a revisar');
  telefonos.V.setItem('genesis.querencia.adoptada', U6); telefonos.V.setItem('genesis.querencia', JSON.stringify(partida(8)));
  const nV2 = await nubeDe('V'); const qV2 = await nV2.abrirNube('querencia', 'genesis.querencia');
  R.adoptar(qV2.st, qV2.base, qV2.invitado, L.leerPartida); qV2.marcarAdoptado();
  assert.equal(L.leerPartida(qV2.st.getItem(qV2.base)).S.level, 8, 'si va más adelante, queda como principal');
}

// ---------- 8. Repeticiones, nombre y ajustes en el salón ----------
const de = (u, k) => `${k}.u.${u}`; // cada cuenta, en su propio espacio del teléfono
const repe = (s, fecha) => ({ j: 'carrera', v: 2, s, e: [1, 2], puntos: s * 10, pasos: 5, fecha });
telefonos.A.setItem(de(U1, 'genesis.repes'), JSON.stringify([repe(1, '2026-12-20')]));
telefonos.A.setItem(de(U1, 'genesis.nombre'), 'Cris');
telefonos.A.setItem(de(U1, 'genesis.lectura'), JSON.stringify({ tamano: 120, tema: 'oscuro' }));
nA = await nubeDe('A'); await nA.sincronizarCuenta();
assert.ok(enServidor(U1, 'genesis.repes', 'genesis'), 'las repeticiones suben a la cuenta');
telefonos.B.setItem(de(U1, 'genesis.repes'), JSON.stringify([repe(2, '2026-12-21')]));
nB = await nubeDe('B'); const rB = await nB.sincronizarCuenta();
assert.equal(rB.cambio, true);
assert.deepEqual(JSON.parse(telefonos.B.getItem(de(U1, 'genesis.repes'))).map((r) => r.s), [2, 1], 'las repeticiones de los dos teléfonos se juntan, la más reciente primero');
assert.equal(telefonos.B.getItem(de(U1, 'genesis.nombre')), 'Cris', 'el nombre llega al otro teléfono');
assert.equal(JSON.parse(telefonos.B.getItem(de(U1, 'genesis.lectura'))).tamano, 120, 'y los ajustes del lector');
nA = await nubeDe('A'); await nA.sincronizarCuenta();
assert.deepEqual(JSON.parse(telefonos.A.getItem(de(U1, 'genesis.repes'))).map((r) => r.s), [2, 1], 'y vuelven al primero');
// Al salir de la página sube lo que cambió.
usar('A'); telefonos.A.setItem(de(U1, 'genesis.nombre'), 'Nuevo'); oyentes.at(-1)(); await new Promise((r) => setTimeout(r, 20));
assert.equal(enServidor(U1, 'genesis.nombre', 'genesis').datos, 'Nuevo');
// Otra cuenta en el teléfono B: no se lleva lo de la primera.
telefonos.B.setItem('genesis.sesion', sesion(U2));
nB = await nubeDe('B'); await nB.sincronizarCuenta();
assert.equal(telefonos.B.getItem(de(U2, 'genesis.repes')), null, 'la otra cuenta no ve las repeticiones de la primera');
assert.ok(telefonos.B.getItem(de(U1, 'genesis.repes')), 'y las de la primera siguen esperándola');
assert.ok(!enServidor(U2, 'genesis.repes', 'genesis'), 'ni se suben a su cuenta');
assert.equal(R.MAX, 5);

// ---------- 9. El servidor: cada cuenta solo lo suyo, límites ----------
const llamar = async (uid, cuerpo) => { let estado = 0, json = null; const res = { status(s) { estado = s; return this; }, json(j) { json = j; return this; } }; await nube({ body: cuerpo }, res, { id: uid }); return { estado, ...json }; };
const deU2 = await llamar(U2, { accion: 'nube-leer', juego: 'querencia' });
assert.ok(deU2.filas.every((f) => !String(f.datos).includes('Rancho C')), 'una cuenta no lee lo de otra');
assert.equal((await llamar(U2, { accion: 'nube-escribir', juego: 'querencia', ranura: 'granja.gc', datos: 'x', base: enServidor(U1, 'granja.gc').version })).conflicto, true, 'ni puede escribir encima de lo de otra');
assert.ok(enServidor(U1, 'granja.gc').datos.includes('Rancho C'));
assert.equal((await llamar(U1, { accion: 'nube-leer', juego: 'ajeno' })).estado, 400, 'solo juegos conocidos');
assert.equal((await llamar(U1, { accion: 'nube-escribir', juego: 'querencia', ranura: '../x', datos: 'x' })).estado, 400, 'nombres de guardado limpios');
assert.equal((await llamar(U1, { accion: 'nube-escribir', juego: 'querencia', ranura: 'grande', datos: 'x'.repeat(262145) })).estado, 413, 'hasta 256 KB por guardado');
for (let i = 0; i < 30; i += 1) await llamar(U2, { accion: 'nube-escribir', juego: 'genesis', ranura: `r${i}`, datos: 'x' });
assert.ok(filas.filter((f) => f.usuario_id === U2 && f.juego === 'genesis').length <= 24, 'máximo 24 guardados por juego');

// ---------- 10. 100 pasos al azar con dos teléfonos de la misma cuenta ----------
// Cada teléfono juega, sale, se queda sin señal o vuelve a abrir. Nunca debe pasar que la cuenta retroceda
// (una partida más vieja encima de una más nueva) ni que un teléfono abierto tenga algo distinto a la cuenta sin saberlo.
{
  const U3 = '33333333-3333-3333-3333-333333333333';
  let semilla = 7; const azar = (n) => { semilla = (semilla * 1103515245 + 12345) % 2147483648; return semilla % n; };
  const tel = { X: telefono('X', U3), Y: telefono('Y', U3) };
  const abiertos = {}; let reloj = 0; let mayor = 0;
  const abrir = async (t) => { const n = await nubeDe(t); abiertos[t] = await n.abrirNube('querencia', 'genesis.querencia'); };
  await abrir('X'); await abrir('Y');
  for (let paso = 0; paso < 100; paso += 1) {
    const t = azar(2) ? 'X' : 'Y'; usar(t); const q = abiertos[t]; const acc = azar(10);
    if (acc < 5) { if (!q.pausada) { reloj += 1; q.st.setItem(q.base, JSON.stringify({ n: reloj })); } } // juega
    else if (acc < 7) { caido = azar(3) === 0; await q.empujar(); caido = false; }                     // sube (a veces sin señal)
    else if (acc < 8) { q.empujar(true); await new Promise((r) => setTimeout(r, 5)); }                     // sale del juego
    else { await abrir(t); }                                                                               // vuelve a abrir
    const f = enServidor(U3, 'actual');
    if (f) { const n = JSON.parse(f.datos).n; assert.ok(n >= mayor || f.version > 0, 'paso ' + paso); assert.ok(f.version >= 1); mayor = Math.max(mayor, f.version); assert.equal(f.version, mayor, `la cuenta nunca retrocede (paso ${paso})`); }
  }
  caido = false;
  for (const t of ['X', 'Y']) { usar(t); if (!abiertos[t].pausada) await abiertos[t].empujar(); }
  await abrir('X'); await abrir('Y');
  const fin = enServidor(U3, 'actual').datos;
  usar('X'); assert.equal(abiertos.X.st.getItem(abiertos.X.base), fin, 'al final los dos teléfonos tienen lo mismo que la cuenta');
  usar('Y'); assert.equal(abiertos.Y.st.getItem(abiertos.Y.base), fin);
}

console.log('nube: ok · dos teléfonos, sin señal, conflictos, dos cuentas, invitado, repeticiones y 100 pasos al azar');
