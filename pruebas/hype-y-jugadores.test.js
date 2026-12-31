// Jugadores únicos, Hype, wishlist privada, «¿Te gustó?» y «Seguir» al terminar una repetición.
import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k'; process.env.SUPABASE_ANON_KEY = 'a'; process.env.RETO_SECRETO = 'x'.repeat(40);
const { estadoVacio, HYPE } = await import('../comun/progreso.js');
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', N = '33333333-3333-4333-8333-333333333333';
const T = { perfiles: [[A, 'Ana', 'jugador'], [B, 'Beto', 'adulto'], [N, 'Nina', 'nino']].map(([id, n, tipo]) => ({ id, nombre_visible: n, tipo, intereses: [], creado: '2026-12-11' })), progreso: {}, retos: [{ id: 5, juego: 'carrera', version: 3, semilla: 1, entradas: [], puntos: 9, nombre_visible: 'Beto', usuario_id: B }, { id: 6, juego: 'carrera', version: 3, semilla: 1, entradas: [], puntos: 9, nombre_visible: 'Nina', usuario_id: N }], wish: [] };
for (const [id, p] of [[A, { salto: { partidas: 2 }, fichas: { partidas: 1 }, carrera: { partidas: 1 } }], [B, { salto: { partidas: 1 }, torre: { partidas: 0 } }], [N, {}]]) T.progreso[id] = { usuario_id: id, xp: 50, estado: { ...estadoVacio(), xp: 50, porJuego: p, cont: { historicasCorregidas: true } }, actualizado: '2026-12-01T00:00:00.000Z' };
let conTabla = false; const rpcs = [];
const servidorFalso = async (url, op = {}) => {
  const u = new URL(url), m = op.method || 'GET', t = u.pathname.split('/').pop(), q = u.searchParams; let x = [], estado = 200; const eq = (k) => (q.get(k) || '').replace(/^eq\./, '');
  if (u.pathname === '/auth/v1/user') x = { id: String(op.headers.Authorization).replace('Bearer ', '') };
  else if (u.pathname.includes('/rpc/')) { rpcs.push([t, JSON.parse(op.body)]); if (!conTabla) { estado = 404; x = { code: 'PGRST202' }; } else x = t === 'cifras_juegos' ? [{ juego: 'salto', jugadores: 41, hype: 7 }, { juego: 'raro', jugadores: 9, hype: 9 }] : 'ok'; }
  else if (t === 'jugadores_juego') x = [{ primera: '2026-12-30T06:00:00Z' }];
  else if (t === 'progreso') { const id = eq('usuario_id'); if (m === 'PATCH') { T.progreso[id] = { ...T.progreso[id], ...JSON.parse(op.body) }; x = [{}]; } else x = id ? [T.progreso[id]].filter(Boolean) : Object.values(T.progreso).map((f) => ({ p: f.estado.porJuego, a: f.estado.cont.hypeSalon, b: f.estado.cont.hypeJuegos })); }
  else if (t === 'perfiles') { const id = eq('id'); x = T.perfiles.filter((p) => !id || p.id === id); }
  else if (t === 'retos') x = T.retos.filter((r) => String(r.id) === eq('id'));
  else if (t === 'inc_wishlist') x = m === 'GET' ? [{ proyecto: 7, creado: '2026-12-29T00:00:00Z' }] : [];
  else if (t === 'inc_proyectos') x = [{ id: 7, titulo: 'Luna Run', resumen: 'Corre', etapa: 'produccion', portada: null, fecha_demo: '2027-02-01' }];
  else if (t === 'inc_comentarios') x = [{ proyecto: 7, texto: 'Nuevo nivel', creado: '2026-12-29T10:00:00Z' }];
  return { ok: estado < 400, status: estado, text: async () => JSON.stringify(x), json: async () => x };
};
globalThis.fetch = servidorFalso;
const api = Object.fromEntries(await Promise.all(['progreso', 'tabla', 'repeticion'].map(async (n) => [n, (await import(`../api/${n}.js`)).default])));
const llamar = async (n, { quien = null, body, query = {}, headers = {} } = {}) => { const r = { c: 200, h: {}, status(c) { this.c = c; return this; }, json(b) { this.b = JSON.parse(JSON.stringify(b)); return this; }, setHeader(k, v) { this.h[k] = v; } }; await api[n]({ method: body ? 'POST' : 'GET', headers: { ...(quien ? { authorization: `Bearer ${quien}` } : {}), ...headers }, query, body }, r); return r; };

