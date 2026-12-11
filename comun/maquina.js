// Genesis · motor de las máquinas del salón: jugar, repetir, clip para reels, reto y Gran Tabla.
// Cada máquina aporta su simulación (juegos/<id>/sim.js) y su dibujo (juegos/<id>/dibujo.js).
import { bolsa, dorada, repeticiones, enlaceRepeticion, leerRepeticionDelEnlace, esNinos, visita, PAUSA_AMABLE_CADA, cuenta, estadisticas, fechaLocal } from './genesis.js';
import { juegoPorId } from '../juegos/catalogo.js';
import { simular } from '../juegos/motor.js';

const $ = (x) => document.getElementById(x);
const id = document.body.dataset.juego;
const info = juegoPorId(id);
const sim = await import(`../juegos/${id}/sim.js`);
const pantalla = await import(`../juegos/${id}/dibujo.js`);
const espia = typeof window.__espiaGenesis === 'function' ? window.__espiaGenesis : null; // solo pruebas automáticas

const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { fondo: css('--pantalla'), carrilA: css('--carril-a'), carrilB: css('--carril-b'), linea: css('--linea'), a1: css('--a1'), a2: css('--a2'), a3: css('--a3'), acento: css('--acento'), tinta: css('--tinta'), suave: css('--suave') };
const fuente = css('--pixel') || 'monospace';
const lienzo = $('lienzo'); const g = lienzo.getContext('2d');
const ninos = esNinos(); const salon = ninos ? '/ninos/' : '/';
const params = new URLSearchParams(location.search);
const modo = params.get('modo') || 'libre';
const PPS = sim.PASOS_POR_SEGUNDO;

document.title = `${info.nombre} · Genesis`;
$('titulo').textContent = `${info.nombre.toUpperCase()} · ${info.genero}`;
$('volver').href = salon; $('al-salon').href = salon;
lienzo.setAttribute('aria-label', `Juego ${info.nombre}. ${info.ayuda}`);

// ---------- Controles ----------
let cola = []; let jugando = false;
function accion(a) { if (jugando && a && cola.length < 4) cola.push(a); }
for (const c of info.controles) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'boton secundario'; b.textContent = c.etiqueta; b.setAttribute('aria-label', c.aria);
  b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); accion(c.accion); });
  $('mandos').appendChild(b);
}
function toque(x) { if (info.toque === 'uno') return 1; if (info.toque === 'tercios') return 1 + Math.min(2, Math.max(0, Math.floor(x * 3))); return x < 0.5 ? -1 : 1; }
lienzo.addEventListener('pointerdown', (ev) => { const r = lienzo.getBoundingClientRect(); accion(toque((ev.clientX - r.left) / r.width)); });
const TECLAS = {
  mitades: { ArrowLeft: -1, ArrowRight: 1, a: -1, d: 1 },
  uno: { ' ': 1, ArrowUp: 1, Enter: 1, w: 1 },
  tercios: { ArrowLeft: 1, ArrowDown: 2, ArrowRight: 3, a: 1, s: 2, d: 3, j: 1, k: 2, l: 3 },
};
document.addEventListener('keydown', (ev) => { const a = TECLAS[info.toque][ev.key]; if (a !== undefined && jugando) { ev.preventDefault(); if (!ev.repeat) accion(a); } });

// ---------- Sonido (solo si la máquina lo trae; nace con un toque del jugador) ----------
let audio = null;
function encenderSonido() { if (!pantalla.sonar || audio) return; try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { audio = null; } }
const sonar = (e) => { if (audio && pantalla.sonar) { try { pantalla.sonar(e, audio); } catch (_) {} } };

// ---------- Animación: solo una a la vez (ver dos veces no mezcla partidas) ----------
let corrida = 0;
function animar(cuadro) {
  const mia = ++corrida;
  return new Promise((listo) => {
    const paso = (ahora) => { if (mia !== corrida) { listo(false); return; } if (cuadro(ahora)) requestAnimationFrame(paso); else listo(true); };
    requestAnimationFrame(paso);
  });
}
function reloj() { let previo = null, acumulado = 0; const dt = 1000 / PPS; return (ahora) => { if (previo === null) previo = ahora; acumulado += Math.min(250, ahora - previo); previo = ahora; let n = 0; while (acumulado >= dt) { acumulado -= dt; n += 1; } return n; }; }

