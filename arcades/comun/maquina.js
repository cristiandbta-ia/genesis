// Génesis · motor de las máquinas del salón: jugar, repetir, clip para reels, reto y Gran Tabla.
// Cada máquina aporta su simulación (juegos/<id>/sim.js) y su dibujo (juegos/<id>/dibujo.js).
import { bolsa, dorada, repeticiones, enlaceRepeticion, leerRepeticionDelEnlace, esNinos, visita, PAUSA_AMABLE_CADA, cuenta, estadisticas, fechaLocal, guardado, monedasDeCuenta } from './genesis.js';
import { actualizarBarra, refrescarBarra, nivelDeResultado } from './barra.js';
import { partidaLocal, mostrarPremios, actividad, visitaDelDia } from './progreso-cliente.js';
import { avisarProgreso } from './avisos.js';
import { juegoPorId } from '../juegos/catalogo.js';
import { simular } from '../juegos/motor.js';
import { ponerClub } from './club-arcade.js';
import { mapaDeTeclas, letra, menuDeTeclas, MENU } from './teclas.js';

const $ = (x) => document.getElementById(x);
const info = juegoPorId(document.body.dataset.juego);
const id = info.id;
const VERSION = info.version || 1;
// Reglas por versión: las partidas nuevas usan la actual; una repetición vieja se ve con las reglas con que se jugó.
const versiones = {};
async function reglas(v = VERSION) {
  if (!versiones[v]) {
    const dir = v === VERSION ? `../juegos/${id}` : `../juegos/${id}/v${v}`;
    versiones[v] = Promise.all([import(`${dir}/sim.js`), import(`${dir}/dibujo.js`)]).then(([s, d]) => ({ sim: s, pantalla: d }));
  }
  return versiones[v];
}
const listas = {};
let { sim, pantalla } = listas[VERSION] = await reglas();
// Cambia a las reglas de una versión. Si ya están cargadas, lo hace sin esperar.
async function usar(v = 1) {
  if (!listas[v || 1]) listas[v || 1] = await reglas(v || 1);
  ({ sim, pantalla } = listas[v || 1]);
}
const espia = typeof window.__espiaGenesis === 'function' ? window.__espiaGenesis : null; // solo pruebas automáticas

const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = { fondo: css('--pantalla'), carrilA: css('--carril-a'), carrilB: css('--carril-b'), linea: css('--linea'), a1: css('--a1'), a2: css('--a2'), a3: css('--a3'), acento: css('--acento'), tinta: css('--tinta'), suave: css('--suave') };
const fuente = css('--pixel') || 'monospace';
const lienzo = $('lienzo'); const g = lienzo.getContext('2d');
if (lienzo.width !== 360) g.scale(lienzo.width / 360, lienzo.height / 640); // lienzo más nítido (opcional, en el index.html del juego): se dibuja igual en 360×640
const ninos = esNinos(); const salon = ninos ? '/ninos/' : '/';
// A dónde sale el jugador: al Salón, o al lugar del que vino. Otra página de Génesis abre el juego con ?volver=/su-ruta/&lugar=castillo (solo rutas de este sitio y lugares de esta lista).
const LUGARES = { castillo: 'CASTILLO' };
const salida = (() => { const q = new URLSearchParams(location.search), r = q.get('volver') || '', l = LUGARES[q.get('lugar')]; let u = null; try { u = new URL(r, location.origin); } catch (_) { /* ruta rara: al Salón */ } const va = !ninos && l && r.startsWith('/') && u && u.origin === location.origin; return { nombre: va ? l : 'SALÓN', ir: () => { location.href = va ? u.pathname + u.search + u.hash : salon; } }; })();
const params = new URLSearchParams(location.search);
const modo = params.get('modo') || 'libre';
const PPS = sim.PASOS_POR_SEGUNDO;

document.title = `${info.nombre} · Génesis`;
$('titulo').textContent = `${info.nombre.toUpperCase()} · ${info.genero}`;
const club = ponerClub(id, { despues: $('mandos') }); // las otras máquinas, a un toque
$('volver').href = ninos ? salon : '/#genesis'; $('al-salon').href = salon; for (const a of document.querySelectorAll('.solo-acostado')) a.href = salon;
lienzo.setAttribute('aria-label', `Juego ${info.nombre}. ${info.ayuda}`);

// ---------- Pantalla acostada (opcional: «acostado: true» en el catálogo y dibujarAcostado() en dibujo.js) ----------
// Solo cambia el dibujo y dónde van los controles: la simulación y las acciones son las mismas que con el teléfono parado.
let dibujado = null; // lo último que se dibujó, para acomodarlo si la pantalla gira sin partida en curso
const acostado = info.acostado ? (await import('./acostado.js')).armarAcostado({ lienzo, info, accion, puede: () => jugando && !pausa, alGirar }) : null;
function pintar(e, resto) {
  dibujado = e; const vista = acostado && acostado.preparar(pantalla);
  if (vista) pantalla.dibujarAcostado(g, e, C, fuente, vista, resto); else pantalla.dibujar(g, e, C, fuente, resto);
  return vista;
}
function alGirar(cambio) {
  if (jugando) { if (cambio && (!pausa || pausa.giro)) { cola = []; pausa = { giro: true }; } } // 3, 2, 1 para acomodar las manos
  else if (dibujado && !document.body.classList.contains('repitiendo')) pintar(dibujado);
}

