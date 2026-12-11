import { ANCHO, ALTO, CARRILES, LINEA_Y, PASOS_POR_SEGUNDO, crear, avanzar, simular } from './sim.js';
import { bolsa, dorada, repeticiones, enlaceRepeticion, leerRepeticionDelEnlace, esNinos, visita, PAUSA_AMABLE_CADA, cuenta } from '/comun/genesis.js';

const v = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { fondo: v('--pantalla'), madera: v('--carril-a'), oscura: v('--carril-b'), carril: v('--linea'), mostaza: v('--a1'), tomate: v('--a2'), botella: v('--a3'), crema: v('--tinta'), suave: v('--suave'), panel: v('--fondo'), acento: v('--acento') };
const fuente = v('--pixel') || 'monospace';
const $ = (id) => document.getElementById(id);
const lienzo = $('lienzo'); const g = lienzo.getContext('2d');
const ninos = esNinos();
const params = new URLSearchParams(location.search);
let modo = params.get('modo') || 'libre';
const salon = ninos ? '/ninos/' : '/';
$('volver').href = salon; $('al-salon').href = salon;

const xCarril = (c) => (ANCHO / CARRILES) * (c + 0.5);

function dibujar(e, titulo) {
  g.fillStyle = C.fondo; g.fillRect(0, 0, ANCHO, ALTO);
  for (let c = 0; c < CARRILES; c++) { g.fillStyle = c % 2 ? C.madera : C.oscura; g.fillRect((ANCHO / CARRILES) * c, 0, ANCHO / CARRILES, ALTO); }
  g.fillStyle = C.carril; g.fillRect(0, LINEA_Y + 26, ANCHO, 4);
  for (const o of e.objs) {
    const x = xCarril(o.c), y = o.y;
    g.shadowColor = o.tipo === 'piedra' ? C.botella : o.tipo === 'estrella' ? C.tomate : C.mostaza; g.shadowBlur = 10;
    if (o.tipo === 'ficha') { g.fillStyle = C.mostaza; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); g.fillStyle = C.fondo; g.fillRect(x - 3, y - 7, 6, 14); }
    else if (o.tipo === 'estrella') { g.fillStyle = C.tomate; g.fillRect(x - 14, y - 4, 28, 8); g.fillRect(x - 4, y - 14, 8, 28); g.fillStyle = C.mostaza; g.fillRect(x - 4, y - 4, 8, 8); }
    else { g.fillStyle = C.botella; g.fillRect(x - 15, y - 15, 30, 30); g.fillStyle = C.fondo; g.fillRect(x - 9, y - 9, 18, 18); g.fillStyle = C.botella; g.fillRect(x - 4, y - 4, 8, 8); }
    g.shadowBlur = 0;
  }
  // Jugador: carrito con brillo de neón
  g.shadowColor = C.mostaza; g.shadowBlur = 12;
  const px = xCarril(e.carril), py = LINEA_Y;
  g.fillStyle = e.ultimo === 'piedra' ? C.crema : C.tomate; g.fillRect(px - 22, py - 12, 44, 22);
  g.fillStyle = C.mostaza; g.fillRect(px - 18, py - 20, 36, 8);
  g.fillStyle = C.crema; g.fillRect(px - 16, py + 10, 8, 8); g.fillRect(px + 8, py + 10, 8, 8);
  g.shadowBlur = 0;
  // Marcador
  g.font = `22px ${fuente}`; g.textBaseline = 'top';
  g.fillStyle = C.acento; g.fillText(`${e.puntos}`, 14, 14);
  g.fillStyle = C.tomate; for (let v = 0; v < e.vidas; v++) g.fillRect(ANCHO - 26 - v * 22, 18, 14, 14);
  if (titulo) {
    g.fillStyle = 'rgba(0,0,0,.8)'; g.fillRect(0, 44, ANCHO, 44);
    g.fillStyle = C.crema; g.font = '15px Rubik, sans-serif'; g.textAlign = 'center'; g.fillText(titulo, ANCHO / 2, 58); g.textAlign = 'left';
  }
}
function marcaDeAgua() {
  g.fillStyle = 'rgba(0,0,0,.8)'; g.fillRect(0, ALTO - 34, ANCHO, 34);
  g.fillStyle = C.mostaza; g.font = `13px ${fuente}`; g.textAlign = 'center';
  g.fillText(`GENESIS · ${location.host}/juegos/fichas`, ANCHO / 2, ALTO - 24); g.textAlign = 'left';
}

