// Genesis · motor de los juegos en línea (salas en equipo y 1 vs 1).
// Quien crea la sala es el anfitrión: corre la partida y cada 5 pasos manda a todos los toques de cada jugador.
// Los demás corren la misma simulación con la misma semilla y esos toques, así todos ven lo mismo. Además, cada
// invitado se adelanta un poco para ver sus propios toques al instante (ver comun/prediccion.js).
import { guardado, cuenta, estadisticas } from './genesis.js';
import { enLinea, mostrarPremios, visitaDelDia } from './progreso-cliente.js';
import { segundosActivos } from './progreso.js';
import { actualizarBarra, refrescarBarra, fraccionesDe } from './barra.js';
import { multiPorId, COLORES } from '../multi/catalogo.js';
import { conectar } from './tiempo-real.js';
import { PPS, pasosDe, crearAnfitrion, crearInvitado, crearSuavizador, crearOido, oficiales, prestar } from './prediccion.js';

const $ = (x) => document.getElementById(x);
const id = document.body.dataset.juego;
const info = multiPorId(id);
const sim = await import(`../multi/${id}/sim.js`);
const pantalla = await import(`../multi/${id}/dibujo.js`);
// Juegos con vistas (Tripulación 2: la nave y los cañones): cada vista trae sus controles, su palanca y su forma de apuntar.
let vistaYo = null;
const vistaDe = (e) => (sim.vista && e ? sim.vista(e, yo) : null);
const pal = () => (sim.palancaDe ? sim.palancaDe(vistaYo) : sim.palanca);
const controlesDe = () => sim.controles(yo, jugadores.length, vistaYo);
const apuntarA = (x, y) => sim.apuntar(x, y, vistaYo);
// Sonido: el juego que trae música (como Banda) suena desde el primer toque en la página.
let audio = null;
const encenderSonido = () => { if (audio || !pantalla.sonar) return; try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { audio = null; } };
document.addEventListener('pointerdown', encenderSonido, { capture: true });
const sonar = (e) => { if (audio && pantalla.sonar) { try { if (audio.state === 'suspended') audio.resume(); pantalla.sonar(e, audio, yo); } catch (_) {} } };
const espia = typeof window.__espiaGenesis === 'function' ? window.__espiaGenesis : null; // solo pruebas automáticas
const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { fondo: css('--pantalla'), carrilA: css('--carril-a'), carrilB: css('--carril-b'), linea: css('--linea'), a1: css('--a1'), a2: css('--a2'), a3: css('--a3'), acento: css('--acento'), tinta: css('--tinta'), suave: css('--suave') };
const fuente = css('--pixel') || 'monospace';
const lienzo = $('lienzo'); const g = lienzo.getContext('2d');
const VERSION_SALA = 2; // cambia cuando los mensajes de la sala dejan de entenderse con los de antes
const duelo = info.tipo === 'duelo';

document.title = `${info.nombre} · Genesis`;
$('titulo').textContent = `${info.nombre.toUpperCase()} · ${duelo ? '1 VS 1 EN LÍNEA' : 'EN EQUIPO EN LÍNEA'}`;
$('sala-ayuda').textContent = `${info.ayuda} ${duelo ? 'Dos jugadores, cada uno en su teléfono.' : `De 1 a ${info.max} jugadores, cada uno en su teléfono.`}`;
$('practicar').textContent = duelo ? 'Practicar contra la máquina' : 'Probar solo';

// ---------- Identidad ----------
const azarTexto = (n, letras) => { const v = new Uint32Array(n); crypto.getRandomValues(v); return [...v].map((x) => letras[x % letras.length]).join(''); };
const miId = azarTexto(10, 'abcdefghijkmnopqrstuvwxyz23456789');
const perfil = (cuenta.actual() || {}).perfil;
$('nombre').value = guardado.leer('genesis.nombre', '') || (perfil && perfil.nombre) || `Jugador${azarTexto(3, '0123456789')}`;
const miNombre = () => { const n = $('nombre').value.trim().slice(0, 16) || 'Jugador'; guardado.escribir('genesis.nombre', n); return n; };

// ---------- Estado de la sala ----------
let canal = null; let codigo = ''; let anfitrion = false; let jugadores = []; let enJuego = false; let yo = 0;
const aviso = (t) => { $('aviso').textContent = t; };
const ver = (que) => { for (const x of ['sala', 'espera', 'pantalla', 'final']) $(x).classList.toggle('oculto', !que.includes(x)); };

