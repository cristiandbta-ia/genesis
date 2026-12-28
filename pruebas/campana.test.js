// La campana y su lista en la barra, con respuestas falsas. JSDOM_DIR apunta a node_modules/jsdom.
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { createRequire } from 'node:module';
const { JSDOM } = createRequire(import.meta.url)(process.env.JSDOM_DIR || 'jsdom');
const w = new JSDOM(readFileSync(new URL('../jugador/index.html', import.meta.url), 'utf8'), { url: 'https://genesis.test/jugador/?u=x', pretendToBeVisual: true }).window; const d = w.document;
for (const k of ['window', 'document', 'localStorage', 'sessionStorage', 'location', 'history', 'CustomEvent', 'Event', 'HTMLElement', 'Node']) Object.defineProperty(globalThis, k, { value: k === 'window' ? w : w[k], configurable: true, writable: true });
w.matchMedia = () => ({ matches: true, addEventListener() {} }); globalThis.matchMedia = w.matchMedia; globalThis.requestAnimationFrame = w.requestAnimationFrame.bind(w);
const poner = (perfil) => w.localStorage.setItem('genesis.sesion', JSON.stringify({ access_token: 't', expira: Date.now() / 1000 + 3600, perfil }));
const espera = () => new Promise((r) => setTimeout(r, 30)); const llamadas = []; let falla = false;
const H = 36e5; const avisos = [{ id: 'a1', nombre: '<b>Ana</b>', nivel: 3, avatar: null, fecha: new Date(Date.now() - 5 * H).toISOString(), nuevo: true, sigo: false, linea: { enLinea: true } }, { id: 'b2', nombre: 'Beto', nivel: 9, avatar: null, fecha: new Date(Date.now() - 80 * H).toISOString(), nuevo: false, sigo: true, linea: { oculta: true } }];
globalThis.fetch = async (u, op = {}) => { const c = op.body ? JSON.parse(op.body) : null; llamadas.push([String(u), c]); const j = falla && c && c.accion === 'seguir' ? { error: 'No se pudo. Inténtalo de nuevo.' } : c && c.accion === 'aqui' ? { activo: true, nuevos: 1, guarda: false } : String(u).includes('avisos=1') ? { activo: true, avisos } : { activo: true }; return { ok: !j.error, status: 200, json: async () => j, text: async () => JSON.stringify(j) }; };

poner({ id: 'yo', nombre: 'Yo' }); const { ponerCampana } = await import('../comun/campana.js'); await espera(); await espera();
const c = d.querySelector('.campana'); assert.ok(c, 'con cuenta hay campana'); assert.equal(c.getAttribute('aria-label'), 'Avisos: 1 nuevo'); assert.equal(c.querySelector('b').textContent, '1');
c.click(); await espera(); await espera(); const p = d.querySelector('.avisos-panel'); const filas = [...p.querySelectorAll('li')];
assert.equal(filas.length, 2); assert.ok(!p.querySelector('li strong b'), 'el nombre va como texto'); assert.match(filas[0].textContent, /<b>Ana<\/b> te sigueHace.5.horas · Nivel 3En línea/); assert.ok(filas[0].className === 'nuevo' && !filas[1].className);
assert.equal(filas[0].querySelector('a').getAttribute('href'), '/jugador/?u=a1'); assert.ok(/Ya son amigos/.test(filas[1].textContent) && !filas[1].querySelector('button') && !/conexión|línea/.test(filas[1].textContent));
assert.ok(c.querySelector('b').hidden && llamadas.some(([, b]) => b && b.accion === 'avisos-vistos') && w.localStorage.getItem('genesis.avisos-vistos'), 'abrir los marca como vistos');
const b = filas[0].querySelector('button'); falla = true; b.click(); await espera(); assert.match(filas[0].textContent, /No se pudo/); assert.ok(!b.disabled);
falla = false; b.click(); await espera(); assert.ok(llamadas.some(([, x]) => x && x.accion === 'seguir' && x.id === 'a1' && x.seguir === true) && /Ya son amigos/.test(filas[0].textContent));
d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' })); assert.ok(!d.querySelector('.avisos-panel') && c.getAttribute('aria-expanded') === 'false');
w.localStorage.removeItem('genesis.sesion'); ponerCampana(); assert.ok(!d.querySelector('.campana'), 'sin cuenta no hay campana');
console.log('campana ok · cifra, lista, seguir, error, marcar vistos y cerrar'); process.exit(0);
