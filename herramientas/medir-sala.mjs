// Mide cuánto tarda en verse tu movimiento en una sala en línea, como anfitrión y como invitado.
// Dos «teléfonos» (dos hilos con la página real en jsdom, a tiempo real y 60 cuadros por segundo) juegan por una red
// simulada con retraso, variación y mensajes perdidos. Cada tanto uno toca un botón y se cuenta el tiempo hasta el
// primer dibujo en que se nota.
// Uso: JSDOM_DIR=/ruta node herramientas/medir-sala.mjs [juegos=galactica,vitral] [redes=buena,normal,lenta,mala,corte] [segundos=20]
//      RAIZ=/otra/copia/ mide otra versión del sitio.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { createRequire, register } from 'node:module';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// ida = milisegundos de un teléfono al otro; varía = cuánto cambia; pico = de vez en cuando se atora ese tiempo.
const REDES = {
  buena: { ida: 40, varia: 10, pico: 0, pierde: 0 },
  normal: { ida: 90, varia: 30, pico: 0, pierde: 0 },
  lenta: { ida: 200, varia: 60, pico: 250, pierde: 0 },
  mala: { ida: 150, varia: 120, pico: 400, pierde: 0.04 },
  corte: { ida: 90, varia: 30, pico: 0, pierde: 0, corte: 5000 }, // al invitado se le cae la conexión a media partida
};
const raiz = process.env.RAIZ ? pathToFileURL(process.env.RAIZ.replace(/\/?$/, '/')) : new URL('../', import.meta.url);

if (isMainThread) {
  const [juegos = 'galactica,vitral', redes = 'buena,normal,lenta,mala', segundos = '20'] = process.argv.slice(2);
  const num = (l, q) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : NaN; };
  const probar = (juego, red) => new Promise((listo) => {
    const canal = `red-${juego}-${red}`; const base = { juego, red: REDES[red], canal, segundos: Number(segundos), raiz: raiz.href };
    const res = {}; const hilos = []; const crear = (rol, codigo) => {
      const h = new Worker(new URL(import.meta.url), { workerData: { ...base, rol, codigo } }); hilos.push(h);
      h.on('error', (e) => { res.error = `${rol}: ${e.stack}`; fin(); });
      h.on('message', (m) => { if (m.codigo) crear('invitado', m.codigo); else { res[rol] = m; if (res.anfitrion && res.invitado) fin(); } });
    };
    const fin = () => { hilos.forEach((h) => h.terminate()); listo({ juego, red, ...res }); };
    crear('anfitrion');
  });
  const casos = juegos.split(',').flatMap((j) => redes.split(',').map((r) => [j, r]));
  const salida = [];
  for (let k = 0; k < casos.length; k += 4) salida.push(...await Promise.all(casos.slice(k, k + 4).map(([j, r]) => probar(j, r))));
  for (const r of salida) {
    if (r.error) { console.log(`${r.juego} ${r.red}: ${r.error}`); continue; }
    for (const rol of ['anfitrion', 'invitado']) {
      const m = r[rol];
      console.log(`${r.juego.padEnd(11)} ${r.red.padEnd(6)} ${rol.padEnd(9)} toque→verlo: mediana ${String(Math.round(num(m.tardes, 0.5))).padStart(4)} ms, peor de cada 10 ${String(Math.round(num(m.tardes, 0.9))).padStart(4)} ms (${m.tardes.length} toques, ${m.perdidos} sin verse) · cuadros detenidos ${m.detenidos}% · salto máx. del otro ${m.salto} · paso final ${m.pasos} · mensajes/s ${m.mensajes}${m.aviso ? ` · aviso: ${m.aviso}` : ''}`);
    }
  }
  process.exit(0);
}

