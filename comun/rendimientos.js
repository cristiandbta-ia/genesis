// Perfil › Creadores: cómo rinde cada videojuego y libro que publicaste, y tus ventas en su propia tarjeta.
// Los datos salen de GET /api/creadores?rendimientos=1 (api/_lib/rendimientos.js). Lo que no se mide no sale.
import { promedio } from './estrellas.js';
import { POR_JUGAR } from './por-jugar.js';

const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null) n.append(h);
  return n;
};
const cifra = (n) => (n > 0 && n < 0.01 ? '<0.01' : Number(n || 0).toLocaleString('es-MX', { maximumFractionDigits: 2 }));
const plata = (n) => el('span', { className: 'cifra-moneda' }, el('span', { className: 'ico-moneda', 'aria-hidden': 'true' }), el('b', { textContent: cifra(n) }), el('span', { className: 'solo-lector', textContent: ' de plata' }));
const boton = (textContent, alTocar) => { const b = el('button', { type: 'button', className: 'boton secundario', textContent }); b.addEventListener('click', alTocar); return b; };
const ETAPA = { demo: 'Demo', qa: 'QA', lanzamiento: 'Lanzado' };

// Cuadros con una cifra grande y su nombre. Cada dato: [valor, nombre] o [valor, nombre, true] si es plata.
export const cuadros = (datos) => el('dl', { className: 'rinde-cuadros' }, ...datos.map(([n, nombre, enPlata]) => el('div', {}, el('dt', { textContent: nombre }), el('dd', {}, enPlata ? plata(n) : cifra(n)))));
const datosDe = (datos) => (datos.length ? el('dl', { className: 'rinde-datos' }, ...datos.map(([n, nombre, enPlata]) => el('div', {}, el('dt', { textContent: nombre }), el('dd', {}, enPlata ? plata(n) : cifra(n))))) : el('p', { className: 'sub', textContent: 'Aún sin datos' }));
const uno = (n, singular, plural) => (n === 1 ? singular : plural);

function fila({ imagen, clase = '', titulo, enlace, nota, extra, datos, dinero, mas }) {
  const cara = el('span', { className: `rinde-cara ${imagen ? '' : clase}`.trim(), 'aria-hidden': 'true' }); if (imagen) cara.style.backgroundImage = `url("${imagen}")`;
  return el('li', { className: 'rinde-fila' }, cara, el('div', {},
    el('p', { className: 'rinde-titulo' }, enlace ? el('a', { href: enlace, textContent: titulo }) : el('strong', { textContent: titulo }), nota ? el('span', { className: 'rinde-nota', textContent: nota }) : null), extra, datosDe(datos), dinero ? datosDe(dinero) : null, mas));
}
const filaJuego = (p) => fila({ imagen: p.imagen, clase: 'rinde-juego', titulo: p.titulo, enlace: `/#incubadora-${p.id}`, nota: ETAPA[p.etapa],
  datos: [[p.accesos, uno(p.accesos, 'probó la demo', 'probaron la demo')], [p.hype, 'Hype'], [p.wishlist, 'en wishlist']],
  dinero: [...(POR_JUGAR.visible ? [] : [[p.generado, 'generado', true], [p.reparto, 'reparto', true]]), [p.ganado, 'ganado', true], [p.publicidad, 'para publicidad', true]], mas: porJugar(p.porJugar) });
// Lo que deja cada partida. No se ve hasta que se cobre por jugar (comun/por-jugar.js).
const porJugar = (j) => (POR_JUGAR.visible && j ? el('div', { className: 'rinde-jugar' }, el('p', { className: 'rinde-nota', textContent: 'Por jugar' }),
  datosDe([[j.partidas, uno(j.partidas, 'partida', 'partidas')], [j.jugadores, uno(j.jugadores, 'jugador', 'jugadores')], [j.cobrado, 'cobrado', true]]),
  datosDe([[j.creador, `creador (${POR_JUGAR.creador} %)`, true], [j.hype, `comunidad (${POR_JUGAR.hype} %)`, true], [j.genesis, `Génesis (${POR_JUGAR.genesis} %)`, true]])) : null);
const filaLibro = (l) => fila({ clase: 'rinde-libro', titulo: l.titulo, nota: l.retirado ? 'Retirado' : '', extra: promedio(l),
  datos: [[l.lectores, uno(l.lectores, 'lector', 'lectores')], [l.terminaron, uno(l.terminaron, 'lo terminó', 'lo terminaron')], [l.precio, 'precio', true]],
  dinero: [[l.vendido, 'vendido', true], [l.comision, 'comisión', true], [l.ganado, 'ganado', true]] });

const PRIMEROS = 5;
// Una lista con sus primeros renglones y un botón para ver los demás.
function lista(filas, cuantos = PRIMEROS) {
  const ol = el('ul', { className: 'rinde-lista' }, ...filas.slice(0, cuantos)); const caja = el('div', {}, ol);
  if (filas.length > cuantos) { const b = boton(`Ver los ${filas.length}`, () => { ol.append(...filas.slice(cuantos)); b.remove(); }); caja.append(b); }
  return caja;
}
export function partesDeRendimiento(r) {
  const titulo = (textContent) => el('h3', { className: 'rinde-parte', textContent });
  return [titulo('Tus videojuegos'), r.juegos.length ? lista(r.juegos.map(filaJuego)) : el('p', { className: 'sub' }, 'Aún no publicas videojuegos. ', el('a', { href: '#incubadora', textContent: 'Ir a la Incubadora' })),
    titulo('Tus libros'), r.libros.length ? lista(r.libros.map(filaLibro)) : el('p', { className: 'sub', textContent: 'Aún no publicas libros.' })];
}

