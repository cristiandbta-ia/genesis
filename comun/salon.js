// Génesis · el salón: pestañas Salón, Gran Tabla, Repeticiones y Perfil (con su menú de servicios).
import { bolsa, dorada, repeticiones, enlaceRepeticion, cuenta, estadisticas, monedasDeCuenta, guardado } from './genesis.js';
import { refrescarBarra } from './barra.js';
import { pintarBuzon } from './buzon.js';
import { abrirMercado, pintarMisLibros, pintarCreadores, prepararLector, esDelEquipo, pintarEquipo } from './mercado.js';
import { prepararCanje, pintarSemana } from './canje.js';
import { portadaJuego, miniaturaDe } from './arte.js';
import { pintarPaseComprado } from './pase.js';
import { pintarMiGamer } from './perfil-gamer.js';
import { pintarGrupos } from './grupos.js';
import { pintarCatalogo } from './catalogo.js';
import { pintarGuiaRoles } from './roles-guia.js';
import { banner } from './anuncios.js';
import { abrirIncubadora, pintarApoyos, irAProyecto } from './incubadora.js';
import { avisarProgreso } from './avisos.js';
import { sincronizarCuenta } from './nube.js';
import { COLECCIONABLES, GRUPOS, nivelDe, ROLES, PERSONAJES, etiquetaDe, VISTAS, nombreDeMes, sumarMes, mesConPremio } from './progreso.js';
import { leer as leerProgreso, cerrarAvisoHype, actividad, visitaDelDia, unirAlEntrar, medalla, COLOR_DIFICULTAD } from './progreso-cliente.js';
import { JUEGOS, RANKEABLES, juegoPorId } from '../juegos/catalogo.js';
import { MULTI } from '../multi/catalogo.js';
import { prepararPortada } from './portada.js';
import { iconoPerfil } from './iconos-perfil.js';
import { botonLike, ponerTotales, leerMios } from './me-gusta.js';
import { cifras, nodoCifras, notaCifras, juntarConCuenta, contarDeAntes } from './jugadores.js';
import { pintarWishlist } from './wishlist.js';
import { pintarComunidad, yaSalieron } from './comunidad.js';
import { tomarVuelta } from './volver.js';
import { ofrecerCorreos, pintarCorreos } from './comunicaciones.js';

const $ = (x) => document.getElementById(x);
const el = (tag, props = {}, ...hijos) => { const n = document.createElement(tag); Object.assign(n, props); for (const h of hijos) n.append(h); return n; };
const nombreDe = (id) => (juegoPorId(id) || MULTI.find((m) => m.id === id) || { nombre: id }).nombre;

