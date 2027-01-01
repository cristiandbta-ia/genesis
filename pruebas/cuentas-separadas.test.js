// Dos cuentas (y un invitado) en el mismo teléfono: cada quien ve solo lo suyo, lo del invitado pasa una sola vez y nada se pierde sin señal.
// También el avance de Mazmorras Maker (comun/avance-cuenta.js): dos dispositivos, dos cuentas, invitado y cerrar el juego justo al guardar.
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';

class Almacen { constructor() { Object.defineProperty(this, 'm', { value: new Map() }); } getItem(k) { return this.m.has(String(k)) ? this.m.get(String(k)) : null; } setItem(k, v) { this.m.set(String(k), String(v)); } removeItem(k) { this.m.delete(String(k)); } key(i) { return [...this.m.keys()][i] ?? null; } get length() { return this.m.size; } }
const limpio = { leer: Almacen.prototype.getItem, poner: Almacen.prototype.setItem, quitar: Almacen.prototype.removeItem };
const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
let oyentes = {}; let recargas = 0; const oir = (t, f) => { (oyentes[t] ||= []).push(f); }; const emitir = (t) => (oyentes[t] || []).forEach((f) => f({}));
globalThis.window = globalThis; globalThis.addEventListener = oir; globalThis.Storage = Almacen; globalThis.location = { search: '', pathname: '/', hash: '', origin: 'https://g.test', reload() { recargas += 1; } };
const nodo = () => ({ style: {}, hijos: [], isConnected: false, setAttribute() {}, addEventListener(t, f) { if (t === 'click') this.tocar = f; }, append(...x) { this.hijos.push(...x); for (const h of x) h.isConnected = true; }, replaceChildren(...x) { this.hijos = x; }, remove() { this.isConnected = false; }, focus() {} });
const cuerpo = nodo(); const ver = () => { const t = cuerpo.hijos.at(-1); return t && t.isConnected ? t : null; };
globalThis.document = { hidden: false, getElementById: () => null, createElement: nodo, body: cuerpo, documentElement: cuerpo, addEventListener: oir, currentScript: { dataset: { juego: 'mazmorras', clave: 'mazmorras-maker-1' } } };
let actual = new Almacen(); const nuevo = () => (actual = new Almacen()); // el navegador siempre usa el mismo «localStorage»; aquí cambia el teléfono que hay detrás
globalThis.localStorage = Object.create(Almacen.prototype, { m: { get: () => actual.m } }); globalThis.sessionStorage = new Almacen();

// ---------- Servidor de mentira ----------
const filas = []; let caido = false; const unidos = {}; const porJuego = {};
const { nube } = await import('../api/_lib/nube.js'); process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
const nombres = { ana: A, beto: B };
globalThis.fetch = async (url, op = {}) => {
  const ok = (x, e = 200) => ({ ok: e < 400, status: e, json: async () => x, text: async () => JSON.stringify(x) });
  const u = new URL(url, 'https://g.test'); const b = op.body ? JSON.parse(op.body) : {};
  if (u.hostname === 'sb.test') {
    const q = (f) => ['usuario_id', 'juego', 'ranura', 'version'].every((k) => !u.searchParams.get(k) || `eq.${f[k]}` === decodeURIComponent(u.searchParams.get(k))); const m = op.method || 'GET'; const r = filas.filter(q);
    if (m === 'GET') return ok(r); if (m === 'PATCH') { r.forEach((f) => Object.assign(f, b)); return ok(r); } if (m === 'DELETE') { r.forEach((f) => filas.splice(filas.indexOf(f), 1)); return ok(r); }
    if (filas.some((f) => f.usuario_id === b.usuario_id && f.juego === b.juego && f.ranura === b.ranura)) return ok([], 201); filas.push(b); return ok([b], 201);
  }
  if (caido) throw new Error('sin señal');
  if (u.pathname === '/api/cuenta') { const id = nombres[b.nombre]; return ok({ sesion: { access_token: `tok-${id}`, refresh_token: 'r', expires_at: Date.now() / 1000 + 9e4 }, perfil: { id, nombre: b.nombre } }); }
  const quien = (/^Bearer tok-(.+)$/.exec((op.headers || {}).Authorization || '') || [])[1]; if (!quien) return ok({ activo: true, sinCuenta: true });
  if (String(b.accion).startsWith('nube-')) { let e, j; const res = { status(x) { e = x; return this; }, json(x) { j = x; return this; } }; await nube({ body: b }, res, { id: quien }); return ok(j, e); }
  if (b.accion === 'unir') { (unidos[quien] ||= []).push(b.invitado); return ok({ activo: true, xp: 0, detalle: [], insignias: [], antes: null }); }
  return ok({ activo: true, xp: 0, insignias: {}, porJuego: porJuego[quien] || {} });
};
const fila = (id, ranura, juego = 'genesis') => filas.find((f) => f.usuario_id === id && f.ranura === ranura && f.juego === juego);
const pausa = (ms = 15) => new Promise((r) => setTimeout(r, ms));
const g = await import('../comun/genesis.js'); const n = await import('../comun/nube.js'); const pc = await import('../comun/progreso-cliente.js');
const repe = (s) => ({ j: 'salto', v: 7, s, e: [s], puntos: s * 10, pasos: 5, fecha: `2026-12-${10 + s}` }); const semillas = () => g.repeticiones.lista().map((r) => r.s);
const jugar = (s, puntos) => { g.repeticiones.agregar(repe(s)); g.estadisticas.sumar('salto', puntos); };

