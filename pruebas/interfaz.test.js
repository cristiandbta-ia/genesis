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
const { JUEGOS, RANKEABLES } = await import('../juegos/catalogo.js');
const { MULTI } = await import('../multi/catalogo.js');
const { foto } = await import('../juegos/motor.js');

const errores = []; const navegaciones = [];
let cuadros = []; let reloj = 0;
function pagina(ruta, html) {
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => { if (/navigation/.test(e.message)) navegaciones.push(ruta); else errores.push(`${ruta}: ${e.message}`); });
  vc.on('error', (e) => errores.push(`${ruta}: ${e}`));
  const dom = new JSDOM(html, { url: `https://genesis.prueba${ruta}`, runScripts: 'outside-only', virtualConsole: vc });
  const w = dom.window; w.scrollTo = () => {};
  const ctx = new Proxy({ createImageData: (a, b) => ({ width: a, height: b, data: new Uint8ClampedArray(a * b * 4) }) }, { get: (t, k) => (k in t ? t[k] : (t[k] = () => ({ addColorStop() {} }))), set: (t, k, v) => { t[k] = v; return true; } });
  w.HTMLCanvasElement.prototype.getContext = () => ctx;
  w.requestAnimationFrame = (f) => { cuadros.push(f); return cuadros.length; };
  w.addEventListener('error', (ev) => errores.push(`${ruta}: ${ev.message}`));
  for (const k of ['window', 'document', 'localStorage', 'sessionStorage', 'location', 'navigator', 'getComputedStyle', 'requestAnimationFrame', 'HTMLElement', 'FormData', 'Event']) {
    Object.defineProperty(globalThis, k, { value: k === 'window' ? w : w[k], configurable: true, writable: true });
  }
  globalThis.fetch = async (url, op = {}) => {
    const u = new URL(url, w.location.href);
    if (u.pathname === '/config/anuncios.json') return new Response(readFileSync(new URL('config/anuncios.json', raiz)));
    if (u.pathname === '/api/config') return new Response(JSON.stringify({ error: 'sin salas en la prueba' }), { status: 503 });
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

async function probarMaquina(j, ruta, carpeta = 'juegos', modulo = 'maquina') {
  const html = readFileSync(new URL(`${carpeta}/${j.id}/index.html`, raiz), 'utf8');
  const w = pagina(ruta, html);
  const fotos = { juego: [], repeticion: [], anfitrion: [], invitado: [], menu: [] };
  w.__espiaGenesis = (m, e) => fotos[m].push(e ? foto(e) : 1);
  await import(`${new URL(`comun/${modulo}.js`, raiz)}?c=${carga += 1}`);
  await espera(); await espera();
  return { w, fotos };
}

for (const j of JUEGOS) {
  // 1) Partida libre tocando los botones de la máquina.
  const { w, fotos } = await probarMaquina(j, `/juegos/${j.id}/`);
  const d = w.document;
  // Juegos con vestíbulo (opción del motor): sus menús se dibujan en el lienzo y con Enter se sigue el camino principal hasta la partida.
  const vestibulo = typeof (await import(`../juegos/${j.id}/dibujo.js`)).vestibulo === 'function', enter = () => d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter' }));
  if (vestibulo) { if (visible(w, 'inicio')) throw new Error(`${j.id}: con vestíbulo no debe salir la pantalla de inicio`); for (let v = 0; v < 12 && !fotos.juego.length; v += 1) { await bombear(8); enter(); await espera(); await espera(); await bombear(3); } if (!fotos.juego.length) throw new Error(`${j.id}: el vestíbulo no llevó a la partida`); }
  else if (!visible(w, 'inicio')) throw new Error(`${j.id}: no mostró la pantalla de inicio`);
  // Dentro del arcade se elige con qué moneda, y las otras máquinas están a la mano (menos mientras se juega).
  const otraMoneda = d.getElementById('otra-moneda'); const club = d.querySelector('.club-maquinas');
  if (j.rankeable) {
    if (!/modo=reto/.test((otraMoneda || {}).href || '') || !otraMoneda.querySelector('.dorada-mini') || otraMoneda.textContent !== 'Competir · 1 dorada') throw new Error(`${j.id}: no ofrece usar la moneda dorada aquí`);
    if (!/^Jugar · 1/.test(d.getElementById('empezar').textContent) || !d.querySelector('#empezar .ico-moneda')) throw new Error(`${j.id}: no dice cuánta plata cuesta`);
    if ([...club.querySelectorAll('a')].map((a) => a.getAttribute('href')).join() !== RANKEABLES.map((x) => `/juegos/${x.id}/`).join() || club.querySelectorAll('[aria-current="page"]').length !== 1 || club.querySelector('[aria-current]').dataset.maquina !== j.id) throw new Error(`${j.id}: no deja cambiar de arcade`);
    if ([...club.querySelectorAll('a')].some((a) => !(parseFloat(a.style.getPropertyValue('--w')) > 5))) throw new Error(`${j.id}: falta decir dónde está una máquina en la foto del club`);
  } else if (otraMoneda || club) throw new Error(`${j.id}: no es de la Gran Tabla`);
  if (!vestibulo) d.getElementById('empezar').click();
  await espera(); await espera();
  const botones = [...d.querySelectorAll('#mandos button')];
  if (club && (!d.body.classList.contains('en-partida') || !club.inert)) throw new Error(`${j.id}: al jugar se puede cambiar de arcade sin querer`);
  if (botones.length !== j.controles.length || d.querySelectorAll('.palanca-boton').length !== j.controles.filter((c) => c.palanca).length) throw new Error(`${j.id}: faltan botones`);
  let k = 0;
  await bombear(vestibulo ? 4000 : 2000, () => {
    k += 1; if (vestibulo && k % 12 === 0 && !visible(w, 'mandos')) enter(); // premio
    if (k % 3 === 0) botones[k % botones.length].dispatchEvent(new w.Event('pointerdown', { cancelable: true }));
    return visible(w, 'final') || fotos.menu.length > 1;
  });
  if (vestibulo) { // al terminar se queda en el menú del juego; la repetición y el video se abren desde ahí
    if (fotos.menu.length !== 2 || visible(w, 'final')) throw new Error(`${j.id}: al terminar no volvió al menú del juego`);
    await bombear(8); for (const key of ['ArrowUp', 'ArrowUp', 'Enter']) { d.dispatchEvent(new w.KeyboardEvent('keydown', { key })); await bombear(2); }
  }
  if (!visible(w, 'final')) throw new Error(`${j.id}: la partida no terminó`);
  if (!visible(w, 'otra')) throw new Error(`${j.id}: al terminar no deja jugar otra vez`);
  if (club && (d.body.classList.contains('en-partida') || club.inert)) throw new Error(`${j.id}: al terminar no deja cambiar de arcade`);
  const guardadas = JSON.parse(w.localStorage.getItem('genesis.repes'));
  const g = guardadas[0];
  if (!g || g.j !== j.id || !g.e.length) throw new Error(`${j.id}: no guardó la repetición con movimientos`);
  const prog = JSON.parse(w.localStorage.getItem('genesis.progreso') || '{}');
  if (!prog.insignias || !prog.insignias.primera || !(prog.xp > 0)) throw new Error(`${j.id}: no dio la insignia de la primera partida ni experiencia`);
  if (!d.querySelector('#final .premios .premio')) throw new Error(`${j.id}: no mostró las insignias al terminar`);
  // 2) «Ver repetición»: los mismos objetos en los mismos lugares, cuadro a cuadro.
  d.getElementById('ver').click();
  await bombear(2000, () => !d.getElementById('ver').disabled);
  if (fotos.repeticion.length !== fotos.juego.length || fotos.repeticion.some((x, i) => x !== fotos.juego[i])) throw new Error(`${j.id}: la repetición no es idéntica ${fotos.repeticion.length} vs ${fotos.juego.length} primera distinta ${fotos.repeticion.findIndex((x, i) => x !== fotos.juego[i])}`);
  if (!/^Repetición: \d/.test(d.getElementById('aviso').textContent)) throw new Error(`${j.id}: no confirmó la repetición: ${d.getElementById('aviso').textContent}`);
  // 3) Ver dos veces seguidas no mezcla dos partidas.
  d.getElementById('ver').disabled = false; d.getElementById('ver').click(); await bombear(3); d.getElementById('ver').disabled = false; d.getElementById('ver').click();
  fotos.repeticion = [];
  await bombear(2000, () => !d.getElementById('ver').disabled);
  if (fotos.repeticion.some((x, i) => x !== fotos.juego[fotos.juego.length - fotos.repeticion.length + i])) throw new Error(`${j.id}: dos repeticiones se mezclaron`);
  // La siguiente partida se pide sobre la pantalla del juego: dice costo y saldo, cobra una vez aunque se toque dos veces y no pasa por la portada.
  if (!vestibulo) {
    await bombear(4000, () => d.getElementById('sobre'));
    const saldo = () => JSON.parse(w.localStorage.getItem('genesis.bolsa')).saldo; const antes = saldo(); const b = d.getElementById('sobre-otra');
    if (!b || b.textContent !== 'Otra partida · 1 de plata' || d.querySelector('.sobre-saldo').textContent !== `Tienes ${antes} de plata` || d.querySelector('.sobre-salir').getAttribute('href') !== '/') throw new Error(`${j.id}: no ofrece otra partida sobre el juego: ${(d.getElementById('sobre') || {}).textContent} saldo ${antes} aviso ${d.getElementById('aviso').textContent}`);
  }
  // 4) El enlace para compartir abre la misma partida.
  const enlace = `/juegos/${j.id}/?modo=ver#r=${Buffer.from(JSON.stringify({ s: g.s, e: g.e, v: g.v })).toString('base64url')}`;
  const otra = await probarMaquina(j, enlace);
  await bombear(2000, () => visible(otra.w, 'final'));
  if (otra.fotos.repeticion.length !== fotos.juego.length || otra.fotos.repeticion.some((x, i) => x !== fotos.juego[i])) throw new Error(`${j.id}: el enlace no repite igual ${otra.fotos.repeticion.length} vs ${fotos.juego.length} final=${visible(otra.w,"final")} aviso=${otra.w.document.getElementById("aviso").textContent} t=${otra.w.document.getElementById("final-texto").textContent}`);
  // 5) Desde ahí se juega otra sin pasar por la portada: cobra una sola vez aunque se toque dos veces.
  if (!vestibulo) {
    const o = otra.w.document; const saldo = () => JSON.parse(otra.w.localStorage.getItem('genesis.bolsa') || '{"saldo":50}').saldo; for (let v = 0; v < 12; v += 1) await espera();
    const b = o.getElementById('sobre-otra'); const antes = saldo(); if (!b || b.textContent !== 'Jugar · 1 de plata' || !b.disabled) throw new Error(`${j.id}: la repetición no ofrece jugar, o el botón que cobra no espera a que dejes de tocar`);
    await new Promise((r) => setTimeout(r, 750)); b.click(); b.click(); o.getElementById('otra').click();
    for (let v = 0; v < 12; v += 1) await espera(); await bombear(6);
    if (visible(otra.w, 'inicio') || o.getElementById('sobre') || visible(otra.w, 'final') || !visible(otra.w, 'mandos')) throw new Error(`${j.id}: otra partida no empezó ahí mismo`);
    if (saldo() !== antes - 1) throw new Error(`${j.id}: cobró ${antes - saldo()} en vez de 1`);
    await bombear(6000, () => visible(otra.w, 'final')); if (!o.getElementById('sobre-otra')) throw new Error(`${j.id}: la segunda partida no terminó con su botón`);
  }
  console.log(`${j.id}: jugó ${g.puntos} puntos en ${Math.round(fotos.juego.length / 60)} s con ${g.e.length} toques; repetición idéntica`);
}

// Moneda dorada en la máquina que elijas (aquí Ritmo): una partida, se valida en el servidor.
{
  const ritmo = JUEGOS.find((j) => j.id === 'ritmo');
  const { w } = await probarMaquina(ritmo, '/juegos/ritmo/?modo=reto');
  const d = w.document;
  if (!/MONEDA DORADA · RITMO/.test(d.getElementById('inicio-titulo').textContent)) throw new Error('la moneda dorada no se ofreció en Ritmo');
  d.getElementById('empezar').click();
  for (let k = 0; k < 6; k += 1) await espera();
  await bombear(3000, () => visible(w, 'final'));
  if (!/PARTIDA REGISTRADA/.test(d.getElementById('final-titulo').textContent)) throw new Error('reto: ' + d.getElementById('final-titulo').textContent + ' ' + d.getElementById('final-texto').textContent);
  if (!visible(w, 'otra')) throw new Error('la moneda dorada no deja seguir jugando al terminar');
  if (navegaciones.includes('/juegos/ritmo/?modo=reto')) throw new Error('la moneda dorada mandó a otra máquina');
  console.log('moneda dorada: se usó en Ritmo y el servidor validó la partida');
}

// Una repetición vieja de Fichas (sin versión) se ve en Carrera con las reglas de entonces.
{
  const v1 = await import('../juegos/carrera/v1/sim.js');
  const { simular } = await import('../juegos/motor.js');
  const ent = [[40, -1], [100, 1], [160, 1], [230, -1]];
  const total = simular(v1, 31337, ent);
  const enlace = `/juegos/carrera/?modo=ver#r=${Buffer.from(JSON.stringify({ s: 31337, e: ent })).toString('base64url')}`;
  const { w, fotos } = await probarMaquina(JUEGOS.find((j) => j.id === 'carrera'), enlace);
  await bombear(2000, () => visible(w, 'final'));
  if (fotos.repeticion.length !== total.paso || !/^Repetición: \d/.test(w.document.getElementById('aviso').textContent)) throw new Error('la repetición vieja de Fichas no se vio igual: ' + w.document.getElementById('aviso').textContent);
  console.log('repetición vieja de Fichas: se ve con sus reglas');
}

// Vitral se juega tocando la pantalla: mitad izquierda y mitad derecha mueven tu canasta.
{
  const m = MULTI.find((x) => x.id === 'vitral');
  const { w, fotos } = await probarMaquina(m, '/multi/vitral/', 'multi', 'multi');
  const d = w.document; const espiar = { at: () => JSON.parse(fotos.anfitrion.at(-1)).carriles[0] };
  d.getElementById('practicar').click(); await espera();
  const lienzo = d.getElementById('lienzo');
  lienzo.getBoundingClientRect = () => ({ left: 0, top: 0, width: 360, height: 640 });
  const tocar = (x) => { const ev = new w.Event('pointerdown', { cancelable: true }); ev.clientX = x; ev.clientY = 300; lienzo.dispatchEvent(ev); lienzo.dispatchEvent(new w.Event('pointerup')); };
  await bombear(2); const antes = espiar.at();
  tocar(330); await bombear(2); tocar(330); await bombear(2);
  if (espiar.at() !== Math.min(5, antes + 2)) throw new Error(`vitral: tocar la pantalla no movió la canasta (${antes} → ${espiar.at()})`);
  tocar(20); await bombear(2);
  if (espiar.at() !== Math.min(5, antes + 2) - 1) throw new Error('vitral: tocar la izquierda no movió la canasta');
  await bombear(6000, () => visible(w, 'final'));
  console.log('vitral: se juega tocando la pantalla');
}

// Tripulación 2: arrastrar el dedo por la pantalla mueve tu mira; DISPARAR y MISIL van en una fila.
{
  const m = MULTI.find((x) => x.id === 'tripulacion2');
  const { w, fotos } = await probarMaquina(m, '/multi/tripulacion2/', 'multi', 'multi');
  const d = w.document; const mia = () => JSON.parse(fotos.anfitrion.at(-1)).jug[0];
  d.getElementById('practicar').click(); await espera();
  // Thumbstick abajo a la izquierda y DISPARAR / MISIL abajo a la derecha, sobre la cabina (no en la vista de los meteoros).
  const capa = d.getElementById('palanca-capa');
  if (!capa || !capa.querySelector('.palanca .palanca-perilla') || [...capa.querySelectorAll('.palanca-boton')].map((b) => b.textContent).join(' ') !== 'DISPARAR MISIL') throw new Error('tripulacion2: falta el thumbstick o sus botones');
  if (capa.closest('.pantalla') || !capa.closest('#mandos')) throw new Error('tripulacion2: los controles deben ir debajo de la pantalla, no encima');
  if (!d.getElementById('mandos').classList.contains('con-palanca') || d.querySelector('#mandos .fila-mandos')) throw new Error('tripulacion2: con el thumbstick no van los botones de siempre');
  const lienzo = d.getElementById('lienzo');
  lienzo.getBoundingClientRect = () => ({ left: 0, top: 0, width: 360, height: 640 });
  const ev = (tipo, x, y) => { const e = new w.Event(tipo, { cancelable: true }); e.clientX = x; e.clientY = y; e.pointerId = 1; e.pointerType = 'touch'; lienzo.dispatchEvent(e); };
  ev('pointerdown', 40, 60); await bombear(10);
  if (Math.abs(mia().mx - 45) > 1 || Math.abs(mia().my - 65) > 1) throw new Error(`tripulacion2: tocar no movió la mira (${mia().mx}, ${mia().my})`);
  ev('pointermove', 300, 400); await new Promise((r) => setTimeout(r, 130)); await bombear(10); ev('pointerup', 300, 400);
  if (Math.abs(mia().mx - 305) > 1 || Math.abs(mia().my - 405) > 1) throw new Error(`tripulacion2: arrastrar no movió la mira (${mia().mx}, ${mia().my})`);
  ev('pointermove', 100, 100); await new Promise((r) => setTimeout(r, 130)); await bombear(6);
  if (Math.abs(mia().mx - 305) > 1) throw new Error('tripulacion2: la mira se movió sin el dedo');
  // Thumbstick: la perilla se arrastra y la mira avanza hacia ese lado mientras se sostiene.
  const base = capa.querySelector('.palanca'); base.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 });
  const pv = (tipo, x, y) => { const e = new w.Event(tipo, { cancelable: true }); e.clientX = x; e.clientY = y; e.pointerId = 7; base.dispatchEvent(e); };
  const antesX = mia().mx;
  pv('pointerdown', 50, 50); pv('pointermove', 5, 50);
  for (let k = 0; k < 5; k += 1) { await bombear(6); await new Promise((r) => setTimeout(r, 100)); } await bombear(6);
  if (!(mia().mx < antesX - 40)) throw new Error(`tripulacion2: el thumbstick no movió la mira a la izquierda (${antesX} → ${mia().mx})`);
  if (!/translate\(-45px/.test(capa.querySelector('.palanca-perilla').style.transform)) throw new Error('la perilla no sigue al dedo: ' + capa.querySelector('.palanca-perilla').style.transform);
  pv('pointerup', 5, 50); await new Promise((r) => setTimeout(r, 120)); await bombear(6); const quieta = mia().mx;
  for (let k = 0; k < 3; k += 1) { await bombear(6); await new Promise((r) => setTimeout(r, 100)); }
  if (Math.abs(mia().mx - quieta) > 1 || capa.querySelector('.palanca-perilla').style.transform) throw new Error('tripulacion2: al soltar, la mira sigue o la perilla no regresa');
  const disparar = capa.querySelector('.palanca-boton');
  disparar.dispatchEvent(new w.Event('pointerdown', { cancelable: true })); await bombear(2);
  if (!mia().fuego) throw new Error('tripulacion2: mantener DISPARAR no disparó');
  disparar.dispatchEvent(new w.Event('pointerup')); await bombear(2);
  if (mia().fuego) throw new Error('tripulacion2: soltar DISPARAR no dejó de disparar');
  await bombear(6000, () => visible(w, 'final'));
  console.log('tripulacion2: thumbstick abajo a la izquierda, DISPARAR y MISIL translúcidos a la derecha; la mira también se mueve arrastrando');
}