function rotulo(t) {
  g.fillStyle = 'rgba(0,0,0,.8)'; g.fillRect(0, 44, 360, 44);
  g.fillStyle = C.tinta; g.font = '15px Rubik, sans-serif'; g.textBaseline = 'top'; g.textAlign = 'center'; g.fillText(t, 180, 58); g.textAlign = 'left';
}
function marcaDeAgua() {
  g.fillStyle = 'rgba(0,0,0,.8)'; g.fillRect(0, 606, 360, 34);
  g.fillStyle = C.a1; g.font = `13px ${fuente}`; g.textBaseline = 'top'; g.textAlign = 'center';
  g.fillText(`GENESIS · ${location.host}/juegos/${id}`, 180, 616); g.textAlign = 'left';
}

// ---------- Jugar ----------
function jugar(semilla) {
  const e = sim.crear(semilla); const entradas = []; cola = []; jugando = true;
  const pasos = reloj();
  $('mandos').classList.remove('oculto');
  return animar((ahora) => {
    for (let n = pasos(ahora); n > 0 && !e.fin; n -= 1) {
      const a = cola.length ? cola.shift() : 0;
      if (a) entradas.push([e.paso, a]);
      sim.avanzar(e, a); sonar(e);
      if (espia) espia('juego', e);
    }
    pantalla.dibujar(g, e, C, fuente);
    return !e.fin;
  }).then(() => { jugando = false; $('mandos').classList.add('oculto'); return { e, entradas }; });
}

// ---------- Repetición (vertical, con marca de agua) ----------
// «Ver repetición» muestra la partida completa desde el primer segundo: misma semilla, mismas acciones,
// así que salen los mismos objetos en los mismos lugares. El clip para reels guarda los últimos 30 s.
function reproducir(semilla, entradas, { soloFinal = false, alEmpezar = null } = {}) {
  const total = simular(sim, semilla, entradas);
  const inicio = soloFinal ? Math.max(0, total.paso - 30 * PPS) : 0;
  const e = simular(sim, semilla, entradas, inicio);
  let i = entradas.findIndex((x) => x[0] >= inicio); if (i < 0) i = entradas.length;
  const titulo = `${inicio > 0 ? 'Últimos 30 s · ' : ''}¿Puedes superar ${total.puntos} puntos?`;
  const pasos = reloj(); let cierre = 0;
  $('ver').disabled = true; $('grabar').disabled = true;
  if (alEmpezar) alEmpezar();
  return animar((ahora) => {
    let n = pasos(ahora);
    for (; n > 0 && !e.fin; n -= 1) {
      let a = 0; if (i < entradas.length && entradas[i][0] === e.paso) { a = entradas[i][1]; i += 1; }
      sim.avanzar(e, a); sonar(e);
      if (espia) espia('repeticion', e);
    }
    pantalla.dibujar(g, e, C, fuente); rotulo(titulo); marcaDeAgua();
    if (e.fin) cierre += 1 + n;
    return cierre < 36;
  }).then((completa) => { $('ver').disabled = false; $('grabar').disabled = false; return { completa, e }; });
}

async function verRepeticion(r) {
  $('aviso').textContent = 'Repetición: misma semilla y mismos movimientos que la partida.';
  const { completa, e } = await reproducir(r.s, r.e);
  if (!completa) return;
  $('aviso').textContent = e.puntos === r.puntos ? `Repetición idéntica a la partida: ${e.puntos} puntos.` : `Esta repetición terminó en ${e.puntos} puntos y la partida guardada decía ${r.puntos}.`;
}

function tipoDeVideo() {
  for (const t of ['video/mp4', 'video/webm;codecs=vp9', 'video/webm']) if (window.MediaRecorder && MediaRecorder.isTypeSupported(t)) return t;
  return null;
}
async function grabarClip(r) {
  const tipo = tipoDeVideo();
  if (!tipo || !lienzo.captureStream) { $('aviso').textContent = 'Este navegador no puede guardar video. Usa el enlace para compartir la repetición.'; return; }
  const trozos = []; const rec = new MediaRecorder(lienzo.captureStream(60), { mimeType: tipo });
  rec.ondataavailable = (ev) => ev.data.size && trozos.push(ev.data);
  const terminado = new Promise((x) => { rec.onstop = x; });
  $('aviso').textContent = 'Grabando el clip…';
  const { completa } = await reproducir(r.s, r.e, { soloFinal: true, alEmpezar: () => rec.start() });
  rec.stop(); await terminado;
  if (!completa) { $('aviso').textContent = 'Se interrumpió el clip. Inténtalo de nuevo.'; return; }
  const blob = new Blob(trozos, { type: tipo });
  const a = $('bajar'); a.href = URL.createObjectURL(blob); a.download = `genesis-${id}.${tipo.includes('mp4') ? 'mp4' : 'webm'}`; a.classList.remove('oculto');
  $('aviso').textContent = 'Clip listo para descargar y subir como reel.';
}

