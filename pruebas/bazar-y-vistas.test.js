// Bazar solo en plata, comisión de 5 % en libros y vistas de las partidas doradas. Funciones del servidor de verdad con una base falsa.
import assert from 'node:assert/strict';
process.env.RETO_SECRETO = 'x'.repeat(40); process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k'; process.env.SUPABASE_ANON_KEY = 'a';
const id = (n) => `${String(n).repeat(8)}-1111-4111-8111-111111111111`; const [ANA, BETO, CARO, NINO] = [1, 2, 3, 4].map(id);
const { hoy } = await import('../api/_lib/firma.js');
let T; let rpc; const copia = (x) => JSON.parse(JSON.stringify(x));
const cumple = (f, k, v) => { const [, op, x] = /^(\w+)\.(.*)$/.exec(v) || []; const y = f[k] ?? null; return op === 'eq' ? String(y) === x : op === 'neq' ? String(y) !== x : op === 'not' ? y !== null : op === 'is' ? String(y) === x : op === 'lt' ? y < x : op === 'like' ? String(y).startsWith(x.replace('*', '')) : op === 'gte' ? y >= x : op === 'in' ? x.slice(1, -1).split(',').includes(String(y)) : true; };
const buscar = (t, q) => (T[t] || (T[t] = [])).filter((f) => [...q.entries()].every(([k, v]) => ['select', 'order', 'limit', 'offset', 'on_conflict'].includes(k) || cumple(f, k, v)));
globalThis.fetch = async (url, op = {}) => {
  const u = new URL(url), m = op.method || 'GET', q = u.searchParams, t = u.pathname.replace('/rest/v1/', ''), cuerpo = op.body ? JSON.parse(op.body) : null; let x = null; let estado = 200;
  if (u.pathname === '/auth/v1/user') { const k = /^Bearer tok-(.+)$/.exec(op.headers.Authorization || ''); x = { id: k[1] }; }
  else if (t.startsWith('rpc/')) { rpc.push([t.slice(4), cuerpo]); x = { precio: 20, moneda: 'comun', objeto: 'capa' }; }
  else if (m === 'GET') { x = copia(buscar(t, q)); const de = Number(q.get('offset') || 0); x = x.slice(de, de + Math.min(1000, Number(q.get('limit') || 1000))); } // como la real: 1000 por consulta
  else if (m === 'PATCH') { const l = buscar(t, q); l.forEach((f) => Object.assign(f, cuerpo)); x = copia(l); }
  else { const repetida = t === 'vistas' && T.vistas.some((v) => v.partida_id === cuerpo.partida_id && v.visitante === cuerpo.visitante); if (repetida) estado = 409; else { const n = { id: (T[t] || (T[t] = [])).length + 1, creado: '2026-12-30T10:00:00Z', ...cuerpo }; T[t].push(n); x = [copia(n)]; } }
  return { ok: estado < 300, status: estado, text: async () => (x === null ? '' : JSON.stringify(x)) };
};
const { default: biblioteca } = await import('../api/biblioteca.js'), { default: creadores } = await import('../api/creadores.js'), { default: vista } = await import('../api/vista.js'), { default: tabla } = await import('../api/tabla.js'), { default: progreso } = await import('../api/progreso.js');
const { estadoVacio, VISTAS, LIBROS } = await import('../comun/progreso.js');
const llamar = async (fn, quien, body, query = {}) => { const r = { code: 0, status(c) { this.code = c; return this; }, json(b) { this.body = copia(b); return this; }, setHeader() {} }; await fn({ method: body ? 'POST' : 'GET', headers: quien ? { authorization: `Bearer tok-${quien}` } : {}, query, body }, r); return r; };
const reto = (n, usuario_id, juego, puntos, valido = true) => ({ id: n, usuario_id, nombre_visible: 'X', juego, puntos, fecha: hoy(), creado: hoy(), version: 1, valido });
const empieza = () => { rpc = []; T = {
  perfiles: [ANA, BETO, CARO].map((i) => ({ id: i, tipo: 'adulto', nombre_visible: i[0] })).concat({ id: NINO, tipo: 'nino' }), titulos: [{ usuario_id: ANA, titulo: 'fundador' }],
  monedas: [ANA, BETO, CARO].map((i) => ({ usuario_id: i, saldo: 100, banco: 0, doradas_extra: 5, semana_recarga: hoy() })), progreso: [ANA, BETO, CARO].map((i) => ({ usuario_id: i, xp: 1e6, estado: { ...estadoVacio(), xp: 1e6 }, actualizado: '2026-12-01T10:00:00Z' })),
  objetos: [{ id: 'capa', juego: 'salto', nombre: 'Capa', rareza: 'comun' }], inventario: [{ id: 5, objeto: 'capa', dueno: ANA }, { id: 6, objeto: 'capa', dueno: BETO }, { id: 8, objeto: 'capa', dueno: BETO }], bolsa_interna: [{ moneda: 'comun', cantidad: 3 }, { moneda: 'otra', cantidad: 9 }],
  baz_ventas: [{ id: 1, inventario: 6, vendedor: BETO, moneda: 'comun', precio: 20, activa: true }, { id: 2, inventario: 8, vendedor: BETO, moneda: 'dorada', precio: 2, activa: true }], baz_monedas: [{ id: 7, vendedor: BETO, moneda: 'diamante', cantidad: 50, cobra: 'comun', precio: 9, activa: true }], baz_operaciones: [], arte_obras: [], exportes_juego: [],
  libros: [{ id: 3, publicado: true, titulo: 'Luna', precio: 2, autor_id: BETO, archivo: 'l.epub', lectores: 0 }], creadores: [{ usuario_id: BETO, regalias: 1, fama: 0, diamantes: 0 }], compras_libros: [], temporadas: [{ id: 1, nombre: 'T1', inicio: '2026-01-01', cerrada: false }],
  retos: [reto(11, ANA, 'salto', 50), reto(12, ANA, 'torre', 9), reto(13, BETO, 'salto', 90), reto(14, ANA, 'salto', 999, false)], marcas: [{ ...reto(11, ANA, 'salto', 70) }], vistas: [],
}; };