// ---------- Controles ----------
let cola = []; let jugando = false; let termino = -1e9; // cuándo acabó la última partida
// Menús que se tocan (opcional): si dibujo.js exporta zonas(e) y devuelve una lista de { x, y, w, h, accion }, el juego está en un menú:
// tocar una zona manda su acción y la palanca se esconde. Mientras se juega devuelve null y los toques van como siempre.
let enCurso = null;
const menuAbierto = () => (jugando && enCurso && pantalla.zonas && pantalla.zonas(enCurso)) || null;
function accion(a, seguro = false) { if (jugando && a && (cola.length < 4 || seguro)) cola.push(a); } // seguro: soltar un botón nunca se pierde
for (const c of info.controles) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'boton secundario'; b.textContent = c.etiqueta; b.setAttribute('aria-label', c.aria);
  b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); if (pausa) return; if (c.soltar) try { b.setPointerCapture(ev.pointerId); } catch (_) { /* sin captura */ } accion(c.accion); });
  // Botones que se mantienen presionados (notas largas de Ritmo): al soltar avisan al juego. El dedo puede moverse un poco
  // fuera del botón sin cortar la nota (el botón captura el dedo hasta que lo levantas).
  if (c.soltar) for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => accion(c.soltar));
  $('mandos').appendChild(b);
}
// Toque en la pantalla del juego. 'tablero' (Ritmo): carril y franja de 40 px donde tocaste.
function toque(x, y) {
  if (info.toque === 'uno') return 1;
  if (info.toque === 'tablero') { const c = Math.min(2, Math.max(0, Math.floor(x * 3))); const f = Math.min(15, Math.max(0, Math.floor(y * 16))); return 1 + c + 3 * f; }
  return x < 0.5 ? -1 : 1;
}
const sostenidos = new Map();
const dentroDe = (z, x, y) => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h;
// Vestíbulo (opcional): mientras está abierto, el juego recibe los toques y las teclas tal cual y decide qué hacer con ellos.
let vestibulo = null; let enVestibulo = false;
const alVestibulo = (tipo, ev) => { const r = lienzo.getBoundingClientRect(); encenderSonido(); vestibulo.puntero(tipo, ((ev.clientX - r.left) / r.width) * 360, ((ev.clientY - r.top) / r.height) * 640, ev.pointerId); };
for (const [t, tipo] of [['pointermove', 'mueve'], ['pointerup', 'sube'], ['pointercancel', 'cancela']]) lienzo.addEventListener(t, (ev) => { if (enVestibulo) alVestibulo(tipo, ev); });
lienzo.addEventListener('pointerdown', (ev) => {
  if (enVestibulo) { ev.preventDefault(); try { lienzo.setPointerCapture(ev.pointerId); } catch (_) { /* sin captura */ } alVestibulo('baja', ev); return; }
  const r = lienzo.getBoundingClientRect(); const x = (ev.clientX - r.left) / r.width; const y = (ev.clientY - r.top) / r.height;
  if (tocarPausa(x * 360, y * 640)) return;
  if (info.toqueHasta && y > info.toqueHasta && !menuAbierto()) return; // abajo solo cuentan la palanca y sus botones
  const zonas = menuAbierto();
  if (zonas) { const z = zonas.find((k) => x * 360 >= k.x && x * 360 < k.x + k.w && y * 640 >= k.y && y * 640 < k.y + k.h); if (z) accion(z.accion); return; }
  if (acostado?.activo()) { if (repitiendo) { if (!acostado.grabando()) { corrida += 1; $('aviso').textContent = ''; } } else if (!pausa) accion(acostado.toque(x, y)); return; }
  const a = toque(x, y); accion(a);
  const carril = Math.min(2, Math.max(0, Math.floor(x * 3)));
  if (info.toque === 'tablero' && info.controles[carril]?.soltar) sostenidos.set(ev.pointerId, info.controles[carril].soltar);
  // En mitades, si el control de ese lado se mantiene (lleva «soltar»), al levantar el dedo también se avisa.
  const lado = info.toque === 'mitades' && info.controles.find((c) => c.accion === a);
  if (lado?.soltar) sostenidos.set(ev.pointerId, lado.soltar);
});
for (const t of ['pointerup', 'pointercancel']) lienzo.addEventListener(t, (ev) => { const a = sostenidos.get(ev.pointerId); if (a) { sostenidos.delete(ev.pointerId); accion(a); } });
const TECLAS = mapaDeTeclas(info); const recienAcabo = () => performance.now() - termino < CALMA;
const TECLAS_MENU = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1, Enter: 2, ' ': 2 };
document.addEventListener('keydown', (ev) => {
  if (enVestibulo) { encenderSonido(); if (vestibulo.tecla(ev.key)) ev.preventDefault(); return; }
  if (pantalla.pausa && jugando && (ev.key === 'Escape' || ev.key === 'p')) { ev.preventDefault(); if (pausa) seguirPausa(); else pausar(); return; }
  if (club && (ev.ctrlKey || ev.metaKey || ev.altKey)) return; // atajos del navegador
  const zonas = menuAbierto();
  const a = zonas ? zonas.find((z) => z.tecla === ev.key)?.accion ?? TECLAS_MENU[ev.key] : (acostado?.activo() ? acostado.teclas : TECLAS)[letra(ev.key)];
  if (a !== undefined && jugando) { ev.preventDefault(); if (!ev.repeat && !pausa) accion(a); return; } // en pausa nada se guarda para después
  // Fuera de la partida, la barra espaciadora no baja la página; y recién terminada, las teclas con que venías jugando no la mueven ni aprietan lo que acaba de salir.
  if (club && ((a !== undefined && recienAcabo()) || (ev.target === document.body && (ev.key === ' ' || (a !== undefined && ev.repeat))))) ev.preventDefault();
});
document.addEventListener('keyup', (ev) => { const a = TECLAS[letra(ev.key)]; if (a !== undefined && (jugando || (club && recienAcabo()))) ev.preventDefault(); const c = info.controles.find((x) => x.accion === a); if (c?.soltar && jugando) accion(c.soltar, true); });

