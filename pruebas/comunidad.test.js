// Juegos de la comunidad: salen al lanzarse por la Incubadora, con su creador; un juego de «Muy pronto» no aparece dos veces ni pierde su Hype.
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const { JSDOM } = await import(process.env.JSDOM_DIR ? `${process.env.JSDOM_DIR}/lib/api.js` : 'jsdom');
process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k'; process.env.SUPABASE_ANON_KEY = 'a';
const { juegoDeEnlace } = await import('../multi/catalogo.js'); const L = 'https://genesis-ebon-nine.vercel.app/multi/mazmorras/';
assert.equal(juegoDeEnlace(L).id, 'mazmorras'); for (const x of ['https://otro.example/multi/mazmorras/', 'https://genesis-ebon-nine.vercel.app/multi/querencia/', 'http://genesis-ebon-nine.vercel.app/multi/mazmorras/', 'nada', null]) assert.equal(juegoDeEnlace(x), null, String(x));
// Servidor: solo lanzados y no externos; con precio no se manda el enlace; un juego del catálogo es del primero que lo lanzó.
let filas = []; let consulta = '';
globalThis.fetch = async (u) => { const r = String(u).includes('/inc_proyectos') ? (consulta = String(u), filas) : String(u).includes('/perfiles') ? [{ id: 'a', nombre_visible: 'PLAYER2' }] : { signedURL: '/ver' }; return { ok: true, status: 200, text: async () => JSON.stringify(r) }; };
const { default: inc } = await import('../api/incubadora.js'); const pide = async () => { const r = { setHeader() {}, status() { return this; }, json(b) { this.b = b; return this; } }; await inc({ method: 'GET', headers: {}, query: { comunidad: '1' } }, r); return r.b; };
const p = { id: 1, titulo: 'Mazmorras Maker', resumen: 'Baja y pelea', genero: 'Acción', creador_id: 'a', precio_juego: 0, enlace_juego: L, portada: null };
assert.deepEqual(await pide(), { activo: true, juegos: [] }); assert.ok(/etapa=eq\.lanzamiento/.test(consulta) && /plataforma\.neq\.externo/.test(consulta));
filas = [p, { ...p, id: 2, titulo: 'Copia', precio_juego: 4 }]; const dos = (await pide()).juegos; assert.deepEqual(dos.map((x) => [x.id, x.juego, x.precio, x.enlace]), [[2, null, 4, null], [1, 'mazmorras', 0, L]]); assert.equal(dos[1].creador, 'PLAYER2');
const { yaSalio } = await import('../api/_lib/comunidad.js'); assert.equal(await yaSalio('mazmorras'), true); assert.equal(await yaSalio('querencia'), false);
// Salón: sin lanzados todo sigue igual; al lanzarse, pasa de «Muy pronto» a la comunidad y se avisa a quien le dio Hype.
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8'); const w = new JSDOM(html, { url: 'https://genesis.test/#salon', pretendToBeVisual: true }).window; const d = w.document;
for (const k of ['document', 'window', 'localStorage', 'location', 'HTMLElement', 'Event', 'CustomEvent', 'FormData', 'MutationObserver']) globalThis[k] = k === 'window' ? w : w[k];
globalThis.addEventListener = w.addEventListener.bind(w); globalThis.requestAnimationFrame = w.requestAnimationFrame.bind(w); w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {}; w.localStorage.setItem('genesis.hype', '["mazmorras"]');
let juegos = []; globalThis.fetch = async (u) => { const x = String(u).includes('comunidad=1') ? (juegos ? { activo: true, juegos } : { activo: false }) : { activo: false, activa: false }; return { ok: true, status: 200, json: async () => x, text: async () => JSON.stringify(x) }; };
const espera = () => new Promise((r) => setTimeout(r, 60)); await import('../comun/salon.js'); await espera();
const seccion = d.getElementById('salon-comunidad'); const oculto = (n) => n.classList.contains('oculto');
assert.ok(oculto(seccion) && !oculto(d.getElementById('pronto-comunidad'))); assert.equal(d.querySelectorAll('.proximo').length, 1); assert.equal(d.querySelectorAll('.hype-aviso').length, 0);
const orden = [...d.querySelectorAll('#salon .maquinas,#salon .proximos')]; assert.equal(orden[orden.length - 1].parentNode, seccion, 'va hasta abajo de los juegos');
const { deLaComunidad, pintarComunidad, yaSalieron, tarjetaComunidad } = await import('../comun/comunidad.js');
juegos = [{ id: 9, juego: null, titulo: 'Otro', resumen: 'De fuera', genero: 'Arcade', creador: 'Ana', precio: 0, enlace: 'https://otro.example/', portada: null }, { ...dos[1] }]; await deLaComunidad(true); await pintarComunidad(seccion);
assert.ok(!oculto(seccion) && oculto(d.getElementById('pronto-comunidad'))); const [a, b] = seccion.querySelectorAll('.maquina'); assert.equal(a.href, 'https://otro.example/'); assert.ok(/noopener/.test(a.rel)); assert.equal(new URL(b.href).pathname, '/multi/mazmorras/'); assert.equal(b.dataset.juego, 'mazmorras'); assert.equal(seccion.querySelectorAll('.like').length, 1); assert.equal(seccion.querySelector('.like').dataset.like, 'mazmorras'); assert.ok(/De PLAYER2/.test(b.textContent));
assert.ok(tarjetaComunidad({ ...juegos[1], precio: 5, enlace: null }).querySelector('a').href.endsWith('/#incubadora-1'), 'con precio, a su página');
w.dispatchEvent(new w.Event('hashchange')); assert.deepEqual(await yaSalieron(), ['mazmorras']); juegos = null; await deLaComunidad(true); assert.deepEqual(await yaSalieron(), ['mazmorras'], 'sin conexión no regresa a Muy pronto');
// Otra visita, ya lanzado.
juegos = [dos[1]]; await deLaComunidad(true); await import('../comun/salon.js?otra'); await espera();
assert.equal(d.querySelectorAll('.proximo').length, 0); assert.equal(d.querySelectorAll('#salon-comunidad .maquina').length, 1); assert.equal(d.querySelectorAll('#propios [data-juego="mazmorras"]').length, 0); assert.ok(/Mazmorras Maker ya salió completo/.test(d.querySelector('.hype-aviso').textContent));
console.log('comunidad ok · sale al lanzarse, hasta abajo, con su creador; no se repite ni pierde su Hype'); process.exit(0);