// ---------- Pantallas ----------
function esperarToque(titulo, texto, boton) {
  return new Promise((listo) => {
    $('inicio-titulo').textContent = titulo; $('inicio-texto').textContent = texto; $('empezar').textContent = boton;
    $('inicio').classList.remove('oculto'); $('final').classList.add('oculto'); $('clip').classList.add('oculto');
    $('empezar').onclick = () => { $('inicio').classList.add('oculto'); encenderSonido(); listo(); };
  });
}
function pausaAmable(n) {
  return new Promise((listo) => {
    const capa = document.createElement('div'); capa.className = 'capa'; capa.setAttribute('role', 'dialog'); capa.setAttribute('aria-label', 'Pausa');
    const t = document.createElement('div'); t.className = 'tarjeta';
    const p = document.createElement('p'); p.style.fontSize = '18px'; p.style.fontWeight = '700'; p.textContent = `Llevas ${n} partidas. ¿Otra o vuelves mañana?`;
    const acc = document.createElement('div'); acc.className = 'acciones';
    const una = document.createElement('button'); una.className = 'boton'; una.textContent = 'Una más'; una.onclick = () => { capa.remove(); listo(); };
    const salir = document.createElement('a'); salir.className = 'boton secundario'; salir.href = salon; salir.textContent = 'Volver mañana';
    acc.append(una, salir); t.append(p, acc); capa.appendChild(t); document.body.appendChild(capa);
  });
}

let ultima = null;
function mostrarFinal(titulo, texto, puedeOtra) {
  $('final-titulo').textContent = titulo; $('final-texto').textContent = texto;
  $('otra').classList.toggle('oculto', !puedeOtra); $('final').classList.remove('oculto');
}
function guardarPartida(semilla, entradas, e, reto) {
  ultima = { s: semilla, e: entradas, puntos: e.puntos };
  repeticiones.agregar({ j: id, s: semilla, e: entradas, puntos: e.puntos, pasos: e.paso, reto, fecha: fechaLocal() });
  const n = estadisticas.sumar(id, e.puntos);
  $('clip').classList.remove('oculto'); $('bajar').classList.add('oculto');
  return n;
}
const saldo = () => { $('modo').textContent = `${bolsa().saldo} monedas`; };

// ---------- Servidor: semilla firmada y Gran Tabla ----------
async function pedirPartida(m) {
  const r = await fetch('/api/partida/iniciar', { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify({ juego: id, modo: m }) });
  const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Sin respuesta del servidor.');
  return j;
}
async function enviarPartida(token, entradas, puntos) {
  const r = await fetch('/api/partida/enviar', { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify({ token, entradas, puntos }) });
  return r.json();
}
const semillaLocal = () => ({ semilla: 1 + Math.floor(Math.random() * 2147483646), token: null });
let proxima = null;
const prepararSiguiente = () => { proxima = pedirPartida('libre').catch(() => semillaLocal()); };

// ---------- Flujos ----------
async function partidaLibre() {
  saldo();
  if (bolsa().saldo < 1) { mostrarFinal('SIN MONEDAS', 'Se acabaron tus monedas de la semana. El lunes recibes más.', false); return; }
  if (!proxima) prepararSiguiente();
  await esperarToque(info.nombre.toUpperCase(), info.ayuda, 'Jugar · 1 moneda');
  if (!bolsa().gastar(1)) { mostrarFinal('SIN MONEDAS', 'Se acabaron tus monedas de la semana. El lunes recibes más.', false); return; }
  saldo(); $('aviso').textContent = '';
  const p = await proxima; proxima = null;
  const { e, entradas } = await jugar(p.semilla);
  const n = guardarPartida(p.semilla, entradas, e, false);
  mostrarFinal('FIN DE LA PARTIDA', `Hiciste ${e.puntos} puntos.${n.mejor === e.puntos && n.partidas > 1 ? ' ¡Tu mejor puntaje en este teléfono!' : ''}`, true);
  prepararSiguiente();
  if (p.token && cuenta.actual()) {
    enviarPartida(p.token, entradas, e.puntos).then((v) => {
      if (!v || !v.valido) return;
      $('aviso').textContent = v.mejora ? `Nueva marca de la semana en la Gran Tabla: ${v.puntos} puntos.` : v.guardado === false && v.anterior != null ? `Tu marca de la semana sigue en ${v.anterior} puntos.` : '';
    }).catch(() => {});
  } else if (!cuenta.actual()) $('aviso').textContent = 'Crea tu cuenta en Perfil para que tus marcas entren a la Gran Tabla.';
  const k = visita.sumar();
  if (k % PAUSA_AMABLE_CADA === 0) await pausaAmable(k);
  else if (!ninos) { const { pausaComercial } = await import('./anuncios.js'); await pausaComercial(k); }
}

