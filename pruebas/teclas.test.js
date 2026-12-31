// Teclas de los arcade: el menú enseña solo teclas que de verdad mueven el juego, y ninguna mueve la página ni aprieta un botón.
// Uso: JSDOM_DIR=/ruta/con/node_modules/jsdom node pruebas/teclas.test.js   (abre cada máquina en su propio proceso)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { RANKEABLES, juegoPorId } from '../juegos/catalogo.js';
import { mapaDeTeclas, letra, MENU } from '../comun/teclas.js';
import { simular } from '../juegos/motor.js';
const id = process.argv[2];
if (!id) {
  const esperadas = { salto: ['s', ' '], torre: ['s', ' '], carrera: ['ArrowLeft', 'a', 'ArrowRight', 'd'], meteoros: ['ArrowLeft', 'a', ' ', 'ArrowRight', 'd'], ritmo: ['ArrowLeft', 'a', 'ArrowDown', 's', 'ArrowRight', 'd'] };
  for (const j of RANKEABLES) {
    const mapa = mapaDeTeclas(j), m = MENU[j.id]; assert(m, `${j.id}: falta su menú de teclas`);
    assert.deepEqual(m.acciones.flatMap((a) => a.teclas), esperadas[j.id]);
    for (const a of m.acciones) { const manda = new Set(a.teclas.map((t) => mapa[t])); assert.equal(manda.size, 1, `${j.id}: «${a.hace}» manda acciones distintas`); assert(j.controles.some((c) => manda.has(c.accion)), `${j.id}: «${a.hace}» no es un control del juego`); }
    assert(!/toca/i.test(m.texto), `${j.id}: en computadora no se habla de tocar`);
  }
  for (const [j, t, a] of [['salto', 'ArrowUp', 1], ['salto', 'Enter', 1], ['salto', 'w', 1], ['meteoros', 'ArrowUp', 2], ['meteoros', 'w', 2], ['ritmo', 'j', 43], ['ritmo', 'k', 44], ['ritmo', 'l', 45], ['ruta-neon', 's', juegoPorId('ruta-neon').controles.find((c) => c.teclas).accion]]) assert.equal(mapaDeTeclas(juegoPorId(j))[t], a, `${j}: «${t}» debe seguir sirviendo`);
  assert.equal(letra('S'), 's'); assert.equal(letra('ArrowUp'), 'ArrowUp');
  const uno = (j) => new Promise((listo) => { const p = spawn(process.execPath, [fileURLToPath(import.meta.url), j], { stdio: 'inherit' }); p.on('exit', (c) => listo([j, c])); });
  for (const [j, c] of await Promise.all(RANKEABLES.map((j) => uno(j.id)))) assert.equal(c, 0, `${j}: falló en la página`);
  console.log('teclas ok'); process.exit(0);
}

