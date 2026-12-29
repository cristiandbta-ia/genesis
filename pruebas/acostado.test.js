// Pantalla acostada: el acomodo deja ver el mundo completo y una partida jugada acostada (girando el teléfono a la mitad)
// se guarda y se repite igual que una jugada parada. Uso: JSDOM_DIR=/ruta/con/node_modules/jsdom node pruebas/acostado.test.js
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { acomodo } from '../comun/acostado.js';
import { simular } from '../juegos/motor.js';
import * as sim from '../juegos/meteoros/sim.js';
for (const [w, h] of [[844, 390], [915, 412], [915, 300], [740, 360], [667, 375], [1024, 768], [1366, 1024]]) {
  const m = acomodo(w, h);
  assert(m.ox >= 0 && m.oy >= 0 && m.ox + 640 <= m.W && m.oy + 360 <= m.H, `${w}x${h}: no cabe el mundo completo`);
  assert(Math.abs(m.W * m.escala - w) < 2 && Math.abs(m.H * m.escala - h) < 2, `${w}x${h}: el lienzo se deforma`);
}
console.log('acostado: el mundo de 640×360 cabe completo en 7 tamaños');

const req = createRequire(process.env.JSDOM_DIR ? `${process.env.JSDOM_DIR}/` : import.meta.url);
let JSDOM; try { ({ JSDOM } = req('jsdom')); } catch { console.log('acostado: se omite la partida (falta jsdom; define JSDOM_DIR)'); process.exit(0); }
const html = readFileSync(new URL('../juegos/meteoros/index.html', import.meta.url), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
const w = new JSDOM(html, { url: 'https://genesis.prueba/juegos/meteoros/', pretendToBeVisual: false }).window;
const errores = []; w.addEventListener('error', (e) => errores.push(e.message));
const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (t[k] = () => ({ addColorStop() {} }))), set: (t, k, v) => { t[k] = v; return true; } });
w.HTMLCanvasElement.prototype.getContext = () => ctx; w.scrollTo = () => {};
let cuadros = []; const raf = (f) => { cuadros.push(f); return cuadros.length; };
const medir = (a, b) => { w.innerWidth = a; w.innerHeight = b; w.dispatchEvent(new w.Event('resize')); };
w.matchMedia = () => ({ matches: true, addEventListener() {} }); w.innerWidth = 844; w.innerHeight = 390;
let ultimo = null; const semillas = []; w.__espiaGenesis = (de, e) => { ultimo = { de, puntos: e.puntos, paso: e.paso, carril: e.carril, bombas: e.bombas, fin: e.fin }; };
let ahora = 0; Object.defineProperty(globalThis, 'performance', { value: { now: () => ahora }, configurable: true });
for (const k of ['document', 'localStorage', 'sessionStorage', 'location', 'navigator', 'getComputedStyle', 'HTMLElement', 'Event']) Object.defineProperty(globalThis, k, { value: w[k], configurable: true, writable: true });
globalThis.window = w; globalThis.requestAnimationFrame = raf; globalThis.fetch = async () => { throw new Error('sin red'); };
const $ = (x) => w.document.getElementById(x), respiro = () => new Promise((r) => setTimeout(r, 0));
const avanzar = async (n) => { for (let i = 0; i < n; i += 1) { ahora += 1000 / 60; const c = cuadros; cuadros = []; for (const f of c) f(ahora); if (i % 50 === 0) await respiro(); } await respiro(); };
const puntero = (n, t, x = 0, y = 0) => { const ev = new w.Event(t, { bubbles: true, cancelable: true }); Object.assign(ev, { pointerId: 1, clientX: x, clientY: y }); n.dispatchEvent(ev); };

await import('../comun/maquina.js'); for (let i = 0; i < 40 && $('inicio').classList.contains('oculto'); i += 1) await respiro();
assert(w.document.body.classList.contains('acostado'), 'debe abrir acostado');
assert.equal($('lienzo').width, 779); assert.equal($('lienzo').height, 360);
$('empezar').click(); for (let i = 0; i < 10; i += 1) await respiro(); await avanzar(5);
const palanca = w.document.querySelector('.acostado-palanca'), bomba = w.document.querySelector('.acostado-boton');
palanca.getBoundingClientRect = () => ({ left: 10, top: 200, width: 140, height: 140 });
assert(!w.document.querySelector('.acostado-mandos').classList.contains('oculto'), 'los controles se ven al jugar');
puntero(palanca, 'pointerdown', 80, 205); await avanzar(2); assert.equal(ultimo.carril, 1, 'empujar arriba sube un carril'); puntero(palanca, 'pointerup');
puntero(palanca, 'pointerdown', 80, 335); await avanzar(2); puntero(palanca, 'pointerup'); puntero(palanca, 'pointerdown', 80, 335); await avanzar(2); assert.equal(ultimo.carril, 3, 'empujar abajo baja un carril cada vez'); puntero(palanca, 'pointerup');
puntero(bomba, 'pointerdown'); await avanzar(2); assert.equal(ultimo.bombas, 0, 'el botón usa la bomba');
// Gira a la mitad: espera 3, 2, 1 sin avanzar la partida; lo que se toque en la espera no cuenta.
const p0 = ultimo.paso; medir(390, 844); await avanzar(100); assert.equal(ultimo.paso, p0, 'la partida espera al girar');
assert(!w.document.body.classList.contains('acostado')); assert.equal($('lienzo').width, 360); assert.equal($('lienzo').height, 640);
$('mandos').firstChild.dispatchEvent(new w.Event('pointerdown', { cancelable: true })); await avanzar(60); assert(ultimo.paso > p0, 'y sigue después'); assert.equal(ultimo.carril, 3);
$('mandos').firstChild.dispatchEvent(new w.Event('pointerdown', { cancelable: true })); await avanzar(2); assert.equal(ultimo.carril, 2, 'parado siguen los botones de siempre');
medir(844, 390); await avanzar(200);
for (let i = 0; i < 400 && !ultimo.fin; i += 1) { if (i % 5 === 0) { puntero(palanca, 'pointerdown', 80, i % 2 ? 205 : 335); await avanzar(1); puntero(palanca, 'pointerup'); } await avanzar(30); }
assert(ultimo.fin && ultimo.de === 'juego', 'la partida termina'); const final = { ...ultimo };
await respiro(); assert(!$('final').classList.contains('oculto'), 'se ve el final');
const { repeticiones } = await import('../comun/genesis.js'); const r = repeticiones.lista()[0];
const x = simular(sim, r.s, r.e); assert.equal(x.puntos, final.puntos); assert.equal(x.paso, final.paso, 'el servidor llega al mismo resultado');
$('ver').click(); await respiro(); await avanzar(3); assert(w.document.body.classList.contains('repitiendo'), 'la repetición tapa las tarjetas'); await avanzar(final.paso + 60);
assert.equal(ultimo.de, 'repeticion'); assert.equal(ultimo.puntos, final.puntos); assert(!w.document.body.classList.contains('repitiendo'));
$('ver').click(); await respiro(); await avanzar(30); puntero($('lienzo'), 'pointerdown', 400, 100); await avanzar(2); assert(!w.document.body.classList.contains('repitiendo'), 'un toque sale de la repetición');
assert.deepEqual(errores, []);
console.log(`acostado ok · palanca, bomba, giro a media partida, repetición idéntica (${final.puntos} puntos en ${final.paso} pasos)`);
process.exit(0);