// Juegos en línea: practicar solo (equipo) o contra la máquina (1 vs 1) sin red.
for (const m of MULTI.filter((x) => !x.propia)) {
  const { w, fotos } = await probarMaquina(m, `/multi/${m.id}/`, 'multi', 'multi');
  const d = w.document;
  if (!visible(w, 'sala')) throw new Error(`${m.id}: no mostró la sala`);
  d.getElementById('practicar').click(); await espera();
  const botones = [...d.querySelectorAll('#mandos button, .palanca-boton')];
  if (!botones.length) throw new Error(`${m.id}: sin botones`);
  if (m.id === 'galactica') {
    const filas = [...d.querySelectorAll('#mandos .fila-mandos')].map((f) => [...f.querySelectorAll('button')].map((b) => b.textContent).join(' '));
    if (filas.join(' | ') !== 'ESCUDO | ◀ ▶') throw new Error('galactica: botones mal acomodados: ' + filas.join(' | '));
  }
  let k = 0;
  await bombear(6000, () => {
    k += 1;
    if (k % 2 === 0) { const b = botones[k % botones.length]; b.dispatchEvent(new w.Event('pointerdown', { cancelable: true })); if (k % 6 === 0) b.dispatchEvent(new w.Event('pointerup')); }
    return visible(w, 'final');
  });
  if (!visible(w, 'final')) throw new Error(`${m.id}: la práctica no terminó`);
  if (fotos.anfitrion.length < 30) throw new Error(`${m.id}: partida demasiado corta`);
  console.log(`${m.id}: práctica · ${d.getElementById('final-titulo').textContent} · ${d.getElementById('final-texto').textContent} (${fotos.anfitrion.length} pasos)`);
}