// ---------- Palanca sobre la pantalla (opcional: «palanca» en el catálogo) ----------
// Thumbstick translúcido abajo al centro de la pantalla. Dos maneras:
// - con «niveles» y «centro» (volante): manda centro + posición (de -niveles a +niveles) cada vez que cambia; al soltar, centro.
// - sin ellos: empujarla a un lado manda -1 o 1, y si la mantienes repite (por ejemplo, cambiar de carril).
// Los controles con «palanca: true» van como botones translúcidos abajo a la derecha; con «palanca: 'izquierda'», a la izquierda.
// Si llevan «soltar», se mantienen: al levantar el dedo mandan esa acción. Si dibujo.js exporta rotulos(e) → { accion: texto }, el botón cambia de nombre.
// El juego deja libre esa franja en su dibujo. Solo se ve mientras se juega; los botones de abajo siguen igual.
function armarPalanca() {
  const capa = document.createElement('div'); capa.className = 'palanca-capa sobre-pantalla oculto';
  const base = document.createElement('div'); base.className = 'palanca'; base.setAttribute('role', 'slider'); base.setAttribute('aria-label', 'Mover a la izquierda o a la derecha');
  const perilla = document.createElement('div'); perilla.className = 'palanca-perilla'; base.append(perilla);
  const botones = document.createElement('div'); botones.className = 'palanca-botones';
  const izquierda = document.createElement('div'); izquierda.className = 'palanca-botones izquierda'; const pisados = new Map(); const nodos = new Map();
  for (const c of info.controles.filter((x) => x.palanca)) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'palanca-boton principal'; b.textContent = c.etiqueta; b.setAttribute('aria-label', c.aria);
    b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); if (c.soltar) { try { b.setPointerCapture(ev.pointerId); } catch (_) { /* sin captura */ } pisados.set(c, b); } b.classList.add('apretado'); accion(c.accion); });
    const suelta = () => { b.classList.remove('apretado'); if (c.soltar && pisados.delete(c)) accion(c.soltar, true); };
    for (const t of c.soltar ? ['pointerup', 'pointercancel', 'lostpointercapture'] : ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, suelta);
    b.addEventListener('contextmenu', (ev) => ev.preventDefault()); nodos.set(c.accion, [b, c.etiqueta]); (c.palanca === 'izquierda' ? izquierda : botones).append(b);
  }
  capa.append(base, botones); if (izquierda.childElementCount) capa.append(izquierda); lienzo.parentElement.append(capa);
  let puestos = ''; capa.rotular = (r) => { const k = JSON.stringify(r || null); if (k === puestos) return; puestos = k; for (const [a, [b, t]] of nodos) { const nuevo = r && r[a]; b.textContent = nuevo || t; b.classList.toggle('avisa', Boolean(nuevo)); } };
  const PRIMERA = info.palanca.primera || 380, REPITE = info.palanca.repetir || 230;
  const N = info.palanca.niveles || 0, CENTRO = info.palanca.centro || 0, curva = () => (pantalla.sensibilidad ? pantalla.sensibilidad() : 0) || info.palanca.curva || 1; // sensibilidad() (opcional): la que eligió el jugador en los ajustes del juego
  const esVolante = (a) => N && a >= CENTRO - N && a <= CENTRO + N;
  // El volante solo importa en su última posición: si ya hay uno esperando en la cola, se reemplaza.
  const volante = (a) => { if (!jugando) return; const k = cola.findIndex(esVolante); if (k >= 0) cola[k] = a; else accion(a); };
  let nivel = 0;
  let dedo = null; let lado = 0; let reloj = null;
  const quieto = () => { lado = 0; clearTimeout(reloj); reloj = null; };
  const repetir = (espera) => { reloj = setTimeout(() => { if (lado) { accion(lado); repetir(REPITE); } }, espera); };
  const mover = (ev) => {
    const r = base.getBoundingClientRect(); const radio = r.width / 2 || 1;
    const dx = Math.max(-radio, Math.min(radio, ev.clientX - (r.left + radio)));
    perilla.style.transform = `translate(${dx}px, 0)`;
    const f = dx / radio;
    if (N) { // volante: zona muerta chica y más precisión cerca del centro
      const m = Math.abs(f) < 0.08 ? 0 : Math.min(1, ((Math.abs(f) - 0.08) / 0.92) ** curva());
      const n = Math.sign(f) * Math.round(m * N);
      if (n !== nivel) { nivel = n; volante(CENTRO + n); }
      return;
    }
    const nuevo = f > 0.45 ? 1 : f < -0.45 ? -1 : 0;
    if (nuevo && nuevo !== lado) { quieto(); lado = nuevo; accion(lado); repetir(PRIMERA); }
    else if (lado && Math.abs(f) < 0.25) quieto(); // de vuelta al centro: se puede empujar otra vez
  };
  const soltar = () => { dedo = null; perilla.style.transform = ''; base.classList.remove('activa'); quieto(); if (N && nivel) { nivel = 0; volante(CENTRO); } };
  capa.reiniciar = () => { if (dedo !== null || nivel) soltar(); for (const [c, b] of [...pisados]) { b.classList.remove('apretado'); pisados.delete(c); accion(c.soltar, true); } }; // al abrir un menú, la palanca queda al centro y nada queda pisado
  base.addEventListener('pointerdown', (ev) => { ev.preventDefault(); if (base.setPointerCapture) try { base.setPointerCapture(ev.pointerId); } catch (_) { /* sin captura */ } dedo = ev.pointerId; base.classList.add('activa'); mover(ev); });
  base.addEventListener('pointermove', (ev) => { if (ev.pointerId === dedo) { ev.preventDefault(); mover(ev); } });
  for (const t of ['pointerup', 'pointercancel']) base.addEventListener(t, (ev) => { if (ev.pointerId === dedo) soltar(); });
  return capa;
}
const palanca = info.palanca ? armarPalanca() : null;

// ---------- Sonido (solo si la máquina lo trae; nace con un toque del jugador) ----------
let audio = null; let mezclaAudio = null;
function encenderSonido() {
  if (!pantalla.sonar) return; if (audio) { if (audio.state !== 'running') audio.resume().catch(() => {}); return; }
  try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { audio = null; return; }
  // Para grabar con sonido (juegos con «clips»): lo que el juego manda a la salida pasa antes por esta mezcla.
  if (pantalla.clips) try { mezclaAudio = audio.createGain(); mezclaAudio.connect(audio.destination); Object.defineProperty(audio, 'destination', { value: mezclaAudio, configurable: true }); } catch (_) { mezclaAudio = null; }
}
// Una llamada o cambiar de app deja el sonido detenido (en iPhone, «interrumpido»): vuelve con el siguiente toque, también a media partida.
for (const t of ['pointerup', 'touchend', 'keydown']) document.addEventListener(t, () => { if (audio && audio.state !== 'running') audio.resume().catch(() => {}); });
const listoAudio = () => audio && window.genesisSonido?.listo(audio) !== false; // detenido: no se le juntan notas (comun/sonido.js)
const sonar = (e) => { if (pantalla.sonar && listoAudio()) { try { pantalla.sonar(e, audio); } catch (_) {} } };

// ---------- Animación: solo una a la vez (ver dos veces no mezcla partidas) ----------
let corrida = 0;
function animar(cuadro) {
  const mia = ++corrida;
  return new Promise((listo) => {
    const paso = (ahora) => { if (mia !== corrida) { listo(false); return; } if (cuadro(ahora)) requestAnimationFrame(paso); else listo(true); };
    requestAnimationFrame(paso);
  });
}
// Cuántos pasos tocan en este cuadro. resto(): fracción (0 a 1) del paso que sigue; el dibujo la usa para mover todo parejo a 60, 90 o 120 Hz.
function reloj() {
  let previo = null, acumulado = 0; const dt = 1000 / PPS;
  const pasos = (ahora) => { if (previo === null) previo = ahora; acumulado += Math.min(250, ahora - previo); previo = ahora; let n = 0; while (acumulado >= dt) { acumulado -= dt; n += 1; } return n; };
  pasos.resto = () => acumulado / dt; pasos.reiniciar = () => { previo = null; };
  return pasos;
}

function rotulo(t) {
  g.fillStyle = 'rgba(0,0,0,.8)'; g.fillRect(0, 44, 360, 44);
  g.fillStyle = C.tinta; g.font = '15px Rubik, sans-serif'; g.textBaseline = 'top'; g.textAlign = 'center'; g.fillText(t, 180, 58); g.textAlign = 'left';
}
function marcaDeAgua() {
  g.fillStyle = 'rgba(0,0,0,.8)'; g.fillRect(0, 606, 360, 34);
  g.fillStyle = C.a1; g.font = `13px ${fuente}`; g.textBaseline = 'top'; g.textAlign = 'center';
  g.fillText(`GÉNESIS · ${location.host}/juegos/${id}`, 180, 616); g.textAlign = 'left';
}

// ---------- Pausa (opcional) ----------
// Si dibujo.js exporta pausa = { boton: { x, y, w, h }, dibujar(g, e, ms, cuenta), zonas(), tocar(accion) }, tocar ese botón, la tecla Escape o salir de la
// pestaña detiene la partida. En la pausa, una zona con accion 'seguir' la retoma tras 3-2-1, 'dejar' la abandona y 'salir' va al Salón
// (o al lugar del que vino: pausa.lugar dice cuál); las demás van a tocar().
let pausa = null; let dejada = false; if (pantalla.pausa && 'lugar' in pantalla.pausa) pantalla.pausa.lugar = salida.nombre;
const pausar = () => { if (jugando && pantalla.pausa && !pausa && !menuAbierto()) { pausa = { fin: 0 }; cola = []; if (palanca) { palanca.reiniciar(); palanca.classList.add('oculto'); } } };
const seguirPausa = () => { if (pausa && !pausa.fin) { pausa.fin = performance.now() + 2400; } };
function tocarPausa(x, y) {
  if (!jugando || !pantalla.pausa) return false;
  if (pausa) { const z = !pausa.fin && pantalla.pausa.zonas().find((k) => dentroDe(k, x, y)); if (z) { if (z.accion === 'seguir') seguirPausa(); else if (z.accion === 'dejar') dejada = true; else if (z.accion === 'salir') salida.ir(); else pantalla.pausa.tocar(z.accion); } return true; }
  if (!menuAbierto() && dentroDe(pantalla.pausa.boton, x, y)) { pausar(); return true; }
  return false;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); });

