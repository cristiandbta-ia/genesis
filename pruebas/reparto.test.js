// Incubadora: reparto 80 / 15 / 5, la plata del Hype para publicidad y sin precios de demo ni de compra. API de verdad, base falsa.
import assert from 'node:assert/strict';
process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k'; process.env.SUPABASE_ANON_KEY = 'a'; process.env.RETO_SECRETO = 'x'.repeat(40);
const id = (n) => `${String(n).repeat(8)}-1111-4111-8111-111111111111`; const [ANA, BETO] = [1, 2].map(id);
const P = { id: 7, titulo: 'Nave', resumen: 'Una nave', descripcion: 'Una nave que vuela', creador_id: ANA, plataforma: 'genesis', precio_demo: 9, precio_juego: 50, generado: 0, distribuido: 0, retenido: 0, inspiracion_tipo: 'ninguna' };
const T = { inc_proyectos: [P], inc_equipo: [{ proyecto: 7, usuario_id: ANA, rol: 'Creador', pct: 80 }], inc_participaciones: [{ proyecto: 7, usuario_id: ANA, origen: 'creador', pct: 80 }, { proyecto: 7, usuario_id: BETO, origen: 'hype', pct: 15 }],
  inc_hype: [{ proyecto: 7, usuario_id: BETO }], perfiles: [{ id: ANA, tipo: 'adulto', nombre_visible: 'ANA' }, { id: BETO, tipo: 'adulto', nombre_visible: 'BETO' }], monedas: [{ usuario_id: BETO, saldo: 10, banco: 0, semana_recarga: '2099-01-01', actualizado: 'x' }] };
let escritos = [];
globalThis.fetch = async (url, op = {}) => {
  const u = new URL(url); const t = u.pathname.replace('/rest/v1/', ''); const m = op.method || 'GET'; let x;
  if (u.pathname === '/auth/v1/user') x = { id: op.headers.Authorization.replace('Bearer tok-', '') };
  else if (m === 'GET') { x = (T[t] || []).filter((f) => [...u.searchParams].every(([k, v]) => !v.startsWith('eq.') || !(k in f) || String(f[k]) === v.slice(3))); }
  else { const b = op.body ? JSON.parse(op.body) : null; escritos.push([m, t, b]); x = m === 'POST' && t === 'inc_proyectos' ? [{ id: 8 }] : [{ ...(T[t] || [{}])[0], ...(Array.isArray(b) ? {} : b) }]; }
  return { ok: true, status: 200, text: async () => JSON.stringify(x), json: async () => x };
};
const { default: api } = await import('../api/incubadora.js');
const llamar = async (quien, body, query = {}) => { escritos = []; const r = { status(c) { this.c = c; return this; }, json(b) { this.b = b; return this; }, setHeader() {} }; await api({ method: body ? 'POST' : 'GET', headers: { authorization: `Bearer tok-${quien}` }, query, body }, r); return r; };
const en = (t) => escritos.filter((e) => e[1] === t);

let r = await llamar(ANA, { accion: 'crear', titulo: 'Otra nave', resumen: 'Una nave que vuela', descripcion: 'Vuela y esquiva piedras', genero: 'Arcade' });
assert.equal(r.b.id, 8, JSON.stringify(r.b)); assert.equal(en('inc_equipo')[0][2].pct, 80); assert.ok(!JSON.stringify(escritos).includes('fundador'));
P.etapa = 'produccion'; T.inc_equipo[0].proyecto = 7; r = await llamar(BETO, { accion: 'hype', id: 7 });
assert.ok(r.b.ok, JSON.stringify(r.b)); assert.equal(en('rpc/inc_dar_hype').length, 1); assert.equal(en('rpc/inc_reparto').length, 0, 'la plata del Hype no se reparte');
P.etapa = 'demo'; r = await llamar(BETO, { accion: 'acceso', id: 7, tipo: 'demo' }); assert.ok(r.b.ok, JSON.stringify(r.b)); assert.equal(en('inc_accesos').length, 1); assert.equal(en('monedas').length, 0, 'la demo no se cobra');
P.etapa = 'lanzamiento'; P.enlace_juego = 'https://x.test/'; r = await llamar(BETO, null, { id: '7' }); const p = r.b.proyecto; assert.ok(p, JSON.stringify(r.b));
assert.deepEqual([p.enlaceJuego, p.genesis, p.sinDueno, p.publicidad], ['https://x.test/', 5, 0, 1]); assert.ok(!('precioJuego' in p) && !('precioDemo' in p));
P.etapa = 'idea'; r = await llamar(ANA, { accion: 'editar', id: 7, precioJuego: 5, precioDemo: 5, estudio: 'Luna' }); assert.ok(!JSON.stringify(escritos).includes('precio_'), 'ya no se guardan precios');
r = await llamar(ANA, { accion: 'equipo', id: 7, equipo: [{ id: ANA, rol: 'Creador', pct: 75 }] }); assert.match(r.b.error, /deben sumar 80 %/);
console.log('reparto ok');
