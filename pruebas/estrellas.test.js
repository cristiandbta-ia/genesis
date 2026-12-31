// Calificar libros de 1 a 5 estrellas: una por cuenta, se puede cambiar, solo quien lo compró y lo abrió, y nunca dice quién calificó.
import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k'; process.env.SUPABASE_ANON_KEY = 'a'; process.env.RETO_SECRETO = 'x'.repeat(40);
const { estadoVacio } = await import('../comun/progreso.js');
const [AUTOR, ANA, BETO, CARO, DANI] = [1, 2, 3, 4, 5].map((n) => `${n}`.repeat(8) + `-${`${n}`.repeat(4)}-4${`${n}`.repeat(3)}-8${`${n}`.repeat(3)}-` + `${n}`.repeat(12));
const compra = (u, leido) => ({ usuario_id: u, libro_id: 7, leido: leido ? '2026-12-20' : null, terminado: leido ? '2026-12-21' : null });
const compras = [compra(ANA, true), compra(BETO, true), compra(CARO, false)]; const progreso = {}; let falla = false; let escrituras = 0;
for (const id of [AUTOR, ANA, BETO, CARO, DANI]) { const s = estadoVacio(); progreso[id] = { usuario_id: id, xp: 100, estado: { ...s, xp: 100, cont: { ...s.cont, historicasCorregidas: true } }, actualizado: '2026-12-01T00:00:00.000Z' }; }
globalThis.fetch = async (url, op = {}) => {
  const u = new URL(url), q = u.searchParams, t = u.pathname.split('/').pop(), m = op.method || 'GET', eq = (k) => (q.get(k) || '').replace(/^eq\./, ''); let x = [];
  if (u.pathname === '/auth/v1/user') x = { id: String(op.headers.Authorization).replace('Bearer ', '') };
  else if (t === 'libros') x = eq('id') && eq('id') !== '7' ? [] : [{ id: 7, titulo: 'Luna', precio: 2, autor_id: AUTOR, archivo: 'a.epub', lectores: 3 }];
  else if (t === 'creadores') x = [{ usuario_id: AUTOR, nombre: 'Autora', regalias: 0, fama: 0 }];
  else if (t === 'compras_libros') x = compras.filter((c) => c.usuario_id === eq('usuario_id'));
  else if (t === 'progreso' && m === 'PATCH') { escrituras += 1; Object.assign(progreso[eq('usuario_id')], JSON.parse(op.body)); x = [{}]; }
  else if (t === 'progreso' && q.has('usuario_id')) x = [progreso[eq('usuario_id')]].filter(Boolean);
  else if (t === 'progreso') { if (falla) return { ok: false, status: 500, text: async () => '{}', json: async () => ({}) }; assert.equal(q.get('estado->cont->estrellas'), 'not.is.null'); const l = Object.values(progreso).filter((f) => f.estado.cont.estrellas).map((f) => ({ u: f.usuario_id, e: f.estado.cont.estrellas })); x = l.slice(+q.get('offset'), +q.get('offset') + +q.get('limit')); }
  return { ok: true, status: 200, text: async () => JSON.stringify(x), json: async () => JSON.parse(JSON.stringify(x)) };
};
const { default: biblioteca } = await import('../api/biblioteca.js');
const llamar = async (quien, body) => { const r = { status(c) { this.c = c; return this; }, json(b) { this.b = JSON.parse(JSON.stringify(b)); return this; }, setHeader() {} }; await biblioteca({ method: body ? 'POST' : 'GET', headers: quien ? { authorization: `Bearer ${quien}` } : {}, query: {}, body }, r); return r; };
const dar = (quien, estrellas, id = 7) => llamar(quien, { accion: 'calificar', id, estrellas }); const libro = async (quien) => (await llamar(quien)).b.libros[0];

