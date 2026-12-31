// Rendimiento de juegos y libros, y ventas (Perfil › Creadores): el servidor de verdad con una base falsa y, con jsdom, la pantalla.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
process.env.RETO_SECRETO = 'x'.repeat(40); process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k'; process.env.SUPABASE_ANON_KEY = 'a';
const id = (n) => `${String(n).repeat(8)}-1111-4111-8111-111111111111`; const [ANA, BETO, CARO] = [1, 2, 3].map(id);
const pedidos = []; const metodos = new Set();
const antes = '2026-12-25T20:58:42Z'; const despues = '2026-12-31T10:00:00Z';
const T = {
  titulos: [{ usuario_id: ANA, titulo: 'fundador' }], creadores: [{ usuario_id: ANA, nombre: 'Luna', tipos: ['libros'], regalias: 5.1, fama: 12, diamantes: 0 }], postulaciones: [], perfiles: [{ id: ANA, tipo: 'adulto', nombre_visible: 'ANA' }], temporadas: [],
  progreso: [{ usuario_id: CARO, xp: 0, e: { 1: 5 } }],
  libros: [{ id: 1, autor_id: ANA, titulo: 'Libro de Ana', precio: 3, lectores: 3, publicado: true }, { id: 2, autor_id: BETO, titulo: 'Libro de Beto', precio: 9, lectores: 1, publicado: true }],
  compras_libros: [{ usuario_id: CARO, libro_id: 1, precio: 2, creado: antes, terminado: antes }, { usuario_id: BETO, libro_id: 1, precio: 2, creado: '2026-12-30T01:42:26Z' }, { usuario_id: id(4), libro_id: 1, precio: 2, creado: despues }, { usuario_id: CARO, libro_id: 2, precio: 9, creado: despues }],
  arte_obras: [{ id: 12, autor: ANA, tipo: 'imagen', objeto: 'arte-12' }], exportes_juego: [{ id: 1, usuario_id: ANA, inventario: 40 }], objetos: [{ id: 'arte-12', nombre: 'Dragón' }, { id: 'calabaza', nombre: 'Calabaza' }],
  baz_operaciones: [
    { id: 1, objeto: 'calabaza', inventario: 40, venta: 4, vendedor: ANA, comprador: BETO, moneda: 'comun', precio: 5, comision: 0.1, regalia: 0, creado: despues },
    { id: 2, objeto: 'calabaza', inventario: 40, venta: 5, vendedor: BETO, comprador: CARO, moneda: 'comun', precio: 10, comision: 0.2, regalia: 0.5, creado: despues },
    { id: 3, objeto: 'arte-12', inventario: 41, venta: null, vendedor: ANA, comprador: BETO, moneda: 'comun', precio: 100, comision: 2, regalia: 0, creado: despues },
    { id: 4, objeto: 'arte-12', inventario: 41, venta: 6, vendedor: BETO, comprador: CARO, moneda: 'comun', precio: 200, comision: 4, regalia: 10, creado: despues },
    { id: 6, objeto: 'calabaza', inventario: 43, venta: 8, vendedor: ANA, comprador: CARO, moneda: 'comun', precio: 7, comision: 0.14, regalia: 0, creado: despues },
    { id: 5, objeto: 'calabaza', inventario: 42, venta: 7, vendedor: ANA, comprador: BETO, moneda: 'otra', precio: 999, comision: 0, regalia: 0, creado: despues }],
  inc_equipo: [{ proyecto: 7, usuario_id: ANA }, { proyecto: 8, usuario_id: ANA }, { proyecto: 7, usuario_id: BETO }], 
  inc_proyectos: [{ id: 7, titulo: 'Nave de Ana', resumen: 'Una nave', etapa: 'lanzamiento', creador_id: ANA, portada: null, generado: 12 }, { id: 8, titulo: 'Solo idea', resumen: 'Una idea', etapa: 'idea', creador_id: ANA, generado: 0 }],
  inc_accesos: [{ proyecto: 7, usuario_id: CARO, tipo: 'juego' }], inc_hype: [{ proyecto: 7, usuario_id: CARO }, { proyecto: 7, usuario_id: BETO }], inc_wishlist: [{ proyecto: 7, usuario_id: CARO }], inc_ganancias: [{ proyecto: 7, usuario_id: ANA, monto: 10.8 }, { proyecto: 7, usuario_id: BETO, monto: 1 }, { proyecto: 7, usuario_id: CARO, monto: 0.02 }],
  inc_likes: [], inc_participaciones: [{ proyecto: 7, usuario_id: CARO, origen: 'hype', pct: 5 }, { proyecto: 7, usuario_id: BETO, origen: 'hype', pct: 5 }, { proyecto: 7, usuario_id: BETO, origen: 'compra', pct: 2 }, { proyecto: 7, usuario_id: ANA, origen: 'creador', pct: 73 }],
  codigos: [], cartas: [],
};
const cumple = (y, v) => { const [, op, x] = /^(\w+)\.(.*)$/.exec(v); return { eq: () => String(y) === x, neq: () => String(y) !== x, not: () => y !== null && y !== undefined, is: () => String(y ?? null) === x, gt: () => Number(y) > Number(x), lte: () => y <= x, in: () => x.slice(1, -1).split(',').includes(String(y)) }[op](); };
let caida = '';
const base = async (url, op = {}) => {
  const u = new URL(url); const t = u.pathname.replace('/rest/v1/', ''); let x;
  if (u.pathname === '/auth/v1/user') x = { id: op.headers.Authorization.replace('Bearer tok-', '') };
  else if (t === caida) return { ok: false, status: 500, text: async () => '{}' };
  else {
    metodos.add(op.method || 'GET'); pedidos.push(decodeURIComponent(u.search)); assert.ok(T[t], `tabla ${t}`);
    const q = [...u.searchParams].filter(([k]) => !['select', 'order', 'limit', 'offset'].includes(k) && !k.includes('->'));
    const de = Number(u.searchParams.get('offset') || 0); x = T[t].filter((f) => q.every(([k, v]) => cumple(f[k], v))).slice(de, de + Number(u.searchParams.get('limit') || 1000));
  }
  return { ok: true, status: 200, text: async () => JSON.stringify(x) };
};
globalThis.fetch = base;
const { default: creadores } = await import('../api/creadores.js'); const { parteDelAutor } = await import('../api/_lib/rendimientos.js');
const { default: incubadora } = await import('../api/incubadora.js'); const { POR_JUGAR, repartoPorJugar } = await import('../comun/por-jugar.js');
const llamar = async (quien, query = { rendimientos: '1' }, puerta = creadores) => { const r = { status(c) { this.code = c; return this; }, json(b) { this.body = JSON.parse(JSON.stringify(b)); return this; }, setHeader() {} }; await puerta({ method: 'GET', headers: quien ? { authorization: `Bearer tok-${quien}` } : {}, query }, r); return r.body; };