// ---------- Pestañas ----------
const PESTANAS = ['genesis', 'buzon', 'reportar', 'incubadora', 'salon', 'tabla', 'repeticiones', 'mercado', 'perfil'];
const alAbrir = { buzon: () => pintarBuzon($('buzon-cuerpo')), tabla: () => { abrirTabla(); actividad('abrir-tabla').catch(() => {}); }, repeticiones: () => { pintarRepeticiones(); pintarDoradas(); pintarVistas(); }, mercado: () => { const m = /^#mercado-(\w+)(?:-(\d+))?$/.exec(location.hash); abrirMercado(chips, ...(!m ? [] : m[2] ? ['bazar', Number(m[2])] : [m[1]])); }, perfil: () => abrirServicio(), incubadora: () => abrirIncubadora(chips) };
// #perfil-libros abre el Perfil en ese servicio (los enlaces del mapa de la G).
function mostrar() {
  const h = location.hash.slice(1); const sub = h.startsWith('perfil-') ? h.slice(7) : null;
  if (sub) servicio = sub === 'equipo' || SERVICIOS.some(([x]) => x === sub) ? sub : 'cuenta';
  const proy = /^incubadora-(\d+)$/.exec(h); if (proy) irAProyecto(proy[1]);
  const merc = /^mercado-(biblioteca|tienda|bazar|juegos|pieza-\d+)$/.exec(h);
  const parte = /^salon-(arcade|equipo|duelos|propios|pronto|comunidad)$/.test(h) ? $(h) : null; // la G lleva directo a esa parte del Salón
  const p = sub ? 'perfil' : proy ? 'incubadora' : merc ? 'mercado' : PESTANAS.includes(h) ? h : 'salon';
  for (const x of PESTANAS) $(x).classList.toggle('oculto', x !== p);
  document.documentElement.classList.toggle('en-portada', p === 'genesis'); // la portada usa más ancho en escritorio
  document.querySelectorAll('nav.menu a').forEach((a) => { const activo = a.dataset.pestana === p; a.classList.toggle('activo', activo); if (activo) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  window.scrollTo(0, 0);
  if (parte && parte.scrollIntoView) parte.scrollIntoView();
  if (alAbrir[p]) alAbrir[p]();
}
window.addEventListener('hashchange', mostrar);

// ---------- Salón ----------
function maquina(j, enLinea = false) {
  const a = el('a', { className: 'maquina', href: enLinea ? `/multi/${j.id}/` : `/juegos/${j.id}/` }); a.dataset.juego = j.id;
  const jugadores = j.tipo === 'duelo' ? '2 jugadores' : j.tipo === 'solo' ? '1 jugador' : `1 a ${j.max} jugadores`;
  a.append(el('span', { className: 'marco' }, portadaJuego(j)),
    el('span', { className: 'maquina-texto' }, el('span', { className: 'nombre', textContent: j.nombre }), el('span', { className: 'lema', textContent: [j.genero, j.lema].filter(Boolean).join(' · ') }), enLinea ? el('span', { className: 'costo', textContent: jugadores }) : el('span', { className: 'renglon' }, precio(j.costo || 1))));
  return enLinea ? el('div', { className: 'con-like' }, a, botonLike(j.id, j.nombre)) : a; // los arcade no llevan Hype
}
// Costo de una máquina: la moneda plateada y cuántas cuesta.
function precio(n) {
  const c = el('span', { className: 'costo precio' }, el('span', { className: 'ico-moneda' }), el('b', { textContent: String(n) }));
  c.setAttribute('aria-label', `${n} ${n === 1 ? 'moneda' : 'monedas'}`); c.querySelector('.ico-moneda').setAttribute('aria-hidden', 'true');
  return c;
}
// Cuántas personas jugaron cada juego en 12 meses, cuántas lo juegan ahora y cuántas le dieron Hype. Solo totales; si no se pueden leer, la tarjeta sale igual.
async function pintarCifras(deNuevo = false) {
  const d = await cifras(deNuevo); if (!d) return; ponerTotales(d.juegos);
  for (const t of document.querySelectorAll('#salon [data-juego]')) {
    const viejo = t.querySelector('.cifras-juego'); if (viejo) viejo.remove();
    const n = nodoCifras(d.juegos[t.dataset.juego]); if (n) (t.querySelector('.renglon') || t.querySelector('.maquina-texto,.proximo-texto .lema')).append(n);
  }
  notaCifras($('salon-cifras'));
}
// Con el Salón a la vista, las cifras se ponen al día cada minuto y al volver a la página.
const alDia = () => { if (!document.hidden && !$('salon').classList.contains('oculto')) pintarCifras(true); };
{ const x = setInterval(alDia, 60e3); if (x.unref) x.unref(); document.addEventListener('visibilitychange', alDia); }
async function pintarSalon() {
  const srv = await monedasDeCuenta();
  const doradaLibre = srv ? srv.dorada : dorada.disponible();
  const elegir = $('reto-maquinas'); elegir.textContent = '';
  $('reto-jugar').classList.toggle('oculto', !doradaLibre);
  if (!doradaLibre) {
    $('reto-texto').textContent = 'Ya la usaste. Mañana recibes otra.';
  } else {
    // Se elige la máquina y el botón lleva a ella; la moneda se usa hasta confirmar allá. Empieza en la primera del catálogo y recuerda la que tú elijas.
    $('reto-texto').textContent = 'Elige una máquina. Tienes una partida para subir en la Gran Tabla.';
    const elegida = (j) => {
      const b = $('reto-jugar'); b.textContent = ''; b.append(el('span', { className: 'dorada', ariaHidden: 'true' }), `Competir en ${j.nombre}`);
      b.href = `/juegos/${j.id}/?modo=reto`;
    };
    const primera = RANKEABLES.find((j) => j.id === guardado.leer('genesis.dorada-elegida', '')) || RANKEABLES[0];
    for (const j of RANKEABLES) {
      const r = el('input', { type: 'radio', name: 'dorada-maquina', value: j.id, checked: j === primera });
      r.addEventListener('change', () => { elegida(j); guardado.escribir('genesis.dorada-elegida', j.id); });
      elegir.append(el('label', { className: 'mini' }, r, el('span', { className: 'mini-marco' }, portadaJuego(j)), el('span', { textContent: j.nombre })));
    }
    elegida(primera);
  }
  const m = $('maquinas'); m.textContent = '';
  for (const j of JUEGOS) m.append(maquina(j));
  if ($('proximos')) $('proximos').textContent = ''; $('equipo').textContent = ''; $('duelos').textContent = ''; if ($('propios')) $('propios').textContent = '';
  for (const j of MULTI.filter((x) => !x.prueba && !x.pronto)) { const caja = $(j.tipo === 'duelo' ? 'duelos' : j.tipo === 'solo' ? 'propios' : 'equipo'); if (caja) caja.append(maquina(j, true)); }
  pintarUltimos();
  pintarProximos();
  pintarComunidad($('salon-comunidad')).then(() => {
    pintarCifras();
    // El juego regresa a #salon-pronto; si ya se lanzó, su tarjeta está en la comunidad.
    const c = $('salon-comunidad'); if (location.hash === '#salon-pronto' && !$('proximos').children.length && !c.classList.contains('oculto') && c.scrollIntoView) c.scrollIntoView();
  });
  pintarPaseComprado('salon-pase');
  pintarCifras();
}
// Muy pronto: juegos con demo abierta. El Hype es gratis; cuando el juego sale completo, el aviso espera arriba del Salón hasta que lo cierras.
async function pintarProximos() {
  const caja = $('proximos'); const avisos = $('hype-avisos'); if (!caja || !avisos) return;
  const salidos = await yaSalieron(); caja.textContent = ''; // los que ya se lanzaron por la Incubadora están en «Juegos de la comunidad»
  const tarjetas = MULTI.filter((m) => m.pronto && !m.prueba && !salidos.includes(m.id)).map((j) => {
    const nota = el('p', { className: 'sub' }); nota.setAttribute('role', 'status');
    const pinta = (dado) => { nota.textContent = dado ? 'Listo. Te avisamos aquí, en el Salón, cuando salga completo.' : 'Dale Hype: es gratis, entra a tu wishlist y te avisamos cuando salga completo.'; };
    pinta(false);
    const hype = botonLike(j.id, j.nombre, { clase: 'boton secundario like-boton', alPintar: (dado) => (dado ? 'Hype dado' : 'Dar Hype'), alCambiar: (dado, listo) => { if (listo) pinta(dado); else nota.textContent = 'No se pudo guardar. Inténtalo otra vez.'; } });
    const enlace = `/multi/${j.id}/`; const marco = el('a', { className: 'marco', href: enlace }, portadaJuego(j), el('span', { className: 'proximo-demo', textContent: 'DEMO' })); marco.setAttribute('aria-label', `Jugar la demo de ${j.nombre}`);
    const art = el('article', { className: 'proximo' }, marco, el('div', { className: 'proximo-texto' }, el('h2', { className: 'nombre', textContent: j.nombre }), el('p', { className: 'lema', textContent: [j.genero, j.lema].filter(Boolean).join(' · ') }), el('div', { className: 'proximo-botones' }, el('a', { className: 'boton', href: enlace, textContent: 'Jugar demo' }), hype), nota)); art.dataset.juego = j.id; caja.append(art);
    return { j, pinta };
  });
  pintarCifras();
  const { salon: dados, todos } = await leerMios();
  for (const t of tarjetas) { t.pinta(todos.includes(t.j.id)); }
  avisos.textContent = '';
  for (const j of MULTI.filter((m) => (!m.pronto || salidos.includes(m.id)) && !m.prueba && dados.includes(m.id))) {
    const cerrar = el('button', { className: 'boton secundario', type: 'button', textContent: 'Cerrar' });
    const a = el('section', { className: 'tarjeta hype-aviso' }, el('p', { className: 'etiqueta', textContent: 'LE DISTE HYPE' }), el('p', { textContent: `${j.nombre} ya salió completo.` }), el('div', { className: 'proximo-botones' }, el('a', { className: 'boton', href: `/multi/${j.id}/`, textContent: 'Jugar' }), cerrar));
    cerrar.addEventListener('click', async () => { cerrar.disabled = true; if (await cerrarAvisoHype(j.id)) a.remove(); else cerrar.disabled = false; });
    avisos.append(a);
  }
}
// Últimos juegos jugados: arriba del Salón para volver a ellos rápido (de tu cuenta o de este teléfono).
async function pintarUltimos() {
  const caja = $('ultimos-caja'); if (!caja) return;
  let p = null; try { p = await leerProgreso(); } catch (_) { p = null; }
  const ids = ((p && p.ultimos) || []).filter((id) => juegoPorId(id) || MULTI.some((m) => m.id === id));
  const u = $('ultimos'); u.textContent = '';
  for (const id of ids) { const j = juegoPorId(id); u.append(j ? maquina(j) : maquina(MULTI.find((m) => m.id === id), true)); }
  caja.classList.toggle('oculto', !ids.length);
  if (ids.length) pintarCifras();
}

// ---------- Gran Tabla ----------
let tablaElegida = RANKEABLES[0].id;
const cache = new Map();
async function leerTabla(consulta) {
  if (!cache.has(consulta)) cache.set(consulta, fetch(`/api/tabla?${consulta}`).then((r) => r.json()).catch(() => null));
  return cache.get(consulta);
}
// Un selector compacto (temporada, periodo) en lugar de otra fila de botones.
function selector(contenedor, etiqueta, opciones, activo, alElegir) {
  contenedor.textContent = '';
  const sel = el('select', { className: 'selector', 'aria-label': etiqueta }, ...opciones.map(([v, t]) => el('option', { value: v, textContent: t })));
  sel.value = activo; sel.addEventListener('change', () => alElegir(sel.value));
  contenedor.append(el('label', { className: 'selector-caja' }, el('span', { textContent: etiqueta }), sel));
}
function chips(contenedor, opciones, activo, alElegir) {
  contenedor.textContent = '';
  for (const [valor, texto] of opciones) {
    const b = el('button', { type: 'button', className: `chip${valor === activo ? ' activo' : ''}`, textContent: texto });
    b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(valor === activo));
    b.addEventListener('click', () => alElegir(valor));
    contenedor.append(b);
  }
}
// Las secciones de la Gran Tabla. Solo Competitivo y Personal traen repetición.
const MODOS_TABLA = [
  ['competitivo', 'Competitivo', 'COMPETITIVO', 'Top 100 de la temporada.'],
  ['libre', 'Libre', 'MODO LIBRE', 'Top 50 de siempre.'],
  ['mes', 'Mensual', 'ESTE MES', ''],
  ['personal', 'Personal', 'TU MEJOR PUNTAJE', 'Tu mejor partida en cada juego.'],
];
let modoTabla = 'competitivo';
// Mensual también deja ver la semana. [opción, texto, tipo y cuál que pide a /api/tabla, si nadie jugó]
const PERIODOS = [
  ['mes', 'Este mes', 'tipo=mes&cual=actual', 'Nadie ha jugado aquí este mes. ¡Estrénala!'],
  ['mes-pasado', 'Mes pasado', 'tipo=mes&cual=pasado', 'Nadie jugó aquí el mes pasado.'],
  ['semana', 'Esta semana', 'tipo=semana&cual=actual', 'Nadie ha jugado aquí esta semana. ¡Estrénala!'],
  ['semana-pasada', 'Semana pasada', 'tipo=semana&cual=pasada', 'Nadie jugó aquí la semana pasada.'],
];
let cualPeriodo = 'mes';
const periodo = () => PERIODOS.find((p) => p[0] === cualPeriodo);
// Lo que se lee bajo el título: qué lista es y si da premio.
function textoDePeriodo(t) {
  const premios = t.premios ? ' Premios para los 30 primeros.' : '';
  if (t.tipo === 'semana') return t.cual === 'pasada' ? 'Así cerró la semana pasada.' : `Top 50 de la semana.${premios}`;
  const mes = nombreDeMes(t.mes); const sigue = sumarMes(t.mes, 1);
  if (t.cual === 'pasado') return `Así cerró ${mes}.`;
  return `Top 50 de ${mes}.${premios ? `${premios} Se entregan en ${nombreDeMes(sigue)}.` : mesConPremio(sigue) ? ` Los premios empiezan el 1 de ${nombreDeMes(sigue)}.` : ''}`;
}
let temporadaElegida = '';
// Resumen: podio y hasta el 10. Lista completa: los 50 mejores (en Competitivo, luego hasta el 100).
const EN_RESUMEN = 10; const EN_COMPLETA = 50;
let listaCompleta = false;
// Una tabla se ve como podio (los 3 primeros) y una lista; tu lugar queda fijo abajo.
const inicial = (n) => (String(n || 'J').trim()[0] || 'J').toUpperCase();
function tono(n) { let h = 0; for (const ch of String(n || '')) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; }
function avatar(nombre, juego) {
  const a = el('span', { className: 'avatar', textContent: juego ? '' : inicial(nombre) });
  if (juego) { const j = juegoPorId(juego); a.classList.add('avatar-maquina'); if (j) a.style.backgroundImage = `url(${miniaturaDe(j)})`; }
  else a.style.background = `hsl(${tono(nombre)} 70% 45%)`;
  a.setAttribute('aria-hidden', 'true'); return a;
}
// El premio de un lugar, en cifras con su moneda (plata, XP y doradas). «clase»: cómo se acomoda.
function premioCifras(p, clase) {
  if (!p) return null;
  const cifra = (n, icono, nombre) => el('span', { className: 'premio-cifra' }, ...(icono ? [el('span', { className: icono })] : []), n.toLocaleString('es-MX'), icono ? el('span', { className: 'solo-lector', textContent: ` ${nombre}` }) : ` ${nombre}`);
  const lista = [p.monedas && cifra(p.monedas, 'ico-moneda', 'de plata'), p.xp && cifra(p.xp, '', 'XP'), p.doradas && cifra(p.doradas, 'dorada', p.doradas === 1 ? 'dorada' : 'doradas')].filter(Boolean);
  return lista.length ? el('span', { className: clase }, el('span', { className: 'solo-lector', textContent: 'Premio: ' }), ...lista) : null;
}
const OJO = '<svg viewBox="0 0 16 12" aria-hidden="true"><path d="M1 6c1.6-3 4-4.6 7-4.6S13.4 3 15 6c-1.6 3-4 4.6-7 4.6S2.6 9 1 6Z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="8" cy="6" r="2.1" fill="currentColor"/></svg>';
// Cuántos jugadores vieron esta repetición. Solo las partidas doradas traen el número.
function vistasDe(f, clase = '') {
  if (f.vistas === undefined || f.vistas === null) return null;
  const v = el('span', { className: `vistas ${clase}`.trim() }); v.innerHTML = OJO;
  v.append(Number(f.vistas).toLocaleString('es-MX'), el('span', { className: 'solo-lector', textContent: f.vistas === 1 ? ' vista' : ' vistas' })); return v;
}
const PLAY = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5v9l7-4.5z" fill="currentColor"/></svg>';
// Fechas de la base (2026-12-01) como se leen: 1 de diciembre de 2026.
const fechaLarga = (f) => new Date(`${String(f).slice(0, 10)}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
function verPartida(t, f, juego) {
  if (!(f.id && (f.de || t.de))) return null;
  const ver = el('a', { href: `/juegos/${juego}/?modo=ver&de=${f.de || t.de}&id=${f.id}`, className: 'ver' });
  ver.innerHTML = PLAY; ver.append(el('span', { textContent: 'Ver' }));
  ver.setAttribute('aria-label', `Ver la partida de ${t.tipo === 'personal' ? nombreDe(juego) : f.nombre_visible || 'Jugador'}`);
  return ver;
}
// El avatar y el nombre abren el perfil de esa cuenta. Sin «u» (cuentas de niño) se ven igual, sin enlace.
function quienEs(f, clase, ...hijos) {
  if (!f.u) return el('span', { className: clase }, ...hijos);
  const a = el('a', { className: `${clase} abre-perfil`, href: `/jugador/?u=${f.u}` }, ...hijos);
  a.addEventListener('click', () => { try { sessionStorage.setItem(VOLVER, JSON.stringify({ juego: tablaElegida, modo: modoTabla, cual: cualPeriodo, temporada: temporadaElegida, completa: listaCompleta, y: window.scrollY || 0 })); } catch (_) { /* sin memoria */ } });
  return a;
}
// Al volver de un perfil, la Gran Tabla se abre donde la dejaste.
const VOLVER = 'genesis.tabla';
function dondeEstabas() {
  let v = null; try { v = JSON.parse(sessionStorage.getItem(VOLVER)); sessionStorage.removeItem(VOLVER); } catch (_) { v = null; }
  if (!v || !RANKEABLES.some((j) => j.id === v.juego) || !MODOS_TABLA.some((m) => m[0] === v.modo)) return 0;
  tablaElegida = v.juego; modoTabla = v.modo; cualPeriodo = PERIODOS.some((p) => p[0] === v.cual) ? v.cual : 'mes'; temporadaElegida = String(v.temporada || ''); listaCompleta = Boolean(v.completa);
  const n = window.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  return n && n.type === 'back_forward' ? Number(v.y) || 0 : 0;
}
async function abrirTabla() { const y = dondeEstabas(); await cargarTabla(); if (y) window.scrollTo(0, y); }
function miNombre() { const s = cuenta.actual(); return (s && s.perfil && s.perfil.nombre) || null; }
// Cuánto se movió alguien: ▲ subió, ▼ bajó, = sigue igual, «Nuevo» si no estaba.
function cambioDe(f) {
  const n = f.cambio; if (n === undefined || n === null) return null;
  const lugares = (x) => `${x} ${x === 1 ? 'lugar' : 'lugares'}`;
  const [clase, texto, dicho] = n === 'nuevo' ? ['nuevo', 'Nuevo', 'Nuevo en la tabla'] : n > 0 ? ['sube', `▲${n}`, `Subió ${lugares(n)}`] : n < 0 ? ['baja', `▼${-n}`, `Bajó ${lugares(-n)}`] : ['igual', '=', 'Sigue igual'];
  const signo = el('span', { textContent: texto }); signo.setAttribute('aria-hidden', 'true');
  return el('span', { className: `cambio ${clase}` }, signo, el('span', { className: 'solo-lector', textContent: dicho }));
}
const DESDE = { dias: 'Cambios de los últimos 7 días.', lunes: 'Cambios desde el lunes.', semana: 'Cambios contra la semana anterior.' };
function filasTabla(c, t, vacio, hasta = EN_COMPLETA) {
  c.textContent = '';
  const juegoTabla = t && t.juego;
  if (!t || !t.activa) { c.append(el('p', { className: 'tabla-vacia', textContent: 'La Gran Tabla no está disponible ahora.' })); return; }
  if (!t.filas.length) {
    const v = el('div', { className: 'tabla-vacia' }, el('span', { className: 'trofeo', textContent: '🏆' }), el('p', { textContent: vacio }));
    if (t.tipo !== 'personal' && juegoTabla && juegoPorId(juegoTabla)) v.append(el('a', { className: 'boton', href: `/juegos/${juegoTabla}/`, textContent: t.tipo === 'competitivo' ? 'Jugar con moneda dorada' : 'Jugar' }));
    c.append(v); return;
  }
  const personal = t.tipo === 'personal'; const yo = personal ? null : miNombre();
  // Una partida con reglas de antes lleva un asterisco y la nota va al final de la tabla.
  let deAntes = false;
  const fecha = (f, juego) => {
    const antes = (f.version || 1) < ((juegoPorId(juego) || {}).version || 1); if (antes) deAntes = true;
    const d = f.creado ? new Date(f.creado).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: '2-digit' }) : '';
    return antes ? `${d}*` : d;
  };
  const etiqueta = (f) => (personal ? '' : etiquetaDe(f.titulo, f.elite).replace(/Élite /, 'Élite\u00a0'));
  const nombre = (f, juego) => (personal ? nombreDe(juego) : f.nombre_visible || 'Jugador');
  const cifra = (n) => Number(n).toLocaleString('es-MX');
  let mio = null; const completa = !personal && listaCompleta;
  // Podio: 1º al centro y más alto, 2º a la izquierda, 3º a la derecha. Los premios quedan alineados abajo.
  if (!personal && !completa) {
    const podio = el('div', { className: 'podio' });
    t.filas.slice(0, 3).forEach((f, i) => {
      const juego = f.juego || t.juego; const esMio = yo && f.nombre_visible === yo; if (esMio) mio = { pos: i + 1, f };
      const puntos = el('span', { className: 'podio-puntos', textContent: cifra(f.puntos) }); puntos.style.setProperty('--n', String(cifra(f.puntos).length));
      const lugar = el('div', { className: `podio-lugar lugar-${i + 1}${esMio ? ' mia' : ''}` },
        quienEs(f, 'podio-quien', el('span', { className: 'podio-cara' }, avatar(nombre(f, juego)), el('span', { className: 'podio-puesto', textContent: `${i + 1}º` })),
          el('strong', { className: 'podio-nombre', textContent: nombre(f, juego) })), puntos);
      if (etiqueta(f)) lugar.append(el('span', { className: 'podio-titulo', textContent: etiqueta(f) }));
      if (fecha(f, juego)) lugar.append(el('span', { className: 'podio-meta', textContent: fecha(f, juego) }));
      const vistas = vistasDe(f, 'podio-meta'); if (vistas) lugar.append(vistas);
      const cambio = cambioDe(f); if (cambio) lugar.append(cambio);
      const pie = el('span', { className: 'podio-pie' });
      const premio = premioCifras(f.premio, 'podio-premio'); if (premio) pie.append(premio);
      const ver = verPartida(t, f, juego); if (ver) pie.append(ver);
      if (pie.children.length) lugar.append(pie);
      podio.append(lugar);
    });
    // Lugares del podio aún libres: así el 1º queda siempre al centro.
    for (let i = Math.min(3, t.filas.length); i < 3; i += 1) podio.append(el('div', { className: `podio-lugar lugar-${i + 1} vacio` }, el('span', { className: 'podio-cara' }, el('span', { className: 'avatar' }), el('span', { className: 'podio-puesto', textContent: `${i + 1}º` })), el('span', { className: 'podio-meta', textContent: 'Lugar libre' })));
    c.append(podio);
  }
  const lista = el('ol', { className: `ranking${personal ? ' personal' : ''}` });
  t.filas.forEach((f, i) => {
    const juego = f.juego || t.juego; const esMio = yo && f.nombre_visible === yo; if (esMio && !mio) mio = { pos: i + 1, f };
    if (!personal && (completa ? i >= hasta : i < 3 || i >= EN_RESUMEN)) return;
    const detalle = [etiqueta(f), fecha(f, juego)].filter(Boolean);
    const puntos = el('span', { className: 'rank-puntos', textContent: cifra(f.puntos) }); puntos.style.setProperty('--n', String(cifra(f.puntos).length));
    const li = el('li', { className: `rank-fila${esMio ? ' mia' : ''}` });
    if (!personal) li.append(el('span', { className: 'rank-pos' }, String(i + 1), cambioDe(f) || ''));
    li.append(quienEs(f, 'rank-jugador', avatar(nombre(f, juego), personal ? juego : null),
      el('span', { className: 'rank-quien' }, el('strong', { textContent: nombre(f, juego) }), detalle.length || f.vistas !== undefined ? el('small', {}, vistasDe(f) || '', ...detalle.map((x) => el('span', { textContent: x }))) : '')), puntos);
    const ver = verPartida(t, f, juego); if (ver) li.append(ver);
    const premio = premioCifras(f.premio, 'rank-premio'); if (premio) li.append(premio);
    lista.append(li);
  });
  lista.classList.toggle('con-ver', Boolean(lista.querySelector('.ver')));
  if (lista.children.length) c.append(lista);
  if (!personal) {
    const boton = (textContent, alTocar) => { const b = el('button', { type: 'button', className: 'boton secundario', textContent }); b.addEventListener('click', alTocar); return b; };
    const botones = el('div', { className: 'tabla-botones' });
    if (completa && t.filas.length > hasta) botones.append(boton(`Ver hasta el ${t.filas.length}`, () => filasTabla(c, t, vacio, t.filas.length)));
    botones.append(boton(completa ? 'Ver menos' : 'Ver lista completa', () => {
      listaCompleta = !completa; filasTabla(c, t, vacio);
      const arriba = $('tabla-tarjeta'); if (arriba.scrollIntoView) arriba.scrollIntoView({ block: 'start' });
    }));
    c.append(botones);
    if (DESDE[t.desde] && t.filas.some((f) => f.cambio !== undefined && f.cambio !== null)) c.append(el('p', { className: 'tabla-nota', textContent: DESDE[t.desde] }));
  }
  if (deAntes) c.append(el('p', { className: 'tabla-nota', textContent: '* Se jugó con las reglas anteriores.' }));
  // Tu lugar, fijo abajo mientras ves la tabla.
  if (!personal && yo) {
    c.append(el('div', { className: `tu-lugar${mio ? '' : ' fuera'}` }, mio
      ? el('span', {}, el('strong', { textContent: `Tú: ${mio.pos}º` }), ` · ${Number(mio.f.puntos).toLocaleString('es-MX')} puntos`, cambioDe(mio.f) || '')
      : el('span', { textContent: 'Aún no estás en esta tabla.' }),
      !mio && juegoTabla && juegoPorId(juegoTabla) ? el('a', { className: 'boton secundario', href: `/juegos/${juegoTabla}/`, textContent: 'Jugar' }) : ''));
  }
}
// Personal sin cuenta: lo que guarda este teléfono (sin repetición en la tabla).
function personalLocal(c) {
  const t = estadisticas.leer();
  const filas = RANKEABLES.filter((j) => t[j.id] && t[j.id].mejor > 0).map((j) => ({ juego: j.id, puntos: t[j.id].mejor }));
  if (!filas.length) { c.textContent = ''; c.append(el('p', { textContent: 'Aún no tienes puntajes. ¡Juega una partida!' })); }
  else filasTabla(c, { activa: true, tipo: 'personal', filas }, '');
  c.prepend(el('p', { className: 'sub', textContent: 'Entra a tu cuenta para guardar tus récords.' }));
}
async function cargarTabla(juego = tablaElegida, modo = modoTabla) {
  tablaElegida = juego; modoTabla = modo;
  const [, , titulo, sub] = MODOS_TABLA.find((m) => m[0] === modo);
  chips($('tabla-modos'), MODOS_TABLA.map((m) => [m[0], m[1]]), modo, (v) => cargarTabla(tablaElegida, v));
  $('tabla-chips').classList.toggle('oculto', modo === 'personal');
  chips($('tabla-chips'), RANKEABLES.map((j) => [j.id, j.nombre]), juego, (v) => cargarTabla(v, modoTabla));
  for (const b of $('tabla-chips').children) { const j = RANKEABLES.find((x) => x.nombre === b.textContent); if (j) { const ico = el('span', { className: 'chip-ico' }); ico.style.background = `var(${j.color})`; ico.setAttribute('aria-hidden', 'true'); b.prepend(ico); } }
  const activa = $('tabla-chips').querySelector('.activo'); if (activa && activa.scrollIntoView && !$('tabla-chips').classList.contains('oculto')) try { activa.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (_) { /* sin desplazamiento */ }
  $('tabla-titulo').textContent = modo === 'personal' ? titulo : `${titulo} · ${nombreDe(juego).toUpperCase()}`;
  $('tabla-sub').textContent = sub; $('tabla-lista').textContent = 'Cargando…';
  if (modo === 'personal') {
    $('tabla-semanas').classList.add('oculto'); $('tabla-temporadas').classList.add('oculto');
    actividad('personal').catch(() => {});
    let t = null;
    try { t = await fetch('/api/tabla?tipo=personal', { headers: await cuenta.cabeceras() }).then((r) => r.json()); } catch (_) { t = null; }
    if (modoTabla !== 'personal') return;
    if (!t || !t.activa || t.sinCuenta) { personalLocal($('tabla-lista')); return; }
    filasTabla($('tabla-lista'), t, 'Aún no tienes puntajes. ¡Juega una partida!');
    return;
  }
  // Mensual: este mes, el pasado o la semana.
  const [cual, nombrePeriodo, pide, sinNadie] = periodo();
  $('tabla-semanas').classList.toggle('oculto', modo !== 'mes');
  if (modo === 'mes') {
    selector($('tabla-semanas'), 'Periodo', PERIODOS, cual, (v) => { cualPeriodo = v; cargarTabla(tablaElegida, 'mes'); });
    $('tabla-titulo').textContent = `${nombrePeriodo.toUpperCase()} · ${nombreDe(juego).toUpperCase()}`;
  }
  const t = await leerTabla(`juego=${juego}&${modo === 'mes' ? pide : `tipo=${modo}`}${modo === 'competitivo' && temporadaElegida ? `&temporada=${temporadaElegida}` : ''}`);
  if (tablaElegida !== juego || modoTabla !== modo || (modo === 'mes' && cualPeriodo !== cual)) return;
  if (modo === 'mes' && t && t.activa) $('tabla-sub').textContent = textoDePeriodo(t);
  // Competitivo: elegir temporada (la actual o una pasada).
  $('tabla-temporadas').classList.toggle('oculto', modo !== 'competitivo' || !t || !(t.temporadas || []).length);
  if (modo === 'competitivo' && t && t.temporada) {
    selector($('tabla-temporadas'), 'Temporada', t.temporadas.map((x) => [String(x.id), `${x.nombre}${x.cerrada ? '' : ' (actual)'}`]), String(t.temporada.id), (v) => { temporadaElegida = v; cargarTabla(tablaElegida, 'competitivo'); });
    $('tabla-titulo').textContent = `${t.temporada.nombre.toUpperCase()} · ${nombreDe(juego).toUpperCase()}`;
    $('tabla-sub').textContent = t.temporada.cerrada ? `Cerró el ${fechaLarga(t.temporada.fin)}.` : t.temporada.cierre_oficial ? `Top 100 del ${fechaLarga(t.temporada.inicio)} al ${fechaLarga(t.temporada.cierre_corte)}. Premios el ${new Date(t.temporada.cierre_oficial).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}.` : `Top 100 desde el ${fechaLarga(t.temporada.inicio)}.`;
  }
  const vacio = { competitivo: 'Esta tabla está vacía. ¡Estrénala!', libre: 'Esta tabla está vacía. ¡Estrénala!', mes: sinNadie }[modo];
  filasTabla($('tabla-lista'), t, vacio);
}

// ---------- Repeticiones ----------
let filtroRepes = '';
// Las mejores partidas de la moneda dorada de hoy (una por máquina). Las usa Repeticiones y Génesis TV.
async function pintarMejoresDeHoy(c) {
  const t = await leerTabla('tipo=hoy');
  c.textContent = '';
  if (!t || !t.activa || !t.filas.length) { c.append(el('p', { className: 'sub', textContent: 'Aún no hay partidas doradas hoy. ¡Juega la primera!' })); return; }
  for (const f of t.filas) {
    const fila = el('div', { className: 'fila-repe' });
    fila.append(el('p', {}, el('strong', { textContent: nombreDe(f.juego) }), ` · ${f.nombre_visible || 'Jugador'} · ${f.puntos} puntos`, ...(f.vistas === undefined ? [] : [' · ', vistasDe(f)])));
    fila.append(el('div', { className: 'acciones' }, el('a', { className: 'boton secundario', href: `/juegos/${juegoPorId(f.juego) ? juegoPorId(f.juego).id : f.juego}/?modo=ver&de=retos&id=${f.id}`, textContent: 'Ver la partida' })));
    c.append(fila);
  }
}
// Partidas de la última semana, doradas y libres: las mejores de cada juego o las de quienes sigues.
const PASO_TV = 10;
let deTV = 'mejores'; let juegoTV = ''; let cuantasTV = PASO_TV;
// Pasada la semana no se dice cuándo: la lista abarca unos días más.
const haceDias = (f, hoy) => { const n = Math.round((Date.parse(hoy) - Date.parse(f)) / 864e5); return n <= 0 ? 'hoy' : n === 1 ? 'ayer' : n <= 7 ? `hace ${n} días` : ''; };
const selloDorada = () => el('span', { className: 'tv-dorada' }, el('i', { className: 'ico-moneda dorada-mini' }), 'Dorada');
async function leerSiguiendoTV() {
  try { return await fetch('/api/tabla?tipo=tv&de=siguiendo', { headers: await cuenta.cabeceras() }).then((r) => r.json()); } catch (_) { return null; }
}
async function pintarDoradas() {
  const de = deTV; const c = $('doradas-cuerpo');
  chips($('doradas-de'), [['mejores', 'Mejores'], ['siguiendo', 'Siguiendo']], de, (v) => { deTV = v; juegoTV = ''; cuantasTV = PASO_TV; c.textContent = 'Cargando…'; pintarDoradas(); });
  const t = de === 'siguiendo' ? await leerSiguiendoTV() : await leerTabla('tipo=tv');
  if (de === deTV) filasDoradas(c, t);
}
function filasDoradas(c, t) {
  c.textContent = ''; const caja = $('doradas-juego'); caja.classList.add('oculto');
  const nota = (texto, href, boton) => c.append(el('div', { className: 'tabla-vacia' }, el('p', { textContent: texto }), ...(href ? [el('a', { className: 'boton secundario', href, textContent: boton })] : [])));
  if (!t || !t.activa) { nota('No se pudieron cargar las partidas.'); return; }
  if (t.sinCuenta) { nota('Entra a tu cuenta para ver a quienes sigues.', '#perfil-cuenta', 'Entrar'); return; }
  if (deTV === 'siguiendo' && !t.siguiendo) { nota('Aún no sigues a nadie.', '#tabla', 'Ver la Gran Tabla'); return; }
  if (!t.filas.length) { nota(deTV === 'siguiendo' ? 'Quienes sigues no han jugado en la última semana.' : 'Nadie ha jugado en la última semana.'); return; }
  const juegos = JUEGOS.filter((j) => t.filas.some((f) => f.juego === j.id));
  if (juegos.length > 1) {
    caja.classList.remove('oculto');
    selector(caja, 'Juego', [['', 'Todos'], ...juegos.map((j) => [j.id, j.nombre])], juegoTV, (v) => { juegoTV = v; cuantasTV = PASO_TV; filasDoradas(c, t); });
  }
  const filas = t.filas.filter((f) => !juegoTV || f.juego === juegoTV);
  if (juegoTV && deTV === 'mejores') filas.sort((a, b) => b.puntos - a.puntos);
  const lista = el('ol', { className: 'ranking tv-doradas con-ver' });
  for (const f of filas.slice(0, cuantasTV)) {
    const nombre = f.nombre_visible || 'Jugador'; const clase = 'rank-jugador';
    const detalle = [f.mejor && !juegoTV ? `La mejor de ${nombreDe(f.juego)}` : nombreDe(f.juego), f.lugar ? `${f.lugar}º en la tabla` : '', haceDias(f.fecha, t.fecha)].filter(Boolean);
    const dentro = [avatar(nombre), el('span', { className: 'rank-quien' }, el('strong', { textContent: nombre }), el('small', {}, f.de === 'retos' ? selloDorada() : '', vistasDe(f) || '', ...detalle.map((x, k) => el('span', { className: k ? '' : 'tv-juego', textContent: x }))))];
    const cifra = Number(f.puntos).toLocaleString('es-MX'); const puntos = el('span', { className: 'rank-puntos', textContent: cifra }); puntos.style.setProperty('--n', String(cifra.length));
    lista.append(el('li', { className: 'rank-fila' }, f.u ? el('a', { className: `${clase} abre-perfil`, href: `/jugador/?u=${f.u}` }, ...dentro) : el('span', { className: clase }, ...dentro), puntos, verPartida(t, f, f.juego)));
  }
  c.append(lista);
  if (filas.length > cuantasTV) {
    const mas = el('button', { type: 'button', className: 'boton secundario', textContent: 'Ver más' });
    mas.addEventListener('click', () => { cuantasTV += PASO_TV; filasDoradas(c, t); }); c.append(mas);
  }
}
const pintarDestacada = () => pintarMejoresDeHoy($('destacada-cuerpo'));
function pintarRepeticiones() {
  pintarDestacada();
  const lista = repeticiones.lista();
  const con = [...new Set(lista.map((r) => r.j))];
  chips($('repes-chips'), [['', 'Todas'], ...JUEGOS.filter((j) => con.includes(j.id)).map((j) => [j.id, j.nombre])], filtroRepes, (v) => { filtroRepes = v; pintarRepeticiones(); });
  const c = $('repes-cuerpo'); c.textContent = '';
  const ver = lista.filter((r) => !filtroRepes || r.j === filtroRepes);
  if (!ver.length) { c.append(el('p', { textContent: 'Aún no hay partidas. Juega una en el Salón.' })); return; }
  for (const r of ver) {
    const fila = el('div', { className: 'fila-repe' });
    fila.append(el('p', {}, el('strong', { textContent: nombreDe(r.j) }), ` · ${r.puntos} puntos${r.reto ? ' · Reto' : ''} · ${r.fecha}`));
    const acc = el('div', { className: 'acciones' });
    acc.append(el('a', { className: 'boton secundario', href: enlaceRepeticion(r.j, r.s, r.e, r.v), textContent: 'Ver' }));
    const copiar = el('button', { type: 'button', className: 'boton secundario', textContent: 'Copiar enlace' });
    copiar.addEventListener('click', async () => { try { await navigator.clipboard.writeText(enlaceRepeticion(r.j, r.s, r.e, r.v)); copiar.textContent = 'Copiado'; } catch (_) { copiar.textContent = 'No se pudo copiar'; } });
    acc.append(copiar); fila.append(acc); c.append(fila);
  }
}

// ---------- Perfil: menú de servicios ----------
const SERVICIOS = [['cuenta', 'Cuenta'], ['libros', 'Libros'], ['tv', 'TV'], ['coleccionables', 'Logros'], ['creadores', 'Creadores'], ['wishlist', 'Wishlist'], ['apoyos', 'Apoyos'], ['comunidad', 'Comunidad']];
let servicio = 'cuenta';
// La pestaña Equipo solo aparece para las cuentas del equipo de Génesis.
let equipo = false;
const actualizarEquipo = () => esDelEquipo().then((x) => { if (x !== equipo) { equipo = x; if (servicio === 'equipo' && !x) servicio = 'cuenta'; abrirServicio(); } }).catch(() => {});
function abrirServicio(s = servicio) {
  servicio = s;
  const lista = equipo ? [...SERVICIOS, ['equipo', 'Equipo']] : SERVICIOS;
  chips($('servicios'), lista, s, (v) => abrirServicio(v));
  [...$('servicios').children].forEach((b, k) => { const i = el('span', { className: 'servicio-ico' }); i.setAttribute('aria-hidden', 'true'); i.innerHTML = iconoPerfil(lista[k][0]); b.prepend(i); });
  for (const [x] of [...SERVICIOS, ['equipo']]) $(`s-${x}`).classList.toggle('oculto', x !== s);
  if (s === 'equipo') pintarEquipo();
  if (s === 'cuenta') { pintarNumeros(); pintarPaseComprado('perfil-pase'); pintarMiGamer(); pintarGuiaRoles(); }
  if (s === 'tv') pintarMejoresDeHoy($('tv-cuerpo'));
  if (s === 'coleccionables') { pintarColeccion(); actividad('vitrina').catch(() => {}); }
  if (s === 'comunidad') { actividad('comunidad').catch(() => {}); pintarGrupos(); pintarCatalogo(); }
  if (s === 'libros') pintarMisLibros();
  if (s === 'creadores') pintarCreadores();
  if (s === 'apoyos') pintarApoyos();
  if (s === 'wishlist') pintarWishlist($('wishlist-cuerpo'));
}
// Logros (antes Coleccionables): filtros en listas desplegables (grupo, cuáles mostrar y orden).
let grupoColeccion = 'todas'; let mostrarColeccion = 'todas'; let ordenColeccion = 'ganadas';
const DIFICULTAD = { 1: 'Muy fácil', 2: 'Fácil', 3: 'Media', 4: 'Difícil', 5: 'Muy difícil', 6: 'Legendaria' };
async function pintarColeccion(grupo = grupoColeccion) {
  grupoColeccion = grupo;
  const p = await leerProgreso(); const ganados = p.insignias || {};
  // Nivel y experiencia.
  const n = nivelDe(p.xp);
  $('nivel-titulo').textContent = `TU NIVEL · ${(p.etapa || '').toUpperCase()}`;
  const rol = $('nivel-rol'); if (rol) { rol.textContent = p.deCuenta ? [etiquetaDe(p.titulo, p.elite), p.rol && ROLES[p.rol] && `Rol: ${p.personaje || PERSONAJES[p.rol]} (${ROLES[p.rol]})`].filter(Boolean).join(' · ') : ''; rol.hidden = !rol.textContent; }
  $('nivel-numero').textContent = `Nivel ${n.nivel}`; $('nivel-xp').textContent = `${p.xp} XP`;
  $('nivel-relleno').style.width = `${Math.round((100 * n.dentro) / n.paraSubir)}%`;
  $('nivel-sub').textContent = `Te faltan ${n.falta} XP para el nivel ${n.nivel + 1}.${p.racha > 1 ? ` Racha de ${p.racha} días.` : ''}`;
  const total = COLECCIONABLES.filter((x) => ganados[x.id]).length;
  $('coleccion-cuenta').textContent = `Tienes ${total} de ${COLECCIONABLES.length}.`;
  // Listas desplegables.
  const sel = $('coleccion-grupo');
  if (sel) {
    sel.textContent = '';
    const cuenta = (l) => `${l.filter((x) => ganados[x.id]).length}/${l.length}`;
    sel.append(el('option', { value: 'todas', textContent: `Todas (${cuenta(COLECCIONABLES)})` }));
    for (const [g, t] of GRUPOS) sel.append(el('option', { value: g, textContent: `${t} (${cuenta(COLECCIONABLES.filter((x) => x.grupo === g))})` }));
    sel.value = grupo; $('coleccion-mostrar').value = mostrarColeccion; $('coleccion-orden').value = ordenColeccion;
  }
  const c = $('coleccion'); c.textContent = '';
  // «Últimos logros»: el orden en que se ganaron (la fecha guardada; si no hay, el orden en que llegaron).
  const orden = Object.keys(ganados);
  const cuando = (x) => { const v = ganados[x.id]; return /^\d{4}-\d{2}-\d{2}/.test(v || '') ? v : ''; };
  const comparar = {
    ganadas: (a, b) => Boolean(ganados[b.id]) - Boolean(ganados[a.id]) || a.dificultad - b.dificultad,
    recientes: (a, b) => Boolean(ganados[b.id]) - Boolean(ganados[a.id]) || cuando(b).localeCompare(cuando(a)) || orden.indexOf(b.id) - orden.indexOf(a.id),
    dificil: (a, b) => b.dificultad - a.dificultad || Boolean(ganados[b.id]) - Boolean(ganados[a.id]),
    facil: (a, b) => a.dificultad - b.dificultad || Boolean(ganados[b.id]) - Boolean(ganados[a.id]),
    xp: (a, b) => b.xp - a.xp,
  }[ordenColeccion];
  const lista = COLECCIONABLES.filter((x) => (grupo === 'todas' || x.grupo === grupo) && (mostrarColeccion === 'todas' || (mostrarColeccion === 'ganadas') === Boolean(ganados[x.id]))).sort(comparar);
  if (!lista.length) c.append(el('p', { className: 'sub', textContent: mostrarColeccion === 'ganadas' ? 'Aún no tienes logros aquí.' : '¡Ya tienes todas!' }));
  for (const x of lista) {
    const tiene = Boolean(ganados[x.id]);
    const d = el('div', { className: `insignia${tiene ? ' alcanzada' : ' bloqueada'}` });
    d.style.setProperty('--color', COLOR_DIFICULTAD[x.dificultad] || '#FF3DCB');
    // Siempre dice lo que pide; la ganada se ilumina.
    d.append(medalla(x, tiene), el('strong', { textContent: x.nombre }),
      el('span', { className: tiene ? 'logro' : 'vacia', textContent: !tiene && x.pronto ? `Pronto · ${x.como}` : !tiene && x.otorga ? `La da el equipo · ${x.como}` : x.como }),
      el('span', { className: 'insignia-xp', textContent: `${DIFICULTAD[x.dificultad] || ''} · +${x.xp} XP` }));
    c.append(d);
  }
  $('coleccion-donde').textContent = p.deCuenta ? '' : 'Entra a tu cuenta para guardarlas.';
}
for (const [id, poner] of [['coleccion-grupo', (v) => { grupoColeccion = v; }], ['coleccion-mostrar', (v) => { mostrarColeccion = v; }], ['coleccion-orden', (v) => { ordenColeccion = v; }]]) {
  const s = $(id); if (s) s.addEventListener('change', () => { poner(s.value); pintarColeccion(); });
}
async function pintarVistas() {
  const c = $('vistas-cuerpo'); c.textContent = '';
  if (!cuenta.actual()) { c.append(el('p', { className: 'sub', textContent: 'Entra a tu cuenta para verlo.' })); return; }
  let v = null; try { v = await (await fetch('/api/vista', { headers: await cuenta.cabeceras() })).json(); } catch (_) { v = null; }
  if (!v || !v.activo || v.sinCuenta) { c.append(el('p', { className: 'sub', textContent: 'No está disponible ahora.' })); return; }
  const cuadro = (valor, texto, ico) => el('div', {}, el('b', {}, ...(ico ? [el('span', { className: 'ico-moneda', 'aria-hidden': 'true' }), ' '] : []), Number(valor || 0).toLocaleString('es-MX')), el('span', { textContent: texto }));
  c.append(el('div', { className: 'vistas-total' }, cuadro(v.total, v.total === 1 ? 'vista en total' : 'vistas en total'), cuadro(v.monedas, 'monedas recibidas por vistas', true)));
  if (v.porPagar) c.append(el('p', { className: 'vistas-falta' }, 'Por recibir: ', ...(v.plataPorPagar ? [el('span', { className: 'ico-moneda', 'aria-hidden': 'true' }), el('b', { textContent: Number(v.plataPorPagar).toLocaleString('es-MX') }), el('span', { className: 'solo-lector', textContent: ' de plata' }), ' · '] : []), el('b', { textContent: `${v.porPagar * VISTAS.xp} XP` }), el('span', { className: 'sub', textContent: 'Llegan el lunes, cuando entres.' })));
  if (!v.filas.length) { c.append(el('p', { className: 'sub', textContent: 'Juega con tu moneda dorada y aquí verás quién ve tu partida.' })); return; }
  const lista = el('ol', { className: 'ranking mis-vistas con-ver' });
  for (const f of v.filas) {
    const juego = (juegoPorId(f.juego) || { id: f.juego }).id;
    lista.append(el('li', { className: 'rank-fila' }, el('span', { className: 'rank-jugador' }, avatar(nombreDe(juego), juego),
      el('span', { className: 'rank-quien' }, el('strong', { textContent: nombreDe(juego) }), el('small', {}, el('span', { textContent: `${Number(f.puntos).toLocaleString('es-MX')} puntos` }), el('span', { textContent: new Date(f.creado).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }) })))),
    vistasDe(f, 'vistas-grande'), verPartida({ tipo: 'personal', de: 'retos' }, f, juego)));
  }
  c.append(lista);
}
async function pintarNumeros() {
  const c = $('numeros'); c.textContent = '';
  // Con cuenta: lo que guarda tu cuenta, sin perder lo que jugaste antes en este teléfono.
  const t = estadisticas.leer();
  let deCuenta = false;
  if (cuenta.actual()) {
    try {
      const p = await leerProgreso();
      if (p.deCuenta) {
        deCuenta = true;
        for (const [id, x] of Object.entries(p.porJuego || {})) {
          const l = t[id] || { partidas: 0, mejor: 0 };
          t[id] = { partidas: Math.max(l.partidas, x.partidas || 0), mejor: Math.max(l.mejor, x.mejor || 0) };
        }
      }
    } catch (_) { /* sin conexión: solo el teléfono */ }
  }
  const tb = el('table', { className: 'tabla' });
  const cab = tb.insertRow(); ['Máquina', 'Partidas', 'Mejor'].forEach((x) => { const th = el('th', { textContent: x }); cab.append(th); });
  for (const j of [...JUEGOS, ...MULTI.filter((m) => m.tipo === 'equipo' && !m.prueba && !m.sinRegistro)]) { const x = t[j.id] || { partidas: 0, mejor: 0 }; const tr = tb.insertRow(); tr.insertCell().textContent = j.nombre; tr.insertCell().textContent = x.partidas; tr.insertCell().textContent = x.partidas ? x.mejor : '—'; }
  const srv = await monedasDeCuenta();
  c.textContent = '';
  c.append(el('p', { textContent: `${srv ? srv.saldo : bolsa().saldo} de plata · moneda dorada ${(srv ? srv.dorada : dorada.disponible()) ? 'lista' : 'usada hoy'}` }));
  c.append(tb, el('p', { className: 'sub', textContent: deCuenta ? '' : 'Entra a tu cuenta para no perder tu avance.' }));
}
function verForm(id) { $('f-crear').classList.toggle('oculto', id !== 'f-crear'); $('f-entrar').classList.toggle('oculto', id !== 'f-entrar'); }
function pintarPerfil(p) {
  pintarSemana(); verSalidas(Boolean(p));
  const c = $('perfil-cuerpo'); c.textContent = '';
  if (!p) { c.append(el('p', { textContent: 'Juegas como invitado. Inicia sesión para guardar tu avance y competir.' })); verForm('f-entrar'); pintarCorreos($('perfil-correos')); return; }
  verForm(null);
  c.append(el('p', { textContent: `¡Hola, ${p.nombre}!` }));
  c.append(el('a', { className: 'boton', href: '/jugador/', textContent: 'Ver mi perfil público' }));
}
// «Cerrar sesión», en dos lugares: hasta abajo del Perfil y al pie de la portada. Sin cuenta no sale.
const salidas = [el('button', { className: 'boton secundario salida', type: 'button' }), el('a', { href: '#perfil', role: 'button' })];
$('perfil').append(salidas[0]); { const pie = document.querySelector('.portada-pie'); if (pie) pie.append(salidas[1]); }
const verSalidas = (con) => { for (const x of salidas) { x.textContent = 'Cerrar sesión'; x.classList.toggle('oculto', !con); } };
let saliendo = false;
async function cerrarSesion(ev) {
  ev.preventDefault(); if (saliendo) return; saliendo = true; for (const x of salidas) x.textContent = 'Cerrando…';
  await Promise.race([sincronizarCuenta(), new Promise((r) => setTimeout(r, 2500))]); // lo de este dispositivo queda guardado en la cuenta
  cuenta.salir(); saliendo = false; servicio = 'cuenta'; if (location.hash !== '#perfil') location.hash = '#perfil';
  pintarPerfil(null); abrirServicio(); pintarSalon(); refrescarBarra(); actualizarEquipo(); $('perfil-aviso').textContent = 'Cerraste sesión.'; window.scrollTo(0, 0);
}
for (const x of salidas) x.addEventListener('click', cerrarSesion);
document.querySelectorAll('[data-ir]').forEach((b) => b.addEventListener('click', () => { $('perfil-aviso').textContent = ''; verForm(b.dataset.ir); }));
for (const [id, accion] of [['f-crear', (d) => cuenta.crear(d.get('nombre'), d.get('correo'), d.get('clave'))], ['f-entrar', (d) => cuenta.entrar(d.get('nombre'), d.get('clave'))]]) {
  $(id).addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const boton = ev.target.querySelector('button[type=submit]'); boton.disabled = true; $('perfil-aviso').textContent = 'Un momento…';
    try { const p = await accion(new FormData(ev.target)); ev.target.reset(); $('perfil-aviso').textContent = ''; pintarPerfil(p); const eligio = id === 'f-crear' ? ofrecerCorreos($('perfil-correos')).then(() => pintarCorreos($('perfil-correos'))) : pintarCorreos($('perfil-correos')); seguirCuenta(); unirAlEntrar().catch(() => {}).finally(async () => {
      const junta = juntarConCuenta(); const vuelta = tomarVuelta(); // venías de un juego o de una repetición: guarda tu Hype y vuelve ahí
      if (vuelta) { await Promise.all([junta, leerMios(), id === 'f-crear' ? eligio : null]).catch(() => {}); location.href = vuelta; return; }
      pintarNumeros(); pintarSalon(); refrescarBarra(); actualizarEquipo(); }); }
    catch (err) { $('perfil-aviso').textContent = err.message; }
    finally { boton.disabled = false; }
  });
}

visitaDelDia().catch(() => {}).finally(() => refrescarBarra());
contarDeAntes().catch(() => {});
// Repeticiones, nombre y ajustes siguen a la cuenta (iguales en cualquier dispositivo).
const seguirCuenta = () => sincronizarCuenta().then((r) => { if (r.cambio && location.hash === '#repeticiones') pintarRepeticiones(); });
seguirCuenta();
prepararLector(() => { if (servicio === 'libros') pintarMisLibros(); });
prepararCanje();
actualizarEquipo();
document.querySelectorAll('[data-servicio]').forEach((a) => a.addEventListener('click', () => { servicio = a.dataset.servicio; }));
pintarSalon();
pintarPerfil((cuenta.actual() || {}).perfil || null);
cuenta.perfil().then((p) => { pintarPerfil(p); if (p) pintarCorreos($('perfil-correos')); }).catch(() => {});
banner($('banner'));
// Reportar un error: el jugador elige dónde pasó y cuenta qué pasó.
{ const sel = $('reporte-juego'); const f = $('f-reporte');
  if (sel && f) {
    sel.append(el('option', { value: '', textContent: 'Elige…' }));
    const grupo = (etiqueta, l) => { const g = el('optgroup', { label: etiqueta }); for (const [v, t] of l) g.append(el('option', { value: v, textContent: t })); sel.append(g); };
    grupo('Máquinas', JUEGOS.map((j) => [j.id, j.nombre]));
    grupo('En línea', MULTI.map((m) => [m.id, m.nombre]));
    grupo('Génesis', [['salon', 'Salón'], ['tabla', 'Gran Tabla'], ['tv', 'TV'], ['mercado', 'Mercado'], ['perfil', 'Perfil'], ['otro', 'Otro']]);
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault(); const aviso = $('reporte-aviso');
      if (!cuenta.actual()) { aviso.textContent = 'Entra a tu cuenta para enviar un reporte.'; return; }
      const boton = f.querySelector('button'); boton.disabled = true; aviso.textContent = 'Enviando…';
      try {
        const d = Object.fromEntries(new FormData(f));
        const r = await fetch('/api/progreso', { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify({ accion: 'reportar', juego: d.juego, texto: d.texto }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.activo === false) throw new Error(j.error || 'No se pudo enviar. Inténtalo de nuevo.');
        aviso.textContent = '¡Gracias! Lo revisamos.'; f.reset(); avisarProgreso(j);
      } catch (err) { aviso.textContent = err.message; }
      boton.disabled = false;
    });
  } }
prepararPortada();
// Mapa de la G: los nombres de los juegos salen del catálogo.
{ const nombres = (l) => { const n = l.map((x) => x.nombre); return n.length > 1 ? `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}` : n.join(''); };
  const poner = (id, l) => { const e = $(id); if (e && l.length) e.textContent = nombres(l); };
  poner('mapa-arcade', JUEGOS); poner('mapa-equipo', MULTI.filter((m) => m.tipo === 'equipo' && !m.prueba)); poner('mapa-duelos', MULTI.filter((m) => m.tipo === 'duelo')); poner('mapa-propios', MULTI.filter((m) => m.tipo === 'solo' && !m.pronto)); }
mostrar();