// ---------- Bazar: solo plata, en la pantalla y en el servidor (también para un fundador)
empieza();
for (const quien of [ANA, BETO]) {
  const { body: b } = await llamar(biblioteca, quien, null, { bazar: '1' });
  assert.deepEqual(b.monedas, ['comun']); assert.deepEqual(b.ventas.map((v) => v.id), [1], 'solo se ven ventas en plata'); assert.deepEqual(Object.keys(b.saldos), ['comun']);
  assert.equal(b.ofertas.length, quien === BETO ? 1 : 0, 'una oferta de antes solo la ve su dueño'); assert.equal(b.comision, 0.02);
  assert.deepEqual(b.bolsaInterna, quien === ANA ? { comun: 3 } : null);
  if (quien === BETO) assert.equal(b.bolsaDeObjetos.find((x) => x.id === 8).venta, 2, 'tu venta en otra moneda se puede quitar');
  for (const moneda of ['dorada', 'diamante', 'otra', '']) { const r = await llamar(biblioteca, quien, { accion: 'bazar-vender', objeto: 5, moneda, precio: 3 }); assert.equal(r.code, 400, moneda); assert.match(r.body.error, /solo .*plata/); }
}
for (const accion of ['bazar-monedas-vender', 'bazar-monedas-comprar']) assert.equal((await llamar(biblioteca, ANA, { accion, oferta: 7, moneda: 'diamante', cantidad: 1, cobra: 'comun', precio: 1 })).code, 400, accion);
assert.equal((await llamar(biblioteca, ANA, { accion: 'bazar-comprar', venta: 2 })).code, 400, 'no se compra en doradas'); assert.equal(rpc.length, 0, 'la base no se tocó');
let r = await llamar(biblioteca, ANA, { accion: 'bazar-vender', objeto: 5, precio: 12.5 }); assert.equal(r.code, 200); assert.deepEqual([T.baz_ventas[2].moneda, T.baz_ventas[2].precio], ['comun', 12.5]);
r = await llamar(biblioteca, ANA, { accion: 'bazar-comprar', venta: 1 }); assert.equal(r.code, 200); assert.equal(rpc[0][0], 'baz_comprar'); assert.deepEqual(r.body.saldos, { comun: 100 });
assert.equal((await llamar(biblioteca, BETO, { accion: 'bazar-monedas-quitar', oferta: 7 })).code, 200); assert.equal((await llamar(biblioteca, BETO, { accion: 'bazar-quitar', venta: 2 })).code, 200); assert.equal(T.baz_ventas[1].activa, false);
// La página de un producto: su venta, si es tuyo y su historial. Sin cuenta también se ve; una cuenta de niño no.
empieza(); T.baz_operaciones = [{ inventario: 6, vendedor: ANA, comprador: CARO, moneda: 'comun', precio: 5, regalia: 0, venta: null, creado: '2026-12-20T10:00:00Z' }, { inventario: 6, vendedor: CARO, comprador: BETO, moneda: 'comun', precio: 9, regalia: 0.45, venta: 1, creado: '2026-12-21T10:00:00Z' }];
{ const pieza = async (quien, id) => (await llamar(biblioteca, quien, null, { bazar: 'pieza', id: String(id) })).body;
  const deAna = await pieza(ANA, 6); assert.deepEqual([deAna.cuenta, deAna.mia, deAna.venta, deAna.pieza.objeto.nombre, deAna.historial.map((h) => h.tipo)], [true, false, { id: 1, precio: 20, moneda: 'comun' }, 'Capa', ['primera', 'reventa']]);
  assert.equal((await pieza(BETO, 6)).mia, true); assert.equal((await pieza(BETO, 8)).venta, null, 'una venta en otra moneda no se ofrece'); const sin = await pieza(null, 6); assert.deepEqual([sin.cuenta, sin.mia], [false, false]);
  const n = await pieza(NINO, 6); assert.deepEqual([n.nino, n.pieza], [true, undefined]); }