function pintarEspera() {
  $('sala-codigo').textContent = codigo || 'DE PRÁCTICA';
  const lista = $('jugadores'); lista.textContent = '';
  jugadores.forEach((p, j) => {
    const li = document.createElement('li');
    li.style.color = `var(${COLORES[j]})`;
    li.textContent = `${p.nombre}${p.id === miId ? ' (tú)' : ''}${j === 0 && !p.bot ? ' · anfitrión' : ''}`;
    lista.append(li);
  });
  const faltan = info.min - jugadores.length;
  $('empezar').classList.toggle('oculto', !anfitrion);
  $('empezar').disabled = faltan > 0;
  $('espera-texto').textContent = anfitrion
    ? (faltan > 0 ? `Comparte el código ${codigo} o la invitación: falta ${faltan} jugador.` : `Listos ${jugadores.length} de ${info.max}. Cuando quieras, empieza.`)
    : 'Estás en la sala. El anfitrión empieza la partida.';
}

async function abrirCanal(cod) {
  if (canal) canal.cerrar();
  codigo = cod;
  canal = await conectar(`genesis-${id}-${cod}`, alMensaje, alCorte);
}
// Si se corta la conexión se vuelve a entrar sola a la misma sala; la partida pide lo que se perdió y sigue.
let reconectando = false;
async function alCorte() {
  const viejo = canal; if (!viejo || reconectando) return;
  reconectando = true; viejo.cerrar(); aviso('Se cortó la conexión. Volviendo a la sala…');
  for (let k = 0; k < 7 && canal === viejo; k += 1) {
    await new Promise((r) => setTimeout(r, Math.min(4000, 400 * 2 ** k)));
    if (canal !== viejo) break;
    try {
      const nuevo = await conectar(`genesis-${id}-${codigo}`, alMensaje, alCorte);
      if (canal === viejo) { canal = nuevo; aviso(enJuego ? 'Partida en línea.' : ''); } else nuevo.cerrar();
      reconectando = false; return;
    } catch (_) { /* otro intento */ }
  }
  reconectando = false; if (canal === viejo) aviso('Se cortó la conexión con la sala. Vuelve a entrar con el código.');
}

visitaDelDia().catch(() => {}).finally(() => refrescarBarra());
import('./nube.js').then((n) => n.sincronizarCuenta()).catch(() => {}); // repeticiones, nombre y ajustes siguen a la cuenta
async function crearSala() {
  partidasSala = 0;
  $('crear').disabled = true; aviso('Abriendo la sala…');
  try {
    await abrirCanal(azarTexto(4, 'ABCDEFGHJKMNPQRSTUVWXYZ'));
    anfitrion = true; jugadores = [{ id: miId, nombre: miNombre() }];
    history.replaceState(null, '', `?sala=${codigo}`);
    ver(['espera']); pintarEspera(); aviso('');
  } catch (err) { aviso(err.message); }
  $('crear').disabled = false;
}