// --- Sin la tabla nueva: solo cuentas, cada una una vez; con ella, los totales de la base.
let r = await llamar('tabla', { query: { tipo: 'juegos' } }); assert.equal(r.b.juegos.salto.jugadores, 2); assert.equal(r.b.juegos.carrera.jugadores, 1, 'Fichas y Carrera son el mismo juego'); assert.equal(r.b.juegos.torre.jugadores, 0); assert.equal(r.b.invitadosDesde, null);
assert.equal((await llamar('progreso', { body: { accion: 'jugo', juego: 'salto', equipo: 'vabc123' } })).b.ok, false, 'sin tabla no anota ni falla');
conTabla = true; r = await llamar('tabla', { query: { tipo: 'juegos' } }); assert.deepEqual(r.b.juegos.salto, { jugadores: 41, hype: 7 }); assert.ok(!('raro' in r.b.juegos)); assert.ok(r.b.invitadosDesde); assert.ok(!JSON.stringify(r.b).includes(A), 'nunca dice quién');
rpcs.length = 0; assert.equal((await llamar('progreso', { body: { accion: 'jugo', juego: 'salto', equipo: 'vabc123' } })).b.ok, true);
assert.match(rpcs[0][1].p_invitado, /^[0-9a-f]{40}$/); assert.equal(rpcs[0][1].p_usuario, null); assert.ok(!JSON.stringify(rpcs).includes('vabc123'), 'el código del teléfono no llega a la base');
await llamar('progreso', { quien: A, body: { accion: 'jugo', equipo: 'vabc123' } }); assert.deepEqual([rpcs[1][1].p_juego, rpcs[1][1].p_usuario, rpcs[1][1].p_invitado], [null, A, rpcs[0][1].p_invitado]);
rpcs.length = 0; for (const x of [{ juego: 'no-existe', equipo: 'vabc123' }, { juego: 'salto' }, { juego: 'salto', equipo: '1.2.3.4' }, { equipo: 'vabc123' }]) assert.equal((await llamar('progreso', { body: { accion: 'jugo', ...x } })).b.ok, false);
assert.equal((await llamar('progreso', { body: { accion: 'jugo', juego: 'salto', equipo: 'vabc123' }, headers: { 'sec-fetch-site': 'cross-site' } })).b.ok, false); assert.equal(rpcs.length, 0);

// --- Hype: gratis, 5 XP una sola vez por juego y entra a la wishlist.
r = await llamar('progreso', { quien: A, body: { accion: 'hype', juego: 'salto' } }); assert.equal(r.b.xp, HYPE.xp); assert.equal(HYPE.xp, 5); assert.deepEqual([r.b.hype, r.b.hypeJuegos], [[], ['salto']]);
for (const dar of [true, false, true]) assert.equal((await llamar('progreso', { quien: A, body: { accion: 'hype', juego: 'salto', dar } })).b.xp, 0); assert.equal(T.progreso[A].estado.xp, 55);
await llamar('progreso', { quien: A, body: { accion: 'hype', juego: 'mazmorras' } }); assert.equal(T.progreso[A].estado.xp, 60);
let w = (await llamar('progreso', { quien: A, query: { wishlist: '1' } })).b.wishlist; assert.deepEqual(w.map((x) => x.id).sort(), [7, 'mazmorras', 'salto'].sort()); assert.equal(w.find((x) => x.id === 7).novedad.texto, 'Nuevo nivel');
await llamar('progreso', { quien: A, body: { accion: 'wishlist-quitar', juego: 'salto' } }); w = (await llamar('progreso', { quien: A, query: { wishlist: '1' } })).b.wishlist; assert.ok(!w.some((x) => x.id === 'salto')); assert.deepEqual((await llamar('progreso', { quien: A })).b.hypeJuegos, ['salto'], 'quitarlo de la wishlist no quita el Hype');
r = await llamar('progreso', { quien: A, body: { accion: 'hype', juego: 'salto' } }); assert.equal(r.b.xp, 0); assert.ok((await llamar('progreso', { quien: A, query: { wishlist: '1' } })).b.wishlist.some((x) => x.id === 'salto'));
// Al salir completo, cerrar el aviso conserva el Hype.
r = await llamar('progreso', { quien: A, body: { accion: 'hype', juego: 'mazmorras', cerrar: true } }); assert.deepEqual([r.b.hype, r.b.hypeJuegos.sort(), r.b.xp], [[], ['mazmorras', 'salto'], 0]);
await llamar('progreso', { quien: A, body: { accion: 'gusto-visto', juego: 'torre' } }); assert.deepEqual((await llamar('progreso', { quien: A })).b.gusto, ['torre']);
assert.ok((await llamar('progreso', { query: { wishlist: '1' } })).b.sinCuenta); assert.equal((await llamar('progreso', { quien: A, body: { accion: 'hype', juego: '__proto__' } })).c, 400);
// La wishlist es privada: el perfil público no la trae, ni para otros ni para ti.
for (const quien of [B, A, null]) { const p = (await llamar('progreso', { quien, query: { publico: A } })).b; assert.ok(p.perfil, JSON.stringify(p)); assert.ok(!/wishlist|hype|sinDeseo|gusto|deseo/i.test(JSON.stringify(p))); }
// --- La repetición dice de quién es, menos en las cuentas de niño.
assert.equal((await llamar('repeticion', { query: { de: 'retos', id: '5' } })).b.u, B); r = await llamar('repeticion', { query: { de: 'retos', id: '6' } }); assert.ok(!('u' in r.b) && !('usuario_id' in r.b));