// La comisión que de verdad se cobró: 20 % antes del cambio, 5 % después.
assert.deepEqual([parteDelAutor(2, antes), parteDelAutor(2, despues)], [1.6, 1.9]);
const a = await llamar(ANA);
assert.deepEqual(a.libros, [{ id: 1, titulo: 'Libro de Ana', retirado: false, precio: 3, lectores: 3, terminaron: 1, promedio: 5, calificaciones: 1, vendido: 6, comision: 0.9, ganado: 5.1 }], 'tres ventas, un solo renglón');
assert.deepEqual(a.juegos, [{ id: 7, titulo: 'Nave de Ana', etapa: 'lanzamiento', imagen: null, accesos: 1, hype: 2, wishlist: 1, generado: 12, reparto: 1.2, ganado: 10.8, publicidad: 2, porJugar: { partidas: 0, jugadores: 0, cobrado: 0, creador: 0, hype: 0, genesis: 0 } }], 'una idea todavía no es un juego publicado');
const venta = (l, nombre) => l.filter((v) => v.nombre === nombre);
assert.deepEqual(venta(a.ventas, 'Calabaza'), [{ tipo: 'objetos', nombre: 'Calabaza', vendidos: 2, vendido: 12, comision: 0.24, alAutor: 0, regalias: 0.5, neto: 12.26 }], 'dos ventas del mismo objeto, un solo renglón');
assert.deepEqual(venta(a.ventas, 'Dragón'), [{ tipo: 'arte', nombre: 'Dragón', vendidos: 1, vendido: 100, comision: 2, alAutor: 0, regalias: 10, neto: 108 }]); assert.equal(a.ventas.length, 2, 'ni libros ni juegos');
for (const t of Object.values(a.totales)) assert.ok(Math.abs(t.vendido - t.comision - t.alAutor + t.regalias - t.neto) < 1e-6, 'las cuentas cuadran');
assert.equal(a.totales.todas.vendidos, 3); assert.ok(!('casa' in a), 'los juegos de Génesis no salen, ni a un fundador');
assert.deepEqual(repartoPorJugar(200), { cobrado: 200, creador: 160, hype: 30, genesis: 10 }); assert.equal(POR_JUGAR.visible, false, 'aún no se cobra');
for (const n of [0, 1, 3, 7, 99999]) { const x = repartoPorJugar(n); assert.ok(Math.abs(x.creador + x.hype + x.genesis - n) < 1e-6); }
// Apoyos: a quién dio Hype le sale su juego, y se separa quien además tiene otras participaciones.
const apoyos = async (q) => (await llamar(q, {}, incubadora)).apoyos;
assert.deepEqual(await apoyos(CARO), [{ id: 7, titulo: 'Nave de Ana', etapa: 'lanzamiento', ganado: 0.02, pct: 5, hype: true, soloHype: true }]);
assert.deepEqual((await apoyos(BETO)).map((x) => [x.hype, x.soloHype]), [[true, false]]); assert.deepEqual((await apoyos(ANA)).map((x) => [x.id, x.hype]), [[7, false]]);
// Cada quien lo suyo, y nunca quién compró.
const b = await llamar(BETO); assert.deepEqual(b.libros.map((l) => l.titulo), ['Libro de Beto']);
assert.deepEqual(b.totales.arte, { vendidos: 1, vendido: 200, comision: 4, alAutor: 10, regalias: 0, neto: 186 }); assert.equal(b.juegos[0].ganado, 1);
const c = await llamar(CARO); assert.deepEqual([c.juegos, c.libros, c.ventas, c.totales], [[], [], [], {}]);
assert.deepEqual(await llamar(null), { activo: true, sinCuenta: true });
for (const [r, otros] of [[a, [BETO, CARO]], [b, [ANA, CARO]]]) for (const o of otros) assert.ok(!JSON.stringify(r).includes(o));
assert.ok(!pedidos.some((p) => /comprador|select=[^&]*usuario_id,?[^&]*&libro_id/.test(p)), 'no se lee quién compró'); assert.deepEqual([...metodos], ['GET'], 'solo lee');
caida = 'baz_operaciones'; assert.deepEqual(await llamar(ANA), { activo: false }); caida = '';
console.log('rendimientos (servidor): ok');