// Con qué se puede entrar a un arcade: sin dorada, solo plata; sin plata, solo la dorada; con la dorada elegida, se puede volver a la plata.
{
  const html = readFileSync(new URL('juegos/torre/index.html', raiz), 'utf8'); const f = new Date(); const hoy = [f.getFullYear(), String(f.getMonth() + 1).padStart(2, '0'), String(f.getDate()).padStart(2, '0')].join('-');
  const abre = async (ruta, guarda) => { const w = pagina(ruta, html); w.localStorage.clear(); for (const [k, v] of Object.entries(guarda)) w.localStorage.setItem(k, JSON.stringify(v)); await import(`${new URL('comun/maquina.js', raiz)}?c=${carga += 1}`); await espera(); await espera(); return w; };
  let w = await abre('/juegos/torre/', { 'genesis.dorada': hoy });
  if (!visible(w, 'empezar') || w.document.getElementById('otra-moneda')) throw new Error('con la dorada usada debe quedar solo la plata');
  w = await abre('/juegos/torre/', { 'genesis.bolsa': { saldo: 0, dia: hoy } });
  if (!visible(w, 'inicio') || visible(w, 'empezar') || !/modo=reto/.test((w.document.getElementById('otra-moneda') || {}).href || '')) throw new Error('sin plata debe quedar la dorada');
  w = await abre('/juegos/torre/', { 'genesis.dorada': hoy, 'genesis.bolsa': { saldo: 0, dia: hoy } });
  if (visible(w, 'inicio') || !visible(w, 'final') || w.document.querySelectorAll('.club-maquinas a').length !== RANKEABLES.length) throw new Error('sin monedas no avisó');
  w = await abre('/juegos/torre/?modo=reto', {});
  if (!/^Competir · 1 dorada$/.test(w.document.getElementById('empezar').textContent) || !/^Jugar · 1 de plata$/.test(w.document.getElementById('otra-moneda').textContent) || w.document.getElementById('otra-moneda').getAttribute('href') !== './') throw new Error('la dorada no deja volver a la plata');
}