async function unirse(cod) {
  cod = String(cod || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  if (cod.length !== 4) { aviso('El código tiene 4 letras.'); return; }
  $('unirse').disabled = true; aviso('Buscando la sala…');
  try {
    await abrirCanal(cod);
    anfitrion = false; jugadores = [];
    const nombre = miNombre();
    for (let k = 0; k < 4 && !jugadores.length; k += 1) { canal.enviar('hola', { id: miId, nombre }); await new Promise((r) => setTimeout(r, 1500)); }
    if (!jugadores.length) { aviso(`No encontré la sala ${cod}. Revisa el código o pide que la vuelvan a crear.`); canal.cerrar(); canal = null; }
    else { history.replaceState(null, '', `?sala=${codigo}`); aviso(''); }
  } catch (err) { aviso(err.message); }
  $('unirse').disabled = false;
}

function practicar() {
  if (canal) { canal.cerrar(); canal = null; }
  codigo = ''; anfitrion = true;
  jugadores = [{ id: miId, nombre: miNombre() }];
  if (duelo) jugadores.push({ id: 'maquina', nombre: 'Máquina', bot: true });
  // En Banda la práctica trae a la banda completa (la máquina toca los otros instrumentos).
  else if (info.practicaConBanda && sim.bot) for (let k = 1; k < info.max; k += 1) jugadores.push({ id: `maquina${k}`, nombre: `Máquina ${k}`, bot: true });
  empezar();
}

// ---------- Mensajes ----------
let sesion = null; let relojCuadro = 0; // la partida en curso (anfitrión o invitado) y la hora del último cuadro
function alMensaje(evento, d) {
  if (anfitrion) {
    if (evento === 'hola' && d.id) {
      if (jugadores.some((p) => p.id === d.id)) { canal.enviar('sala', { jugadores }); return; }
      if (enJuego) { canal.enviar('llena', { id: d.id, motivo: 'La partida ya empezó. Espera a la siguiente.' }); return; }
      if (jugadores.length >= info.max) { canal.enviar('llena', { id: d.id, motivo: 'La sala está llena.' }); return; }
      jugadores.push({ id: d.id, nombre: String(d.nombre || 'Jugador').slice(0, 16) });
      canal.enviar('sala', { jugadores }); pintarEspera();
    } else if (evento === 'adios' && d.id) {
      if (!enJuego) { jugadores = jugadores.filter((p) => p.id !== d.id); canal.enviar('sala', { jugadores }); pintarEspera(); }
    } else if (evento === 'in' && d.id) {
      if (sesion) sesion.recibir(jugadores.findIndex((p) => p.id === d.id), d);
    } else if (evento === 'falta' && d.id && sesion) {
      const l = sesion.repetir(d.n); if (l.length) canal.enviar('tics', { id: d.id, l });
    }
    return;
  }
  if (evento === 'sala' && Array.isArray(d.jugadores)) {
    if (!d.jugadores.some((p) => p.id === miId)) return;
    jugadores = d.jugadores; if (!enJuego) { ver(['espera']); pintarEspera(); }
  } else if (evento === 'llena' && d.id === miId) { aviso(d.motivo || 'No pudiste entrar.'); jugadores = []; }
  else if (evento === 'empieza' && Array.isArray(d.jugadores) && d.jugadores.some((p) => p.id === miId)) {
    if (d.v !== VERSION_SALA) { aviso('Genesis se actualizó. Recarguen la página los dos y vuelvan a entrar.'); return; }
    jugadores = d.jugadores; empezar(d.semilla);
  } else if (evento === 'tic' && enJuego && sesion) sesion.recibir(d, relojCuadro);
  else if (evento === 'tics' && enJuego && sesion && d.id === miId && Array.isArray(d.l)) { for (const t of d.l) sesion.recibir(t, relojCuadro);
  } else if (evento === 'cierra') { aviso('El anfitrión cerró la sala.'); }
}

// ---------- Controles ----------
let jugando = false;
let misToques = []; // pasos en que tocaste: sirven para contar tus minutos activos
function tocar(a) {
  if (!jugando || !a) return;
  if (estadoActual && misToques[misToques.length - 1] !== estadoActual.paso && misToques.length < 200000) misToques.push(estadoActual.paso);
  if (anfitrion) sesion.tocar(yo, a); else sesion.tocar(a, relojCuadro);
}
// ---------- Thumbstick (juegos con mira y «palanca», como Tripulación 2) ----------
// Una palanca circular abajo a la izquierda mueve la mira (más lejos del centro = más rápido) y los botones van
// abajo a la derecha. Todo translúcido y debajo de la pantalla: el dedo no tapa los meteoros ni la cabina.
let estadoActual = null; let palancaVuelta = 0;
// Mira propia al instante: se dibuja donde la pone tu dedo, sin esperar a que la partida (o la red) la mueva.
// Solo cambia el dibujo; la partida sigue igual para todos.
let miraVista = null; let miraVistaHasta = 0;
function verMiraPropia(x, y) { miraVista = [x * ANCHO_LIENZO(), y * ALTO_LIENZO()]; miraVistaHasta = performance.now() + 1500; }
const ANCHO_LIENZO = () => lienzo.width; const ALTO_LIENZO = () => lienzo.height;
function armarPalanca() {
  const caja = $('mandos'); let capa = document.getElementById('palanca-capa'); if (capa) capa.remove();
  const P = pal(); if (!P) return false;
  capa = document.createElement('div'); capa.id = 'palanca-capa'; capa.className = 'palanca-capa';
  const base = document.createElement('div'); base.className = 'palanca'; base.setAttribute('role', 'slider'); base.setAttribute('aria-label', 'Mover tu mira');
  const perilla = document.createElement('div'); perilla.className = 'palanca-perilla'; base.append(perilla);
  const botones = document.createElement('div'); botones.className = 'palanca-botones';
  for (const c of controlesDe()) {
    const b = document.createElement('button'); b.type = 'button'; b.className = `palanca-boton${c.principal ? ' principal' : ''}`; b.textContent = c.etiqueta; b.setAttribute('aria-label', c.aria);
    b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); b.classList.add('apretado'); tocar(c.accion); });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => { if (b.classList.contains('apretado')) { b.classList.remove('apretado'); if (c.soltar) tocar(c.soltar); } });
    botones.append(b);
  }
  capa.append(base, botones); caja.append(capa);
  if (P.modo === 'posicion') {
  // La palanca mueve la mira en proporción a cuánto la empujas: media palanca = media distancia, y al soltar se
  // queda quieta donde está (no sigue de largo). Solo al tope, pegada al borde, sigue avanzando despacio y parejo
  // para llegar a lo que quede lejos.
  const ALCANCE = P.alcance || 0.45; // fracción del ancho que recorre la mira con la palanca al tope
  const BORDE = P.borde || 0.5;      // pantallas por segundo al tope, siempre igual (sin acelerar)
  const topeY = 1 - P.alto; const ratio = ANCHO_LIENZO() / ALTO_LIENZO();
  let dedo = null; let fx = 0; let fy = 0; let tope = false; let bx = 0.5; let by = 0.4; let ax = 0.5; let ay = 0.4; let previo = 0; let conocida = false;
  const desdeEstado = () => { if (conocida) return; const m = estadoActual && P.mira(estadoActual, yo); if (m) { ax = m[0]; ay = m[1]; conocida = true; } };
  desdeEstado();
  const fijar = (x, y) => { ax = Math.max(0, Math.min(1, x)); ay = Math.max(0, Math.min(topeY, y)); verMiraPropia(ax, ay); enviarMira(apuntarA(ax, ay)); };
  const mover = (ev) => {
    const r = base.getBoundingClientRect(); const radio = r.width / 2 || 1;
    let dx = ev.clientX - (r.left + radio); let dy = ev.clientY - (r.top + radio);
    const d = Math.hypot(dx, dy); if (d > radio) { dx = (dx / d) * radio; dy = (dy / d) * radio; }
    perilla.style.transform = `translate(${dx}px, ${dy}px)`;
    fx = dx / radio; fy = dy / radio; tope = d >= radio * 0.95;
    if (jugando) { fijar(bx + fx * ALCANCE, by + fy * ALCANCE * ratio); reanclar(); }
  };
  // En el borde la mira se detiene sin acumular: el ancla se ajusta a donde quedó la mira, así al regresar
  // la palanca la mira se mueve de inmediato (no se queda pegada al borde).
  const reanclar = () => { bx = ax - fx * ALCANCE; by = ay - fy * ALCANCE * ratio; };
  // Al tocar, la mira se ancla donde está; al soltar, se queda ahí.
  const soltar = () => { dedo = null; fx = 0; fy = 0; tope = false; perilla.style.transform = ''; base.classList.remove('activa'); };
  base.addEventListener('pointerdown', (ev) => { ev.preventDefault(); if (base.setPointerCapture) try { base.setPointerCapture(ev.pointerId); } catch (_) { /* sin captura */ } dedo = ev.pointerId; base.classList.add('activa'); desdeEstado(); bx = ax; by = ay; mover(ev); });
  base.addEventListener('pointermove', (ev) => { if (ev.pointerId === dedo) { ev.preventDefault(); mover(ev); } });
  for (const t of ['pointerup', 'pointercancel']) base.addEventListener(t, (ev) => { if (ev.pointerId === dedo) soltar(); });
  const vuelta = ++palancaVuelta;
  const cuadro = (ahora) => {
    if (vuelta !== palancaVuelta || !document.getElementById('palanca-capa')) return;
    const dt = previo ? Math.min(0.05, (ahora - previo) / 1000) : 0; previo = ahora;
    if (jugando && dedo !== null && tope) {
      // Al tope el ancla avanza a velocidad fija en esa dirección.
      const l = Math.hypot(fx, fy) || 1;
      bx += (fx / l) * BORDE * dt; by += (fy / l) * BORDE * dt * ratio;
      fijar(bx + fx * ALCANCE, by + fy * ALCANCE * ratio); reanclar();
    }
    requestAnimationFrame(cuadro);
  };
  requestAnimationFrame(cuadro);
  return true;
  }
  // Modo velocidad (La nave): la palanca da velocidad a la mira.
  // La mira propia empieza donde la tiene la partida; la palanca le da velocidad.
  let dedo = null; let vx = 0; let vy = 0; let ax = 0.5; let ay = 0.4; let previo = 0;
  const desdeEstado = () => { const m = estadoActual && P.mira(estadoActual, yo); if (m) { ax = m[0]; ay = m[1]; } };
  desdeEstado();
  const mover = (ev) => {
    const r = base.getBoundingClientRect(); const radio = r.width / 2 || 1;
    let dx = ev.clientX - (r.left + radio); let dy = ev.clientY - (r.top + radio);
    const d = Math.hypot(dx, dy); if (d > radio) { dx = (dx / d) * radio; dy = (dy / d) * radio; }
    perilla.style.transform = `translate(${dx}px, ${dy}px)`;
    const f = Math.min(1, d / radio); const curva = f < 0.1 ? 0 : f ** 1.3; // zona muerta y algo más de precisión cerca del centro
    vx = d ? (dx / Math.max(d, 1e-6)) * curva : 0; vy = d ? (dy / Math.max(d, 1e-6)) * curva : 0;
  };
  const soltar = () => { dedo = null; vx = 0; vy = 0; perilla.style.transform = ''; base.classList.remove('activa'); };
  base.addEventListener('pointerdown', (ev) => { ev.preventDefault(); if (base.setPointerCapture) try { base.setPointerCapture(ev.pointerId); } catch (_) { /* sin captura */ } dedo = ev.pointerId; base.classList.add('activa'); desdeEstado(); mover(ev); });
  base.addEventListener('pointermove', (ev) => { if (ev.pointerId === dedo) { ev.preventDefault(); mover(ev); } });
  for (const t of ['pointerup', 'pointercancel']) base.addEventListener(t, (ev) => { if (ev.pointerId === dedo) soltar(); });
  const vuelta = ++palancaVuelta; const VEL = P.vel || 1.4; // pantallas por segundo con la palanca al tope
  const cuadro = (ahora) => {
    if (vuelta !== palancaVuelta || !document.getElementById('palanca-capa')) return;
    const dt = previo ? Math.min(0.05, (ahora - previo) / 1000) : 0; previo = ahora;
    if (jugando && (vx || vy)) {
      ax = Math.max(0, Math.min(1, ax + vx * VEL * dt)); ay = Math.max(0, Math.min(1 - P.alto, ay + vy * VEL * dt * 0.5625));
      if (!sim.miraDe || sim.miraDe(estadoActual, yo)) verMiraPropia(ax, ay); enviarMira(apuntarA(ax, ay));
    }
    requestAnimationFrame(cuadro);
  };
  requestAnimationFrame(cuadro);
  return true;
}
function armarMandos() {
  const m = $('mandos'); m.textContent = '';
  if (armarPalanca()) { m.classList.add('con-palanca'); return; }
  m.classList.remove('con-palanca');
  const lista = controlesDe();
  // Los botones van en filas (fila 1 arriba, 2 abajo) para que siempre quepan en la pantalla del celular.
  const filas = new Map();
  for (const c of lista) { const k = c.fila || 2; if (!filas.has(k)) filas.set(k, []); filas.get(k).push(c); }
  const cajas = new Map();
  for (const k of [...filas.keys()].sort()) {
    const fila = document.createElement('div'); fila.className = 'fila-mandos';
    fila.style.gridTemplateColumns = `repeat(${filas.get(k).reduce((t, c) => t + (c.ancho || 1), 0)}, minmax(0, 1fr))`;
    m.append(fila); cajas.set(k, fila);
  }
  for (const c of lista) {
    const b = document.createElement('button'); b.type = 'button'; b.className = `boton ${c.principal ? '' : 'secundario'}${c.etiqueta.length > 2 ? ' palabra' : ''}`; b.textContent = c.etiqueta; b.setAttribute('aria-label', c.aria);
    if (c.ancho > 1) b.style.gridColumn = `span ${c.ancho}`;
    b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); tocar(c.accion); });
    if (c.soltar) for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => tocar(c.soltar));
    cajas.get(c.fila || 2).append(b);
  }
  teclas = {};
  lista.forEach((c, k) => { teclas[String(k + 1)] = c; if (c.etiqueta === '◀') { teclas.ArrowLeft = c; teclas.a = c; } else if (c.etiqueta === '▶') { teclas.ArrowRight = c; teclas.d = c; } else if (!teclas[' ']) teclas[' '] = c; });
}
let teclas = {};
// Tocar la pantalla del juego también sirve: mitad izquierda = ◀, mitad derecha = ▶
// (o lo que diga el juego con su propia función «toque», como los carriles de Banda).
const tocados = new Map(); // dedo → lo que tocó (para soltar las notas largas)
lienzo.style.touchAction = 'none';
// Juegos con mira (como Tripulación 2): arrastrar el dedo, o mover el ratón, mueve tu mira. Se manda
// como mucho una vez cada 50 ms y solo si cambió de celda, para no llenar la sala de mensajes.
let ultimaMira = 0; let miraEnviada = 0; let miraPendiente = 0; let miraTimer = null;
function moverMira(ev) {
  const r = lienzo.getBoundingClientRect(); if (!r.width || !r.height) return;
  const x = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)); const y = Math.max(0, Math.min(1 - ((pal() && pal().alto) || 0), (ev.clientY - r.top) / r.height));
  if (!sim.miraDe || sim.miraDe(estadoActual, yo)) verMiraPropia(x, y); enviarMira(apuntarA(x, y));
}
function enviarMira(a) {
  if (!a || a === miraEnviada) return;
  const ahora = performance.now();
  if (ahora - ultimaMira >= 50) { ultimaMira = ahora; miraEnviada = a; tocar(a); return; }
  miraPendiente = a;
  if (!miraTimer) miraTimer = setTimeout(() => { miraTimer = null; if (miraPendiente && miraPendiente !== miraEnviada) { ultimaMira = performance.now(); miraEnviada = miraPendiente; tocar(miraPendiente); } miraPendiente = 0; }, 50 - (ahora - ultimaMira));
}
const apuntando = new Set();
if (sim.apuntar) {
  lienzo.addEventListener('pointermove', (ev) => { if (jugando && (apuntando.has(ev.pointerId) || ev.pointerType === 'mouse')) { ev.preventDefault(); moverMira(ev); } });
  for (const t of ['pointerup', 'pointercancel']) lienzo.addEventListener(t, (ev) => apuntando.delete(ev.pointerId));
}
lienzo.addEventListener('pointerdown', (ev) => {
  if (!jugando) return;
  ev.preventDefault();
  if (sim.apuntar) { apuntando.add(ev.pointerId); miraEnviada = 0; moverMira(ev); return; }
  const r = lienzo.getBoundingClientRect(); const x = (ev.clientX - r.left) / r.width; const y = (ev.clientY - r.top) / r.height;
  const lista = controlesDe();
  let c = null;
  if (sim.toque) { const a = sim.toque(x, yo, jugadores.length, y); c = a ? (lista.find((b) => b.accion === a) || { accion: a, soltar: sim.soltarDe ? sim.soltarDe(a) : 0 }) : null; }
  else c = lista.find((b) => b.etiqueta === (x < 0.5 ? '◀' : '▶')) || null;
  if (c) { tocar(c.accion); tocados.set(ev.pointerId, c); }
});
for (const t of ['pointerup', 'pointercancel', 'pointerleave']) lienzo.addEventListener(t, (ev) => { const c = tocados.get(ev.pointerId); if (c && c.soltar) tocar(c.soltar); tocados.delete(ev.pointerId); });
document.addEventListener('keydown', (ev) => { const c = teclas[ev.key]; if (c && jugando) { ev.preventDefault(); if (!ev.repeat) tocar(c.accion); } });
document.addEventListener('keyup', (ev) => { const c = teclas[ev.key]; if (c && c.soltar && jugando) tocar(c.soltar); });

