// Hype como «me gusta» en el Salón: en todos los juegos menos los arcade; se da y se quita en la tarjeta, con y sin cuenta.
import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const { JSDOM } = createRequire(import.meta.url)(process.env.JSDOM_DIR || 'jsdom');
const w = new JSDOM(readFileSync(new URL('../index.html', import.meta.url), 'utf8'), { url: 'https://genesis.test/#salon' }).window; w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
Object.assign(globalThis, { window: w, document: w.document, localStorage: w.localStorage, sessionStorage: w.sessionStorage, location: w.location, history: w.history, CustomEvent: w.CustomEvent, Event: w.Event, Node: w.Node, HTMLElement: w.HTMLElement, FormData: w.FormData, MutationObserver: w.MutationObserver, requestAnimationFrame: (f) => setTimeout(f, 0), matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener: w.addEventListener.bind(w), getComputedStyle: w.getComputedStyle.bind(w) }); w.matchMedia = globalThis.matchMedia;
let falla = false; let hypeGalactica = 4; const mio = new Set(); const pedidos = []; const conCuenta = process.argv[2] === 'cuenta';
globalThis.fetch = async (u, o = {}) => {
  const b = o.body ? JSON.parse(o.body) : null; pedidos.push(b); u = String(u); let d = { activo: true };
  if (u.includes('tipo=juegos')) d = { activa: true, juegos: { salto: { jugadores: 5, hype: 9, ahora: 0 }, galactica: { jugadores: 2, hype: hypeGalactica, ahora: 1 }, mazmorras: { jugadores: 7, hype: 58, ahora: 0 } } };
  else if (u.includes('/api/progreso')) { if (b && b.accion === 'hype') { if (falla) return { ok: false, status: 500, json: async () => ({ error: 'x' }) }; if (b.dar === false) mio.delete(b.juego); else mio.add(b.juego); } d = { activo: true, ok: true, deCuenta: true, nivel: 3, xp: 0, insignias: {}, hype: [], hypeJuegos: [...mio], gusto: [], ultimos: ['galactica', 'salto'], porJuego: {} }; }
  else if (u.includes('/api/cuenta')) d = { perfil: { id: 'yo', nombre: 'A', tipo: 'jugador' } };
  return { ok: true, status: 200, json: async () => d };
};
if (conCuenta) w.localStorage.setItem('genesis.sesion', JSON.stringify({ access_token: 't', refresh_token: 'r', expira: Date.now() / 1000 + 9999, perfil: { id: 'yo', nombre: 'A' } }));
const espera = (ms = 60) => new Promise((r) => setTimeout(r, ms)); const D = w.document; const like = (id) => D.querySelector(`#equipo [data-like="${id}"], #proximos [data-like="${id}"]`); const total = (id) => (like(id).querySelector('b') || { textContent: '' }).textContent;
await import('../comun/salon.js'); await espera(150);
const { MULTI } = await import('../multi/catalogo.js');
for (const j of MULTI.filter((x) => !x.prueba)) assert.equal(D.querySelectorAll(`#salon .con-like>[data-like="${j.id}"], #salon .proximo [data-like="${j.id}"]`).length >= 1, true, `${j.id} lleva su corazón`);
assert.equal(D.querySelectorAll('#maquinas .like, #maquinas .corazon').length, 0, 'los arcade no'); assert.ok(!/9/.test(D.querySelector('#maquinas [data-juego=salto] .cifras-juego').textContent), 'ni su número');
assert.ok(D.querySelector('#maquinas [data-juego=salto] .renglon>.precio+.cifras-juego'), 'la plata y «ya jugaron», en el mismo renglón');
assert.equal(D.querySelectorAll('a button').length, 0, 'el botón no va dentro del enlace'); assert.equal(total('galactica'), '4'); assert.equal(total('mazmorras'), '58'); assert.equal(total('vitral'), '', 'sin Hype, solo el corazón');
assert.equal(like('galactica').disabled, false); like('galactica').click(); await espera();
assert.equal(like('galactica').getAttribute('aria-pressed'), 'true'); assert.equal(total('galactica'), '5'); assert.match(like('galactica').getAttribute('aria-label'), /^Diste Hype a Galactica, lleva 5$/);
const { cifras } = await import('../comun/jugadores.js'); const { ponerTotales } = await import('../comun/me-gusta.js');
if (conCuenta) { assert.ok(pedidos.some((b) => b && b.accion === 'hype' && b.juego === 'galactica' && b.dar)); assert.equal(D.querySelectorAll('#ultimos [data-like=galactica].dado').length, 1, 'cambia en todas sus tarjetas'); hypeGalactica = 5; } else assert.deepEqual(JSON.parse(w.localStorage.getItem('genesis.hype')), ['galactica']);
ponerTotales((await cifras(true)).juegos); assert.equal(total('galactica'), '5', 'no se cuenta dos veces'); like('galactica').click(); await espera(); assert.equal(total('galactica'), '4'); assert.equal(like('galactica').classList.contains('dado'), false);
like('mazmorras').click(); await espera(); assert.match(like('mazmorras').textContent, /Hype dado59/); assert.match(D.querySelector('.proximo .sub').textContent, /Te avisamos/);
if (conCuenta) { falla = true; like('vitral').click(); await espera(); assert.equal(like('vitral').textContent, 'No se guardó'); assert.equal(like('vitral').classList.contains('dado'), false); }
if (!conCuenta) { const { spawnSync } = await import('node:child_process'); const r = spawnSync(process.execPath, [process.argv[1], 'cuenta'], { encoding: 'utf8', env: process.env }); assert.equal(r.status, 0, r.stdout + r.stderr); console.log('Hype como «me gusta»: en todos menos los arcade, con y sin cuenta.'); }
process.exit(0);
