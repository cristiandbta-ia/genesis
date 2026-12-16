// Genesis · el salón: pestañas Salón, Gran Tabla, Repeticiones y Perfil (con su menú de servicios).
import { bolsa, dorada, repeticiones, enlaceRepeticion, cuenta, estadisticas, monedasDeCuenta } from './genesis.js';
import { refrescarBarra } from './barra.js';
import { abrirMercado, pintarMisLibros, pintarCreadores, prepararLector, prepararCanje, esDelEquipo, pintarEquipo } from './mercado.js';
import { pintarPaseComprado } from './pase.js';
import { banner } from './anuncios.js';
import { abrirIncubadora, pintarApoyos, irAProyecto } from './incubadora.js';
import { avisarProgreso } from './avisos.js';
import { COLECCIONABLES, GRUPOS, nivelDe, ROLES, PERSONAJES, etiquetaDe } from './progreso.js';
import { leer as leerProgreso, actividad, visitaDelDia, unirAlEntrar, medalla, COLOR_DIFICULTAD } from './progreso-cliente.js';
import { JUEGOS, RANKEABLES, juegoPorId } from '../juegos/catalogo.js';
import { MULTI } from '../multi/catalogo.js';

const $ = (x) => document.getElementById(x);
const el = (tag, props = {}, ...hijos) => { const n = document.createElement(tag); Object.assign(n, props); for (const h of hijos) n.append(h); return n; };
const nombreDe = (id) => (juegoPorId(id) || MULTI.find((m) => m.id === id) || { nombre: id }).nombre;