// ---------- Partida ----------
let corrida = 0;
function reloj() { let previo = null, acumulado = 0; const dt = 1000 / PPS; return (ahora) => { if (previo === null) previo = ahora; acumulado += Math.min(250, ahora - previo); previo = ahora; const n = pasosDe(acumulado / dt); acumulado -= n * dt; return n; }; }

function empezar(semillaRecibida) {
  const n = jugadores.length;
  yo = Math.max(0, jugadores.findIndex((p) => p.id === miId));
  const semilla = semillaRecibida || 1 + Math.floor(Math.random() * 2147483646);
  if (anfitrion && canal) canal.enviar('empieza', { v: VERSION_SALA, semilla, jugadores });
  const enviar = (evento, datos) => { if (canal) canal.enviar(evento, anfitrion ? datos : { id: miId, ...datos }); };
  const suave = crearSuavizador(sim, yo); const oido = crearOido(sonar, yo);
  relojCuadro = performance.now();
  if (anfitrion) {
    sesion = crearAnfitrion({ sim, semilla, n, bots: jugadores.map((p) => Boolean(p.bot)), enviar: canal ? enviar : null, alPaso: (e, acciones) => {
      sonar(e);
      if (espia) { acciones.forEach((a, j) => { if (a && j > 0 && !jugadores[j].bot) espia('toque-invitado', null); }); espia('anfitrion', e); }
    } });
  } else {
    // Más de 15 pasos seguidos es ponerse al día (volviste a la pestaña): sin sonidos amontonados.
    sesion = crearInvitado({ sim, semilla, n, yo, enviar,
      alOficial: (e, faltan) => { if (faltan < 15) oido.oficial(e); if (espia) espia('invitado', e); },
      alPrevio: (e, faltan) => { if (faltan < 15) oido.previo(e); },
      alCorregir: suave.corregir,
      alDesfase: () => aviso('La partida se desincronizó. Vuelvan a la sala.') });
  }
  const mia = ++corrida; const pasos = reloj(); let antes = null; let esperando = false;
  const estado = () => (anfitrion ? sesion.e : sesion.previa); // lo que se dibuja
  estadoActual = estado(); miraVista = null; misToques = [];
  vistaYo = vistaDe(estadoActual); enJuego = true; jugando = true; armarMandos();
  ver(['pantalla']); $('mandos').classList.remove('oculto'); aviso(anfitrion && !canal ? '' : 'Partida en línea.');
  const nombres = jugadores.map((p) => p.nombre);
  const cuadro = (ahora) => {
    if (mia !== corrida) return;
    relojCuadro = ahora; const dt = antes === null ? 0 : ahora - antes; antes = ahora;
    if (anfitrion) sesion.avanzar(pasos(ahora));
    else {
      sesion.cuadro(ahora);
      const tarda = ahora - sesion.esperando > 4000 && !sesion.oficial.fin;
      if (tarda !== esperando) { esperando = tarda; if (!reconectando) aviso(tarda ? 'Esperando al anfitrión…' : 'Partida en línea.'); }
    }
    const real = anfitrion ? sesion.e : sesion.oficial;
    const e = estadoActual = real.fin ? real : estado();
    // Juegos con vistas: si cambió dónde estás (la nave o los cañones), cambian los controles.
    if (sim.vista && jugando) { const v = vistaDe(e); if (v !== vistaYo) { vistaYo = v; miraVista = null; armarMandos(); } }
    const cambios = e === real ? [] : oficiales(sim, e, real, yo);
    if (!real.fin) cambios.push(...suave.cuadro(e, dt));
    // Tu mira se dibuja donde está tu dedo (la de la partida la alcanza en unos pasos).
    const p = sim.miraDe ? sim.miraDe(e, yo) : e.jug && e.jug[yo];
    if (p && miraVista && typeof p.mx === 'number' && performance.now() < miraVistaHasta && !real.fin) cambios.push([p, 'mx', miraVista[0]], [p, 'my', miraVista[1]]);
    prestar(cambios, () => pantalla.dibujar(g, e, C, fuente, yo, nombres));
    if (real.fin) terminar(real); else requestAnimationFrame(cuadro);
  };
  requestAnimationFrame(cuadro);
}