// ---------- Perfil › Apoyos: lo que te deja cada juego al que diste Hype y, aparte, tus otras participaciones. ----------
const ETAPAS = { idea: 'Idea', prototipo: 'Prototipo', produccion: 'Producción', ...ETAPA };
export function partesDeApoyos(apoyos) {
  // La base guarda lo ganado por juego, sin separar por origen: quien también tiene otras participaciones ve su total.
  const filaApoyo = (x) => fila({ clase: 'rinde-juego', titulo: x.titulo || 'Juego', enlace: `/#incubadora-${x.id}`, nota: ETAPAS[x.etapa] || '',
    datos: [[x.pct, '% tuyo'], [x.ganado, x.hype && x.soloHype ? 'ganado por tu Hype' : 'ganado', true]] });
  const partes = []; const grupo = (nombre, l) => { if (l.length) partes.push(el('h3', { className: 'rinde-parte', textContent: nombre }), lista(l.map(filaApoyo), 10)); };
  grupo('Juegos con tu Hype', apoyos.filter((x) => x.hype)); grupo('Otras participaciones', apoyos.filter((x) => !x.hype));
  return partes;
}

// ---------- Ventas: los coleccionables que vendiste, un renglón por objeto. Los libros y los juegos van por título, arriba. ----------
const TIPO = { arte: ['Arte y audio', 'Arte'], objetos: ['Objetos', 'Objeto'] };
const PASO = 10;
function filaVenta(v) {
  const linea = (texto, n, clase = '') => el('span', { className: clase }, `${texto} `, plata(n));
  return el('li', { className: 'venta-fila' }, el('div', {}, el('strong', { textContent: v.nombre }), el('span', { className: 'sub', textContent: v.vendidos ? `${cifra(v.vendidos)} ${uno(v.vendidos, 'vendido', 'vendidos')}` : 'Reventas' })),
    el('div', { className: 'venta-cuenta' }, v.vendidos ? linea('Vendido', v.vendido) : null, v.comision ? linea('Comisión', v.comision) : null, v.alAutor ? linea('Al autor', v.alAutor) : null, v.regalias ? linea('Regalías', v.regalias) : null, linea('Te quedó', v.neto, 'venta-neto')));
}
export function tarjetaVentas(r) {
  const t = el('section', { className: 'tarjeta', id: 'creador-ventas' }, el('p', { className: 'etiqueta', textContent: 'VENTAS' }));
  if (!r.ventas.length) { t.append(el('p', { className: 'sub', textContent: 'Aún no vendes coleccionables.' })); return t; }
  const tipos = Object.keys(TIPO).filter((k) => r.totales[k]); let elegido = 'todas'; let cuantas = PASO;
  const chips = el('div', { className: 'chips', role: 'group', 'aria-label': 'Qué ventas ver' }); const cuerpo = el('div', { 'aria-live': 'polite' });
  const pintar = () => {
    chips.textContent = ''; cuerpo.textContent = '';
    if (tipos.length > 1) for (const k of ['todas', ...tipos]) {
      const b = el('button', { type: 'button', className: `chip${k === elegido ? ' activo' : ''}`, textContent: k === 'todas' ? 'Todas' : TIPO[k][0], 'aria-pressed': String(k === elegido) });
      b.addEventListener('click', () => { elegido = k; cuantas = PASO; pintar(); chips.querySelector('.activo').focus(); }); chips.append(b);
    }
    const s = r.totales[elegido]; const l = r.ventas.filter((v) => elegido === 'todas' || v.tipo === elegido);
    cuerpo.append(cuadros([[s.vendidos, uno(s.vendidos, 'coleccionable vendido', 'coleccionables vendidos')], [s.vendido, 'vendido', true], [s.comision, 'comisión', true],
      ...(s.alAutor ? [[s.alAutor, 'a los autores', true]] : []), ...(s.regalias ? [[s.regalias, 'regalías', true]] : []), [s.neto, 'te quedó', true]]),
    el('ul', { className: 'rinde-lista' }, ...l.slice(0, cuantas).map(filaVenta)));
    if (l.length > cuantas) cuerpo.append(boton('Ver más', () => { cuantas += PASO; pintar(); }));
  };
  t.append(chips, cuerpo); pintar(); return t;
}

// Llena la tarjeta del creador («dentro») y pone sus ventas en la suya («ventas»). Quien no es creador solo ve lo que ya tenga.
export async function pintarRendimientos(api, { dentro = null, ventas, aparte = null }) {
  if (dentro) { dentro.textContent = ''; dentro.append(el('p', { className: 'sub', textContent: 'Cargando…' })); }
  let r; try { r = await api('/api/creadores?rendimientos=1'); } catch (_) { r = null; }
  if (dentro) dentro.textContent = ''; ventas.textContent = '';
  if (!r || !r.activo) { if (dentro) dentro.append(el('p', { className: 'sub', textContent: 'No se pudo cargar tu rendimiento.' }), boton('Intentar otra vez', () => pintarRendimientos(api, { dentro, ventas, aparte }))); return; }
  if (dentro) dentro.append(...partesDeRendimiento(r));
  else if (aparte && (r.juegos.length || r.libros.length)) aparte.append(el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'TU RENDIMIENTO' }), ...partesDeRendimiento(r)));
  if (dentro || r.ventas.length) ventas.append(tarjetaVentas(r));
}
