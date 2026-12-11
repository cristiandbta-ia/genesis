// Prueba de la interfaz en un navegador simulado (jsdom): juega cada máquina tocando sus botones,
// mira la repetición y comprueba que cada cuadro es idéntico a la partida. También recorre las pestañas.
// Uso: JSDOM_DIR=/ruta/con/node_modules/jsdom node pruebas/interfaz.test.js
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const raiz = new URL('../', import.meta.url);
const req = createRequire(process.env.JSDOM_DIR ? `${process.env.JSDOM_DIR}/` : import.meta.url);
let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = req('jsdom')); } catch { console.log('interfaz: se omite (falta jsdom; define JSDOM_DIR)'); process.exit(0); }

process.env.RETO_SECRETO = 'x'.repeat(40);
const api = {
  '/api/partida/iniciar': (await import('../api/partida/iniciar.js')).default,
  '/api/partida/enviar': (await import('../api/partida/enviar.js')).default,
  '/api/tabla': (await import('../api/tabla.js')).default,
  '/api/repeticion': (await import('../api/repeticion.js')).default,
};
const { JUEGOS } = await import('../juegos/catalogo.js');
const { foto } = await import('../juegos/motor.js');

const errores = []; const navegaciones = [];
let cuadros = []; let reloj = 0;
function pagina(ruta, html) {
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => { if (/navigation/.test(e.message)) navegaciones.push(ruta); else errores.push(`${ruta}: ${e.message}`); });
  vc.on('error', (e) => errores.push(`${ruta}: ${e}`));
  const dom = new JSDOM(html, { url: `https://genesis.prueba${ruta}`, runScripts: 'outside-only', virtualConsole: vc });
  const w = dom.window; w.scrollTo = () => {};
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (t[k] = () => ({ addColorStop() {} }))), set: (t, k, v) => { t[k] = v; return true; } });
  w.HTMLCanvasElement.prototype.getContext = () => ctx;
  w.requestAnimationFrame = (f) => { cuadros.push(f); return cuadros.length; };
  w.addEventListener('error', (ev) => errores.push(`${ruta}: ${ev.message}`));
  for (const k of ['window', 'document', 'localStorage', 'sessionStorage', 'location', 'navigator', 'getComputedStyle', 'requestAnimationFrame', 'HTMLElement', 'FormData', 'Event']) {
    Object.defineProperty(globalThis, k, { value: k === 'window' ? w : w[k], configurable: true, writable: true });
  }
  globalThis.fetch = async (url, op = {}) => {
    const u = new URL(url, w.location.href);
    if (u.pathname === '/config/anuncios.json') return new Response(readFileSync(new URL('config/anuncios.json', raiz)));
    const fn = api[u.pathname];
    if (!fn) throw new Error(`sin ruta ${u.pathname}`);
    const r = { code: 200, body: null, setHeader() {} };
    r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; };
    await fn({ method: op.method || 'GET', headers: op.headers || {}, query: Object.fromEntries(u.searchParams), body: op.body ? JSON.parse(op.body) : undefined }, r);
    return new Response(JSON.stringify(r.body), { status: r.code });
  };
  return w;
}
const espera = () => new Promise((r) => setTimeout(r, 0));
async function bombear(n, hasta = () => false) {
  for (let k = 0; k < n && !hasta(); k += 1) {
    const f = cuadros; cuadros = []; reloj += 100;
    for (const x of f) x(reloj);
    await espera();
  }
}
const visible = (w, id) => !w.document.getElementById(id).classList.contains('oculto');
let carga = 0;

async function probarMaquina(j, ruta, tocar) {
  const html = readFileSync(new URL(`juegos/${j.id}/index.html`, raiz), 'utf8');
  const w = pagina(ruta, html);
  const fotos = { juego: [], repeticion: [] };
  w.__espiaGenesis = (m, e) => fotos[m].push(foto(e));
  await import(`${new URL('comun/maquina.js', raiz)}?c=${carga += 1}`);
  await espera();
  return { w, fotos };
}