// ---------- La pantalla
const req = createRequire(process.env.JSDOM_DIR ? `${process.env.JSDOM_DIR}/` : import.meta.url); let JSDOM; try { ({ JSDOM } = req('jsdom')); } catch { console.log('rendimientos (pantalla): se omite (falta jsdom)'); process.exit(0); }
const w = new JSDOM('<div id="creadores-cuerpo"></div><div id="arte-vender"></div>', { url: 'https://genesis.prueba/' }).window;
for (const k of ['window', 'document', 'localStorage', 'sessionStorage', 'location', 'HTMLElement', 'FormData']) Object.defineProperty(globalThis, k, { value: k === 'window' ? w : w[k], configurable: true, writable: true });
let quien = ANA; let rota = false;
globalThis.fetch = async (url, op) => {
  if (String(url).startsWith('https://sb.test')) return base(url, op);
  const u = new URL(url, 'https://genesis.prueba'); if (u.pathname !== '/api/creadores' || u.searchParams.has('arte') || (rota && u.searchParams.has('rendimientos'))) return new Response('{}', { status: 404 });
  return new Response(JSON.stringify(await llamar(quien, Object.fromEntries(u.searchParams))));
};
const { cuenta } = await import('../comun/genesis.js'); cuenta.actual = () => ({ perfil: { id: quien } }); cuenta.cabeceras = async () => ({ Authorization: `Bearer tok-${quien}` });
const { pintarCreadores } = await import('../comun/mercado.js'); const D = w.document; const texto = (n) => n.textContent.replace(/\s+/g, ' ');
const abrir = async () => { await pintarCreadores(); await new Promise((r) => setTimeout(r, 60)); return D.getElementById('creadores-cuerpo'); };
let p = await abrir(); const [panel, ventas] = p.querySelectorAll('.tarjeta');
assert.match(texto(panel), /CREADOR · LUNA/); assert.match(texto(panel), /Tus videojuegos.*Nave de Ana.*Tus libros.*Libro de Ana/); assert.ok(!/Videojuegos de Génesis|Salto/.test(texto(panel))); assert.equal(ventas.id, 'creador-ventas');
assert.equal(ventas.querySelectorAll('.venta-fila').length, a.ventas.length); [...ventas.querySelectorAll('.chip')].find((x) => x.textContent === 'Objetos').click(); assert.equal(ventas.querySelectorAll('.venta-fila').length, 1); assert.match(texto(ventas), /Calabaza2 vendidos/); assert.match(texto(ventas.querySelector('.rinde-cuadros')), /comisión0\.24 de plata/); assert.ok(!/Libro de Ana|Libros/.test(texto(ventas)));
assert.equal(texto(panel).split('Libro de Ana').length, 2, 'un renglón por título'); assert.match(texto(panel), /vendido6 de plata/);
assert.ok(!/bitquest|otra|999/i.test(texto(p))); assert.ok(!/undefined|NaN|null/.test(texto(p)));
quien = CARO; p = await abrir(); assert.ok(!p.querySelector('#creador-ventas') && !p.querySelector('.rinde-fila'), 'sin nada publicado, solo el alta'); assert.match(texto(p), /SÉ CREADOR/);
quien = BETO; p = await abrir(); assert.ok(p.querySelector('#creador-ventas'), 'quien vendió algo ve sus ventas aunque no sea creador');
quien = ANA; rota = true; p = await abrir(); const otra = [...p.querySelectorAll('button')].find((x) => x.textContent === 'Intentar otra vez'); rota = false; otra.click(); await new Promise((r) => setTimeout(r, 60)); assert.ok(p.querySelector('#creador-ventas'));
// Apoyos y, cuando se prenda, lo que deja cada partida
const { partesDeApoyos, partesDeRendimiento } = await import('../comun/rendimientos.js'); const ver = (partes) => { const d = D.createElement('div'); d.append(...partes); return texto(d); };
assert.match(ver(partesDeApoyos([...await apoyos(CARO), ...await apoyos(ANA)])), /Juegos con tu Hype.*Nave de Ana.*ganado por tu Hype.*0\.02 de plata.*Otras participaciones.*Nave de Ana/);
assert.ok(!/Por jugar/.test(ver(partesDeRendimiento(a)))); POR_JUGAR.visible = true; a.juegos[0].porJugar = { partidas: 200, jugadores: 40, ...repartoPorJugar(200) };
assert.match(ver(partesDeRendimiento(a)), /Por jugar.*creador \(80 %\)160 de plata.*comunidad \(15 %\)30 de plata.*Génesis \(5 %\)10 de plata/); POR_JUGAR.visible = false;
console.log('rendimientos (pantalla): ok');