// --- En la página.
const req = createRequire(process.env.JSDOM_DIR ? `${process.env.JSDOM_DIR}/` : import.meta.url); let JSDOM; try { ({ JSDOM } = req('jsdom')); } catch { console.log('hype: la parte de la página se omite (falta jsdom)'); process.exit(0); }
const dom = new JSDOM('<body><section id="final"></section></body>', { url: 'https://genesis.prueba/multi/mazmorras/?modo=ver&de=retos&id=5' }); const win = dom.window;
for (const k of ['window', 'document', 'localStorage', 'sessionStorage', 'location', 'CustomEvent', 'Event', 'MutationObserver']) Object.defineProperty(globalThis, k, { value: k === 'window' ? win : win[k], configurable: true, writable: true });
for (const k of ['innerWidth', 'innerHeight']) globalThis[k] = win[k]; globalThis.addEventListener = win.addEventListener.bind(win);
let sesion = null; const pedidos = [];
globalThis.fetch = async (url, op = {}) => { const u = new URL(url, 'https://genesis.prueba'); if (u.host === 'sb.test') return servidorFalso(url, op); pedidos.push([u.pathname, op.body ? JSON.parse(op.body) : null]); const x = await (async () => { const n = u.pathname.split('/').pop(); return api[n] ? llamar(n, { quien: sesion, body: op.body ? JSON.parse(op.body) : undefined, query: Object.fromEntries(u.searchParams) }) : { c: 404, b: {} }; })(); return new Response(JSON.stringify(x.b), { status: x.c }); };
const espera = (ms = 0) => new Promise((x) => setTimeout(x, ms)); const D = win.document; const { cuenta } = await import('../comun/genesis.js');
cuenta.actual = () => (sesion ? { perfil: { id: sesion, tipo: 'jugador' } } : null); cuenta.cabeceras = async () => (sesion ? { authorization: `Bearer ${sesion}` } : {});
// --- Cómo termina cada juego, y los títulos de los que vienen armados de fuera.
const { comoTermino } = await import('../comun/te-gusto.js'); const fin = (id, e, yo) => { const x = comoTermino(id, e, yo); return x.completo ? 'completo' : x.perdio ? 'perdio' : ''; };
for (const [id, e, x, yo] of [['salto', { mundo: 5 }, 'perdio'], ['salto', { mundo: 6 }, 'completo'], ['carrera', { meta: true }, 'completo'], ['carrera', {}, 'perdio'], ['torre', { ultimo: 'caida' }, 'perdio'], ['meteoros', { escudos: 0 }, 'perdio'], ['ritmo', { energia: 3 }, 'completo'], ['ruta-neon', { campeon: false }, 'perdio'], ['ruta-neon', { campeon: true }, 'completo'], ['vitral', { completos: [1, 2, 3, 4, 5] }, 'completo'], ['expedicion', { vidas: 0 }, 'perdio'], ['galactica', { base: 0, naves: [{}] }, 'perdio'], ['banda', { jug: [{ fuera: true }, {}] }, 'perdio', 0], ['banda', { jug: [{ fuera: true }, {}] }, 'completo', 1], ['rebote', { ganador: 1 }, 'perdio', 0], ['rebote', { ganador: -1 }, '', 0], ['frente', { ganador: 0 }, 'completo', 0]]) assert.equal(fin(id, e, yo), x, id);
const { preguntar } = await import('../comun/te-gusto.js'); const poner = (c) => D.getElementById('final').after(c);
// Invitado: a la tercera derrota, una sola vez; su Hype queda en el teléfono y lo invita a entrar.
for (let i = 0; i < 2; i += 1) assert.equal(await preguntar('torre', { perdio: true }, poner), null); assert.equal(await preguntar('torre', { perdio: true }, poner, () => false), null, 'no sale si ya empezó otra partida');
let c = await preguntar('torre', { perdio: true }, poner); assert.match(c.textContent, /¿Te gustó Torre\?/); assert.ok(!/plata|cuesta|gratis|%/.test(c.textContent)); assert.ok(D.getElementById('final').nextSibling === c && !D.getElementById('final').contains(c));
c.querySelector('.tg-si').click(); await espera(20); assert.match(c.textContent, /Entra a tu cuenta/); assert.deepEqual(JSON.parse(win.localStorage.getItem('genesis.hype')), ['torre']); assert.equal(await preguntar('torre', { perdio: true }, poner), null);
const { guardarVuelta, tomarVuelta } = await import('../comun/volver.js'); guardarVuelta(); assert.equal(tomarVuelta(), '/multi/mazmorras/?modo=ver&de=retos&id=5'); assert.equal(tomarVuelta(), null); for (const x of ['https://otro.sitio/', '//otro.sitio/juegos/salto/', '/jugador/']) { guardarVuelta(x); assert.equal(tomarVuelta(), null, x); }
// Con cuenta: lo del teléfono pasa a la cuenta con su XP; «Ahora no» no vuelve; a quien ya dio Hype no se le pregunta.
sesion = B; const { hypes } = await import('../comun/progreso-cliente.js'); assert.deepEqual((await hypes()).todos, ['torre']); assert.equal(T.progreso[B].estado.xp, 55); assert.deepEqual(JSON.parse(win.localStorage.getItem('genesis.hype')), []);
c = await preguntar('carrera', { completo: true }, poner); [...c.querySelectorAll('button')].find((b) => b.textContent === 'Ahora no').click(); await espera(20); assert.ok(!c.isConnected); win.localStorage.removeItem('genesis.gusto'); assert.equal(await preguntar('carrera', { completo: true }, poner), null, 'tampoco en otro teléfono'); assert.equal(await preguntar('torre', { completo: true }, poner), null);
cuenta.actual = () => ({ perfil: { id: N, tipo: 'nino' } }); assert.equal(await preguntar('ritmo', { completo: true }, poner), null, 'nunca a cuentas de niño'); cuenta.actual = () => (sesion ? { perfil: { id: sesion, tipo: 'jugador' } } : null);
// Jugadores: una vez al día por juego; en un teléfono donde ya jugó con cuenta, sin cuenta no suma otra persona.
const { jugo } = await import('../comun/jugadores.js'); const veces = () => pedidos.filter(([, b]) => b && b.accion === 'jugo').length; const v0 = veces(); await jugo('salto'); await jugo('salto'); assert.equal(veces() - v0, 1); sesion = null; await jugo('salto'); assert.equal(veces() - v0, 1); await jugo('banda'); assert.equal(veces() - v0, 2); sesion = B; await jugo('banda'); assert.equal(veces() - v0, 3);
// Descerebrados y Mazmorras: lo jugado antes de que avisaran se sabe por lo que guardan en el teléfono. Una sola vez, y nunca sin una partida de verdad.
{ const { contarDeAntes, nodoCifras } = await import('../comun/jugadores.js'); const L = win.localStorage; const deJugo = () => pedidos.filter(([, b]) => b && b.accion === 'jugo').map(([, b]) => b.juego); const d0 = deJugo().length;
  assert.equal(await contarDeAntes(), false); L.setItem('descerebrados.v1', JSON.stringify({ nombre: 'x', hoja: { batallas: 0 } })); L.setItem('mazmorras-maker-1', JSON.stringify({ v: 1, hoja: { descensos: 0, bajas: 0 } })); assert.equal(await contarDeAntes(), false, 'abrirlo no es jugarlo'); assert.equal(deJugo().length, d0);
  L.setItem('descerebrados.v1', JSON.stringify({ hoja: { batallas: 3 } })); L.setItem('mazmorras-maker-1', JSON.stringify({ v: 1, hoja: { descensos: 1 } })); assert.equal(await contarDeAntes(), true); assert.deepEqual(deJugo().slice(d0), ['descerebrados', 'mazmorras']); assert.equal(await contarDeAntes(), false); assert.equal(deJugo().length, d0 + 2);
  L.setItem('descerebrados.v1', 'roto'); assert.equal(await contarDeAntes(), false); for (const k of ['descerebrados.v1', 'mazmorras-maker-1']) L.removeItem(k);
  // Las claves y los contadores siguen siendo los de cada juego.
  const js = readFileSync(new URL('../multi/descerebrados/js/juego.js', import.meta.url), 'utf8'), mz = readFileSync(new URL('../multi/mazmorras/index.html', import.meta.url), 'utf8'); assert.ok(js.includes('"descerebrados.v1"') && js.includes('batallas:0')); assert.ok(mz.includes('"mazmorras-maker-1"') && mz.includes('descensos:0') && mz.includes('bajas:0'));
  assert.equal(nodoCifras({ jugadores: 1, hype: 0 }).textContent, '1ya jugó'); assert.equal(nodoCifras({ jugadores: 12, hype: 3 }).getAttribute('aria-label'), '12 ya jugaron, 3 Hype'); assert.equal(nodoCifras({ jugadores: 0, hype: 0 }), null);
  for (const id of ['descerebrados', 'mazmorras']) assert.equal((await llamar('progreso', { method: 'POST', body: { accion: 'jugo', juego: id, equipo: 'v12345' } })).b.ok, true, `${id} se anota sin cuenta`); }