let l = await libro(null); assert.deepEqual([l.promedio, l.calificaciones, l.puedeCalificar, l.miCalificacion], [0, 0, false, 0]);
let r = await dar(ANA, 5); assert.equal(r.c, 200); assert.deepEqual([r.b.promedio, r.b.calificaciones, r.b.miCalificacion], [5, 1, 5]);
r = await dar(BETO, 4); assert.deepEqual([r.b.promedio, r.b.calificaciones], [4.5, 2]);
r = await dar(ANA, 2); assert.deepEqual([r.b.promedio, r.b.calificaciones], [3, 2], 'cambiarla no suma otra'); assert.equal(progreso[ANA].xp, 100, 'no da XP');
const antes = escrituras; assert.equal((await dar(ANA, 2)).c, 200); assert.equal(escrituras, antes, 'repetir la misma no escribe');
assert.equal((await dar(AUTOR, 5)).c, 403); assert.equal((await dar(CARO, 5)).c, 403, 'comprado sin abrir'); assert.equal((await dar(DANI, 5)).c, 403, 'sin comprar'); assert.equal((await dar(null, 5)).c, 401); assert.equal((await dar(ANA, 5, 99)).c, 404);
for (const n of [0, 6, 3.5, '4', null, undefined, NaN, [5]]) assert.equal((await dar(ANA, n)).c, 400, String(n));
l = await libro(ANA); assert.deepEqual([l.promedio, l.calificaciones, l.puedeCalificar, l.miCalificacion], [3, 2, true, 2]); l = await libro(CARO); assert.deepEqual([l.puedeCalificar, l.miCalificacion], [false, 0]); assert.equal((await libro(AUTOR)).puedeCalificar, false);
const publico = await llamar(null); assert.ok(![ANA, BETO].some((x) => JSON.stringify(publico.b).includes(x)), 'no dice quién calificó');
falla = true; r = await llamar(ANA); assert.equal(r.b.activo, true); assert.equal(r.b.libros.length, 1, 'sin promedio, los libros se ven igual'); assert.equal((await dar(ANA, 3)).b.miCalificacion, 3); falla = false;

// --- En la página
const req = createRequire(process.env.JSDOM_DIR ? `${process.env.JSDOM_DIR}/` : import.meta.url); let JSDOM; try { ({ JSDOM } = req('jsdom')); } catch { console.log('estrellas: la parte de la página se omite (falta jsdom)'); process.exit(0); }
const w = new JSDOM('<body></body>').window; globalThis.document = w.document; const { promedio, calificador, preguntarAlTerminar } = await import('../comun/estrellas.js');
assert.equal(promedio({}).textContent, 'Sin calificaciones'); const p = promedio({ promedio: 4.5, calificaciones: 2 }); assert.equal(p.querySelector('.estrellas-llenas').style.width, '90%'); assert.match(p.textContent, /4\.5 · 2 calificaciones/); assert.match(promedio({ promedio: 5, calificaciones: 1 }).textContent, /5\.0 · 1 calificación/);
const espera = () => new Promise((x) => setTimeout(x, 5)); const toca = (c, n) => { const i = c.querySelectorAll('input')[n - 1]; i.checked = true; i.dispatchEvent(new w.Event('change', { bubbles: true })); }; const llenas = (c) => c.querySelectorAll('.estrella.llena').length;
const enviadas = []; let suelta; let c = calificador({}, (n) => { enviadas.push(n); return new Promise((x) => { suelta = x; }); }); document.body.append(c);
assert.equal(c.querySelectorAll('input[type=radio]').length, 5); assert.equal(llenas(c), 0); toca(c, 3); toca(c, 4); toca(c, 5); assert.deepEqual(enviadas, [3]); suelta(); await espera(); assert.deepEqual(enviadas, [3, 5], 'se guarda la última que elegiste'); suelta(); await espera(); assert.equal(llenas(c), 5); assert.match(c.textContent, /Tu calificación.*Le diste 5 estrellas/);
c = calificador({ miCalificacion: 2 }, async () => { throw new Error('Sin conexión.'); }); assert.equal(llenas(c), 2); toca(c, 5); await espera(); assert.equal(llenas(c), 2, 'si falla, vuelve la que tenías'); assert.match(c.textContent, /Sin conexión/);
c = preguntarAlTerminar({ titulo: 'Luna <b>' }, async () => {}); assert.match(c.textContent, /¿Qué te pareció «Luna <b>»\?/); toca(c, 4); await espera(); assert.equal(c.querySelector('button').textContent, 'Listo'); c.querySelector('button').click(); assert.ok(!document.querySelector('.estrellas-aviso'));
console.log('estrellas ok'); process.exit(0);