// ---------- Jugar ----------
// preparacion (opcional): acciones con que empieza la partida, elegidas en el vestíbulo (auto, pista…). Quedan en la repetición como las demás.
function jugar(semilla, preparacion = []) {
  const e = sim.crear(semilla); const entradas = []; cola = [...preparacion]; jugando = true; enCurso = e; pausa = null; dejada = false; datosSobre = null; cerrarSobre();
  for (const x of document.querySelectorAll('.te-gusto,.seguir-fin')) x.remove();
  import('./jugadores.js').then((m) => m.jugo(id)).catch(() => {}); // cuenta a quien juega
  const pasos = reloj(); let enMenu = false; club?.jugando(true); if (club) document.activeElement?.blur?.(); // que Espacio no apriete un botón con foco
  $('mandos').classList.remove('oculto'); if (palanca) palanca.classList.remove('oculto'); acostado?.mandos(true);
  return animar((ahora) => {
    if (dejada) return false;
    if (pausa) {
      if (pausa.giro && !pausa.fin) pausa.fin = ahora + 2400;
      if (pausa.fin && ahora >= pausa.fin) { if (pausa.giro) cola = []; pausa = null; pasos.reiniciar(); if (palanca && !menuAbierto()) palanca.classList.remove('oculto'); }
      else if (pausa.giro) { pintar(e); acostado.cuenta(g, Math.max(1, Math.ceil((pausa.fin - ahora) / 800)), C, fuente); return true; }
      else { pantalla.pausa.dibujar(g, e, ahora, pausa.fin ? Math.ceil((pausa.fin - ahora) / 800) : 0); return true; }
    }
    for (let n = pasos(ahora); n > 0 && !e.fin; n -= 1) {
      const a = cola.length ? cola.shift() : 0;
      if (a) entradas.push([e.paso, a]);
      sim.avanzar(e, a); sonar(e);
      if (espia) espia('juego', e);
    }
    if (palanca && Boolean(menuAbierto()) !== enMenu) { enMenu = !enMenu; if (enMenu) palanca.reiniciar(); palanca.classList.toggle('oculto', enMenu); }
    if (palanca && pantalla.rotulos) palanca.rotular(pantalla.rotulos(e));
    pintar(e, e.fin ? 0 : pasos.resto());
    return !e.fin;
  }).then(() => { jugando = false; termino = performance.now(); club?.jugando(false); enCurso = null; pausa = null; $('mandos').classList.add('oculto'); if (palanca) { palanca.classList.add('oculto'); palanca.rotular(null); } acostado?.mandos(false); return { e, entradas, dejada }; });
}

// ---------- Repetición (vertical, con marca de agua) ----------
// «Ver repetición» muestra la partida completa desde el primer segundo: misma semilla, mismas acciones,
// así que salen los mismos objetos en los mismos lugares. El clip para reels guarda los últimos 30 s.
let repitiendo = false;
const enRepeticion = (si) => { repitiendo = si; if (acostado) document.body.classList.toggle('repitiendo', si); };
function reproducir(semilla, entradas, { soloFinal = false, alEmpezar = null, tramo = null, alAvanzar = null } = {}) {
  const total = simular(sim, semilla, entradas);
  const inicio = tramo ? tramo.desde : soloFinal ? Math.max(0, total.paso - 30 * PPS) : 0, final = tramo ? tramo.hasta : Infinity;
  const e = simular(sim, semilla, entradas, inicio);
  let i = entradas.findIndex((x) => x[0] >= inicio); if (i < 0) i = entradas.length;
  const titulo = `${inicio > 0 ? 'Últimos 30 s · ' : ''}¿Puedes superar ${total.puntos} puntos?`;
  const pasos = reloj(); let cierre = 0;
  $('ver').disabled = true; $('grabar').disabled = true;
  if (alEmpezar) alEmpezar(); enRepeticion(true);
  return animar((ahora) => {
    let n = pasos(ahora);
    for (; n > 0 && !e.fin && e.paso < final; n -= 1) {
      let a = 0; if (i < entradas.length && entradas[i][0] === e.paso) { a = entradas[i][1]; i += 1; }
      sim.avanzar(e, a); sonar(e);
      if (espia) espia('repeticion', e);
    }
    const vista = pintar(e, e.fin ? 0 : pasos.resto());
    if (vista) acostado.rotulo(g, titulo, C); else if (pantalla.sello) pantalla.sello(g, e, total); else { rotulo(titulo); marcaDeAgua(); } // sello (opcional): el juego pone su propia marca de agua
    if (alAvanzar) alAvanzar((e.paso - inicio) / (Math.min(final, total.paso) - inicio || 1));
    if (e.fin || e.paso >= final) cierre += 1 + n;
    return cierre < 36;
  }).then((completa) => { enRepeticion(false); if (acostado?.activo()) pintar(e); $('ver').disabled = false; $('grabar').disabled = false; return { completa, e }; });
}

async function verRepeticion(r) {
  $('ver').disabled = true; $('grabar').disabled = true; cerrarSobre();
  corrida += 1; // detiene cualquier animación anterior al instante
  if (!listas[r.v || 1]) await usar(r.v); else usar(r.v);
  $('aviso').textContent = 'Repetición';
  const { completa, e } = await reproducir(r.s, r.e);
  if (!completa) return;
  if (datosSobre) abrirSobre(datosSobre);
  $('aviso').textContent = e.puntos === r.puntos ? `Repetición: ${e.puntos} puntos.` : 'Esta repetición no coincide con la partida guardada.';
}

