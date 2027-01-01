// Subir de nivel se festeja una vez: nada en un dispositivo nuevo, nada repetido en otro, y lo que subió en otro momento sale una sola vez.
import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const { JSDOM } = createRequire(import.meta.url)(process.env.JSDOM_DIR || 'jsdom');
const { nivelDe, estadoVacio } = await import('../comun/progreso.js');
const xpDe = (n) => { let x = 0; while (nivelDe(x).nivel < n) x += 5; return x; };
const cuentas = { ana: { nivel: 29, visto: null }, beto: { nivel: 12, visto: null } };
const cuerpo = '<span id="hud-monedas"></span><span id="hud-doradas"></span><span id="hud-dorada"></span><span id="hud-dorada-item"></span><b id="hud-nivel"></b><span id="hud-nombre"></span>';
let ganchoGet = null; let sinRed = false;
globalThis.fetch = async (u, o = {}) => {
  if (sinRed) throw new Error('sin red');
  const quien = String((o.headers || {}).Authorization || '').replace('Bearer ', ''); const c = cuentas[quien]; const ok = (d) => ({ ok: true, json: async () => d });
  if (!String(u).startsWith('/api/progreso')) return ok({ activo: true, saldo: 9, dorada: true });
  const b = o.body ? JSON.parse(o.body) : null; if (!c) return ok({ activo: true, sinCuenta: true });
  if (!b) { const r = { activo: true, ...nivelDe(xpDe(c.nivel)), nivelVisto: c.visto }; if (ganchoGet) await ganchoGet(); return ok(r); }
  if (b.accion === 'nivel-visto') c.visto = c.nivel;
  if (b.accion === 'unir') { const antes = nivelDe(xpDe(c.nivel)); c.nivel = c.trasUnir || c.nivel; return ok({ activo: true, xp: c.trasUnir ? 5 : 0, detalle: [], insignias: [], antes, ahora: nivelDe(xpDe(c.nivel)) }); }
  return ok({ activo: true, ok: true });
};
const espera = (ms = 15) => new Promise((r) => setTimeout(r, ms));
// Cada dispositivo es una página con su propia memoria; «abrir» es volver a cargarla.
const dispositivo = () => new JSDOM(cuerpo, { url: 'https://genesis.test/' }).window;
let vez = 0;
async function abrir(w) {
  Object.assign(globalThis, { window: w, document: w.document, localStorage: w.localStorage, location: w.location, CustomEvent: w.CustomEvent });
  w.document.querySelectorAll('.pantalla-nivel').forEach((x) => { x._parar(); x.remove(); });
  const m = await import(`../comun/barra.js?v=${vez += 1}`); await espera(); return m;
}
const sesion = (w, id) => (id ? w.localStorage.setItem('genesis.sesion', JSON.stringify({ access_token: id, refresh_token: 'r', expires_at: 9e12, expira: 9e12, perfil: { id, nombre: id } })) : w.localStorage.removeItem('genesis.sesion'));
const festejo = (w) => { const p = w.document.querySelector('.pantalla-nivel-salto'); const t = p && p.getAttribute('aria-label'); w.document.querySelectorAll('.pantalla-nivel').forEach((x) => { x._parar(); x.remove(); }); return t; };
const nivel = (w) => w.document.getElementById('hud-nivel').textContent;

// 1. Dispositivo nuevo: primero sin cuenta (nivel 1), luego entra a la suya (29). Directo.
const tel = dispositivo(); let m = await abrir(tel); assert.equal(nivel(tel), 'Nv 1'); sesion(tel, 'ana'); await m.refrescarBarra(); assert.equal(nivel(tel), 'Nv 29'); assert.equal(festejo(tel), null, 'nuevo: sin festejo'); await espera(); assert.equal(cuentas.ana.visto, 29);
// Lo que fallaba: sin conexión, el nivel de este teléfono (1) quedaba como el de la cuenta y luego «subía» al 29.
{ const w = dispositivo(); sesion(w, 'ana'); sinRed = true; m = await abrir(w); sinRed = false; await m.refrescarBarra(); assert.equal(nivel(w), 'Nv 29'); assert.equal(festejo(w), null, 'sin red al abrir');
  m.nivelDeResultado({ delTelefono: true, antes: nivelDe(0), ahora: nivelDe(0) }); await m.refrescarBarra(); assert.equal(festejo(w), null, 'un resultado del teléfono no es de la cuenta'); }