// ---------- Catálogo de juegos: la Comunidad no invita a publicar; el formulario está en Creadores
let datos = { activo: true, cuenta: true, nino: false, generos: ['Arcade'], juegos: [] }; let mandado = null;
globalThis.fetch = async (url, op) => { if (op && op.method === 'POST') { mandado = JSON.parse(op.body); return new Response('{"activo":true}'); } return new Response(JSON.stringify(datos)); };
const { pintarCatalogo, pintarPublicarCatalogo } = await import('../comun/catalogo.js'); const caja = D.createElement('div'); caja.id = 'catalogo'; D.body.append(caja);
await pintarCatalogo(); assert.match(texto(caja), /Aún no hay juegos\./); assert.ok(!/ublica/.test(texto(caja))); assert.ok(!caja.querySelector('details'));
const enCreadores = D.createElement('div'); await pintarPublicarCatalogo(enCreadores); const f = enCreadores.querySelector('details form'); f.querySelector('input').value = 'Juego X'; f.dispatchEvent(new w.Event('submit', { cancelable: true })); await new Promise((r) => setTimeout(r, 20));
assert.equal(mandado.accion, 'cat-publicar'); assert.equal(mandado.titulo, 'Juego X'); assert.match(texto(enCreadores), /Ya está en Comunidad/);
for (const x of [{ nino: true }, { cuenta: false }]) { datos = { ...datos, cuenta: true, nino: false, ...x }; const n = D.createElement('div'); await pintarPublicarCatalogo(n); assert.equal(n.children.length, 0); }
console.log('catálogo: ok');
