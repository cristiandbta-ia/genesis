// «Cerrar sesión»: a la vista arriba del Perfil y al pie de la portada, solo con cuenta; guarda antes de salir y deja todo como invitado.
import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const { JSDOM } = createRequire(import.meta.url)(process.env.JSDOM_DIR || 'jsdom');
const w = new JSDOM(readFileSync(new URL('../index.html', import.meta.url), 'utf8'), { url: 'https://genesis.test/' }).window; w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
Object.assign(globalThis, { window: w, document: w.document, localStorage: w.localStorage, sessionStorage: w.sessionStorage, location: w.location, history: w.history, CustomEvent: w.CustomEvent, Event: w.Event, Node: w.Node, HTMLElement: w.HTMLElement, FormData: w.FormData, MutationObserver: w.MutationObserver, requestAnimationFrame: (f) => setTimeout(f, 0), matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener: w.addEventListener.bind(w), getComputedStyle: w.getComputedStyle.bind(w) }); w.matchMedia = globalThis.matchMedia;
const pedidos = []; const conToken = [];
globalThis.fetch = async (u, o = {}) => { const b = o.body ? JSON.parse(o.body) : null; pedidos.push([String(u), b]); conToken.push(Boolean((o.headers || {}).Authorization)); const d = String(u).includes('/api/cuenta') ? { perfil: { id: 'yo', nombre: 'PLAYER2', tipo: 'jugador' } } : { activo: true }; return { ok: true, status: 200, json: async () => d }; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms)); const $ = (id) => w.document.getElementById(id);
w.localStorage.setItem('genesis.sesion', JSON.stringify({ access_token: 't', refresh_token: 'r', expira: Date.now() / 1000 + 9999, perfil: { id: 'yo', nombre: 'PLAYER2' } }));
await import('../comun/salon.js'); await espera(60);
const botones = () => [...w.document.querySelectorAll('button,a')].filter((x) => /^Cerrar sesión$/.test(x.textContent)); const aLaVista = () => botones().filter((x) => !x.classList.contains('oculto'));
assert.equal(botones().length, 2, 'uno por lugar'); assert.equal(aLaVista().length, 2);
assert.ok($('servicios').previousElementSibling.matches('button.salida'), 'arriba del Perfil'); const pie = w.document.querySelector('.portada-pie'); assert.ok(pie.contains(botones().find((x) => x.tagName === 'A')));
w.location.hash = '#genesis'; await espera(10); const antes = pedidos.length; pie.lastElementChild.click(); pie.lastElementChild.click(); await espera(120);
assert.equal(w.localStorage.getItem('genesis.sesion'), null); assert.equal(w.location.hash, '#perfil'); assert.equal($('perfil-aviso').textContent, 'Cerraste sesión.'); assert.equal(aLaVista().length, 0, 'sin cuenta no sale'); assert.match($('perfil-cuerpo').textContent, /invitado/); assert.ok($('perfil-gamer').classList.contains('oculto'));
assert.ok(pedidos.slice(antes).some(([, b], k) => b && String(b.accion).startsWith('nube-') && conToken[antes + k]), 'guarda en la cuenta antes de salir');
console.log('cerrar sesión: a la vista en dos lugares, guarda antes de salir y queda como invitado.'); process.exit(0);