function tipoDeVideo() {
  for (const t of ['video/mp4', 'video/webm;codecs=vp9', 'video/webm']) if (window.MediaRecorder && MediaRecorder.isTypeSupported(t)) return t;
  return null;
}
// tramo (opcional, de clips()): { nombre, desde, hasta } en pasos. Sin tramo, los últimos 30 s.
async function grabarClip(r, tramo = null) {
  const tipo = tipoDeVideo();
  if (!tipo || !lienzo.captureStream) { $('aviso').textContent = 'Tu navegador no puede crear clips. Comparte el enlace.'; return; }
  $('ver').disabled = true; $('grabar').disabled = true; cerrarSobre();
  corrida += 1; // detiene cualquier animación anterior al instante
  if (!listas[r.v || 1]) await usar(r.v); else usar(r.v);
  acostado?.vertical(true); acostado?.preparar(pantalla); // el clip para reels va parado
  const flujo = lienzo.captureStream(60); let cinta = null;
  if (mezclaAudio) { encenderSonido(); cinta = audio.createMediaStreamDestination(); mezclaAudio.connect(cinta); for (const pista of cinta.stream.getAudioTracks()) flujo.addTrack(pista); }
  const trozos = []; const rec = new MediaRecorder(flujo, { mimeType: tipo, ...(lienzo.width > 360 ? { videoBitsPerSecond: 9e6 } : {}) }); // lienzo nítido: más calidad en el clip
  rec.ondataavailable = (ev) => ev.data.size && trozos.push(ev.data);
  const terminado = new Promise((x) => { rec.onstop = x; });
  $('aviso').textContent = 'Creando tu clip…'; $('bajar').classList.add('oculto');
  const { completa } = await reproducir(r.s, r.e, { soloFinal: true, tramo, alEmpezar: () => rec.start(1000), alAvanzar: tramo ? (k) => { $('aviso').textContent = `Grabando ${tramo.nombre}: ${Math.min(100, Math.floor(k * 100))} %. No cierres esta página.`; } : null });
  acostado?.vertical(false); rec.stop(); await terminado; if (acostado) alGirar(false); if (cinta) try { mezclaAudio.disconnect(cinta); } catch (_) { /* ya estaba suelta */ }
  if (!completa) { $('aviso').textContent = 'Se interrumpió el clip. Inténtalo de nuevo.'; return; }
  if (datosSobre) abrirSobre(datosSobre);
  const blob = new Blob(trozos, { type: tipo });
  const a = $('bajar'); if (a.href.startsWith('blob:')) URL.revokeObjectURL(a.href); a.href = URL.createObjectURL(blob); a.download = `genesis-${id}${tramo ? `-${tramo.archivo || 'clip'}` : ''}.${tipo.includes('mp4') ? 'mp4' : 'webm'}`; a.classList.remove('oculto');
  $('aviso').textContent = '¡Listo! Descárgalo y súbelo como reel.';
}

// Botones de los tramos que se pueden grabar (opcional): dibujo.js exporta clips(e) → [{ nombre, archivo, desde, hasta }] y la página trae #clips.
function armarClips(r, e) {
  const caja = $('clips'); if (!caja || !pantalla.clips) return; caja.textContent = ''; const seg = (n) => `${Math.floor(n / 60)}:${String(Math.round(n % 60)).padStart(2, '0')}`;
  for (const t of pantalla.clips(e)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'boton secundario'; b.textContent = `${t.nombre} · ${seg((t.hasta - t.desde) / PPS)}`; b.addEventListener('click', () => { grabarClip(r, t); actividad('clip').catch(() => {}); }); caja.append(b); }
}

// ---------- Pantallas ----------
// boton: texto, o [texto, cuánta plata]; null si no hay con qué. otro: la otra moneda, { texto, oro, href }.
function esperarToque(titulo, texto, boton, otro = null) {
  if (acostado?.activo()) pintar(sim.crear(1)); // detrás del botón, el cielo limpio y no la partida anterior
  return new Promise((listo) => {
    $('inicio-titulo').textContent = titulo; $('inicio-texto').textContent = texto;
    conTeclas(boton && texto);
    $('empezar').classList.toggle('oculto', !boton);
    if (Array.isArray(boton)) conPrecio($('empezar'), ...boton); else if (boton) $('empezar').textContent = boton;
    $('inicio').classList.remove('oculto'); $('final').classList.add('oculto'); $('clip').classList.add('oculto');
    $('empezar').onclick = () => { $('inicio').classList.add('oculto'); encenderSonido(); acostado?.llenar(); listo(); };
    // Portada animada (opcional): el juego la dibuja detrás del botón hasta que empieza la partida.
    if (pantalla.portada) { $('inicio').classList.add('con-portada'); $('inicio-titulo').classList.toggle('solo-lector', titulo === info.nombre.toUpperCase()); animar((ahora) => { pantalla.portada(g, C, fuente, ahora); return true; }).catch(() => {}); }
    $('otra-moneda')?.remove(); if (otro) $('empezar').after(enlaceMoneda(otro));
  });
}
// En computadora, en lugar de «toca…» salen las teclas del juego (maquina.css decide cuál se ve).
function conTeclas(texto) {
  $('inicio').querySelector('.menu-teclas')?.remove(); $('inicio-teclas')?.remove(); const menu = club && texto && texto.endsWith(info.ayuda) ? menuDeTeclas(id) : null;
  $('inicio').classList.toggle('con-teclas', Boolean(menu)); if (!menu) return;
  const p = document.createElement('p'); p.id = 'inicio-teclas'; p.textContent = texto.slice(0, -info.ayuda.length).trim() || MENU[id].texto; /* con la dorada, lo que hay que saber de ella: las reglas ya se leyeron al entrar */ $('inicio-texto').after(menu, p);
  const m = MENU[id].escena; if (m && window.matchMedia?.('(hover:hover) and (pointer:fine)').matches) { const e = simular(sim, m[0], m[1], m[2]); e.puntos = 0; pintar(e); }
}
function enlaceMoneda({ texto, oro = false, href }) {
  const a = document.createElement('a'); a.id = 'otra-moneda'; a.className = `boton secundario${oro ? ' dorada-boton' : ''}`; a.href = href; conPrecio(a, texto, 1, oro); return a;
}
// La dorada del día se puede usar en cualquier máquina de la Gran Tabla.
const conDorada = (srv) => (info.rankeable && !ninos && (srv ? srv.dorada : dorada.disponible()) ? { texto: 'Competir', oro: true, href: '?modo=reto' } : null);
function pausaAmable(n) {
  return new Promise((listo) => {
    const capa = document.createElement('div'); capa.className = 'capa'; capa.setAttribute('role', 'dialog'); capa.setAttribute('aria-label', 'Pausa');
    const t = document.createElement('div'); t.className = 'tarjeta';
    const p = document.createElement('p'); p.style.fontSize = '18px'; p.style.fontWeight = '700'; p.textContent = `Llevas ${n} partidas. ¿Una más o descansas?`;
    const acc = document.createElement('div'); acc.className = 'acciones';
    const una = document.createElement('button'); una.className = 'boton'; una.textContent = 'Una más'; una.onclick = () => { capa.remove(); listo(); };
    const salir = document.createElement('a'); salir.className = 'boton secundario'; salir.href = salon; salir.textContent = 'Descansar';
    acc.append(una, salir); t.append(p, acc); capa.appendChild(t); document.body.appendChild(capa);
  });
}