assert.equal((await llamar(biblioteca, NINO, { accion: 'bazar-vender', objeto: 5, precio: 1 })).code, 403);
// Arte y audio: la misma regla.
const obra = { accion: 'arte-subir', tipo: 'imagen', nombre: 'Dragón', copias: 5, precio: 4, bytes: 1000, mime: 'image/jpeg' };
for (const moneda of ['dorada', 'diamante', 'otra']) { r = await llamar(creadores, ANA, { ...obra, moneda }); assert.equal(r.code, 400); assert.match(r.body.error, /solo .*plata/); } assert.equal(T.arte_obras.length, 0);
T.arte_obras = [{ id: 1, tipo: 'imagen', nombre: 'A', autor: BETO, copias: 5, vendidas: 0, moneda: 'dorada', precio: 1, estado: 'aprobada' }, { id: 2, tipo: 'imagen', nombre: 'B', autor: BETO, copias: 5, vendidas: 0, moneda: 'comun', precio: 5, estado: 'aprobada' }];
assert.deepEqual((await llamar(creadores, ANA, null, { arte: '1' })).body.obras.map((o) => o.id), [2]); assert.equal((await llamar(creadores, ANA, { accion: 'arte-comprar', id: 1 })).code, 400); assert.equal((await llamar(creadores, ANA, { accion: 'arte-comprar', id: 2 })).code, 200);
console.log('bazar ok · solo plata, también en el servidor, y lo de antes se puede quitar');

