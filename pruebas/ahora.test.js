// «Jugando ahora»: la página del juego avisa a los 10 s y cada 2 min mientras se ve y se toca; deja de avisar oculta o sin tocar.
import assert from 'node:assert/strict'; import { mock } from 'node:test'; import { createRequire } from 'node:module';
const { JSDOM } = createRequire(import.meta.url)(process.env.JSDOM_DIR || 'jsdom');
const w = new JSDOM('<body></body>', { url: 'https://genesis.test/multi/descerebrados/' }).window; let oculta = false; Object.defineProperty(w.document, 'hidden', { get: () => oculta });
Object.assign(globalThis, { window: w, document: w.document, localStorage: w.localStorage, sessionStorage: w.sessionStorage, location: w.location, addEventListener: w.addEventListener.bind(w) });
const L = []; globalThis.fetch = async (u, o) => { L.push(JSON.parse(o.body)); return { ok: true, json: async () => ({ ok: true }) }; };
mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: Date.parse('2026-12-31T18:00:00Z') });
const { jugo, contarDeAntes } = await import('../comun/jugadores.js'); const { cuenta } = await import('../comun/genesis.js'); const ya = async () => { for (let i = 0; i < 9; i += 1) await Promise.resolve(); };
const pasa = async (s) => { for (let i = 0; i < s; i += 5) { mock.timers.tick(5000); await ya(); } }; const toca = () => w.dispatchEvent(new w.Event('pointerdown'));
// Contar lo jugado antes manda una sola señal: no parece que esté jugando.
w.localStorage.setItem('descerebrados.v1', JSON.stringify({ hoja: { batallas: 2 } })); await contarDeAntes(); assert.equal(L.length, 1); await pasa(200); assert.equal(L.length, 1);
await jugo('descerebrados'); await ya(); assert.equal(L.length, 1, 'ya se contó hoy'); await pasa(10); assert.equal(L.length, 2); assert.deepEqual([L[1].accion, L[1].juego], ['jugo', 'descerebrados']);
await jugo('descerebrados'); toca(); await pasa(110); assert.equal(L.length, 3, 'otra partida no duplica el aviso'); toca(); await pasa(120); assert.equal(L.length, 4);
await pasa(600); assert.ok(L.length <= 5, 'sin tocar deja de avisar'); const n = L.length; toca(); oculta = true; await pasa(120); assert.equal(L.length, n, 'oculta no avisa'); oculta = false; toca(); await pasa(120); assert.equal(L.length, n + 1);
// Sin cuenta en un teléfono que ya contó con cuenta: no se vuelve otra persona.
const c = JSON.parse(w.localStorage.getItem('genesis.conto')); c.descerebrados.c = 1; w.localStorage.setItem('genesis.conto', JSON.stringify(c)); toca(); await pasa(120); assert.equal(L.length, n + 1);
cuenta.actual = () => ({ perfil: { id: 'yo' } }); toca(); await pasa(120); assert.equal(L.length, n + 2);
console.log('jugando ahora: avisa solo mientras se juega.'); process.exit(0);
