// Prueba de las salas en línea con dos «teléfonos» (dos hilos, cada uno con su página en jsdom).
// Un WebSocket de prueba imita a Supabase Realtime: une al canal y reparte los mensajes «broadcast».
// El anfitrión crea la sala, el invitado entra con el código, juegan tocando botones al azar y al final
// se compara paso a paso que los dos vieron exactamente la misma partida.
// Uso: JSDOM_DIR=/ruta/con/node_modules/jsdom node pruebas/salas.test.js
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const raiz = new URL('../', import.meta.url);

if (isMainThread) {
  const req = createRequire(process.env.JSDOM_DIR ? `${process.env.JSDOM_DIR}/` : import.meta.url);
  try { req('jsdom'); } catch { console.log('salas: se omite (falta jsdom; define JSDOM_DIR)'); process.exit(0); }
  const { MULTI } = await import('../multi/catalogo.js');
  for (const m of MULTI.filter((x) => !x.propia)) {
    const anfitrion = new Worker(new URL(import.meta.url), { workerData: { rol: 'anfitrion', juego: m.id, jsdom: process.env.JSDOM_DIR } });
    let invitado = null;
    const resultados = {};
    await new Promise((listo, falla) => {
      const al = (rol) => (msg) => {
        if (msg.tipo === 'codigo') { invitado = new Worker(new URL(import.meta.url), { workerData: { rol: 'invitado', juego: m.id, codigo: msg.codigo, jsdom: process.env.JSDOM_DIR } }); invitado.on('message', al('invitado')); invitado.on('error', falla); }
        if (msg.tipo === 'listo') { resultados[rol] = msg; if (resultados.anfitrion && resultados.invitado) listo(); }
        if (msg.tipo === 'error') falla(new Error(`${m.id} ${rol}: ${msg.error}`));
      };
      anfitrion.on('message', al('anfitrion')); anfitrion.on('error', falla);
      setTimeout(() => falla(new Error(`${m.id}: la sala no terminó a tiempo`)), 240000);
    });
    await anfitrion.terminate(); await invitado.terminate();
    const a = resultados.anfitrion.fotos; const b = resultados.invitado.fotos;
    if (a.length !== b.length) throw new Error(`${m.id}: el anfitrión vio ${a.length} pasos y el invitado ${b.length}`);
    const distinto = a.findIndex((x, i) => x !== b[i]);
    if (distinto >= 0) throw new Error(`${m.id}: se desincronizaron en el paso ${distinto}`);
    if (!resultados.anfitrion.toquesInvitado) throw new Error(`${m.id}: los toques del invitado no llegaron a la partida`);
    if (!/^[A-Z]{4}-[0-9a-z]{4,24}$/.test(resultados.anfitrion.partida) || resultados.anfitrion.partida !== resultados.invitado.partida) throw new Error(`${m.id}: los dos teléfonos no avisaron la misma partida (${resultados.anfitrion.partida} y ${resultados.invitado.partida})`);
    console.log(`${m.id}: 2 teléfonos, ${a.length} pasos idénticos · ${resultados.anfitrion.final} · invitado: ${resultados.invitado.final}`);
  }
  console.log('salas ok');
  process.exit(0);
}