// ---------- Pestañas ----------
const PESTANAS = ['genesis', 'reportar', 'incubadora', 'salon', 'tabla', 'repeticiones', 'mercado', 'perfil'];
const alAbrir = { tabla: () => { cargarTabla(); actividad('abrir-tabla').catch(() => {}); }, repeticiones: () => { pintarRepeticiones(); pintarVistas(); }, mercado: () => { const m = /^#mercado-(\w+)$/.exec(location.hash); abrirMercado(chips, ...(m ? [m[1]] : [])); }, perfil: () => abrirServicio(), incubadora: () => abrirIncubadora(chips) };
// #perfil-libros abre el Perfil en ese servicio (los enlaces del mapa de la G).
function mostrar() {
  const h = location.hash.slice(1); const sub = h.startsWith('perfil-') ? h.slice(7) : null;
  if (sub) servicio = sub === 'equipo' || SERVICIOS.some(([x]) => x === sub) ? sub : 'cuenta';
  const proy = /^incubadora-(\d+)$/.exec(h); if (proy) irAProyecto(proy[1]);
  const merc = /^mercado-(biblioteca|tienda|bazar|juegos)$/.exec(h);
  const p = sub ? 'perfil' : proy ? 'incubadora' : merc ? 'mercado' : PESTANAS.includes(h) ? h : 'salon';
  for (const x of PESTANAS) $(x).classList.toggle('oculto', x !== p);
  document.querySelectorAll('nav.menu a').forEach((a) => { const activo = a.dataset.pestana === p; a.classList.toggle('activo', activo); if (activo) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  window.scrollTo(0, 0);
  if (alAbrir[p]) alAbrir[p]();
}
window.addEventListener('hashchange', mostrar);

// ---------- Salón ----------
const ARTE = {
  fichas: '<circle cx="32" cy="34" r="9" fill="var(--a1)"/><rect x="29" y="29" width="6" height="10" fill="var(--pantalla)"/><rect x="18" y="44" width="28" height="6" fill="var(--a2)"/>',
  salto: '<rect x="18" y="30" width="8" height="12" fill="var(--a2)"/><rect x="36" y="38" width="8" height="12" fill="var(--a1)"/><rect x="12" y="50" width="40" height="2" fill="var(--a2)"/>',
  torre: '<rect x="20" y="44" width="24" height="6" fill="var(--a1)"/><rect x="22" y="37" width="20" height="6" fill="var(--a2)"/><rect x="24" y="30" width="16" height="6" fill="var(--acento)"/><rect x="26" y="24" width="14" height="5" fill="var(--a3)"/>',
  meteoros: '<rect x="36" y="26" width="10" height="10" fill="var(--a3)"/><rect x="30" y="38" width="2" height="6" fill="var(--acento)"/><path d="M31 40 L39 52 L23 52 Z" fill="var(--a1)"/>',
  carrera: '<rect x="20" y="22" width="2" height="34" fill="var(--linea)"/><rect x="42" y="22" width="2" height="34" fill="var(--linea)"/><circle cx="32" cy="28" r="5" fill="var(--a1)"/><rect x="24" y="42" width="16" height="10" fill="var(--a2)"/><rect x="26" y="38" width="12" height="4" fill="var(--a1)"/>',
  galactica: '<path d="M22 22 L30 40 L14 40 Z" fill="var(--a1)"/><path d="M42 18 L50 36 L34 36 Z" fill="var(--a2)"/><rect x="10" y="48" width="44" height="6" rx="2" fill="var(--acento)"/>',
  tripulacion2: '<circle cx="32" cy="30" r="12" fill="var(--a3)"/><circle cx="46" cy="20" r="5" fill="var(--a3)"/><circle cx="32" cy="30" r="7" fill="none" stroke="var(--a1)" stroke-width="2"/><rect x="31" y="20" width="2" height="20" fill="var(--a1)"/><rect x="22" y="29" width="20" height="2" fill="var(--a1)"/><path d="M8 58 L20 46 L44 46 L56 58 Z" fill="var(--a2)"/>',
  vitral: '<path d="M14 54V28q0-16 18-16t18 16v26z" fill="none" stroke="var(--a2)" stroke-width="3"/><rect x="18" y="30" width="12" height="10" fill="var(--a1)"/><rect x="34" y="30" width="12" height="10" fill="var(--a2)"/><rect x="18" y="42" width="12" height="10" fill="var(--acento)"/><rect x="34" y="42" width="12" height="10" fill="var(--a3)"/>',
  banda: '<rect x="14" y="26" width="8" height="4" fill="var(--a1)"/><rect x="24" y="34" width="8" height="4" fill="var(--a2)"/><rect x="34" y="28" width="8" height="4" fill="var(--acento)"/><rect x="44" y="38" width="6" height="4" fill="var(--a3)"/><rect x="12" y="48" width="40" height="2" fill="var(--tinta)"/>',
  expedicion: '<rect x="18" y="34" width="8" height="16" fill="var(--tinta)"/><rect x="36" y="42" width="8" height="8" fill="var(--a3)"/><rect x="12" y="50" width="40" height="2" fill="var(--a2)"/>',
  rebote: '<rect x="22" y="22" width="20" height="3" fill="var(--a2)"/><rect x="22" y="51" width="20" height="3" fill="var(--a1)"/><rect x="34" y="34" width="5" height="5" fill="var(--tinta)"/>',
  frente: '<path d="M32 22 L38 32 L26 32 Z" fill="var(--a2)"/><path d="M32 54 L38 44 L26 44 Z" fill="var(--a1)"/><rect x="18" y="36" width="12" height="4" fill="var(--a3)"/>',
  ritmo: '<rect x="16" y="28" width="10" height="4" fill="var(--a1)"/><rect x="28" y="36" width="10" height="4" fill="var(--a2)"/><rect x="40" y="30" width="10" height="4" fill="var(--acento)"/><rect x="14" y="46" width="38" height="2" fill="var(--tinta)"/>',
};
function maquina(j, enLinea = false) {
  const a = el('a', { className: 'maquina', href: enLinea ? `/multi/${j.id}/` : `/juegos/${j.id}/` });
  a.innerHTML = `<svg width="64" height="88" viewBox="0 0 64 88" aria-hidden="true"><rect x="6" y="0" width="52" height="88" rx="4" fill="var(${j.color})"/><rect x="10" y="4" width="44" height="12" fill="var(--pantalla)"/><rect x="12" y="20" width="40" height="36" fill="var(--pantalla)"/>${ARTE[j.id] || ''}<circle cx="22" cy="66" r="4" fill="var(--tinta)"/><circle cx="40" cy="66" r="3" fill="var(--pantalla)"/><circle cx="48" cy="66" r="3" fill="var(--pantalla)"/></svg>`;
  a.append(el('span', { className: 'nombre', textContent: j.nombre }), el('span', { className: 'genero', textContent: j.genero }), enLinea ? el('span', { className: 'costo', textContent: j.tipo === 'duelo' ? '2 jugadores' : `1 a ${j.max} jugadores` }) : precio(j.costo || 1));
  return a;
}
// Costo de una máquina: la moneda plateada y cuántas cuesta.
function precio(n) {
  const c = el('span', { className: 'costo precio' }, el('span', { className: 'ico-moneda' }), el('b', { textContent: String(n) }));
  c.setAttribute('aria-label', `${n} ${n === 1 ? 'moneda' : 'monedas'}`); c.querySelector('.ico-moneda').setAttribute('aria-hidden', 'true');
  return c;
}
async function pintarSalon() {
  const srv = await monedasDeCuenta();
  const doradaLibre = srv ? srv.dorada : dorada.disponible();
  const elegir = $('reto-maquinas'); elegir.textContent = '';
  if (!doradaLibre) {
    $('reto-texto').textContent = 'Ya la usaste. Mañana tienes otra.';
  } else {
    $('reto-texto').textContent = 'Una partida al día en la máquina que elijas.';
    for (const j of RANKEABLES) elegir.append(el('a', { className: 'boton secundario', href: `/juegos/${j.id}/?modo=reto`, textContent: j.nombre }));
  }
  const m = $('maquinas'); m.textContent = '';
  for (const j of JUEGOS) m.append(maquina(j));
  $('equipo').textContent = ''; $('duelos').textContent = '';
  for (const j of MULTI.filter((x) => !x.prueba)) $(j.tipo === 'duelo' ? 'duelos' : 'equipo').append(maquina(j, true));
  pintarUltimos();
  pintarPaseComprado('salon-pase');
}
// Últimos juegos jugados: arriba del Salón para volver a ellos rápido (de tu cuenta o de este teléfono).
async function pintarUltimos() {
  const caja = $('ultimos-caja'); if (!caja) return;
  let p = null; try { p = await leerProgreso(); } catch (_) { p = null; }
  const ids = ((p && p.ultimos) || []).filter((id) => juegoPorId(id) || MULTI.some((m) => m.id === id));
  const u = $('ultimos'); u.textContent = '';
  for (const id of ids) { const j = juegoPorId(id); u.append(j ? maquina(j) : maquina(MULTI.find((m) => m.id === id), true)); }
  caja.classList.toggle('oculto', !ids.length);
}

// ---------- Gran Tabla ----------
let tablaElegida = RANKEABLES[0].id;
const cache = new Map();
async function leerTabla(consulta) {
  if (!cache.has(consulta)) cache.set(consulta, fetch(`/api/tabla?${consulta}`).then((r) => r.json()).catch(() => null));
  return cache.get(consulta);
}
// Un selector compacto (temporada, semana) en lugar de otra fila de botones.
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
  ['semana', 'Semanal', 'ESTA SEMANA', 'Top 30 de la semana.'],
  ['personal', 'Personal', 'TU MEJOR PUNTAJE', 'Tu mejor partida en cada juego.'],
];
let modoTabla = 'competitivo';
let cualSemana = 'actual';
let temporadaElegida = '';
// Una tabla se ve como podio (los 3 primeros) y una lista; tu lugar queda fijo abajo.
const inicial = (n) => (String(n || 'J').trim()[0] || 'J').toUpperCase();
function tono(n) { let h = 0; for (const ch of String(n || '')) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; }
function avatar(nombre, juego) {
  const a = el('span', { className: 'avatar', textContent: juego ? '' : inicial(nombre) });
  if (juego) { const j = juegoPorId(juego); a.classList.add('avatar-maquina'); a.style.background = `var(${(j || {}).color || '--a1'})`; }
  else a.style.background = `hsl(${tono(nombre)} 70% 45%)`;
  a.setAttribute('aria-hidden', 'true'); return a;
}
function premioTexto(p) {
  if (!p) return '';
  const n = (x) => x.toLocaleString('es-MX');
  return [p.monedas && `${n(p.monedas)} monedas`, `${n(p.xp)} XP`, p.doradas && `${p.doradas} ${p.doradas === 1 ? 'dorada' : 'doradas'}`].filter(Boolean).join(' · ');
}
function verPartida(t, f, juego) {
  if (!(f.id && (f.de || t.de))) return null;
  const ver = el('a', { href: `/juegos/${juego}/?modo=ver&de=${f.de || t.de}&id=${f.id}`, textContent: 'Ver', className: 'ver' });
  ver.setAttribute('aria-label', `Ver la partida de ${t.tipo === 'personal' ? nombreDe(juego) : f.nombre_visible || 'Jugador'}`);
  return ver;
}
function miNombre() { const s = cuenta.actual(); return (s && s.perfil && s.perfil.nombre) || null; }
function filasTabla(c, t, vacio) {
  c.textContent = '';
  const juegoTabla = t && t.juego;
  if (!t || !t.activa) { c.append(el('p', { className: 'tabla-vacia', textContent: 'La Gran Tabla aún no está encendida.' })); return; }
  if (!t.filas.length) {
    const v = el('div', { className: 'tabla-vacia' }, el('span', { className: 'trofeo', textContent: '🏆' }), el('p', { textContent: vacio }));
    if (t.tipo !== 'personal' && juegoTabla && juegoPorId(juegoTabla)) v.append(el('a', { className: 'boton', href: `/juegos/${juegoTabla}/`, textContent: t.tipo === 'competitivo' ? 'Jugar con moneda dorada' : 'Jugar' }));
    c.append(v); return;
  }
  const personal = t.tipo === 'personal'; const yo = personal ? null : miNombre();
  const meta = (f, juego) => {
    const partes = [];
    if (!personal && etiquetaDe(f.titulo, f.elite)) partes.push(etiquetaDe(f.titulo, f.elite));
    if (f.creado) partes.push(new Date(f.creado).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: '2-digit' }));
    if ((f.version || 1) < ((juegoPorId(juego) || {}).version || 1)) partes.push('reglas anteriores');
    return partes.join(' · ');
  };
  const nombre = (f, juego) => (personal ? nombreDe(juego) : f.nombre_visible || 'Jugador');
  let mio = null;
  // Podio: 1º al centro, 2º a la izquierda, 3º a la derecha.
  if (!personal) {
    const podio = el('div', { className: 'podio' });
    t.filas.slice(0, 3).forEach((f, i) => {
      const juego = f.juego || t.juego; const esMio = yo && f.nombre_visible === yo; if (esMio) mio = { pos: i + 1, f };
      const lugar = el('div', { className: `podio-lugar lugar-${i + 1}${esMio ? ' mia' : ''}` },
        el('span', { className: 'medalla', textContent: `${i + 1}º` }), avatar(nombre(f, juego)),
        el('strong', { className: 'podio-nombre', textContent: nombre(f, juego) }),
        el('span', { className: 'podio-puntos', textContent: Number(f.puntos).toLocaleString('es-MX') }));
      if (meta(f, juego)) lugar.append(el('span', { className: 'podio-meta', textContent: meta(f, juego) }));
      if (premioTexto(f.premio)) lugar.append(el('span', { className: 'premio-lugar', textContent: premioTexto(f.premio) }));
      const ver = verPartida(t, f, juego); if (ver) lugar.append(ver);
      podio.append(lugar);
    });
    // Lugares del podio aún libres: así el 1º queda siempre al centro.
    for (let i = Math.min(3, t.filas.length); i < 3; i += 1) podio.append(el('div', { className: `podio-lugar lugar-${i + 1} vacio` }, el('span', { className: 'medalla', textContent: `${i + 1}º` }), el('span', { className: 'avatar' }), el('span', { className: 'podio-meta', textContent: 'Lugar libre' })));
    c.append(podio);
  }
  const lista = el('ol', { className: 'ranking' });
  t.filas.forEach((f, i) => {
    if (!personal && i < 3) return;
    const juego = f.juego || t.juego; const esMio = yo && f.nombre_visible === yo; if (esMio && !mio) mio = { pos: i + 1, f };
    const li = el('li', { className: `rank-fila${esMio ? ' mia' : ''}` },
      el('span', { className: 'rank-pos', textContent: personal ? '' : String(i + 1) }), avatar(nombre(f, juego), personal ? juego : null),
      el('span', { className: 'rank-quien' }, el('strong', { textContent: nombre(f, juego) }), meta(f, juego) || premioTexto(f.premio) ? el('small', { textContent: [meta(f, juego), premioTexto(f.premio)].filter(Boolean).join(' · ') }) : ''),
      el('span', { className: 'rank-puntos', textContent: Number(f.puntos).toLocaleString('es-MX') }));
    const ver = verPartida(t, f, juego); li.append(ver || el('span', { className: 'ver vacio' }));
    lista.append(li);
  });
  if (lista.children.length) c.append(lista);
  // Tu lugar, fijo abajo mientras ves la tabla.
  if (!personal && yo) {
    c.append(el('div', { className: `tu-lugar${mio ? '' : ' fuera'}` }, mio
      ? el('span', {}, el('strong', { textContent: `Tú: ${mio.pos}º` }), ` · ${Number(mio.f.puntos).toLocaleString('es-MX')} puntos`)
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
    actividad('personal').catch(() => {});
    let t = null;
    try { t = await fetch('/api/tabla?tipo=personal', { headers: await cuenta.cabeceras() }).then((r) => r.json()); } catch (_) { t = null; }
    if (modoTabla !== 'personal') return;
    if (!t || !t.activa || t.sinCuenta) { personalLocal($('tabla-lista')); return; }
    filasTabla($('tabla-lista'), t, 'Aún no tienes puntajes en la Gran Tabla. ¡Juega una partida!');
    return;
  }
  // Semanal: la semana actual o la pasada, con el premio de cada lugar al cerrar.
  $('tabla-semanas').classList.toggle('oculto', modo !== 'semana');
  if (modo === 'semana') {
    selector($('tabla-semanas'), 'Semana', [['actual', 'Esta semana'], ['pasada', 'Semana pasada']], cualSemana, (v) => { cualSemana = v; cargarTabla(tablaElegida, 'semana'); });
    $('tabla-titulo').textContent = `${cualSemana === 'pasada' ? 'SEMANA PASADA' : 'ESTA SEMANA'} · ${nombreDe(juego).toUpperCase()}`;
    $('tabla-sub').textContent = cualSemana === 'pasada' ? 'Así cerró la semana pasada.' : 'Top 30 de la semana.';
  }
  const t = await leerTabla(`juego=${juego}&tipo=${modo}${modo === 'semana' ? `&cual=${cualSemana}` : ''}${modo === 'competitivo' && temporadaElegida ? `&temporada=${temporadaElegida}` : ''}`);
  if (tablaElegida !== juego || modoTabla !== modo) return;
  // Competitivo: elegir temporada (la actual o una pasada).
  $('tabla-temporadas').classList.toggle('oculto', modo !== 'competitivo' || !t || !(t.temporadas || []).length);
  if (modo === 'competitivo' && t && t.temporada) {
    selector($('tabla-temporadas'), 'Temporada', t.temporadas.map((x) => [String(x.id), `${x.nombre}${x.cerrada ? '' : ' (actual)'}`]), String(t.temporada.id), (v) => { temporadaElegida = v; cargarTabla(tablaElegida, 'competitivo'); });
    $('tabla-titulo').textContent = `${t.temporada.nombre.toUpperCase()} · ${nombreDe(juego).toUpperCase()}`;
    $('tabla-sub').textContent = t.temporada.cerrada ? `Cerró el ${t.temporada.fin}.` : t.temporada.cierre_oficial ? `Top 100 del ${t.temporada.inicio} al ${t.temporada.cierre_corte}. Premios el ${new Date(t.temporada.cierre_oficial).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}.` : `Top 100 desde el ${t.temporada.inicio}.`;
  }
  const vacio = { competitivo: `Nadie ha usado su moneda dorada en ${nombreDe(juego)}. ¿Serás el primero?`, libre: `Aún no hay partidas en ${nombreDe(juego)}. ¿Serás el primero?`, semana: cualSemana === 'pasada' ? 'Nadie jugó esta máquina la semana pasada.' : 'Nadie ha marcado puntos esta semana. ¿Serás el primero?' }[modo];
  filasTabla($('tabla-lista'), t, vacio);
}

// ---------- Repeticiones ----------
let filtroRepes = '';
// Las mejores partidas de la moneda dorada de hoy (una por máquina). Las usa Repeticiones y Genesis TV.
async function pintarMejoresDeHoy(c) {
  const t = await leerTabla('tipo=hoy');
  c.textContent = '';
  if (!t || !t.activa || !t.filas.length) { c.append(el('p', { className: 'sub', textContent: 'Cuando alguien use su moneda dorada hoy, aquí verás la mejor partida de cada máquina.' })); return; }
  for (const f of t.filas) {
    const fila = el('div', { className: 'fila-repe' });
    fila.append(el('p', {}, el('strong', { textContent: nombreDe(f.juego) }), ` · ${f.nombre_visible || 'Jugador'} · ${f.puntos} puntos`));
    fila.append(el('div', { className: 'acciones' }, el('a', { className: 'boton secundario', href: `/juegos/${juegoPorId(f.juego) ? juegoPorId(f.juego).id : f.juego}/?modo=ver&de=retos&id=${f.id}`, textContent: 'Ver la partida' })));
    c.append(fila);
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
  if (!ver.length) { c.append(el('p', { textContent: 'Aún no tienes partidas guardadas. Juega una en el Salón.' })); return; }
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
const SERVICIOS = [['cuenta', 'Cuenta'], ['libros', 'Libros'], ['tv', 'TV'], ['coleccionables', 'Coleccionables'], ['creadores', 'Creadores'], ['apoyos', 'Apoyos'], ['comunidad', 'Comunidad']];
let servicio = 'cuenta';
// La pestaña Equipo solo aparece para las cuentas del equipo de Genesis.
let equipo = false;
const actualizarEquipo = () => esDelEquipo().then((x) => { if (x !== equipo) { equipo = x; if (servicio === 'equipo' && !x) servicio = 'cuenta'; abrirServicio(); } }).catch(() => {});
function abrirServicio(s = servicio) {
  servicio = s;
  const lista = equipo ? [...SERVICIOS, ['equipo', 'Equipo']] : SERVICIOS;
  chips($('servicios'), lista, s, (v) => abrirServicio(v));
  for (const [x] of [...SERVICIOS, ['equipo']]) $(`s-${x}`).classList.toggle('oculto', x !== s);
  if (s === 'equipo') pintarEquipo();
  if (s === 'cuenta') { pintarNumeros(); pintarPaseComprado('perfil-pase'); }
  if (s === 'tv') pintarMejoresDeHoy($('tv-cuerpo'));
  if (s === 'coleccionables') { pintarColeccion(); actividad('vitrina').catch(() => {}); }
  if (s === 'comunidad') actividad('comunidad').catch(() => {});
  if (s === 'libros') pintarMisLibros();
  if (s === 'creadores') pintarCreadores();
  if (s === 'apoyos') pintarApoyos();
}
// Coleccionables: filtros en listas desplegables (grupo, cuáles mostrar y orden).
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
  if (!lista.length) c.append(el('p', { className: 'sub', textContent: mostrarColeccion === 'ganadas' ? 'Aún no ganas insignias aquí.' : '¡Ya tienes todas!' }));
  for (const x of lista) {
    const tiene = Boolean(ganados[x.id]);
    const d = el('div', { className: `insignia${tiene ? ' alcanzada' : ' bloqueada'}` });
    d.style.setProperty('--color', COLOR_DIFICULTAD[x.dificultad] || 'var(--a1)');
    // Siempre dice lo que pide; la ganada se ilumina.
    d.append(medalla(x, tiene), el('strong', { textContent: x.nombre }),
      el('span', { className: tiene ? 'logro' : 'vacia', textContent: !tiene && x.pronto ? `Próximamente · ${x.como}` : !tiene && x.otorga ? `La otorga el equipo · ${x.como}` : x.como }),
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
  if (!cuenta.actual()) { c.append(el('p', { className: 'sub', textContent: 'Entra a tu cuenta para ver cuántas personas ven tus partidas.' })); return; }
  let v = null; try { v = await (await fetch('/api/vista', { headers: await cuenta.cabeceras() })).json(); } catch (_) { v = null; }
  if (!v || !v.activo || v.sinCuenta) { c.append(el('p', { className: 'sub', textContent: 'Aún no se pueden contar las vistas.' })); return; }
  c.append(el('p', { textContent: `${v.total} vistas en total · ${v.estaSemana} esta semana · ${v.porPagar} XP te llegan el lunes.` }));
  if (!v.filas.length) { c.append(el('p', { className: 'sub', textContent: 'Todavía nadie ha visto tus partidas. Comparte tu mejor repetición.' })); return; }
  const tb = el('table', { className: 'tabla' });
  for (const f of v.filas) { const tr = tb.insertRow(); tr.insertCell().textContent = `${nombreDe(f.juego)} · ${f.puntos} puntos`; tr.insertCell().textContent = `${f.vistas} ${f.vistas === 1 ? 'vista' : 'vistas'}`; }
  c.append(tb);
}
async function pintarNumeros() {
  const c = $('numeros'); c.textContent = '';
  c.append(el('p', { textContent: `${bolsa().saldo} monedas esta semana · moneda dorada ${dorada.disponible() ? 'disponible' : 'usada hoy'}` }));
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
  for (const j of [...JUEGOS, ...MULTI.filter((m) => m.tipo === 'equipo' && !m.prueba)]) { const x = t[j.id] || { partidas: 0, mejor: 0 }; const tr = tb.insertRow(); tr.insertCell().textContent = j.nombre; tr.insertCell().textContent = x.partidas; tr.insertCell().textContent = x.partidas ? x.mejor : '—'; }
  const srv = await monedasDeCuenta();
  c.textContent = '';
  c.append(el('p', { textContent: `${srv ? srv.saldo : bolsa().saldo} monedas esta semana · moneda dorada ${(srv ? srv.dorada : dorada.disponible()) ? 'disponible' : 'usada hoy'}${srv ? ' · se guardan en tu cuenta' : ''}` }));
  c.append(tb, el('p', { className: 'sub', textContent: deCuenta ? 'Estos números se guardan en tu cuenta y se ven en cualquier teléfono donde entres.' : 'Estos números viven en este teléfono. Entra a tu cuenta para guardarlos en ella.' }));
}
function verForm(id) { $('f-crear').classList.toggle('oculto', id !== 'f-crear'); $('f-entrar').classList.toggle('oculto', id !== 'f-entrar'); }
function pintarPerfil(p) {
  const c = $('perfil-cuerpo'); c.textContent = '';
  if (!p) { c.append(el('p', { textContent: 'Juegas como invitado: tus monedas viven en este teléfono.' })); verForm('f-crear'); return; }
  verForm(null);
  c.append(el('p', { textContent: `Hola, ${p.nombre}. Tu moneda dorada y tus marcas de la semana entran a la Gran Tabla con este nombre.` }));
  const b = el('button', { className: 'boton secundario', type: 'button', textContent: 'Cerrar sesión' });
  b.addEventListener('click', () => { cuenta.salir(); $('perfil-aviso').textContent = 'Cerraste sesión.'; pintarPerfil(null); pintarSalon(); refrescarBarra(); actualizarEquipo(); });
  c.append(el('a', { className: 'boton', href: '/jugador/', textContent: 'Ver mi perfil público' }), b);
}
document.querySelectorAll('[data-ir]').forEach((b) => b.addEventListener('click', () => { $('perfil-aviso').textContent = ''; verForm(b.dataset.ir); }));
for (const [id, accion] of [['f-crear', (d) => cuenta.crear(d.get('nombre'), d.get('correo'), d.get('clave'))], ['f-entrar', (d) => cuenta.entrar(d.get('correo'), d.get('clave'))]]) {
  $(id).addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const boton = ev.target.querySelector('button[type=submit]'); boton.disabled = true; $('perfil-aviso').textContent = 'Un momento…';
    try { const p = await accion(new FormData(ev.target)); ev.target.reset(); $('perfil-aviso').textContent = ''; pintarPerfil(p); unirAlEntrar().catch(() => {}).finally(() => { pintarNumeros(); pintarSalon(); refrescarBarra(); actualizarEquipo(); }); }
    catch (err) { $('perfil-aviso').textContent = err.message; }
    finally { boton.disabled = false; }
  });
}

visitaDelDia().catch(() => {}).finally(() => refrescarBarra());
prepararLector(() => { if (servicio === 'libros') pintarMisLibros(); });
prepararCanje();
actualizarEquipo();
document.querySelectorAll('[data-servicio]').forEach((a) => a.addEventListener('click', () => { servicio = a.dataset.servicio; }));
pintarSalon();
pintarPerfil((cuenta.actual() || {}).perfil || null);
cuenta.perfil().then((p) => pintarPerfil(p)).catch(() => {});
banner($('banner'));
// Reportar un error: el jugador elige dónde pasó y cuenta qué pasó.
{ const sel = $('reporte-juego'); const f = $('f-reporte');
  if (sel && f) {
    sel.append(el('option', { value: '', textContent: 'Elige…' }));
    const grupo = (etiqueta, l) => { const g = el('optgroup', { label: etiqueta }); for (const [v, t] of l) g.append(el('option', { value: v, textContent: t })); sel.append(g); };
    grupo('Máquinas', JUEGOS.map((j) => [j.id, j.nombre]));
    grupo('En línea', MULTI.map((m) => [m.id, m.nombre]));
    grupo('Genesis', [['salon', 'Salón'], ['tabla', 'Gran Tabla'], ['tv', 'TV'], ['mercado', 'Mercado'], ['perfil', 'Perfil'], ['otro', 'Otro']]);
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
// Mapa de la G: los nombres de los juegos salen del catálogo.
{ const nombres = (l) => { const n = l.map((x) => x.nombre); return n.length > 1 ? `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}` : n.join(''); };
  const poner = (id, l) => { const e = $(id); if (e && l.length) e.textContent = nombres(l); };
  poner('mapa-arcade', JUEGOS); poner('mapa-equipo', MULTI.filter((m) => m.tipo === 'equipo')); poner('mapa-duelos', MULTI.filter((m) => m.tipo === 'duelo')); }
mostrar();