const { rol, juego, codigo, red, canal, segundos } = workerData;
// La pantalla del juego se cambia por una que solo anota lo que se dibujaría.
register(`data:text/javascript,${encodeURIComponent(`export async function load(u, c, n) { if (/multi\\/[a-z0-9]+\\/dibujo\\.js/.test(u)) return { format: 'module', shortCircuit: true, source: 'export const dibujar = (g, e, C, f, yo) => globalThis.__dibujo(e, yo);' }; return n(u, c); }`)}`);
const req = createRequire(process.env.JSDOM_DIR ? `${process.env.JSDOM_DIR}/` : import.meta.url);
const { JSDOM, VirtualConsole } = req('jsdom');
const base = new URL(workerData.raiz);
const dom = new JSDOM(readFileSync(new URL(`multi/${juego}/index.html`, base), 'utf8'), { url: `https://genesis.prueba/multi/${juego}/${codigo ? `?sala=${codigo}` : ''}`, runScripts: 'outside-only', virtualConsole: new VirtualConsole() });
const w = dom.window; w.scrollTo = () => {};
const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (t[k] = () => ({ addColorStop() {} }))), set: (t, k, v) => { t[k] = v; return true; } });
w.HTMLCanvasElement.prototype.getContext = () => ctx;
let cuadros = []; w.requestAnimationFrame = (f) => { cuadros.push(f); return 1; };
let proximo = performance.now();
setInterval(() => { const t = performance.now(); if (t < proximo) return; while (proximo <= t) proximo += 1000 / 60; const l = cuadros; cuadros = []; for (const f of l) f(performance.now()); }, 2);
for (const k of ['window', 'document', 'localStorage', 'sessionStorage', 'location', 'navigator', 'getComputedStyle', 'requestAnimationFrame', 'HTMLElement', 'history']) Object.defineProperty(globalThis, k, { value: k === 'window' ? w : w[k], configurable: true, writable: true });
globalThis.fetch = async (url) => (String(url).includes('/api/config') ? new Response(JSON.stringify({ url: 'https://prueba.supabase.co', clave: 'x' })) : new Response('{}', { status: 404 }));
let abierto = null; const bus = new BroadcastChannel(canal); let mandados = 0; let ultimaLlegada = 0; const cola = []; let jugandoRed = false;
globalThis.WebSocket = class {
  constructor() { abierto = this; this.readyState = 0; setTimeout(() => { this.readyState = 1; this.onopen(); }, 1); }
  send(texto) {
    const m = JSON.parse(texto);
    if (m.event === 'phx_join') {
      setTimeout(() => this.onmessage({ data: JSON.stringify({ event: 'phx_reply', ref: m.ref, payload: { status: 'ok' } }) }), 1);
      bus.onmessage = (ev) => this.onmessage && this.onmessage({ data: ev.data });
    }
    if (m.event !== 'broadcast') return;
    mandados += 1;
    if (jugandoRed && Math.random() < red.pierde) return;
    // Un WebSocket entrega en orden: lo que se atora atora lo que viene detrás.
    const llega = Math.max(ultimaLlegada, performance.now() + red.ida + (Math.random() * 2 - 1) * red.varia + (Math.random() < 0.01 ? red.pico : 0)); ultimaLlegada = llega;
    const datos = JSON.stringify({ event: 'broadcast', payload: m.payload });
    cola.push(datos); setTimeout(() => bus.postMessage(cola.shift()), llega - performance.now());
  }
  close() { this.readyState = 3; }
};
const mio = { galactica: (e, j) => e.naves[j].x, vitral: (e, j) => e.carriles[j], frente: (e, j) => e.carril[j], rebote: (e, j) => e.x[j], banda: (e, j) => e.jug[j].toque, expedicion: (e, j) => (j === 0 ? e.y : e.agachado), nave: (e, j) => e.jug[j].usar, tripulacion2: (e, j) => e.jug[j].usar }[juego];
let ahoraMio; let antesOtro; let espera = null; const tardes = []; let perdidos = 0; let salto = 0; let detenidos = 0; let dibujos = 0; let pasoPrevio = -1; let midiendo = false;
globalThis.__dibujo = (e, yo) => {
  if (e.n < 2) return;
  ahoraMio = mio(e, yo); const otro = mio(e, 1 - yo);
  if (midiendo) {
    dibujos += 1; if (e.paso === pasoPrevio) detenidos += 1;
    if (typeof otro === 'number' && antesOtro !== undefined) salto = Math.max(salto, Math.abs(otro - antesOtro));
    if (espera && ahoraMio !== espera.valor) { tardes.push(performance.now() - espera.t); espera = null; }
  }
  antesOtro = otro; pasoPrevio = e.paso;
};
const $ = (x) => w.document.getElementById(x); const visible = (x) => !$(x).classList.contains('oculto'); const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
await import(new URL('comun/multi.js', base).href);
if (rol === 'anfitrion') {
  $('crear').click(); while (!visible('espera')) await pausa(5);
  parentPort.postMessage({ codigo: $('sala-codigo').textContent });
  while (w.document.querySelectorAll('#jugadores li').length < 2) await pausa(5);
  jugandoRed = true; $('empezar').click();
} else while (!visible('pantalla')) await pausa(5);
jugandoRed = true;
if (red.corte && rol === 'invitado') setTimeout(() => { const s = abierto; s.readyState = 3; bus.onmessage = null; s.onclose(); }, red.corte);
await pausa(2500); midiendo = true; mandados = 0;
const hasta = performance.now() + segundos * 1000; let lado = 0;
const boton = () => { const l = [...w.document.querySelectorAll('#mandos button')]; return l.filter((b) => ['◀', '▶'].includes(b.textContent))[lado] || l[lado % l.length]; };
while (performance.now() < hasta && !visible('final')) {
  await pausa(450 + Math.random() * 500); if (visible('final')) break;
  const b = boton(); lado = 1 - lado; if (!b) continue;
  espera = { t: performance.now(), valor: ahoraMio };
  b.dispatchEvent(new w.Event('pointerdown', { cancelable: true }));
  for (let k = 0; k < 300 && espera; k += 1) await pausa(5);
  if (espera) { perdidos += 1; espera = null; }
  b.dispatchEvent(new w.Event('pointerup'));
}
parentPort.postMessage({ tardes, perdidos, salto: Math.round(salto * 100) / 100, detenidos: Math.round((100 * detenidos) / Math.max(1, dibujos)), pasos: pasoPrevio, mensajes: Math.round((10 * mandados) / segundos) / 10, aviso: $('aviso').textContent });