const req = createRequire(process.env.JSDOM_DIR ? `${process.env.JSDOM_DIR}/` : import.meta.url);
let JSDOM; try { ({ JSDOM } = req('jsdom')); } catch { console.log(`teclas: se omite ${id} (falta jsdom; define JSDOM_DIR)`); process.exit(0); }
const sim = await import(`../juegos/${id}/sim.js`);
const html = readFileSync(new URL(`../juegos/${id}/index.html`, import.meta.url), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
const w = new JSDOM(html, { url: `https://genesis.prueba/juegos/${id}/`, pretendToBeVisual: false }).window;
const errores = []; w.addEventListener('error', (e) => errores.push(e.message));
const ctx = new Proxy({ createImageData: (a, b) => ({ width: a, height: b, data: new Uint8ClampedArray(a * b * 4) }) }, { get: (t, k) => (k in t ? t[k] : (t[k] = () => ({ addColorStop() {} }))), set: (t, k, v) => { t[k] = v; return true; } });
w.HTMLCanvasElement.prototype.getContext = () => ctx; w.scrollTo = () => {};
w.matchMedia = (q) => ({ matches: /hover:hover/.test(q), addEventListener() {} }); // una computadora
let cuadros = []; let ahora = 0; let vivo = null; w.__espiaGenesis = (de, e) => { vivo = e; };
Object.defineProperty(globalThis, 'performance', { value: { now: () => ahora }, configurable: true });
for (const k of ['document', 'localStorage', 'sessionStorage', 'location', 'navigator', 'getComputedStyle', 'HTMLElement', 'Event']) Object.defineProperty(globalThis, k, { value: w[k], configurable: true, writable: true });
globalThis.window = w; globalThis.requestAnimationFrame = (f) => { cuadros.push(f); return cuadros.length; }; globalThis.fetch = async () => { throw new Error('sin red'); };
globalThis.Image ??= class { set src(_) { /* nada */ } }; globalThis.Path2D ??= class { addPath() {} };
const d = w.document, $ = (x) => d.getElementById(x), respiro = () => new Promise((r) => setTimeout(r, 0));
const avanzar = async (n) => { for (let i = 0; i < n; i += 1) { ahora += 1000 / 60; const c = cuadros; cuadros = []; for (const f of c) f(ahora); if (i % 50 === 0) await respiro(); } await respiro(); };
const pulsa = (key, tipo = 'keydown', extra = {}) => { const ev = new w.KeyboardEvent(tipo, { key, bubbles: true, cancelable: true, ...extra }); (d.activeElement || d.body).dispatchEvent(ev); return ev.defaultPrevented; };

await import('../comun/maquina.js'); for (let i = 0; i < 40 && $('inicio').classList.contains('oculto'); i += 1) await respiro();
const menu = $('inicio').querySelector('.menu-teclas'); assert(menu && $('inicio').classList.contains('con-teclas'), 'el menú sale antes de jugar');
assert.deepEqual([...menu.querySelectorAll('.tecla-hace')].map((x) => x.textContent), MENU[id].acciones.map((a) => a.hace));
assert.equal($('inicio-texto').textContent, juegoPorId(id).ayuda, 'en teléfono sigue la ayuda de siempre'); assert.equal($('inicio-teclas').textContent, MENU[id].texto);
if (MENU[id].escena) { const [s, e, p] = MENU[id].escena; const x = simular(sim, s, e, p); assert(!x.fin && x.paso === p, 'la escena de muestra no se acaba antes'); }
// Antes de jugar, Espacio no baja la página ni cobra nada.
const saldo = $('modo').textContent; assert.equal(pulsa(' '), true); await avanzar(5); assert.equal(vivo, null); assert.equal($('modo').textContent, saldo);

$('empezar').focus(); $('empezar').click(); for (let i = 0; i < 12; i += 1) await respiro(); await avanzar(2);
assert(vivo && !vivo.fin, 'la partida empezó'); assert.equal(d.activeElement, d.body, 'ningún botón se queda con el foco');
const { repeticiones } = await import('../comun/genesis.js'); const mapa = mapaDeTeclas(juegoPorId(id)); const mandadas = [];
for (const a of MENU[id].acciones) for (const t of a.teclas) {
  for (const k of t.length === 1 && t !== ' ' ? [t, t.toUpperCase()] : [t]) {
    if (vivo.fin || (id === 'torre' && mandadas.length)) continue; // en Torre, soltar a ciegas acaba la partida: basta una
    assert.equal(pulsa(k), true, `«${k}» no debe mover la página`); mandadas.push(mapa[t]); assert.equal(pulsa(k, 'keydown', { repeat: true }), true); // dejarla apretada no repite
    await avanzar(1); assert.equal(pulsa(k, 'keyup'), true, `al soltar «${k}» no se aprieta nada`); const c = juegoPorId(id).controles.find((x) => x.accion === mapa[t]); if (c.soltar) mandadas.push(c.soltar); await avanzar(2);
  }
}
assert.equal(pulsa('s', 'keydown', { ctrlKey: true }), false, 'los atajos del navegador siguen'); assert.equal(pulsa('q'), false);
// Hasta el final, sin tocar nada más; la partida guardada lleva justo lo que se apretó.
if (id === 'torre') { await avanzar(40); pulsa(' '); mandadas.push(1); await avanzar(2); for (let i = 0; i < 60 && !vivo.fin; i += 1) { pulsa('S'); mandadas.push(1); await avanzar(7); } if (vivo.fin) while (mandadas.length > (repeticiones.lista()[0]?.e.length ?? 0)) mandadas.pop(); }
for (let i = 0; i < 9000 && !vivo.fin; i += 1) await avanzar(3);
assert(vivo.fin, 'la partida termina'); const cerca = pulsa(MENU[id].acciones[0].teclas[0]); assert.equal(cerca, true, 'recién terminada, la tecla no mueve la página ni aprieta lo que acaba de salir'); await respiro();
const r = repeticiones.lista()[0]; assert.deepEqual(r.e.map((x) => x[1]), mandadas); assert.equal(simular(sim, r.s, r.e).puntos, vivo.puntos, 'el puntaje es el mismo al repetirla');
assert.deepEqual(errores, []); console.log(`teclas · ${id}: ${mandadas.length} pulsaciones guardadas, ${vivo.puntos} puntos y repetición idéntica`); process.exit(0);