let partidasSala = 0;
// Logros de cada juego en línea que dan insignia.
function logrosDe(e) {
  const l = [];
  if (id === 'banda' && e.jug && e.n >= 4 && sim.ranking && sim.ranking(e)[0] === yo) l.push('banda-primero');
  if (id === 'banda' && e.seccion + 1 >= 10) l.push('banda-10');
  if (id === 'galactica' && e.naves && (e.naves[yo].reparos || 0) >= 3) l.push('galactica-reparar');
  if (id === 'galactica' && e.nivel >= 10) l.push('galactica-10');
  if (id === 'vitral' && e.completos && e.completos.length >= 5) l.push('vitral-catedral');
  if (id === 'vitral' && e.completos && e.completos.length >= 3 && e.completos[2] <= 120 * 60) l.push('vitral-rapido');
  if (id === 'expedicion' && e.metros >= 1000) l.push('expedicion-1000');
  return l;
}
// 1 vs 1: al terminar, un letrero grande sobre la pantalla del juego dice si ganaste, con el marcador y un sonido.
function letreroDuelo(cual, titulo, marcador) {
  const color = { gane: C.acento, perdi: C.a3, empate: C.tinta }[cual];
  g.save(); g.fillStyle = 'rgba(26,15,46,.82)'; g.fillRect(0, 230, 360, 180);
  g.shadowColor = color; g.shadowBlur = 18; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `40px ${fuente}`; g.fillText(titulo, 180, 300); g.shadowBlur = 0;
  g.fillStyle = C.tinta; g.font = `22px ${fuente}`; g.fillText(marcador, 180, 355); g.restore();
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    import('./musica.js').then(({ musica }) => { const M = musica(audio); if (M) M.efecto(cual === 'gane' ? 'nivel' : 'fin', 0); }).catch(() => {});
  } catch (_) { /* sin sonido */ }
}
function terminar(e) {
  jugando = false; enJuego = false; $('mandos').classList.add('oculto');
  const humanos = jugadores.filter((p) => !p.bot).length;
  let titulo, texto;
  if (duelo) {
    const gane = e.ganador === yo;
    titulo = e.ganador < 0 ? 'EMPATE' : gane ? '¡GANASTE!' : 'PERDISTE';
    texto = `${e.marcador[yo]} a ${e.marcador[1 - yo]} contra ${jugadores[1 - yo].nombre}.`;
    letreroDuelo(e.ganador < 0 ? 'empate' : gane ? 'gane' : 'perdi', titulo, `${e.marcador[yo]} a ${e.marcador[1 - yo]}`);
  } else {
    titulo = 'FIN DE LA PARTIDA'; texto = sim.resumen ? sim.resumen(e, jugadores.map((p) => p.nombre), yo) : e.resultado || `${e.puntos} puntos en equipo.`;
    estadisticas.sumar(id, e.puntos);
  }
  $('final-titulo').textContent = titulo; $('final-texto').textContent = texto;
  $('final-titulo').classList.toggle('resultado', duelo);
  $('final-titulo').dataset.resultado = duelo ? (e.ganador < 0 ? 'empate' : e.ganador === yo ? 'gane' : 'perdi') : '';
  const viejo = $('final').querySelector('.premios'); if (viejo) viejo.remove();
  // Experiencia e insignias de la partida en línea (solo cuenta como en línea si jugaron otras personas).
  partidasSala += 1;
  const datos = { juego: id, personas: humanos, anfitrion: anfitrion && humanos >= 2, invitado: !anfitrion, revancha: duelo && partidasSala > 1, logros: logrosDe(e), segundos: segundosActivos(misToques, e.paso) };
  if (duelo && humanos === 2) { datos.gane = e.ganador === yo; datos.perfecto = datos.gane && e.marcador[1 - yo] === 0; }
  enLinea(datos).then((r) => { mostrarPremios($('final'), r); if (r && r.ahora) actualizarBarra({ nivel: r.ahora.nivel }, fraccionesDe(r)); }).catch(() => {});
  $('otra').classList.toggle('oculto', !anfitrion);
  $('otra').textContent = duelo ? 'Revancha' : 'Otra partida';
  $('final-espera').classList.toggle('oculto', anfitrion);
  ver(['pantalla', 'final']);
}