// ---------- 1. A juega, sale, se crea B, B juega, vuelve A ----------
nuevo(); await g.cuenta.crear('ana'); await n.sincronizarCuenta();
jugar(1, 5680); g.guardado.escribir('genesis.nombre', 'Ana'); localStorage.setItem(g.claveDe('genesis-rol-meta'), 'artista'); g.guardado.escribir('genesis.visita-dia', g.fechaLocal()); g.guardado.escribir('genesis.hype', ['mazmorras']);
await n.sincronizarCuenta(); g.cuenta.salir();
assert.deepEqual([semillas(), g.estadisticas.leer(), g.guardado.leer('genesis.nombre', ''), pc.hypeLocal()], [[], {}, '', []], 'al salir, el invitado no ve nada de A');
await g.cuenta.crear('beto'); await n.sincronizarCuenta();
assert.deepEqual([semillas(), g.estadisticas.leer(), g.guardado.leer('genesis.nombre', ''), localStorage.getItem(g.claveDe('genesis-rol-meta')), g.guardado.leer('genesis.visita-dia', ''), pc.hypeLocal()], [[], {}, '', null, '', []], 'B empieza limpio');
assert.equal(filas.filter((f) => f.usuario_id === B).length, 0, 'y nada de A sube a B');
jugar(2, 1459); await n.sincronizarCuenta(); g.cuenta.salir(); await g.cuenta.entrar('ana'); await n.sincronizarCuenta();
assert.deepEqual([semillas(), g.estadisticas.leer().salto], [[1], { partidas: 1, mejor: 5680 }], 'A vuelve y tiene lo suyo'); assert.equal(g.guardado.leer('genesis.nombre', ''), 'Ana');
g.cuenta.salir(); await g.cuenta.entrar('beto'); assert.deepEqual([semillas(), g.estadisticas.leer().salto], [[2], { partidas: 1, mejor: 1459 }], 'B también');
// Otro dispositivo de A: los números llegan con la cuenta.
{ const antes = actual; nuevo(); await g.cuenta.entrar('ana'); await n.sincronizarCuenta(); assert.deepEqual(g.estadisticas.leer().salto, { partidas: 1, mejor: 5680 }); assert.deepEqual(semillas(), [1]); actual = antes; }

// ---------- 2. Sin señal: salir no pierde nada y no se lo lleva otra cuenta ----------
g.cuenta.salir(); await g.cuenta.entrar('ana'); await n.sincronizarCuenta(); caido = true; jugar(3, 9000); await n.sincronizarCuenta(); g.cuenta.salir(); caido = false;
await g.cuenta.entrar('beto'); await n.sincronizarCuenta(); assert.deepEqual(semillas(), [2]); assert.ok(!fila(B, 'genesis.repes').datos.includes('90'), 'lo pendiente de A no sube a B');
g.cuenta.salir(); await g.cuenta.entrar('ana'); await n.sincronizarCuenta(); assert.deepEqual(semillas(), [3, 1]); assert.equal(JSON.parse(fila(A, 'genesis.numeros').datos).salto.mejor, 9000, 'sube cuando A vuelve');
// Una lectura de A que llega tarde, ya con B dentro, no le deja nada a B.
{ const tarde = n.sincronizarCuenta(); g.cuenta.salir(); const entra = g.cuenta.entrar('beto'); await Promise.all([tarde, entra]); await n.sincronizarCuenta(); emitir('pagehide'); await pausa(); assert.deepEqual(semillas(), [2]); assert.ok(!fila(B, 'genesis.repes').datos.includes('"s":1,')); }