let ultima = null;
function mostrarFinal(titulo, texto, puedeOtra) {
  $('final-titulo').textContent = titulo; $('final-texto').textContent = texto;
  $('otra').classList.toggle('oculto', !puedeOtra); $('final').classList.remove('oculto');
  const viejo = $('final').querySelector('.premios'); if (viejo) viejo.remove();
  cobrando = false; conCalma($('otra'));
}
// ---------- Al terminar, sobre la pantalla del juego ----------
// La siguiente partida se pide aquí mismo: el botón dice cuánto cuesta y cuánta plata tienes, cobra una vez y empieza sin pasar por la portada.
let sobre = null; let datosSobre = null; let cobrando = false;
const CALMA = 700; // quien venía tocando rápido no paga sin querer
function conCalma(b) { b.disabled = true; setTimeout(() => { b.disabled = false; }, CALMA); }
function cerrarSobre() { if (sobre) { sobre.remove(); sobre = null; } }
// plata: tu saldo · boton: texto del botón de jugar · oro: la dorada, si aún la tienes · cuadro: algo más para enseñar (a quién seguir) · repetir: ofrece «Ver otra vez»
function abrirSobre(datos) {
  datosSobre = datos; cerrarSobre(); const { titulo, texto, plata: tengo, boton = 'Otra partida', oro = null, cuadro = null, repetir = false } = datos;
  const crea = (tag, clase, t = '') => { const n = document.createElement(tag); n.className = clase; n.textContent = t; return n; };
  $('final').querySelector('.sobre-saldo')?.remove();
  if (acostado?.activo()) { // acostado, el final ya va encima del juego con sus botones: aquí solo se suma tu saldo
    const s = crea('p', 'sobre-saldo', tengo >= 1 ? 'Tienes ' : 'Ya no tienes plata. Mañana recibes 50 más.'); if (tengo >= 1) s.append(cifraDePlata(tengo)); $('otra').parentElement.before(s);
    if (cuadro) $('final').append(cuadro); return;
  }
  sobre = crea('div', 'inicio sobre'); sobre.id = 'sobre'; sobre.append(crea('p', 'etiqueta', titulo), crea('p', 'sobre-texto', texto)); if (cuadro) sobre.append(cuadro);
  if (tengo >= 1) {
    const b = crea('button', 'boton'); b.type = 'button'; b.id = 'sobre-otra'; conPrecio(b, boton); conCalma(b); b.addEventListener('click', otraPartida);
    const s = crea('p', 'sobre-saldo', 'Tienes '); s.append(cifraDePlata(tengo)); sobre.append(b, s);
  } else {
    sobre.append(crea('p', 'sobre-saldo', 'Ya no tienes plata. Mañana recibes 50 más.'));
    if (!ninos) { const a = crea('a', 'boton secundario', 'Juegos gratis en línea'); a.href = '/#salon-equipo'; sobre.append(a); }
  }
  if (oro) sobre.append(enlaceMoneda(oro));
  if (repetir) { const v = crea('button', 'boton secundario', 'Ver otra vez'); v.type = 'button'; v.addEventListener('click', () => ultima && verRepeticion(ultima)); sobre.append(v); }
  const salir = crea('a', 'sobre-salir', 'Salir al Salón'); salir.href = salon; sobre.append(salir);
  lienzo.parentElement.append(sobre);
}
function otraPartida() {
  if (enVideo) { cerrarVideo(); return; }
  if (cobrando || jugando) return; // dos toques seguidos cobran una sola vez
  cobrando = true; encenderSonido(); acostado?.llenar(); datosSobre = null; cerrarSobre(); $('final').classList.add('oculto'); $('aviso').textContent = 'Un momento…';
  partidaLibre(true).catch(() => { cobrando = false; $('aviso').textContent = 'No se pudo empezar. Inténtalo otra vez.'; $('final').classList.remove('oculto'); });
}
const puntosDe = (n) => `${Number(n).toLocaleString('es-MX')} ${n === 1 ? 'punto' : 'puntos'}`;
const premios = (r) => { try { mostrarPremios($('final'), r); nivelDeResultado(r); } catch (_) {} };
function guardarPartida(semilla, entradas, e, reto) {
  ultima = { s: semilla, e: entradas, puntos: e.puntos, v: VERSION };
  repeticiones.agregar({ j: id, v: VERSION, s: semilla, e: entradas, puntos: e.puntos, pasos: e.paso, reto, fecha: fechaLocal() });
  const n = estadisticas.sumar(id, e.puntos);
  $('clip').classList.remove('oculto'); $('bajar').classList.add('oculto'); armarClips(ultima, e);
  return n;
}
// Texto del final: cómo terminó la partida.
function resumen(e) {
  if (pantalla.resumen) return `${pantalla.resumen(e)} · `;
  if (id === 'carrera') return `${e.meta ? '¡Llegaste a la meta final! ' : ''}Nivel ${e.nivel} · ${e.fichas} fichas · `;
  if (id === 'meteoros') return `Oleada ${e.oleada} · `;
  if (id === 'ritmo') return `${e.seccion !== undefined && e.energia !== undefined ? `Sección ${e.seccion + 1} · ` : ''}Mejor racha ${e.mejorCombo} · `;
  return '';
}
// Un botón con precio: el texto, el ícono de la plata y el número (sin la palabra «de plata»).
function conPrecio(nodo, texto, n = 1, oro = false) { nodo.textContent = `${texto} · `; nodo.append(cifraDePlata(n, oro)); }
function cifraDePlata(n, oro = false) {
  const c = document.createElement('span'); c.className = 'cifra-moneda';
  const i = document.createElement('span'); i.className = oro ? 'ico-moneda dorada-mini' : 'ico-moneda'; i.setAttribute('aria-hidden', 'true');
  const b = document.createElement('b'); b.textContent = String(n);
  const l = document.createElement('span'); l.className = 'solo-lector'; l.textContent = oro ? ' dorada' : ' de plata';
  c.append(i, b, l); return c;
}
const saldo = (n = bolsa().saldo) => { $('modo').replaceChildren(cifraDePlata(n)); actualizarBarra({ monedas: n }); };

// ---------- Servidor: semilla firmada y Gran Tabla ----------
async function pedirPartida(m) {
  const r = await fetch('/api/partida/iniciar', { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify({ juego: id, modo: m, ninos, version: VERSION }) });
  const j = await r.json(); if (!r.ok) throw Object.assign(new Error(j.error || 'Sin respuesta del servidor.'), j);
  return j;
}
async function enviarPartida(token, entradas, puntos, sinMonedas = false) {
  const r = await fetch('/api/partida/enviar', { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify({ token, entradas, puntos, sinMonedas }) });
  return r.json();
}
const semillaLocal = () => ({ semilla: 1 + Math.floor(Math.random() * 2147483646), token: null });
let proxima = null;
const prepararSiguiente = () => { proxima = pedirPartida('libre').catch(() => semillaLocal()); };