for (const j of JUEGOS) {
  // 1) Partida libre tocando los botones de la máquina.
  const { w, fotos } = await probarMaquina(j, `/juegos/${j.id}/`);
  const d = w.document;
  if (!visible(w, 'inicio')) throw new Error(`${j.id}: no mostró la pantalla de inicio`);
  d.getElementById('empezar').click();
  await espera(); await espera();
  const botones = [...d.querySelectorAll('#mandos button')];
  if (botones.length !== j.controles.length) throw new Error(`${j.id}: faltan botones`);
  let k = 0;
  await bombear(2000, () => {
    k += 1;
    if (k % 3 === 0) botones[k % botones.length].dispatchEvent(new w.Event('pointerdown', { cancelable: true }));
    return visible(w, 'final');
  });
  if (!visible(w, 'final')) throw new Error(`${j.id}: la partida no terminó`);
  const guardadas = JSON.parse(w.localStorage.getItem('genesis.repes'));
  const g = guardadas[0];
  if (!g || g.j !== j.id || !g.e.length) throw new Error(`${j.id}: no guardó la repetición con movimientos`);
  // 2) «Ver repetición»: los mismos objetos en los mismos lugares, cuadro a cuadro.
  d.getElementById('ver').click();
  await bombear(2000, () => !d.getElementById('ver').disabled);
  if (fotos.repeticion.length !== fotos.juego.length || fotos.repeticion.some((x, i) => x !== fotos.juego[i])) throw new Error(`${j.id}: la repetición no es idéntica`);
  if (!/idéntica/.test(d.getElementById('aviso').textContent)) throw new Error(`${j.id}: no confirmó la repetición: ${d.getElementById('aviso').textContent}`);
  // 3) Ver dos veces seguidas no mezcla dos partidas.
  d.getElementById('ver').disabled = false; d.getElementById('ver').click(); await bombear(3); d.getElementById('ver').disabled = false; d.getElementById('ver').click();
  fotos.repeticion = [];
  await bombear(2000, () => !d.getElementById('ver').disabled);
  if (fotos.repeticion.some((x, i) => x !== fotos.juego[fotos.juego.length - fotos.repeticion.length + i])) throw new Error(`${j.id}: dos repeticiones se mezclaron`);
  // 4) El enlace para compartir abre la misma partida.
  const enlace = `/juegos/${j.id}/?modo=ver#r=${Buffer.from(JSON.stringify({ s: g.s, e: g.e })).toString('base64url')}`;
  const otra = await probarMaquina(j, enlace);
  await bombear(2000, () => visible(otra.w, 'final'));
  if (otra.fotos.repeticion.length !== fotos.juego.length || otra.fotos.repeticion.some((x, i) => x !== fotos.juego[i])) throw new Error(`${j.id}: el enlace no repite igual ${otra.fotos.repeticion.length} vs ${fotos.juego.length} final=${visible(otra.w,"final")} aviso=${otra.w.document.getElementById("aviso").textContent} t=${otra.w.document.getElementById("final-texto").textContent}`);
  console.log(`${j.id}: jugó ${g.puntos} puntos en ${Math.round(fotos.juego.length / 60)} s con ${g.e.length} toques; repetición idéntica`);
}

// Reto del día: redirige a la máquina de hoy si entras por otra.
{
  const { w } = await probarMaquina(JUEGOS[0], '/juegos/fichas/?modo=reto');
  w.document.getElementById('empezar').click();
  for (let k = 0; k < 6; k += 1) await espera();
  const { juegoDelDia } = await import('../juegos/catalogo.js');
  const { hoy } = await import('../api/_lib/firma.js');
  if (juegoDelDia(hoy()) !== 'fichas' && !navegaciones.includes('/juegos/fichas/?modo=reto')) throw new Error('el reto no llevó a la máquina del día');
  console.log(`reto: lleva a la máquina del día (${juegoDelDia(hoy())})`);
}

// Salón: pestañas reales.
{
  const html = readFileSync(new URL('index.html', raiz), 'utf8');
  const w = pagina('/', html); const d = w.document;
  await import(`${new URL('comun/salon.js', raiz)}?c=${carga += 1}`);
  await espera(); await espera();
  const vis = () => ['salon', 'tabla', 'repeticiones', 'perfil'].filter((x) => !d.getElementById(x).classList.contains('oculto'));
  if (vis().join() !== 'salon') throw new Error('salón no es la pestaña inicial: ' + vis());
  if (d.querySelectorAll('#maquinas a.maquina').length !== JUEGOS.length) throw new Error('faltan máquinas en el salón');
  if (!/\/juegos\/\w+\/\?modo=reto/.test(d.getElementById('reto-boton').href)) throw new Error('reto sin enlace');
  for (const p of ['tabla', 'repeticiones', 'perfil', 'salon']) {
    w.location.hash = `#${p}`; await new Promise((r) => setTimeout(r, 5)); await espera();
    if (vis().join() !== p) throw new Error(`pestaña ${p} no se mostró sola: ${vis()}`);
    if (d.querySelector('nav.menu a.activo').dataset.pestana !== p) throw new Error(`menú no marca ${p}`);
  }
  w.location.hash = '#tabla'; await new Promise((r) => setTimeout(r, 5)); await espera(); await espera();
  if (d.querySelectorAll('#tabla-chips .chip').length !== JUEGOS.length + 1) throw new Error('faltan opciones en la Gran Tabla');
  if (!/no está encendida/.test(d.getElementById('tabla-cuerpo').textContent)) throw new Error('tabla sin base: ' + d.getElementById('tabla-cuerpo').textContent);
  d.querySelectorAll('#tabla-chips .chip')[2].click(); await espera(); await espera();
  if (!/MARCAS DE LA SEMANA/.test(d.getElementById('tabla-titulo').textContent)) throw new Error('chip de máquina no cambió la tabla');
  w.location.hash = '#perfil'; await new Promise((r) => setTimeout(r, 5));
  if (d.querySelectorAll('#numeros tr').length !== JUEGOS.length + 1) throw new Error('perfil sin números');
  console.log('salón: pestañas, máquinas, Gran Tabla y perfil ok');
}
if (errores.length) throw new Error('errores en la página: ' + errores.join(' | '));
console.log('interfaz ok');
process.exit(0);