async function partidaReto() {
  $('modo').textContent = 'Moneda dorada';
  if (ninos) { location.href = salon; return; }
  if (!dorada.disponible()) { mostrarFinal('MONEDA DORADA USADA', 'Ya jugaste tu reto de hoy. Mañana tienes otra moneda dorada.', false); return; }
  await esperarToque(`RETO DEL DÍA · ${info.nombre.toUpperCase()}`, `Una sola partida: se graba completa y entra a la Gran Tabla de hoy. ${info.ayuda}`, 'Usar moneda dorada');
  $('aviso').textContent = 'Pidiendo tu reto al servidor…';
  let reto;
  try { reto = await pedirPartida('reto'); } catch (err) { mostrarFinal('RETO NO DISPONIBLE', String(err.message || err), false); $('aviso').textContent = ''; return; }
  if (reto.juego && reto.juego !== id) { location.replace(`/juegos/${reto.juego}/?modo=reto`); return; }
  dorada.usar();
  $('aviso').textContent = 'Reto del día: una sola partida, se graba completa.';
  const { e, entradas } = await jugar(reto.semilla);
  guardarPartida(reto.semilla, entradas, e, true);
  $('aviso').textContent = 'Validando tu partida en el servidor…';
  try {
    const v = await enviarPartida(reto.token, entradas, e.puntos);
    const extra = v.guardado ? 'Quedó en la Gran Tabla de hoy.' : ({ invitado: 'Crea tu cuenta en Perfil para entrar a la Gran Tabla.', ya_jugaste: 'Tu cuenta ya tiene su reto de hoy en la Gran Tabla.', sin_base: 'La Gran Tabla aún no está encendida.' }[v.aviso] || 'No se pudo guardar en la Gran Tabla.');
    mostrarFinal(v.valido ? 'RETO VALIDADO' : 'RETO NO VALIDADO', v.valido ? `El servidor repitió tu partida y confirmó ${v.puntos} puntos. ${extra}` : (v.motivo || 'No se pudo validar.'), false);
  } catch (_) { mostrarFinal('SIN CONEXIÓN', `Hiciste ${e.puntos} puntos, pero no se pudo validar.`, false); }
  $('aviso').textContent = '';
}

async function verGuardada() {
  $('modo').textContent = 'Repetición'; $('mandos').classList.add('oculto');
  let r = leerRepeticionDelEnlace(); let quien = '';
  const de = params.get('de'); const num = params.get('id');
  if (!r && de && num) {
    try {
      const x = await (await fetch(`/api/repeticion?de=${encodeURIComponent(de)}&id=${encodeURIComponent(num)}`)).json();
      if (x.juego && x.juego !== id) { location.replace(`/juegos/${x.juego}/?modo=ver&de=${encodeURIComponent(de)}&id=${encodeURIComponent(num)}`); return; }
      if (x.semilla) { r = { s: x.semilla, e: x.entradas, p: x.puntos }; quien = x.nombre_visible || ''; }
    } catch (_) {}
  }
  if (!r) { mostrarFinal('REPETICIÓN', 'No encontré esta partida.', true); $('otra').textContent = 'Jugar · 1 moneda'; return; }
  const puntos = r.p != null ? r.p : simular(sim, r.s, r.e).puntos;
  ultima = { s: r.s, e: r.e, puntos };
  $('clip').classList.remove('oculto');
  await verRepeticion(ultima);
  mostrarFinal('REPETICIÓN', `${quien ? `${quien} hizo` : 'Esta partida hizo'} ${puntos} puntos. ¿La superas?`, true);
  $('otra').textContent = 'Jugar · 1 moneda';
}

$('otra').addEventListener('click', () => { $('final').classList.add('oculto'); partidaLibre(); });
$('ver').addEventListener('click', () => ultima && verRepeticion(ultima));
$('grabar').addEventListener('click', () => ultima && grabarClip(ultima));
$('compartir').addEventListener('click', async () => {
  if (!ultima) return;
  const url = enlaceRepeticion(id, ultima.s, ultima.e);
  try { await navigator.clipboard.writeText(url); $('aviso').textContent = 'Enlace copiado: quien lo abra ve tu partida y puede jugar.'; }
  catch (_) { $('aviso').textContent = url; }
});

pantalla.dibujar(g, sim.crear(1), C, fuente);
$('mandos').classList.add('oculto');
export const listo = modo === 'reto' ? partidaReto() : modo === 'ver' ? verGuardada() : partidaLibre();