// ---------- Flujos ----------
// Vestíbulo (opcional): si dibujo.js exporta vestibulo(ctx), el juego trae sus propias pantallas antes de pagar la moneda (portada, menú, garaje, opciones)
// y después de la partida (premio). Devuelve { abrir(), pagando(), sinPlata(), terminar(datos), dibujar(g, ms), sonar(audio), puntero(tipo, x, y, dedo), tecla(k) }.
//   abrir() → promesa con la preparación: las acciones con que empieza la partida · terminar(datos) → promesa que se cumple cuando el jugador ya vio su premio.
//   volver() → regresa a su menú · ctx.salida = { nombre, ir() } lleva al Salón o al lugar del que vino · ctx.verVideo() enseña debajo la repetición y el video de la última partida; se cierra con «Volver al menú».
let plata = 0; let enVideo = false;
const mostrarVestibulo = () => { enVestibulo = true; animar((ahora) => { vestibulo.dibujar(g, ahora); if (listoAudio()) try { vestibulo.sonar(audio); } catch (_) { /* sin sonido */ } return true; }).catch(() => {}); };
async function pedirDelJuego(accionJuego, datos = {}) { // para lo que el juego guarda en la cuenta; null = sin cuenta o sin señal; { sinServidor } = el servidor no guarda cuentas (vista previa sin base)
  if (!cuenta.actual()) return null;
  try { const r = await fetch('/api/progreso', { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify({ accion: accionJuego, ...datos }) }); const j = await r.json(); return !j || j.sinCuenta ? null : j.activo === false && !j.error ? { sinServidor: true } : j.activo ? j : null; } catch (_) { return null; }
}
async function partidaConVestibulo() {
  cobrando = false;
  if (!vestibulo) vestibulo = pantalla.vestibulo({ ninos, salida, telefono: guardado, plata: () => plata, cuenta: () => { const s = cuenta.actual(); return s && s.perfil ? { id: s.perfil.id, nombre: s.perfil.nombre_visible || s.perfil.nombre || '' } : null; }, pedir: pedirDelJuego, verVideo });
  for (const x of ['final', 'clip', 'inicio']) $(x).classList.add('oculto');
  $('aviso').textContent = ''; plata = bolsa().saldo;
  const monedas = monedasDeCuenta().then((srv) => { plata = srv ? srv.saldo : bolsa().saldo; saldo(plata); if (!srv && !proxima) prepararSiguiente(); return srv; });
  const lista = vestibulo.abrir(); mostrarVestibulo(); if (espia) espia('menu', null); let p = null, preparacion = null;
  for (let espera = lista; !p; espera = vestibulo.sinPlata()) {
    preparacion = await espera; vestibulo.pagando(); const srv = await monedas;
    if (srv) { try { p = await pedirPartida('libre'); } catch (err) { if (err.sinMonedas) { plata = 0; saldo(0); continue; } p = null; } }
    if (p && typeof p.saldo === 'number') plata = p.saldo;
    else { if (!bolsa().gastar(1)) { plata = 0; saldo(0); p = null; continue; } if (!p) { p = (proxima && await proxima) || semillaLocal(); proxima = null; } plata = bolsa().saldo; }
  }
  saldo(plata); enVestibulo = false;
  const { e, entradas, dejada: salio } = await jugar(p.semilla, preparacion);
  if (salio) { partidaLibre(); return; }
  const n = guardarPartida(p.semilla, entradas, e, false), conCuenta = Boolean(p.token && cuenta.actual()), sinMonedas = plata === 0; if (!conCuenta) prepararSiguiente();
  const envio = conCuenta ? enviarPartida(p.token, entradas, e.puntos, sinMonedas).then((v) => (v && v.valido ? v : null)).catch(() => null) : Promise.resolve(null);
  const visto = vestibulo.terminar({ e, semilla: p.semilla, conCuenta, envio }); mostrarVestibulo();
  mostrarFinal('FIN DE LA PARTIDA', `${resumen(e)}${e.puntos} puntos.${n.mejor === e.puntos && n.partidas > 1 ? ' ¡Tu mejor puntaje!' : ''}`, true); $('otra').textContent = 'Volver al menú';
  for (const x of ['final', 'clip']) $(x).classList.add('oculto'); // quedan listos para cuando el jugador los pida desde el menú
  await visto; enVestibulo = false;
  const premiar = (r) => { premios(r); try { avisarProgreso(r); } catch (_) {} };
  if (conCuenta) envio.then((v) => { if (v) premiar(v.progreso); }); else premiar(partidaLocal(id, e, 'libre', sinMonedas, entradas));
  const k = visita.sumar();
  if (k % PAUSA_AMABLE_CADA === 0) await pausaAmable(k); else if (!ninos) { const { pausaComercial } = await import('./anuncios.js'); await pausaComercial(k); }
  partidaLibre(); // al terminar se queda dentro del juego, en su menú
}
function verVideo() { if (!ultima) return; enVideo = true; enVestibulo = false; vestibulo.callar?.(); for (const x of ['final', 'clip']) $(x).classList.remove('oculto'); }
async function cerrarVideo() { for (const x of ['final', 'clip']) $(x).classList.add('oculto'); $('aviso').textContent = ''; corrida += 1; await usar(VERSION); enVideo = false; vestibulo.volver(); mostrarVestibulo(); }

// directa: ya estabas aquí y tocaste «Otra partida»; cobra y empieza, sin portada.
async function partidaLibre(directa = false) {
  await usar(VERSION);
  if (pantalla.vestibulo) { await partidaConVestibulo(); return; }
  const SIN = ['SIN PLATA', 'Mañana recibes 50 más. Mientras, los juegos en línea son gratis.'];
  // Con cuenta, las monedas viven en la cuenta: se cobran en el servidor al empezar (sin pedir la partida antes).
  const srv = await monedasDeCuenta();
  saldo(srv ? srv.saldo : bolsa().saldo);
  const oro = conDorada(srv);
  const sinPlata = () => { mostrarFinal(...SIN, false); if (directa) { $('aviso').textContent = ''; abrirSobre({ titulo: SIN[0], texto: '', plata: 0, oro }); } };
  if ((srv ? srv.saldo : bolsa().saldo) < 1) { if (oro && !directa) await esperarToque(SIN[0], 'Mañana recibes 50 más.', null, oro); sinPlata(); return; }
  if (!srv && !proxima) prepararSiguiente();
  if (!directa) await esperarToque(info.nombre.toUpperCase(), info.ayuda, ['Jugar', 1], oro);
  let p; let quedan;
  if (srv) {
    try { p = await pedirPartida('libre'); } catch (err) { if (err.sinMonedas) { saldo(0); sinPlata(); return; } p = null; }
    if (p && typeof p.saldo === 'number') quedan = p.saldo;
    else { if (!bolsa().gastar(1)) { sinPlata(); return; } p = p || semillaLocal(); quedan = bolsa().saldo; }
  } else {
    if (!bolsa().gastar(1)) { sinPlata(); return; }
    p = await proxima; proxima = null; quedan = bolsa().saldo;
  }
  saldo(quedan); $('aviso').textContent = '';
  const { e, entradas } = await jugar(p.semilla);
  const n = guardarPartida(p.semilla, entradas, e, false);
  mostrarFinal('FIN DE LA PARTIDA', `${resumen(e)}${e.puntos} puntos.${n.mejor === e.puntos && n.partidas > 1 ? ' ¡Tu mejor puntaje!' : ''}`, true);
  abrirSobre({ titulo: 'FIN DE LA PARTIDA', texto: puntosDe(e.puntos), plata: quedan, oro });
  if (!srv) prepararSiguiente();
  const sinMonedas = quedan === 0;
  if (p.token && cuenta.actual()) {
    enviarPartida(p.token, entradas, e.puntos, sinMonedas).then((v) => {
      if (!v || !v.valido) return;
      $('aviso').textContent = v.mejora ? `¡Tu mejor marca de la semana: ${v.puntos}!` : v.guardado === false && v.anterior != null ? `Tu mejor de la semana: ${v.anterior}.` : '';
      premios(v.progreso);
    }).catch(() => {});
  } else {
    premios(partidaLocal(id, e, 'libre', sinMonedas, entradas));
    if (!cuenta.actual()) $('aviso').textContent = 'Crea tu cuenta para entrar a la Gran Tabla.';
  }
  const k = visita.sumar();
  if (k % PAUSA_AMABLE_CADA === 0) await pausaAmable(k);
  else if (!ninos) { const { pausaComercial } = await import('./anuncios.js'); await pausaComercial(k); }
}