// Un juego de A que sigue abierto en otra pestaña cuando entra B: lo de A espera a A, no sube a B.
g.cuenta.salir(); await g.cuenta.entrar('ana'); { const q = await n.abrirNube('querencia', 'genesis.querencia'); g.cuenta.salir(); await g.cuenta.entrar('beto'); q.st.setItem(q.base, '{"deA":1}'); await q.empujar(); assert.ok(!fila(B, 'actual', 'querencia'), 'no sube a B');
  g.cuenta.salir(); await g.cuenta.entrar('ana'); await q.empujar(); assert.equal(fila(A, 'actual', 'querencia').datos, '{"deA":1}'); }

// ---------- 3. Invitado que crea cuenta: pasa una sola vez ----------
filas.length = 0; nuevo(); jugar(4, 300); g.guardado.escribir('genesis.nombre', 'Invitada'); g.guardado.escribir('genesis.hype', ['querencia']); pc.partidaLocal('salto', { puntos: 300, pasos: 900, mundo: 1 }, 'libre', false, []); const xp = pc.local().xp; assert.ok(xp > 0);
await g.cuenta.crear('ana'); caido = true; await pc.unirAlEntrar(); caido = false; assert.ok(!unidos[A], 'sin señal se queda esperando'); await pc.unirAlEntrar(); assert.equal(unidos[A][0].xp, xp, 'la experiencia del invitado llega a su cuenta'); await n.sincronizarCuenta();
assert.deepEqual([semillas(), g.estadisticas.leer().salto.mejor, g.guardado.leer('genesis.nombre', ''), pc.hypeLocal()], [[4], 300, 'Invitada', ['querencia']]);
g.cuenta.salir(); assert.deepEqual([semillas(), pc.local().xp], [[], 0]); await g.cuenta.crear('beto'); await pc.unirAlEntrar(); await n.sincronizarCuenta();
assert.deepEqual([semillas(), g.estadisticas.leer(), pc.hypeLocal()], [[], {}, []], 'la segunda cuenta no recibe lo del invitado'); assert.equal(unidos[B][0].xp, 0); assert.ok(!fila(B, 'genesis.repes'));
// Invitado en un teléfono donde su cuenta ya tenía lo suyo: se junta y se suma.
g.cuenta.salir(); jugar(5, 800); await g.cuenta.entrar('ana'); await n.sincronizarCuenta(); assert.deepEqual([semillas(), g.estadisticas.leer().salto], [[5, 4], { partidas: 2, mejor: 800 }]);