// Una lectura de invitado que llega tarde, ya con la cuenta puesta, no cuenta.
{ const w = dispositivo(); m = await abrir(w); const p = m.refrescarBarra(); sesion(w, 'ana'); await Promise.all([p, m.refrescarBarra()]); await m.refrescarBarra(); assert.equal(nivel(w), 'Nv 29'); assert.equal(festejo(w), null, 'lectura tardía'); }
// 2. Jugando: igual que siempre. Y no se repite al ponerse al día ni en el otro dispositivo.
const pc = dispositivo(); sesion(pc, 'ana'); await abrir(pc); assert.equal(festejo(pc), null);
m = await abrir(tel); cuentas.ana.nivel = 30; m.nivelDeResultado({ antes: nivelDe(xpDe(29)), ahora: nivelDe(xpDe(30)) }); assert.equal(festejo(tel), 'Del nivel 29 al nivel 30'); await espera(); await m.refrescarBarra(); assert.equal(festejo(tel), null, 'una sola vez'); assert.equal(cuentas.ana.visto, 30);
await abrir(pc); assert.equal(nivel(pc), 'Nv 30'); assert.equal(festejo(pc), null, 'ya lo festejó en el teléfono');
// 3. Subió mientras no estaba: una vez, desde el último que vio, aunque el dispositivo sea nuevo.
cuentas.ana.nivel = 32; const otro = dispositivo(); sesion(otro, 'ana'); await abrir(otro); assert.equal(festejo(otro), 'Del nivel 30 al nivel 32'); await espera(); await abrir(otro); assert.equal(festejo(otro), null); await abrir(tel); assert.equal(festejo(tel), null); assert.equal(nivel(tel), 'Nv 32');
// 4. Cambio de cuenta en el mismo teléfono, con el mismo nombre o con otro.
m = await abrir(tel); sesion(tel, 'beto'); await m.refrescarBarra(); assert.equal(nivel(tel), 'Nv 12'); assert.equal(festejo(tel), null); sesion(tel, 'ana'); await m.refrescarBarra(); assert.equal(nivel(tel), 'Nv 32'); assert.equal(festejo(tel), null, 'de 12 a 32 no es subir'); sesion(tel, null); await m.refrescarBarra(); assert.equal(nivel(tel), 'Nv 1'); assert.equal(festejo(tel), null);
// 5. Invitado que entra: lo que ya vio aquí no se repite; si de verdad sube, sí.
for (const [aqui, antes, despues, sale] of [[5, 1, 5, null], [5, 3, 5, null], [1, 29, 30, 'Del nivel 29 al nivel 30'], [2, 1, 4, 'Del nivel 2 al nivel 4']]) {
  const w = dispositivo(); w.localStorage.setItem('genesis.progreso', JSON.stringify({ ...estadoVacio(), xp: xpDe(aqui) })); m = await abrir(w); assert.equal(nivel(w), `Nv ${aqui}`); assert.equal(festejo(w), null);
  cuentas.caro = { nivel: antes, visto: antes === 1 ? null : antes, trasUnir: despues }; sesion(w, 'caro'); w.localStorage.setItem(`genesis.por-unir.u.${JSON.parse(w.localStorage.getItem('genesis.sesion')).perfil.id}`, w.localStorage.getItem('genesis.progreso')); const { unirAlEntrar } = await import('../comun/progreso-cliente.js'); await unirAlEntrar(); await espera(); const f = festejo(w); await m.refrescarBarra(); assert.equal(f, sale, `${aqui}, ${antes} a ${despues}`); assert.equal(festejo(w), null, 'y no se repite'); assert.equal(nivel(w), `Nv ${despues}`); }
// 6. Si una partida termina mientras se lee la cuenta, manda el resultado, que es más nuevo. Y al reiniciar la beta, el nivel baja sin quedarse mudo.
{ const w = dispositivo(); sesion(w, 'ana'); m = await abrir(w); ganchoGet = async () => { ganchoGet = null; cuentas.ana.nivel = 33; m.nivelDeResultado({ antes: nivelDe(xpDe(32)), ahora: nivelDe(xpDe(33)) }); }; await m.refrescarBarra(); assert.equal(nivel(w), 'Nv 33'); assert.equal(festejo(w), 'Del nivel 32 al nivel 33'); await m.refrescarBarra(); assert.equal(festejo(w), null);
  cuentas.ana = { nivel: 1, visto: 33 }; await abrir(w); assert.equal(nivel(w), 'Nv 1'); await espera(); assert.equal(cuentas.ana.visto, 1); cuentas.ana.nivel = 2; m = await abrir(w); assert.equal(festejo(w), 'Del nivel 1 al nivel 2'); }
// 7. Muchos niveles de golpe: corto, y termina en el nivel nuevo.
{ const w = dispositivo(); await abrir(w); const { pantallaNivel, TIEMPOS } = await import('../comun/avisos.js'); Object.assign(TIEMPOS, { llenar: 60, festejo: 20, final: 20 }); pantallaNivel(1, 29, { inicio: 0, fin: 0.5 }); await espera(480); const d = w.document; assert.equal(d.querySelector('.pantalla-nivel-a b').textContent, '29'); assert.equal(d.querySelector('.pantalla-nivel-relleno').style.width, '50%'); }
console.log('niveles: nuevo, dos dispositivos, cambio de cuenta, invitado y subidas de verdad, bien.'); process.exit(0);