// Último nivel visto: vive en la cuenta y siempre es el que tiene, mande lo que mande el teléfono.
{ const v = async () => (await llamar('progreso', { quien: B })).b; const x = await v(); assert.equal(x.nivelVisto, null); await llamar('progreso', { quien: B, body: { accion: 'nivel-visto', nivel: 999 } }); const y = await v(); assert.equal(y.nivelVisto, x.nivel); assert.equal(y.xp, x.xp); assert.ok(!(await llamar('progreso', { body: { accion: 'nivel-visto' } })).b.ok, 'sin cuenta no hace nada'); }
// Seguir al terminar: a otro jugador sí; ni a ti ni a cuentas de niño.
const { cuadroSeguir } = await import('../comun/seguir-fin.js'); sesion = A; let s = await cuadroSeguir(B); assert.equal(s.querySelector('a').getAttribute('href'), `/jugador/?u=${B}`); assert.equal(s.querySelector('button').textContent, 'Seguir'); assert.ok(s.querySelector('.seguir-avatar svg')); s.querySelector('button').click(); await espera(20); assert.equal(s.querySelector('button').textContent, 'Siguiendo'); assert.ok(pedidos.some(([, b]) => b && b.accion === 'seguir' && b.id === B && b.seguir === true));
assert.equal(await cuadroSeguir(A), null); assert.equal(await cuadroSeguir(N), null); assert.equal(await cuadroSeguir(null), null); sesion = null; s = await cuadroSeguir(B); assert.match(s.textContent, /Entra para seguir/); assert.ok(!s.querySelector('button'));
// Juegos armados fuera: se lee su pantalla de fin.
const { leerTitulo } = await import('../comun/juego-propio.js'); for (const [id, t, x] of [['mazmorras', 'Caíste', 'perdio'], ['mazmorras', 'Te ganó', 'perdio'], ['mazmorras', '¡El ojo es tuyo!', 'completo'], ['descerebrados', '¡Eres el más letal!', 'completo'], ['descerebrados', 'Perdió tu equipo', 'perdio'], ['descerebrados', 'Ganó Beto', 'perdio']]) assert.equal(leerTitulo(id, t)[x], true, t); assert.deepEqual(leerTitulo('descerebrados', '¡Ganaste!'), {}); assert.equal(leerTitulo('mazmorras', 'Hasta aquí'), null);
for (const [id, l] of [['mazmorras', ['Caíste', 'Te ganó', '¡El ojo es tuyo!']]]) { const h = readFileSync(new URL(`../multi/${id}/index.html`, import.meta.url), 'utf8'); for (const t of l) assert.ok(h.includes(t), `${id} ya no dice «${t}»`); assert.ok(h.includes('.pant.velo.fin')); }
sesion = B; const nodo = D.createElement('div'); nodo.innerHTML = '<div class="pant velo fin"><h1 class="titulo">¡El ojo es tuyo!</h1></div>'; D.body.append(nodo); await espera(1750); assert.ok(D.querySelector('.te-gusto.flota'), 'sale al completar'); nodo.remove(); await espera(20); assert.ok(!D.querySelector('.te-gusto.flota'), 'se quita al salir del resultado');
console.log('hype y jugadores ok'); process.exit(0);
