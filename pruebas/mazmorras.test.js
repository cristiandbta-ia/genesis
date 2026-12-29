// Mazmorras Maker: página propia de un solo archivo, con su salida al Salón y sin cobros ni registro.
import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
const { multiPorId } = await import('../multi/catalogo.js'); const { JUEGOS_CON_XP_EN_LINEA } = await import('../comun/progreso.js');
const j = multiPorId('mazmorras'); assert.ok(j.nombre === 'Mazmorras Maker' && j.tipo === 'solo' && j.propia && j.sinRegistro && j.pronto && !j.costo && !j.prueba && !JUEGOS_CON_XP_EN_LINEA.includes('mazmorras')); assert.ok(existsSync(new URL(`..${j.miniatura}`, import.meta.url)));
const html = readFileSync(new URL('../multi/mazmorras/index.html', import.meta.url), 'utf8'); assert.ok(html.includes("window.SALON='/#salon-pronto';window.DEMO=1;"), 'tiene cómo volver al Salón'); assert.ok(html.includes(`comun/img/juegos/mazmorras.jpg`));
for (const [, f] of html.matchAll(/<(?:link|script|img)[^>]*(?:src|href)="(\/[^"#]+\.\w+)"/g)) assert.ok(existsSync(new URL(`..${f}`, import.meta.url)), `falta ${f}`); assert.ok(!/<script[^>]+src="https?:/.test(html), 'no trae código de fuera');

// Hype del Salón: gratis, se guarda en la cuenta, una sola vez, y se puede quitar.
process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k'; process.env.SUPABASE_ANON_KEY = 'a';
const { estadoVacio } = await import('../comun/progreso.js'); const A = '11111111-1111-4111-8111-111111111111'; let escrituras = 0; let fila = { estado: { ...estadoVacio(), xp: 50 }, actualizado: '2026-12-01T00:00:00.000Z' };
globalThis.fetch = async (url, op = {}) => {
  const u = new URL(url), m = op.method || 'GET'; let x = [];
  if (u.pathname === '/auth/v1/user') x = { id: A };
  else if (u.pathname.endsWith('/progreso')) { if (m === 'GET') x = [fila]; else if (m === 'PATCH') { escrituras += 1; fila = { ...fila, ...JSON.parse(op.body) }; x = [{}]; } }
  else if (u.pathname.endsWith('/perfiles')) x = [{ id: A, nombre_visible: 'Ana', tipo: 'jugador', intereses: [], creado: '2026-12-01' }];
  return { ok: true, status: 200, text: async () => JSON.stringify(x), json: async () => x };
};
const { default: progreso } = await import('../api/progreso.js');
const pide = async (body, conCuenta = true) => { const r = { c: 200, status(c) { this.c = c; return this; }, json(b) { this.b = JSON.parse(JSON.stringify(b)); return this; }, setHeader() {} }; await progreso({ method: body ? 'POST' : 'GET', headers: conCuenta ? { authorization: 'Bearer tok' } : {}, query: {}, body }, r); return r; };
assert.deepEqual((await pide()).b.hype, []); assert.deepEqual((await pide({ accion: 'hype', juego: 'mazmorras', dar: true })).b.hype, ['mazmorras']); assert.equal(escrituras, 1);
await pide({ accion: 'hype', juego: 'mazmorras', dar: true }); assert.equal(escrituras, 1, 'repetirlo no guarda otra vez'); assert.deepEqual((await pide()).b.hype, ['mazmorras']); assert.equal(fila.estado.xp, 50, 'no da XP');
for (const juego of ['galactica', 'no-existe', '__proto__']) assert.equal((await pide({ accion: 'hype', juego, dar: true })).c, 400, juego);
assert.deepEqual((await pide({ accion: 'hype', juego: 'mazmorras', dar: false })).b.hype, []); assert.ok((await pide({ accion: 'hype', juego: 'mazmorras' }, false)).b.sinCuenta);
console.log('mazmorras ok · un archivo, en Muy pronto, vuelve al Salón, no cobra; el Hype se guarda y se quita');