// ---------- Botones de la página ----------
$('crear').addEventListener('click', crearSala);
$('unirse').addEventListener('click', () => unirse($('codigo').value));
$('codigo').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') unirse($('codigo').value); });
$('practicar').addEventListener('click', practicar);
$('empezar').addEventListener('click', () => { if (anfitrion && jugadores.length >= info.min) empezar(); });
$('otra').addEventListener('click', () => { if (anfitrion) empezar(); });
$('a-la-sala').addEventListener('click', () => { if (canal) { ver(['espera']); pintarEspera(); } else ver(['sala']); });
$('invitar').addEventListener('click', async () => {
  const url = `${location.origin}/multi/${id}/?sala=${codigo}`;
  const texto = `Juega ${info.nombre} conmigo en Genesis. Código ${codigo}: ${url}`;
  try { if (navigator.share) await navigator.share({ text: texto }); else { await navigator.clipboard.writeText(texto); aviso('Invitación copiada.'); } } catch (_) { aviso(url); }
});
$('salir').addEventListener('click', () => {
  if (canal) { canal.enviar(anfitrion ? 'cierra' : 'adios', { id: miId }); canal.cerrar(); canal = null; }
  jugadores = []; codigo = ''; history.replaceState(null, '', location.pathname); ver(['sala']);
});
window.addEventListener('pagehide', () => { if (canal) canal.enviar(anfitrion ? 'cierra' : 'adios', { id: miId }); });

ver(['sala']);
pantalla.dibujar(g, sim.crear(1, Math.max(info.min, 1)), C, fuente, 0, []);
const sala = new URLSearchParams(location.search).get('sala');
if (sala) { $('codigo').value = sala; unirse(sala); }
export const listo = true;