// ---------- Jugar ----------
let cola = []; let jugando = false;
function mover(d) { if (jugando && cola.length < 4) cola.push(d); }
$('izq').addEventListener('click', () => mover(-1));
$('der').addEventListener('click', () => mover(1));
lienzo.addEventListener('pointerdown', (ev) => { const r = lienzo.getBoundingClientRect(); mover(ev.clientX - r.left < r.width / 2 ? -1 : 1); });
document.addEventListener('keydown', (ev) => { if (ev.key === 'ArrowLeft') mover(-1); if (ev.key === 'ArrowRight') mover(1); });

function jugar(semilla) {
  return new Promise((listo) => {
    const e = crear(semilla); const entradas = []; cola = []; jugando = true;
    let previo = performance.now(), acumulado = 0; const dt = 1000 / PASOS_POR_SEGUNDO;
    function cuadro(ahora) {
      acumulado += Math.min(250, ahora - previo); previo = ahora;
      while (acumulado >= dt && !e.fin) {
        const d = cola.length ? cola.shift() : 0;
        if (d) entradas.push([e.paso, d]);
        avanzar(e, d); acumulado -= dt;
      }
      dibujar(e);
      if (e.fin) { jugando = false; listo({ e, entradas }); } else requestAnimationFrame(cuadro);
    }
    requestAnimationFrame(cuadro);
  });
}

// ---------- Repetición (vertical, con marca de agua) ----------
// «Ver repetición» y los enlaces muestran la partida completa desde el primer segundo.
// El clip para reels guarda solo los últimos 30 s.
function reproducir(semilla, entradas, alGrabar, soloFinal = false) {
  return new Promise((listo) => {
    const total = simular(semilla, entradas).paso;
    const inicio = soloFinal ? Math.max(0, total - 30 * PASOS_POR_SEGUNDO) : 0;
    const e = simular(semilla, entradas, inicio);
    let i = entradas.findIndex((x) => x[0] >= inicio); if (i < 0) i = entradas.length;
    let previo = performance.now(), acumulado = 0; const dt = 1000 / PASOS_POR_SEGUNDO;
    const titulo = `${inicio > 0 ? 'Últimos 30 s · ' : ''}¿Puedes superar ${simular(semilla, entradas).puntos} puntos?`;
    function cuadro(ahora) {
      acumulado += Math.min(250, ahora - previo); previo = ahora;
      while (acumulado >= dt && !e.fin) {
        let d = 0; if (i < entradas.length && entradas[i][0] === e.paso) { d = entradas[i][1]; i++; }
        avanzar(e, d); acumulado -= dt;
      }
      dibujar(e, titulo); marcaDeAgua();
      if (e.fin) { setTimeout(listo, 600); } else requestAnimationFrame(cuadro);
    }
    if (alGrabar) alGrabar();
    requestAnimationFrame(cuadro);
  });
}

function tipoDeVideo() {
  for (const t of ['video/mp4', 'video/webm;codecs=vp9', 'video/webm']) if (window.MediaRecorder && MediaRecorder.isTypeSupported(t)) return t;
  return null;
}
async function grabarClip(semilla, entradas) {
  const tipo = tipoDeVideo();
  if (!tipo || !lienzo.captureStream) { $('aviso').textContent = 'Este navegador no puede guardar video. Usa el enlace para compartir la repetición.'; return; }
  const trozos = []; const rec = new MediaRecorder(lienzo.captureStream(60), { mimeType: tipo });
  rec.ondataavailable = (ev) => ev.data.size && trozos.push(ev.data);
  const terminado = new Promise((r) => { rec.onstop = r; });
  $('aviso').textContent = 'Grabando el clip…';
  await reproducir(semilla, entradas, () => rec.start(), true);
  rec.stop(); await terminado;
  const blob = new Blob(trozos, { type: tipo });
  const a = $('bajar'); a.href = URL.createObjectURL(blob); a.download = `genesis-fichas.${tipo.includes('mp4') ? 'mp4' : 'webm'}`; a.classList.remove('oculto');
  $('aviso').textContent = 'Clip listo para descargar y subir como reel.';
}

// ---------- Pausas ----------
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

// ---------- Flujos ----------
let ultima = null;
function mostrarFinal(titulo, texto, puedeOtra) {
  $('final-titulo').textContent = titulo; $('final-texto').textContent = texto;
  $('otra').classList.toggle('oculto', !puedeOtra); $('final').classList.remove('oculto'); $('mandos').classList.add('oculto');
}
function prepararFinal(semilla, entradas, puntos, reto) {
  ultima = { s: semilla, e: entradas, puntos };
  repeticiones.agregar({ s: semilla, e: entradas, puntos, reto, fecha: new Date().toLocaleDateString('es-MX') });
  $('clip').classList.remove('oculto');
}