// ---------- 4. Teléfonos de antes, con todo suelto ----------
let vez = 0; const abrir = () => import(`../comun/genesis.js?tel=${vez += 1}`); const sesion = (id) => JSON.stringify({ access_token: `tok-${id}`, expires_at: Date.now() / 1000 + 9e4, perfil: { id, nombre: 'x' } });
const viejo = (sesionDe, dueno, metas) => { const s = nuevo(); if (sesionDe) s.setItem('genesis.sesion', sesion(sesionDe)); if (dueno) s.setItem('genesis.nube.genesis.dueno', dueno); for (const m of metas) s.setItem(`genesis.nube.${m}.genesis`, '{}'); s.setItem('genesis.repes', JSON.stringify([repe(1)])); s.setItem('genesis.numeros', JSON.stringify({ salto: { partidas: 7, mejor: 5680 }, banda: { partidas: 5, mejor: 5103 } })); return s; };
{ viejo(A, A, [A]); const h = await abrir(); assert.equal(h.repeticiones.lista().length, 1); assert.equal(h.estadisticas.leer().banda.mejor, 5103, 'una sola cuenta: todo era suyo'); h.cuenta.salir(); assert.equal(h.repeticiones.lista().length, 0); }
{ viejo(null, A, [A]); const h = await abrir(); assert.equal(h.repeticiones.lista().length, 0, 'cerró sesión antes del arreglo: no queda como invitado'); localStorage.setItem('genesis.sesion', sesion(A)); assert.equal(h.repeticiones.lista().length, 1); }
{ viejo(null, null, []); const h = await abrir(); assert.equal(h.repeticiones.lista().length, 1, 'invitado: sigue igual'); }
{ viejo(B, B, [A, B]); let h = await abrir(); assert.equal(h.repeticiones.lista().length, 0, 'varias cuentas: no se le da a cualquiera'); h.estadisticas.recuperar({ salto: { partidas: 2, mejor: 1459 } }); assert.deepEqual(h.estadisticas.leer(), {}, 'B no jugó esas partidas');
  localStorage.setItem('genesis.sesion', sesion(A)); h = await abrir(); h.estadisticas.recuperar({ salto: { partidas: 7, mejor: 5680 }, banda: { partidas: 6, mejor: 0 } }); assert.equal(h.estadisticas.leer().banda.mejor, 5103, 'vuelven a quien las jugó'); assert.ok(localStorage.getItem('genesis.antes.genesis.repes'), 'y lo apartado no se borra'); }

