// Descerebrados: 1 moneda por competencia letal contra bots, cobrada en el servidor, y nada más (sin semilla, repetición ni puntaje).
import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
Object.assign(process.env, { SUPABASE_URL: 'https://base.prueba', SUPABASE_SERVICE_ROLE_KEY: 'k', SUPABASE_ANON_KEY: 'p', RETO_SECRETO: 'x'.repeat(40) });
const { hoy } = await import('../api/_lib/firma.js'); const { multiPorId } = await import('../multi/catalogo.js'); const { JUEGOS_CON_XP_EN_LINEA } = await import('../comun/progreso.js');
let saldo = 2; let caida = false; const bolsa = []; const rutas = [];
globalThis.fetch = async (u, o = {}) => {
  const x = new URL(u); rutas.push(`${o.method || 'GET'} ${x.pathname}`); const ok = (d) => new Response(JSON.stringify(d), { status: 200 });
  if (x.pathname === '/auth/v1/user') return o.headers.Authorization === 'Bearer bueno' ? ok({ id: 'u1' }) : new Response('{}', { status: 401 });
  if (caida) return new Response('{}', { status: 500 });
  if (x.pathname === '/rest/v1/monedas') { if (o.method === 'PATCH') saldo = JSON.parse(o.body).saldo; return ok([{ saldo, banco: 0, semana_recarga: hoy(), doradas_extra: 0, bq: 0 }]); }
  if (x.pathname.endsWith('bolsa_sumar')) bolsa.push(JSON.parse(o.body)); return ok(null);
};
const { default: iniciar } = await import('../api/partida/iniciar.js');
const pide = async (token, juego = 'descerebrados') => { const r = {}; const res = { setHeader() {}, status(c) { r.c = c; return res; }, json(d) { r.d = d; return res; } }; await iniciar({ method: 'POST', headers: token ? { authorization: `Bearer ${token}` } : {}, body: { juego, modo: 'libre' } }, res); return r; };
let r = await pide('bueno'); assert.deepEqual([r.c, r.d.saldo, saldo], [200, 1, 1]); assert.equal(r.d.token, undefined, 'sin semilla firmada: no hay nada que enviar');
await pide('bueno'); assert.equal(saldo, 0); r = await pide('bueno'); assert.deepEqual([r.c, r.d.sinMonedas, saldo], [409, true, 0], 'sin monedas no cobra'); assert.equal(bolsa.length, 2, 'cada moneda va a la bolsa interna');
r = await pide(null); assert.deepEqual([r.c, r.d.saldo], [200, undefined], 'sin cuenta paga el teléfono'); caida = true; r = await pide('bueno'); assert.deepEqual([r.c, r.d.saldo], [200, undefined], 'con la base caída, también');
assert.equal((await pide('bueno', 'rebote')).c, 400, 'los demás juegos en línea siguen sin cobro'); assert.ok(!rutas.some((x) => /retos|marcas|progreso/.test(x)), 'no guarda nada');
const j = multiPorId('descerebrados'); assert.ok(j.costoLetal === 1 && !j.costo && j.sinRegistro && !JUEGOS_CON_XP_EN_LINEA.includes('descerebrados')); assert.ok(existsSync(new URL(`..${j.miniatura}`, import.meta.url)));
const html = readFileSync(new URL('../multi/descerebrados/index.html', import.meta.url), 'utf8'); for (const [, f] of html.matchAll(/(?:src|href)="(\/[^"#]+\.\w+)"/g)) assert.ok(existsSync(new URL(`..${f}`, import.meta.url)), `falta ${f}`);
const css = readFileSync(new URL('../multi/descerebrados/css/estilo.css', import.meta.url), 'utf8'); for (const [, f] of css.matchAll(/url\((\.\.\/[^)]+)\)/g)) { assert.ok(existsSync(new URL(`../multi/descerebrados/css/${f}`, import.meta.url)), `falta ${f}`); assert.ok(!f.includes('fuentes/'), 'Vercel no publica carpetas «fuentes»'); }
console.log('descerebrados ok · 1 moneda por competencia letal, sin saldo no empieza, sin cuenta paga el teléfono y no guarda nada');