// ---------- Cada hilo es un teléfono ----------
const { rol, juego, codigo } = workerData;
const req = createRequire(workerData.jsdom ? `${workerData.jsdom}/` : import.meta.url);
const { JSDOM, VirtualConsole } = req('jsdom');
const { foto } = await import('../juegos/motor.js');
const bus = new BroadcastChannel('genesis-salas');
const errores = [];
const vc = new VirtualConsole(); vc.on('jsdomError', (e) => errores.push(e.message));
const ruta = rol === 'invitado' ? `/multi/${juego}/?sala=${codigo}` : `/multi/${juego}/`;
const dom = new JSDOM(readFileSync(new URL(`multi/${juego}/index.html`, raiz), 'utf8'), { url: `https://genesis.prueba${ruta}`, runScripts: 'outside-only', virtualConsole: vc });
const w = dom.window; w.scrollTo = () => {};
const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (t[k] = () => ({ addColorStop() {} }))), set: (t, k, v) => { t[k] = v; return true; } });
w.HTMLCanvasElement.prototype.getContext = () => ctx;
let cuadros = []; w.requestAnimationFrame = (f) => { cuadros.push(f); return 1; };
for (const k of ['window', 'document', 'localStorage', 'sessionStorage', 'location', 'navigator', 'getComputedStyle', 'requestAnimationFrame', 'HTMLElement', 'history']) Object.defineProperty(globalThis, k, { value: k === 'window' ? w : w[k], configurable: true, writable: true });
let partida = null; // lo que cada cuenta avisa al servidor para saber quién jugó con quién
w.localStorage.setItem('genesis.sesion', JSON.stringify({ access_token: 't', expira: Date.now() / 1000 + 36000, perfil: { id: rol, nombre: rol } }));
globalThis.fetch = async (url, op = {}) => {
  if (op.body && String(op.body).includes('"enlinea"')) partida = JSON.parse(op.body).datos.partida;
  if (String(url).includes('/api/config')) return new Response(JSON.stringify({ url: 'https://prueba.supabase.co', clave: 'clave-publica' }));
  return new Response('{}', { status: 404 });
};
// WebSocket de prueba con el protocolo de Realtime (unirse, latido y broadcast entre hilos).
globalThis.WebSocket = class {
  constructor() { this.readyState = 0; setTimeout(() => { this.readyState = 1; this.onopen && this.onopen(); }, 1); }
  send(texto) {
    const m = JSON.parse(texto);
    if (m.event === 'phx_join') { this.topic = m.topic; setTimeout(() => this.onmessage && this.onmessage({ data: JSON.stringify({ event: 'phx_reply', topic: m.topic, ref: m.ref, payload: { status: 'ok', response: {} } }) }), 1); bus.onmessage = (ev) => { if (ev.data.topic === this.topic && this.onmessage) this.onmessage({ data: JSON.stringify({ event: 'broadcast', topic: this.topic, payload: ev.data.payload }) }); }; }
    if (m.event === 'broadcast') bus.postMessage({ topic: m.topic, payload: m.payload });
  }
  close() { this.readyState = 3; }
};
const fotos = [];
let toques = 0;
w.__espiaGenesis = (m, e) => { if (m === 'toque-invitado') toques += 1; else fotos.push(foto(e)); };
const d = w.document; const $ = (x) => d.getElementById(x);
const visible = (x) => !$(x).classList.contains('oculto');
const espera = (ms = 0) => new Promise((r) => setTimeout(r, ms));
try {
  await import(`${new URL('comun/multi.js', raiz)}`);
  await espera(5);
  if (rol === 'anfitrion') {
    $('crear').click();
    for (let k = 0; k < 200 && !visible('espera'); k += 1) await espera(5);
    parentPort.postMessage({ tipo: 'codigo', codigo: $('sala-codigo').textContent });
    for (let k = 0; k < 2000 && d.querySelectorAll('#jugadores li').length < 2; k += 1) await espera(5);
    if (d.querySelectorAll('#jugadores li').length !== 2) throw new Error('el invitado no apareció en la sala');
    $('empezar').click();
  } else {
    for (let k = 0; k < 3000 && !visible('pantalla'); k += 1) await espera(5);
    if (!visible('pantalla')) throw new Error(`no empezó la partida: ${$('aviso').textContent}`);
  }
  // Jugar: cada hilo toca sus botones al azar, con su propio reloj.
  let reloj = 0; let k = 0; let semilla = rol === 'anfitrion' ? 7 : 13;
  const azar = () => { semilla = (semilla * 1103515245 + 12345) % 2147483648; return semilla / 2147483648; };
  for (let vuelta = 0; vuelta < 40000 && !visible('final'); vuelta += 1) {
    const f = cuadros; cuadros = []; reloj += 50; for (const x of f) x(reloj);
    k += 1;
    const botones = [...d.querySelectorAll('#mandos button, .palanca-boton')];
    if (botones.length && azar() < 0.15) { const b = botones[Math.floor(azar() * botones.length)]; b.dispatchEvent(new w.Event('pointerdown', { cancelable: true })); if (azar() < 0.5) b.dispatchEvent(new w.Event('pointerup')); }
    await espera(rol === 'anfitrion' ? 2 : 1);
  }
  if (!visible('final')) throw new Error('la partida no terminó');
  // En la partida del anfitrión, ¿hubo toques del jugador 2 (el invitado)?
  const toquesInvitado = toques;
  for (let k = 0; k < 200 && !partida; k += 1) await espera(5);
  parentPort.postMessage({ tipo: 'listo', fotos, final: `${$('final-titulo').textContent} ${$('final-texto').textContent}`, toquesInvitado, partida, errores });
} catch (err) {
  parentPort.postMessage({ tipo: 'error', error: `${err.message} ${errores.join(' | ')}` });
}