async function partidaReto() {
  await usar(VERSION);
  $('modo').textContent = 'Moneda dorada';
  if (ninos || !info.rankeable) { location.href = salon; return; }
  const srv = await monedasDeCuenta();
  if (srv ? !srv.dorada : !dorada.disponible()) { mostrarFinal('MONEDA DORADA USADA', 'Mañana tienes otra.', true); return; }
  await esperarToque(`MONEDA DORADA · ${info.nombre.toUpperCase()}`, `Tienes una sola partida y cuenta para la Gran Tabla. ${info.ayuda}`, ['Competir', 1, true], { texto: 'Jugar', href: './index.html' });
  $('aviso').textContent = 'Preparando tu partida…';
  let reto;
  try { reto = await pedirPartida('reto'); } catch (err) { mostrarFinal('NO DISPONIBLE', String(err.message || err), true); $('aviso').textContent = ''; return; }
  dorada.usar(); actualizarBarra({ doradas: 0 });
  $('aviso').textContent = 'Partida con moneda dorada';
  const { e, entradas } = await jugar(reto.semilla);
  guardarPartida(reto.semilla, entradas, e, true);
  $('aviso').textContent = 'Guardando tu partida…';
  try {
    const v = await enviarPartida(reto.token, entradas, e.puntos);
    const extra = v.guardado ? 'Ya estás en la Gran Tabla.' : ({ invitado: 'Crea tu cuenta para entrar a la Gran Tabla.', ya_jugaste: 'Ya habías usado tu moneda dorada de hoy.', sin_base: 'La Gran Tabla no está disponible ahora.' }[v.aviso] || 'No se pudo guardar en la Gran Tabla.');
    mostrarFinal(v.valido ? '¡PARTIDA REGISTRADA!' : 'PARTIDA NO REGISTRADA', v.valido ? `${v.puntos} puntos. ${extra}` : (v.motivo || 'No se pudo registrar.'), true);
    if (v.progreso) premios(v.progreso); else if (v.valido && v.aviso === 'invitado') premios(partidaLocal(id, e, 'reto', false, entradas));
  } catch (_) { mostrarFinal('SIN CONEXIÓN', `Hiciste ${e.puntos} puntos, pero no se pudieron guardar.`, true); }
  $('aviso').textContent = '';
  abrirSobre({ titulo: $('final-titulo').textContent, texto: puntosDe(e.puntos), plata: await miPlata() });
}

const miPlata = async () => { const srv = await monedasDeCuenta().catch(() => null); return srv ? srv.saldo : bolsa().saldo; };

async function verGuardada() {
  $('modo').textContent = 'Repetición'; $('mandos').classList.add('oculto');
  let r = leerRepeticionDelEnlace(); let quien = ''; let dueno = null;
  const de = params.get('de'); const num = params.get('id');
  if (!r && de && num) {
    try {
      const x = await (await fetch(`/api/repeticion?de=${encodeURIComponent(de)}&id=${encodeURIComponent(num)}`)).json();
      if (x.juego && juegoPorId(x.juego) && juegoPorId(x.juego).id !== id) { location.replace(`/juegos/${juegoPorId(x.juego).id}/?modo=ver&de=${encodeURIComponent(de)}&id=${encodeURIComponent(num)}`); return; }
      if (x.semilla) { r = { s: x.semilla, e: x.entradas, p: x.puntos, v: x.version || 1 }; quien = x.nombre_visible || ''; dueno = x.u || null; }
    } catch (_) {}
  }
  if (!r) { mostrarFinal('REPETICIÓN', 'No encontré esta partida.', true); conPrecio($('otra'), 'Jugar'); return; }
  await usar(r.v);
  const puntos = r.p != null ? r.p : simular(sim, r.s, r.e).puntos;
  ultima = { s: r.s, e: r.e, puntos, v: r.v || 1 };
  $('clip').classList.remove('oculto'); if (pantalla.clips) armarClips(ultima, simular(sim, r.s, r.e));
  actividad('ver-repeticion').catch(() => {});
  if (de && num) fetch('/api/vista', { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify({ de, id: Number(num), visitante: visitante() }) }).catch(() => {});
  const seguir = import('./seguir-fin.js').then((m) => m.cuadroSeguir(dueno)).catch(() => null); // a quién acabas de ver, con «Seguir»
  await verRepeticion(ultima);
  mostrarFinal('REPETICIÓN', `${quien ? `${quien} hizo` : 'Esta partida hizo'} ${puntos} puntos. ¿La superas?`, true);
  conPrecio($('otra'), 'Jugar');
  if (!pantalla.vestibulo) abrirSobre({ titulo: 'REPETICIÓN', texto: `${puntosDe(puntos)}. ¿La superas?`, plata: await miPlata(), boton: 'Jugar', repetir: true, cuadro: await seguir });
}

$('otra').addEventListener('click', otraPartida);
$('ver').addEventListener('click', () => ultima && verRepeticion(ultima));
$('grabar').addEventListener('click', () => { if (ultima) { grabarClip(ultima); actividad('clip').catch(() => {}); } });
$('compartir').addEventListener('click', async () => {
  if (!ultima) return;
  const url = enlaceRepeticion(id, ultima.s, ultima.e, ultima.v);
  actividad('compartir').catch(() => {});
  try { await navigator.clipboard.writeText(url); $('aviso').textContent = 'Enlace copiado.'; }
  catch (_) { $('aviso').textContent = url; }
});

// Quien ve una repetición: un código al azar guardado en este teléfono (para contar una vista por persona).
function visitante() { let v = guardado.leer('genesis.visitante', ''); if (!v) { v = `v${Math.floor(Math.random() * 1e12).toString(36)}`; guardado.escribir('genesis.visitante', v); } return v; }
visitaDelDia().catch(() => {}).finally(() => refrescarBarra());
import('./nube.js').then((n) => n.sincronizarCuenta()).catch(() => {}); // repeticiones, nombre y ajustes siguen a la cuenta
pintar(sim.crear(1));
$('mandos').classList.add('oculto');
export const listo = modo === 'reto' ? partidaReto() : modo === 'ver' ? verGuardada() : partidaLibre();