// ---------- Repisa: lo que compraste en el Bazar se puede poner; al venderlo sale solo y los demás solo ven una miniatura
{ const JPG = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9Pjv/2wBDAQoLCw4NDhwQEBw7KCIoOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv/wAARCABAADADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDy2OKrMcVOjiq1HFX0s5hh6g2OKrMcVOjiq1HFXJOZ9Bh6g2OKrMcVOjiq1HFXJOZ9Bh6hzUcVWo4qWOKrUcVdM5n5fh6g2OKrUcVOjiqzHFXJOZ9Bh6g2OKrUcVOjiqzHFXLOZ9Bh6hzccVWY4qdHFVqOKumcz8uw9QbHFVmOKnRxVajirknM+gw9QbHFVqOKljiq1HFXJOZ9Dh6hzUcVWo4qdHFVmOKumcz8uw9QbHFVqOKnRxVZjirknM+gw9QSOKrMcVOjiqzHFXJOZ9Bh6h//2Q==', 'base64'); const antes = globalThis.fetch; let bajadas = 0;
  globalThis.fetch = async (url, op) => {
    if (!String(url).includes('/storage/v1/')) return antes(url, op);
    if (op && op.method === 'POST') return { ok: true, status: 200, json: async () => ({ signedURL: '/object/sign/obras/a.jpg?token=t' }), text: async () => '{"signedURL":"/object/sign/obras/a.jpg?token=t"}' };
    bajadas += 1; return { ok: true, status: 200, arrayBuffer: async () => JPG };
  };
  empieza(); T.arte_obras = [{ id: 3, objeto: 'arte-3', tipo: 'imagen', nombre: 'Gato', autor: BETO, copias: 1, archivo: 'a.jpg', estado: 'aprobada' }, { id: 4, objeto: 'arte-4', tipo: 'audio', nombre: 'Lluvia', autor: BETO, copias: 9, archivo: 'b.mp3', estado: 'aprobada' }, { id: 6, objeto: 'arte-6', tipo: 'imagen', nombre: 'Mar', autor: BETO, copias: 2, archivo: 'd.jpg', estado: 'retirada' }, { id: 5, objeto: null, tipo: 'imagen', nombre: 'Z', autor: BETO, copias: 1, archivo: 'c.jpg', estado: 'revision' }];
  T.inventario = [{ id: 20, objeto: 'arte-3', dueno: ANA, ejemplar: 1 }, { id: 21, objeto: 'arte-4', dueno: ANA, ejemplar: 2 }, { id: 24, objeto: 'arte-6', dueno: ANA, ejemplar: 1 }, { id: 22, objeto: 'arte-4', dueno: CARO, ejemplar: 3 }, { id: 23, objeto: 'arte-6', dueno: NINO, ejemplar: 4 }];
  const { coleccionDe } = await import('../api/_lib/coleccion.js'); const mio = await coleccionDe(ANA);
  assert.deepEqual(mio.map((x) => [x.id, x.nombre, x.dibujo]), [['inv-20', 'Gato', { tipo: 'arte', obra: 3 }], ['inv-24', 'Mar', { tipo: 'arte', obra: 6 }]], 'solo imágenes: los audios no van en la repisa'); assert.deepEqual(await coleccionDe(NINO), [], 'una cuenta de niño no muestra obras');
  assert.ok(!/a\.jpg|sign/.test(JSON.stringify(mio)), 'la ruta del archivo no sale');
  let v = (await llamar(progreso, ANA, { accion: 'vitrina', parte: 'repisa', decoracion: ['inv-20', 'inv-21', 'inv-22', 'inv-24'] })).body.vitrina.decoracion;
  assert.deepEqual(v.map((x) => x && x.id), ['inv-20', null, null, 'inv-24', null, null], 'solo lo que es tuyo'); assert.deepEqual(v[0].dibujo, { tipo: 'arte', obra: 3 });
  T.inventario[0].dueno = CARO; const { vitrinaDe } = await import('../comun/vitrina.js'), { conColeccion } = await import('../api/_lib/querencia.js');
  v = vitrinaDe(conColeccion(T.progreso[0].estado, await coleccionDe(ANA))).decoracion; assert.deepEqual(v.map((x) => x && x.id), [null, null, null, 'inv-24', null, null], 'lo vendido sale solo');
  const mini = async (n) => { const r2 = { code: 0, h: {}, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, send(b) { this.body = b; return this; }, setHeader(k, x) { this.h[k] = x; } }; await creadores({ method: 'GET', headers: {}, query: { arte: 'mini', id: String(n) } }, r2); return r2; };
  const m = await mini(3); assert.equal(m.code, 200); assert.equal(m.h['Content-Type'], 'image/png'); assert.deepEqual([m.body.readUInt32BE(16), m.body.readUInt32BE(20)], [128, 128]); assert.ok(!m.body.includes(JPG.subarray(200, 240)), 'el original no viaja');
  const hasta = bajadas; for (const n of [4, 5, 99]) assert.equal((await mini(n)).code, 404); assert.equal(bajadas, hasta, 'lo que no se puede ver ni se abre');
  const { miniatura } = await import('../api/_lib/miniatura.js'); assert.equal(miniatura(JPG.subarray(0, 300)), null); assert.equal(miniatura(Buffer.from('no es una imagen')), null);
  const { inflateSync } = await import('node:zlib'); const png = miniatura(JPG); const fila = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33))); const punto = (x, y) => [...fila.subarray(y * 385 + 1 + x * 3, y * 385 + 4 + x * 3)];
  for (const [x, y, rgb] of [[10, 10, [18, 33, 120]], [110, 60, [205, 91, 120]], [64, 120, [120, 158, 120]]]) punto(x, y).forEach((c, k) => assert.ok(Math.abs(c - rgb[k]) < 14, `color en ${x},${y}: ${punto(x, y)}`));
  const { dibujoObjeto } = await import('../comun/dibujo-objeto.js'); assert.match(dibujoObjeto({ tipo: 'arte', obra: 3 }, 48), /arte=mini&id=3"/);
  globalThis.fetch = antes; console.log('repisa ok · obras compradas, solo miniatura'); }

