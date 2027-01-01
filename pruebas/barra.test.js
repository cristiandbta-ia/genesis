// La plata, la dorada y el nivel nunca se salen del panel de la barra: si no caben, el renglón se junta y luego el nivel baja junto al nombre.
import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const { JSDOM } = createRequire(import.meta.url)(process.env.JSDOM_DIR || 'jsdom');
const leer = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const barra = leer('../index.html').match(/<header class="barra">[\s\S]*?<\/header>/)[0];
const w = new JSDOM(barra, { url: 'https://genesis.test/' }).window; const d = w.document; const avisan = [];
globalThis.fetch = async () => { throw new Error('sin red'); };
globalThis.ResizeObserver = class { constructor(f) { avisan.push(f); } observe() {} };
Object.assign(globalThis, { window: w, document: d, localStorage: w.localStorage, location: w.location, CustomEvent: w.CustomEvent, getComputedStyle: () => ({ paddingLeft: '10px' }) });
// jsdom no acomoda cajas: aquí el panel mide `hay` y el renglón pide según las cifras y el modo; lo que no cabe sale por la izquierda, como en el navegador.
let hay = 300; const hud = d.querySelector('.hud'); const plata = hud.querySelector('.hud-item');
const pide = () => { const n = d.getElementById('hud-monedas').textContent.length * 9 + 100; return hud.classList.contains('hud-doble') ? n * 0.6 : hud.classList.contains('hud-junta') ? n * 0.8 : n; };
Object.defineProperty(hud, 'offsetWidth', { get: () => hay });
const fila = d.querySelector('.barra'); let medida = 0;
hud.getBoundingClientRect = () => { medida += fila.classList.contains('midiendo') ? 0 : 1; return { left: 400 - hay, right: 400, width: hay }; }; plata.getBoundingClientRect = () => ({ left: 390 - pide() });
const modo = () => hud.className.replace('hud', '').trim();
const { actualizarBarra } = await import('../comun/barra.js');
actualizarBarra({ monedas: 435, doradas: 1, nivel: 6 }); assert.equal(modo(), '', 'con lugar queda como siempre');
hay = 170; actualizarBarra({ monedas: 16924 }); assert.equal(modo(), 'hud-junta', 'si no cabe, se junta');
hay = 130; actualizarBarra({ monedas: 123456 }); assert.equal(modo(), 'hud-junta hud-doble', 'si aún no cabe, baja el nivel');
assert.equal(d.getElementById('hud-monedas').textContent, '123,456', 'la cifra va completa');
assert.equal(avisan.length, 1, 'un solo vigilante'); hay = 300; avisan[0](); assert.equal(modo(), '', 'al girar el teléfono vuelve a lo normal');
assert.equal(medida, 0, 'siempre se mide con la maquinita a la vista'); assert.ok(!fila.classList.contains('midiendo')); assert.equal(hud.style.maxWidth, '300px', 'y ese ancho vale en todas las secciones');
// El panel toma el lugar libre: un tope fijo contaba la maquinita aunque estuviera escondida y dejaba la plata afuera.
const css = leer('../comun/identidad.css'); assert.match(css, /\.hud\{box-sizing:border-box;flex:0 1 auto;min-width:0;/); assert.match(css, /\.barra\.midiendo \.ir-salon\.solo-perfil\{display:grid\}/); assert.ok(!/\.hud\{[^}]*max-width/.test(css), 'el panel no lleva tope fijo');
console.log('ok barra'); process.exit(0);