// ---------- 5. Mazmorras Maker ----------
filas.length = 0; const K = 'mazmorras-maker-1'; const codigo = readFileSync(new URL('../comun/avance-cuenta.js', import.meta.url), 'utf8').replace("import('/comun/nube.js')", 'globalThis.nubeDePrueba()'); globalThis.nubeDePrueba = async () => { if (caido) throw new Error('sin señal'); return n; };
const partida = (tiempo, extra = {}) => ({ v: 1, oro: tiempo, armas: { hierro: { n: 0, c: 1 } }, mapas: [], hoja: { tiempo, descensos: tiempo ? 1 : 0 }, ...extra });
// Abre el juego en un teléfono: lee su clave al arrancar, como el de verdad, y guarda desde su memoria.
async function juego(tel, { esperar = true } = {}) {
  actual = tel; Object.assign(Almacen.prototype, { getItem: limpio.leer, setItem: limpio.poner, removeItem: limpio.quitar }); oyentes = {}; delete globalThis.genesisAvance; cuerpo.hijos = []; recargas = 0; document.hidden = false;
  new Function(codigo)(); const t = localStorage.getItem(K); const memoria = t ? JSON.parse(t) : partida(0); const p = { memoria, guarda: (x) => { Object.assign(memoria, x); localStorage.setItem(K, JSON.stringify(memoria)); }, cierra: async () => { emitir('pagehide'); await pausa(); } };
  if (esperar && globalThis.genesisAvance) { await globalThis.genesisAvance.listo; if (recargas) { emitir('pagehide'); localStorage.setItem(K, JSON.stringify(memoria)); return juego(tel); } } return p;
}
const con = (tel, id) => { limpio.poner.call(tel, 'genesis.sesion', sesion(id)); return tel; }; const sin = (tel) => { limpio.quitar.call(tel, 'genesis.sesion'); return tel; }; const nube5 = (id) => JSON.parse((fila(id, 'actual', 'mazmorras') || { datos: 'null' }).datos);
const T1 = new Almacen(), T2 = new Almacen();
// Invitado con avance que crea cuenta; lo que el juego agregue en otras versiones se conserva.
let p = await juego(T1); p.guarda(partida(50, { campoNuevo: { a: [1] } })); assert.equal(filas.length, 0, 'sin cuenta no sube nada'); con(T1, A); p = await juego(T1); assert.equal(p.memoria.hoja.tiempo, 50); await pausa(); assert.deepEqual(nube5(A).campoNuevo, { a: [1] }, 'pasa a la cuenta entero'); assert.equal(limpio.leer.call(T1, K), null, 'y deja de estar suelto');
// Cerrar justo después de guardar.
p.guarda(partida(60)); await p.cierra(); assert.equal(nube5(A).hoja.tiempo, 60); { const q = await juego(T1); emitir('pagehide'); q.guarda(partida(61)); await pausa(); assert.equal(nube5(A).hoja.tiempo, 61, 'también lo que el juego guarda al cerrarse'); }
// Otro dispositivo con la misma cuenta; y el primero, al volver.
con(T2, A); p = await juego(T2); assert.equal(p.memoria.hoja.tiempo, 61, 'sigue donde iba'); p.guarda(partida(90)); await p.cierra(); p = await juego(T1); assert.equal(p.memoria.hoja.tiempo, 90, 'el primero se pone al día'); assert.equal(nube5(A).hoja.tiempo, 90, 'y su memoria vieja no pisó lo nuevo');
// Los dos avanzaron por su lado: sigue el mayor y el otro queda como copia en la cuenta.
caido = true; p = await juego(T2); p.guarda(partida(95)); await p.cierra(); caido = false; p = await juego(T1); p.guarda(partida(200)); await p.cierra(); p = await juego(T2); assert.equal(p.memoria.hoja.tiempo, 200); await pausa(); assert.ok(filas.some((f) => f.ranura.startsWith('copia.') && f.datos.includes('"tiempo":95')));
caido = true; p = await juego(T2); p.guarda(partida(400)); await p.cierra(); caido = false; p = await juego(T1); p.guarda(partida(210)); await p.cierra(); p = await juego(T2); await pausa(); assert.equal(nube5(A).hoja.tiempo, 400, 'sin señal avanzó más: sigue lo suyo'); assert.ok(filas.some((f) => f.ranura.startsWith('copia.') && f.datos.includes('"tiempo":210')));
// Otra cuenta en el mismo dispositivo, y el invitado después.
con(T1, B); p = await juego(T1); assert.equal(p.memoria.hoja.tiempo, 0, 'B empieza de cero'); assert.equal(nube5(B), null); p.guarda(partida(5)); await p.cierra(); sin(T1); p = await juego(T1); assert.equal(p.memoria.hoja.tiempo, 0); con(T1, A); p = await juego(T1); assert.equal(p.memoria.hoja.tiempo, 400); assert.equal(nube5(B).hoja.tiempo, 5);
// «Borrar mi avance» borra también en la cuenta, no en la otra.
p.guarda(partida(0)); await p.cierra(); p = await juego(T2); assert.equal(p.memoria.hoja.tiempo, 0); assert.equal(nube5(B).hoja.tiempo, 5);
// Sin señal abre igual; con la sesión cerrada en otra pestaña, lo de A no sube a B.
caido = true; p = await juego(T2); p.guarda(partida(3)); caido = false; assert.equal(ver(), null, 'sin señal no se queda tapado'); p = await juego(T2); await pausa(); con(T2, B); p.guarda(partida(7)); await p.cierra(); assert.equal(nube5(B).hoja.tiempo, 5); assert.equal(JSON.parse(limpio.leer.call(T2, `${K}.u.${A}`)).hoja.tiempo, 7);
// Teléfono de antes donde jugaron dos cuentas: pregunta de quién es.
{ const T = con(new Almacen(), B); for (const u of [A, B]) limpio.poner.call(T, `genesis.nube.${u}.genesis`, '{}'); limpio.poner.call(T, K, JSON.stringify(partida(999)));
  const toca = async (cual) => { const q = await juego(T, { esperar: false }); const botones = ver().hijos[0].hijos.filter((x) => x.type === 'button'); botones[cual].tocar(); await globalThis.genesisAvance.listo; return q; };
  await toca(1); await pausa(); assert.ok(!filas.some((f) => f.usuario_id === B && f.datos.includes('999')), '«No es mío»: no pasa a B'); p = await juego(T); assert.equal(ver(), null, 'y no vuelve a preguntar'); con(T, A); await toca(0); assert.equal(recargas, 1); p = await juego(T); await pausa(); assert.equal(p.memoria.hoja.tiempo, 999); assert.equal(nube5(A).hoja.tiempo, 999); }
assert.match(readFileSync(new URL('../multi/mazmorras/index.html', import.meta.url), 'utf8'), /<script src="\/comun\/avance-cuenta\.js" data-juego="mazmorras" data-clave="mazmorras-maker-1"><\/script>\n<script>/, 'la línea va antes del código del juego');
console.log('cuentas separadas ok · dos cuentas, invitado, sin señal, teléfonos de antes y Mazmorras Maker en la cuenta'); process.exit(0);