// ---------- Libros: el autor recibe el 95 % y Génesis el 5 %
empieza(); r = await llamar(biblioteca, ANA, { accion: 'comprar', id: 3 }); assert.ok(r.body.comprado); assert.equal(LIBROS.regalia, 0.95);
assert.equal(T.creadores[0].regalias, 2.9, '1 que tenía + 95 % de 2'); assert.deepEqual(rpc.find(([f]) => f === 'bolsa_sumar')[1], { p_moneda: 'comun', p_cantidad: 0.1, p_motivo: 'comision libro' });
assert.equal(T.monedas[0].saldo, 98, 'quien compra paga lo mismo');
console.log('comisión ok · 95 % para el autor y 5 % para Génesis');

// ---------- Vistas: solo partidas doradas que valen, una por persona con cuenta, con el número en cada video
empieza(); const ver = async (quien, n, de = 'retos') => (await llamar(vista, quien, { de, id: n, visitante: 'v' })).body;
assert.equal((await ver(BETO, 11)).contada, true); assert.equal((await ver(BETO, 11)).motivo, 'repetida'); assert.equal((await ver(CARO, 11)).contada, true); assert.equal((await ver(CARO, 12)).contada, true);
assert.equal((await ver(ANA, 11)).motivo, 'propia'); assert.equal((await ver(null, 11)).motivo, 'sin-cuenta'); assert.equal((await ver(BETO, 11, 'marcas')).motivo, 'solo-doradas'); assert.equal((await ver(BETO, 14)).contada, false, 'una partida que no vale no cuenta'); assert.equal(T.vistas.length, 3);
r = (await llamar(vista, ANA)).body; assert.deepEqual(r.filas.map((f) => [f.id, f.vistas]), [[11, 2], [12, 1]]); assert.deepEqual([r.total, r.estaSemana, r.porPagar, r.plataPorPagar, r.monedas], [3, 3, 3, 3, 0]);
r = (await llamar(vista, BETO)).body; assert.deepEqual(r.filas.map((f) => [f.id, f.vistas]), [[13, 0]], 'tu partida sale aunque nadie la haya visto');
const de = async (q, quien) => Object.fromEntries((await llamar(tabla, quien, null, q)).body.filas.map((f) => [f.id || f.puntos, f.vistas]));
assert.deepEqual(await de({ tipo: 'competitivo', juego: 'salto' }), { 11: 2, 13: 0 }); assert.deepEqual(await de({ tipo: 'tv' }), { 11: 2, 12: 1, 13: 0 }); assert.deepEqual(await de({ tipo: 'hoy' }), { 11: 2, 12: 1 });
assert.ok(Object.values(await de({ tipo: 'libre', juego: 'salto' })).every((v) => v === undefined), 'Libre no lleva vistas'); assert.deepEqual(await de({ tipo: 'personal' }, ANA), { 11: undefined, 12: 1 }, 'en Personal, solo si tu récord es de moneda dorada');
// Más de mil vistas se cuentan completas.
T.vistas = Array.from({ length: 2500 }, (_, k) => ({ id: k + 1, de: 'retos', partida_id: k % 5 ? 11 : 12, duenio: ANA, visitante: `u:${k}`, semana: '2026-01-05', pagada: true })); assert.deepEqual(await de({ tipo: 'tv' }), { 11: 2000, 12: 500, 13: 0 }); assert.equal((await llamar(vista, ANA)).body.total, 2500);
// Si la consulta de vistas falla, la tabla sale igual y sin números.
const real = globalThis.fetch; globalThis.fetch = async (u, o) => (String(u).includes('/vistas?') ? { ok: false, status: 500, text: async () => '{}' } : real(u, o)); assert.deepEqual(await de({ tipo: 'tv' }), { 11: undefined, 12: undefined, 13: undefined }); globalThis.fetch = real;
// El lunes se paga cada vista una sola vez: 1 XP y 1 de plata si es de ahora; las de antes de la regla, solo XP.
const plataDe = () => T.monedas[0].saldo + T.monedas[0].banco; const VIEJA = '2026-12-28T10:00:00Z', NUEVA = '2026-12-30T10:00:00Z'; const pasada = '2026-01-05';
const vistasDe = (n, creado, mas = {}) => Array.from({ length: n }, () => ({ id: T.vistas.length + 1, de: 'retos', partida_id: 11, duenio: ANA, visitante: `u:${T.vistas.length}`, semana: pasada, pagada: false, creado, ...mas })).forEach((v) => { v.id = T.vistas.length + 1; T.vistas.push(v); });
const visita = (query = {}) => llamar(progreso, ANA, { accion: 'visita' }, query); assert.deepEqual([VISTAS.xp, VISTAS.monedas], [1, 1]);
empieza(); vistasDe(2, VIEJA); vistasDe(3, NUEVA); vistasDe(1, NUEVA, { semana: '2099-01-05' }); r = (await llamar(vista, ANA)).body; assert.deepEqual([r.porPagar, r.plataPorPagar, r.monedas], [6, 4, 0], 'lo que falta por pagar');
process.env.VERCEL_ENV = 'preview'; await visita(); assert.equal(plataDe(), 100, 'la vista previa no paga'); assert.ok(T.vistas.every((v) => !v.pagada), 'ni las da por pagadas');
process.env.VERCEL_ENV = 'production'; const todas = await Promise.all([visita(), visita(), visita()]); await visita(); assert.equal(plataDe(), 103, 'tres vistas nuevas, una vez cada una'); assert.equal(todas.flatMap((x) => x.body.detalle).filter(([t]) => /^5 vistas/.test(t)).length, 1);
r = (await llamar(vista, ANA)).body; assert.deepEqual([r.porPagar, r.plataPorPagar, r.monedas], [1, 1, 3], 'la de esta semana sigue pendiente');
// Muchas vistas, en varias vueltas; y si la plata no se puede guardar, quedan pendientes para la siguiente visita.
empieza(); vistasDe(1450, NUEVA); await visita(); assert.equal(plataDe(), 1550); assert.equal((await llamar(vista, ANA)).body.monedas, 1450);
empieza(); vistasDe(4, NUEVA); const base = globalThis.fetch; globalThis.fetch = async (u, o = {}) => (String(u).includes('/monedas?') && o.method === 'PATCH' ? { ok: true, status: 200, text: async () => '[]' } : base(u, o)); await visita(); globalThis.fetch = base;
assert.equal(plataDe(), 100); assert.ok(T.vistas.every((v) => !v.pagada)); await visita(); assert.equal(plataDe(), 104, 'se pagan en la siguiente');
console.log('vistas ok · por video, solo doradas, una por persona; el lunes 1 XP y 1 de plata por cada una, sin pagar dos veces');