async function partidaLibre() {
  const b = bolsa();
  if (!b.gastar(1)) { $('modo').textContent = '0 monedas'; mostrarFinal('SIN MONEDAS', 'Se acabaron tus monedas de la semana. El lunes recibes más.', false); return; }
  $('modo').textContent = `${bolsa().saldo} monedas`; $('final').classList.add('oculto'); $('clip').classList.add('oculto'); $('mandos').classList.remove('oculto'); $('bajar').classList.add('oculto');
  $('aviso').textContent = 'Atrapa fichas y estrellas. Esquiva las piedras verdes.';
  const semilla = 1 + Math.floor(Math.random() * 2147483646);
  const { e, entradas } = await jugar(semilla);
  prepararFinal(semilla, entradas, e.puntos, false);
  mostrarFinal('FIN DE LA PARTIDA', `Hiciste ${e.puntos} puntos.`, true);
  const n = visita.sumar();
  if (n % PAUSA_AMABLE_CADA === 0) await pausaAmable(n);
  else if (!ninos) { const { pausaComercial } = await import('/comun/anuncios.js'); await pausaComercial(n); }
}

async function partidaReto() {
  $('modo').textContent = 'Moneda dorada';
  if (ninos) { location.href = salon; return; }
  if (!dorada.disponible()) { mostrarFinal('MONEDA DORADA USADA', 'Ya jugaste tu reto de hoy. Mañana tienes otra moneda dorada.', false); return; }
  $('aviso').textContent = 'Pidiendo tu reto al servidor…';
  let reto;
  try {
    const r = await fetch('/api/reto/iniciar', { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify({ juego: 'fichas' }) });
    reto = await r.json(); if (!r.ok) throw new Error(reto.error || 'sin reto');
  } catch (err) { mostrarFinal('RETO NO DISPONIBLE', String(err.message || err), false); return; }
  dorada.usar();
  $('aviso').textContent = 'Reto del día: una sola partida, se graba completa.';
  const { e, entradas } = await jugar(reto.semilla);
  prepararFinal(reto.semilla, entradas, e.puntos, true);
  $('aviso').textContent = 'Validando tu partida en el servidor…';
  try {
    const r = await fetch('/api/reto/enviar', { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify({ token: reto.token, entradas, puntos: e.puntos }) });
    const v = await r.json();
    const extra = v.guardado ? 'Quedó en la Gran Tabla de hoy.' : ({ invitado: 'Crea tu cuenta en Perfil para entrar a la Gran Tabla.', ya_jugaste: 'Tu cuenta ya tiene su reto de hoy en la Gran Tabla.', sin_base: 'La Gran Tabla aún no está encendida.' }[v.aviso] || 'No se pudo guardar en la Gran Tabla.');
    mostrarFinal(v.valido ? 'RETO VALIDADO' : 'RETO NO VALIDADO', v.valido ? `El servidor repitió tu partida y confirmó ${v.puntos} puntos. ${extra}` : (v.motivo || 'No se pudo validar.'), false);
  } catch (_) { mostrarFinal('SIN CONEXIÓN', `Hiciste ${e.puntos} puntos, pero no se pudo validar.`, false); }
  $('aviso').textContent = '';
}

async function verEnlace() {
  const r = leerRepeticionDelEnlace();
  $('mandos').classList.add('oculto'); $('modo').textContent = 'Repetición';
  if (!r) { mostrarFinal('REPETICIÓN', 'Este enlace no trae una partida.', false); return; }
  ultima = { s: r.s, e: r.e, puntos: simular(r.s, r.e).puntos };
  $('clip').classList.remove('oculto');
  await reproducir(r.s, r.e);
  mostrarFinal('REPETICIÓN', `Esta partida hizo ${ultima.puntos} puntos. ¿La superas?`, true);
  $('otra').textContent = 'Jugar (1 moneda)';
}

$('otra').addEventListener('click', () => partidaLibre());
$('ver').addEventListener('click', () => ultima && reproducir(ultima.s, ultima.e));
$('grabar').addEventListener('click', () => ultima && grabarClip(ultima.s, ultima.e));
$('compartir').addEventListener('click', async () => {
  if (!ultima) return;
  const url = enlaceRepeticion(ultima.s, ultima.e);
  try { await navigator.clipboard.writeText(url); $('aviso').textContent = 'Enlace copiado: quien lo abra ve tu partida y puede jugar.'; }
  catch (_) { $('aviso').textContent = url; }
});

dibujar(crear(1));
if (modo === 'reto') partidaReto();
else if (modo === 'ver') verEnlace();
else partidaLibre();