// Salón: pestañas reales.
{
  const html = readFileSync(new URL('index.html', raiz), 'utf8');
  const w = pagina('/', html); const d = w.document;
  w.localStorage.setItem('genesis.logros', JSON.stringify({ primera: '2026-12-12' }));
  w.localStorage.removeItem('genesis.visita-dia');
  await import(`${new URL('comun/salon.js', raiz)}?c=${carga += 1}`);
  await espera(); await espera();
  const vis = () => ['genesis', 'reportar', 'salon', 'tabla', 'repeticiones', 'mercado', 'perfil'].filter((x) => !d.getElementById(x).classList.contains('oculto'));
  if (vis().join() !== 'salon') throw new Error('salón no es la pestaña inicial: ' + vis());
  await import(`${new URL('comun/barra.js', raiz)}?c=${carga += 1}`); await espera(); await espera();
  if (!d.querySelector('header .marca-g') || !/^\d+$/.test(d.getElementById('hud-monedas').textContent) || !/^[01]$/.test(d.getElementById('hud-doradas').textContent) || !/^Nv \d+$/.test(d.getElementById('hud-nivel').textContent) || d.getElementById('hud-nombre').textContent !== 'Invitado') throw new Error('barra de arriba incompleta: ' + d.querySelector('header').textContent);
  if (d.querySelectorAll('#maquinas a.maquina').length !== JUEGOS.length) throw new Error('faltan máquinas en el salón');
  { const r = [...d.querySelectorAll('#reto-maquinas input[type=radio]')]; const boton = d.getElementById('reto-jugar'); const ultimo = r[r.length - 1];
    if (r.length !== RANKEABLES.length || r.filter((x) => x.checked).length !== 1 || boton.classList.contains('oculto') || boton.textContent !== 'Competir') throw new Error('el recuadro no deja elegir arcade');
    if (/dorada/i.test(d.querySelector('.tarjeta.reto').textContent)) throw new Error('el recuadro no debe hablar de la moneda dorada');
    ultimo.checked = true; ultimo.dispatchEvent(new w.Event('change')); if (boton.getAttribute('href') !== `/juegos/${ultimo.value}/`) throw new Error('«Competir» no abre el arcade elegido'); }
  const enSalon = (tipo) => MULTI.filter((x) => x.tipo === tipo && !x.prueba && !x.pronto).length; // los juegos en pausa o de prueba no salen
  if (d.querySelectorAll('#equipo a.maquina').length !== enSalon('equipo') || d.querySelectorAll('#duelos a.maquina').length !== enSalon('duelo')) throw new Error('faltan juegos en línea en el salón');
  for (const p of ['genesis', 'tabla', 'repeticiones', 'mercado', 'perfil', 'salon']) {
    w.location.hash = `#${p}`; await new Promise((r) => setTimeout(r, 5)); await espera();
    if (vis().join() !== p) throw new Error(`pestaña ${p} no se mostró sola: ${vis()}`);
    const activo = d.querySelector('nav.menu a.activo');
    if (['genesis', 'perfil'].includes(p) ? activo : !activo || activo.dataset.pestana !== p) throw new Error(`menú no marca ${p}`);
  }
  if (d.querySelector('nav.menu a[data-pestana="perfil"]') || d.querySelectorAll('nav.menu a').length !== 4) throw new Error('el menú de abajo debe tener 4 íconos, sin Perfil');
  if (d.querySelector('header .marca-g').getAttribute('href') !== '/#genesis' || d.getElementById('hud-nombre').getAttribute('href') !== '/#perfil') throw new Error('la G o el nombre no llevan a donde deben');
  if (d.querySelectorAll('#genesis .mapa-lista li').length < 14 || !d.querySelector('#genesis a[href="#reportar"]') || d.querySelectorAll('#reporte-juego option').length < 12 || /títulos/i.test(d.getElementById('genesis').textContent) || !/Galactica/.test(d.getElementById('mapa-equipo').textContent)) throw new Error('el mapa de la G está incompleto');
  // Portada de la G: seis áreas, una abierta a la vez, cifras del catálogo y paleta propia solo ahí.
  { const areas = [...d.querySelectorAll('#areas .area')]; const abiertos = () => [...d.querySelectorAll('#areas .area-panel')].filter((x) => !x.hidden).map((x) => x.id).join();
    if (areas.length !== 6 || abiertos() || areas.some((b) => !b.querySelector('svg rect') || !d.getElementById(b.getAttribute('aria-controls')).querySelector('a'))) throw new Error('la portada no trae sus seis áreas cerradas');
    areas[0].click(); areas[3].click(); if (abiertos() !== 'area-comercializar' || areas[0].getAttribute('aria-expanded') !== 'false') throw new Error('la portada debe abrir un área a la vez: ' + abiertos());
    areas[3].click(); if (abiertos()) throw new Error('tocar de nuevo un área la cierra');
    if (Number(d.getElementById('portada-juegos').textContent) !== JUEGOS.length + MULTI.filter((x) => !x.prueba && !x.pronto).length || !(Number(d.getElementById('portada-logros').textContent) > 100)) throw new Error('cifras de la portada');
    const paleta = () => d.documentElement.classList.contains('en-portada');
    if (paleta()) throw new Error('la paleta de la portada se quedó en el Salón');
    w.location.hash = '#genesis'; await new Promise((r) => setTimeout(r, 5)); if (!paleta()) throw new Error('la portada no puso su paleta');
    w.location.hash = '#salon-equipo'; await new Promise((r) => setTimeout(r, 5)); if (paleta() || vis().join() !== 'salon') throw new Error('la portada no lleva a esa parte del Salón'); }
  w.location.hash = '#perfil-libros'; await new Promise((r) => setTimeout(r, 5)); await espera();
  if (vis().join() !== 'perfil' || d.getElementById('s-libros').classList.contains('oculto')) throw new Error('el mapa no abre Perfil › Libros');
  w.location.hash = '#salon'; await new Promise((r) => setTimeout(r, 5)); await espera();
  w.location.hash = '#tabla'; await new Promise((r) => setTimeout(r, 5)); await espera(); await espera();
  if (d.querySelectorAll('#tabla-chips .chip').length !== RANKEABLES.length) throw new Error('faltan opciones en la Gran Tabla');
  if (!d.querySelector('.avisos .aviso-insignia') || !d.querySelector('.avisos .aviso-xp')) throw new Error('abrir la Gran Tabla no avisó la insignia ni la experiencia');
  if (d.querySelectorAll('#tabla-modos .chip').length !== 4) throw new Error('la Gran Tabla debería tener 4 secciones');
  if (!/no está disponible ahora/.test(d.getElementById('tabla-lista').textContent)) throw new Error('tabla sin base: ' + d.getElementById('tabla-lista').textContent);
  d.querySelectorAll('#tabla-chips .chip')[2].click(); await espera(); await espera();
  if (!/COMPETITIVO · TORRE/.test(d.getElementById('tabla-titulo').textContent)) throw new Error('chip de máquina no cambió la tabla');
  d.querySelectorAll('#tabla-modos .chip')[2].click(); await espera(); await espera();
  if (!/ESTE MES · TORRE/.test(d.getElementById('tabla-titulo').textContent)) throw new Error('chip de sección no cambió la tabla');
  // Mensual: este mes, el pasado o la semana. Solo se habla de premios donde los hay.
  { const real = api['/api/tabla']; const pedidos = []; const da = (mas) => { api['/api/tabla'] = async (q, r) => { pedidos.push(`${q.query.tipo}:${q.query.cual}`); return r.status(200).json({ activa: true, tipo: q.query.tipo, cual: q.query.cual, juego: q.query.juego, filas: [], ...mas }); }; };
    const sel = () => d.querySelector('#tabla-semanas select'); const sub = () => d.getElementById('tabla-sub').textContent; const elige = async (v) => { sel().value = v; sel().dispatchEvent(new w.Event('change')); await espera(); await espera(); await espera(); };
    if ([...sel().options].map((o) => o.textContent).join() !== 'Este mes,Mes pasado,Esta semana,Semana pasada') throw new Error('faltan periodos');
    da({ mes: '2026-12', premios: false }); await elige('mes-pasado'); if (sub() !== 'Así cerró diciembre.' || !/MES PASADO · TORRE/.test(d.getElementById('tabla-titulo').textContent)) throw new Error(`mes pasado: ${sub()}`);
    da({ premios: false }); await elige('semana'); if (sub() !== 'Top 50 de la semana.') throw new Error(`semana: ${sub()}`);
    da({ premios: true }); await elige('semana-pasada'); if (sub() !== 'Así cerró la semana pasada.') throw new Error(`semana pasada: ${sub()}`);
    da({ mes: '2027-01', premios: true }); d.querySelectorAll('#tabla-chips .chip')[3].click(); await espera(); await elige('mes'); if (sub() !== 'Top 50 de enero. Premios para los 30 primeros. Se entregan en febrero.') throw new Error(`enero: ${sub()}`);
    da({ mes: '2026-12', premios: false }); d.querySelectorAll('#tabla-chips .chip')[4].click(); await espera(); await espera(); await espera(); if (sub() !== 'Top 50 de diciembre. Los premios empiezan el 1 de enero.') throw new Error(`diciembre: ${sub()}`);
    if (pedidos.join() !== 'mes:pasado,semana:actual,semana:pasada,semana:pasada,mes:actual,mes:actual') throw new Error(`pidió ${pedidos}`);
    api['/api/tabla'] = real; d.querySelectorAll('#tabla-chips .chip')[2].click(); await espera(); }
  d.querySelectorAll('#tabla-modos .chip')[3].click(); await espera(); await espera(); await espera();
  if (!/TU MEJOR PUNTAJE/.test(d.getElementById('tabla-titulo').textContent) || !d.getElementById('tabla-chips').classList.contains('oculto')) throw new Error('la sección personal no se abrió');
  d.querySelectorAll('#tabla-modos .chip')[0].click(); await espera();
  // Los nombres abren el perfil; una cuenta sin «u» se ve igual, sin enlace. Y al volver, la tabla queda donde estaba.
  { const real = api['/api/tabla']; const filas = ['Ana', 'Leo', 'Caro', 'Dani', 'Eli'].map((n, i) => ({ nombre_visible: n, puntos: 900 - i, version: 9, creado: '2026-12-26', ...(n === 'Leo' || n === 'Eli' ? {} : { u: `cuenta-${n}` }) }));
    api['/api/tabla'] = async (q, r) => r.status(200).json({ activa: true, tipo: q.query.tipo, juego: q.query.juego, filas });
    d.querySelectorAll('#tabla-modos .chip')[1].click(); d.querySelectorAll('#tabla-chips .chip')[1].click(); await espera(); await espera(); await espera();
    const enlaces = [...d.querySelectorAll('#tabla-lista a.abre-perfil')];
    if (enlaces.map((a) => `${a.querySelector('strong').textContent}:${a.getAttribute('href')}`).join() !== 'Ana:/jugador/?u=cuenta-Ana,Caro:/jugador/?u=cuenta-Caro,Dani:/jugador/?u=cuenta-Dani') throw new Error('los nombres de la Gran Tabla no abren su perfil: ' + enlaces.length);
    if (d.querySelectorAll('#tabla-lista .podio-quien').length !== 3 || d.querySelectorAll('#tabla-lista .rank-jugador').length !== 2) throw new Error('una fila sin enlace perdió su nombre');
    enlaces[0].click(); d.querySelectorAll('#tabla-modos .chip')[0].click(); d.querySelectorAll('#tabla-chips .chip')[0].click(); await espera(); await espera();
    w.location.hash = '#salon'; await new Promise((r) => setTimeout(r, 5)); w.location.hash = '#tabla'; await new Promise((r) => setTimeout(r, 5)); await espera(); await espera();
    if (!d.querySelectorAll('#tabla-modos .chip')[1].classList.contains('activo') || !d.querySelectorAll('#tabla-chips .chip')[1].classList.contains('activo')) throw new Error('al volver de un perfil, la Gran Tabla no quedó donde estaba');
    // Lista completa: 50 renglones con su cambio y, si hay más, hasta el 100. En el resumen, podio y hasta el 10.
    const muchas = Array.from({ length: 100 }, (_, i) => ({ nombre_visible: `J${i + 1}`, puntos: 900 - i, version: 9, cambio: [3, -1, 0, 'nuevo'][i % 4] }));
    api['/api/tabla'] = async (q, r) => r.status(200).json({ activa: true, tipo: q.query.tipo, juego: q.query.juego, desde: 'dias', filas: muchas });
    d.querySelectorAll('#tabla-modos .chip')[0].click(); d.querySelectorAll('#tabla-chips .chip')[3].click(); await espera(); await espera(); await espera();
    const cuenta = () => `${d.querySelectorAll('#tabla-lista .podio-lugar').length}+${d.querySelectorAll('#tabla-lista .rank-fila').length}`;
    const tocar = (texto) => { const b = [...d.querySelectorAll('.tabla-botones button')].find((x) => x.textContent === texto); if (!b) throw new Error(`falta el botón «${texto}»`); b.click(); };
    if (cuenta() !== '3+7') throw new Error('resumen de la Gran Tabla: ' + cuenta());
    tocar('Ver lista completa'); if (cuenta() !== '0+50') throw new Error('lista completa: ' + cuenta());
    if ([...d.querySelectorAll('#tabla-lista .cambio')].slice(0, 4).map((x) => x.textContent).join() !== '▲3Subió 3 lugares,▼1Bajó 1 lugar,=Sigue igual,NuevoNuevo en la tabla') throw new Error('la lista no dice quién subió o bajó');
    tocar('Ver hasta el 100'); if (cuenta() !== '0+100') throw new Error('hasta el 100: ' + cuenta());
    tocar('Ver menos'); if (cuenta() !== '3+7') throw new Error('ver menos: ' + cuenta());
    api['/api/tabla'] = real; d.querySelectorAll('#tabla-modos .chip')[0].click(); await espera(); }
  // Mercado: 4 partes, en su orden; cada una abre con su enlace.
  w.location.hash = '#mercado'; await new Promise((r) => setTimeout(r, 5)); await espera(); await espera();
  if ([...d.querySelectorAll('#mercado-subs .chip')].map((b) => b.textContent).join() !== 'Tienda,Bazar,Juegos,Biblioteca') throw new Error('mercado sin sus 4 partes');
  if (d.querySelector('#area-comercializar').textContent.match(/Tienda|Bazar|Biblioteca/g).join() !== 'Tienda,Bazar,Biblioteca') throw new Error('la G no lista el Mercado en el mismo orden');
  const abierta = () => ['tienda', 'bazar', 'juegos', 'biblioteca'].filter((x) => !d.getElementById(`m-${x}`).classList.contains('oculto')).join();
  if (abierta() !== 'tienda') throw new Error('el Mercado abre en la Tienda, no en: ' + abierta());
  for (const x of ['biblioteca', 'bazar', 'juegos', 'tienda']) { w.location.hash = `#mercado-${x}`; await new Promise((r) => setTimeout(r, 5)); await espera(); if (abierta() !== x) throw new Error(`#mercado-${x} abrió ${abierta()}`); }
  if (d.getElementById('m-tienda').classList.contains('oculto') || !d.getElementById('m-biblioteca').classList.contains('oculto')) throw new Error('la Tienda no se abrió sola');
  await espera(); await espera();
  { const prods = [...d.querySelectorAll('#tienda-monedas .tienda-producto')];
    if (prods.map((b) => b.querySelector('.tienda-nombre').textContent).join() !== 'Pase de batalla común,Moneda dorada,Protector de racha') throw new Error('la Tienda no muestra sus 3 productos: ' + prods.length);
    prods[0].click(); await espera();
    const f = d.querySelector('#tienda-monedas .tienda-ficha');
    if (!f || !/QUÉ CONTIENE/.test(f.textContent) || !/Juega 3 partidas/.test(f.textContent) || !/PREMIOS/.test(f.textContent)) throw new Error('la ficha del pase no dice lo que contiene');
    if (!f.querySelector('.tienda-comprar') || !/Comprar ahora/.test(f.querySelector('.tienda-comprar').textContent)) throw new Error('la ficha no tiene Comprar ahora');
    f.querySelector('.tienda-volver').click(); await espera();
    if (d.querySelectorAll('#tienda-monedas .tienda-producto').length !== 3) throw new Error('Atrás no volvió a la Tienda');
    d.querySelectorAll('#tienda-monedas .tienda-producto')[2].click(); await espera();
    if (!/CÓMO FUNCIONA/.test(d.getElementById('tienda-monedas').textContent)) throw new Error('la ficha del protector no se abrió'); }
  w.location.hash = '#perfil'; await new Promise((r) => setTimeout(r, 5));
  if (d.querySelectorAll('#numeros tr').length !== JUEGOS.length + 5) throw new Error('perfil sin números');
  const servicios = [...d.querySelectorAll('#servicios .chip')];
  if (servicios.map((b) => b.textContent).join() !== 'Cuenta,Libros,TV,Logros,Creadores,Wishlist,Apoyos,Comunidad') throw new Error('menú de servicios: ' + servicios.map((b) => b.textContent));
  for (const [k, id] of [[1, 's-libros'], [2, 's-tv'], [3, 's-coleccionables'], [4, 's-creadores'], [5, 's-wishlist'], [6, 's-apoyos'], [7, 's-comunidad'], [0, 's-cuenta']]) {
    d.querySelectorAll('#servicios .chip')[k].click(); await espera(); await espera();
    const vis = [...d.querySelectorAll('.servicio')].filter((x) => !x.classList.contains('oculto')).map((x) => x.id);
    if (vis.join() !== id) throw new Error(`servicio ${id} no se mostró solo: ${vis}`);
  }
  d.querySelectorAll('#servicios .chip')[3].click(); await espera();
  if (d.querySelectorAll('#coleccion .insignia').length < 10 || !d.querySelector('#coleccion .insignia:not(.bloqueada)')) throw new Error('coleccionables: no se ven o no se ganó ninguno jugando');
  if (!/de 188/.test(d.getElementById('coleccion-cuenta').textContent)) throw new Error('coleccionables: no dice cuántos hay: ' + d.getElementById('coleccion-cuenta').textContent);
  if (!/^Nivel \d+$/.test(d.getElementById('nivel-numero').textContent)) throw new Error('perfil sin nivel');
  if (d.querySelectorAll('#coleccion-grupo option').length !== 5 || d.querySelectorAll('#coleccion-orden option').length !== 5) throw new Error('coleccionables sin listas de grupo u orden');
  if (/Ganada el/.test(d.getElementById('coleccion').textContent) || !d.querySelector('#coleccion .insignia.alcanzada .logro') || /^✓/.test(d.querySelector('#coleccion .insignia.alcanzada .logro').textContent)) throw new Error('las insignias ganadas deben mostrar lo que piden, iluminadas');
  const orden = d.getElementById('coleccion-orden'); orden.value = 'dificil'; orden.dispatchEvent(new w.Event('change')); await espera(); await espera();
  const difs = [...d.querySelectorAll('#coleccion .insignia-xp')].map((x) => x.textContent);
  if (!/Legendaria/.test(difs[0])) throw new Error('ordenar por dificultad no pone primero las legendarias: ' + difs[0]);
  const g = d.getElementById('coleccion-grupo'); g.value = 'desempeno'; g.dispatchEvent(new w.Event('change')); await espera(); await espera();
  if (!d.querySelectorAll('#coleccion .insignia').length) throw new Error('el grupo de desempeño no muestra insignias');
  console.log(`salón: pestañas, moneda dorada, juegos en línea, Gran Tabla y menú de Perfil ok (${d.getElementById('coleccion-cuenta').textContent})`);
}
{ // Últimos juegos jugados arriba del Salón
  const w = pagina('/', readFileSync(new URL('index.html', raiz), 'utf8')); const d = w.document;
  w.localStorage.setItem('genesis.progreso', JSON.stringify({ xp: 0, insignias: {}, ultimos: ['galactica', 'torre', 'no-existe'] }));
  await import(`${new URL('comun/salon.js', raiz)}?c=${carga += 1}`); await espera(); await espera(); await espera();
  const hrefs = [...d.querySelectorAll('#ultimos .maquina')].map((a) => a.getAttribute('href'));
  if (d.getElementById('ultimos-caja').classList.contains('oculto') || hrefs.join() !== '/multi/galactica/,/juegos/torre/') throw new Error('últimos juegos: ' + hrefs);
  if (!/últimas 10 partidas/.test(d.getElementById('repeticiones').textContent)) throw new Error('repeticiones debe decir que son las últimas 10');
  console.log('salón: últimos juegos jugados arriba (' + hrefs.length + ') y repeticiones de las últimas 10 partidas');
}
if (errores.length) throw new Error('errores en la página: ' + errores.join(' | '));
console.log('interfaz ok');
process.exit(0);
