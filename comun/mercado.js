// Mercado (Biblioteca, Tienda, Bazar, Juegos), tus libros en Perfil y el espacio de Creadores.
import { pintarVenderArte, pintarArteBazar, panelArteRevision } from './arte-venta.js';
import { cuenta } from './genesis.js';
import { avisarProgreso, aviso } from './avisos.js';
import { refrescarBarra } from './barra.js';
import { abrir as abrirLibro, prepararPantalla } from './lector.js';
import { JUEGOS } from '../juegos/catalogo.js';
import { MULTI } from '../multi/catalogo.js';
import { calabazaSVG } from '../multi/querencia/calabaza-svg.js';
import { ROLES, PERSONAJES, rarezaActual } from './progreso.js';
import { pintarTiendaMonedas } from './tienda.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null) n.append(h);
  return n;
};
// Un monto en plata: el ícono y el número (sin la palabra «de plata»; el lector de pantalla sí la dice).
const cifraPlata = (n, clase = '') => el('span', { className: `cifra-moneda ${clase}`.trim() }, el('span', { className: 'ico-moneda', 'aria-hidden': 'true' }), el('b', { textContent: String(n) }), el('span', { className: 'solo-lector', textContent: ' de plata' }));
async function api(ruta, cuerpo) {
  const r = await fetch(ruta, cuerpo ? { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify(cuerpo) } : { headers: await cuenta.cabeceras() });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'No se pudo. Inténtalo de nuevo.'), j);
  return j;
}
const portada = (titulo) => {
  const s = el('span'); s.innerHTML = `<svg width="56" height="76" viewBox="0 0 56 76" aria-hidden="true"><rect x="2" y="2" width="52" height="72" rx="4" fill="var(--panel)" stroke="var(--a1)" stroke-width="3"/><circle cx="28" cy="30" r="11" fill="var(--a2)"/><rect x="24" y="25" width="8" height="11" fill="var(--pantalla)"/><rect x="10" y="52" width="36" height="5" fill="var(--a1)"/><rect x="15" y="61" width="26" height="3" fill="var(--suave)"/></svg>`;
  s.setAttribute('title', titulo); return s;
};

// ---------- Mercado ----------
const PARTES = [['biblioteca', 'Biblioteca'], ['tienda', 'Tienda'], ['bazar', 'Bazar'], ['juegos', 'Juegos']];
let parte = 'biblioteca';
export function abrirMercado(chips, p = parte) {
  parte = p;
  chips($('mercado-subs'), PARTES, p, (v) => abrirMercado(chips, v));
  for (const [x] of PARTES) $(`m-${x}`).classList.toggle('oculto', x !== p);
  if (p === 'biblioteca') pintarBiblioteca();
  if (p === 'bazar') pintarBazar();
  if (p === 'tienda') pintarTiendaMonedas();
}

// ---------- Bazar ----------
// Objetos de los juegos que venden y compran los jugadores, en 4 monedas. Filtros por juego, rareza y moneda.
const RAREZA = { comun: ['Común', 'var(--suave)'], 'poco-comun': ['Poco común', 'var(--acento)'], rara: ['Rara', 'var(--a2)'], epica: ['Épica', 'var(--a1)'], legendaria: ['Legendaria', 'var(--a3)'], mitica: ['Mítica', '#C77DFF'], magnifica: ['Magnífica', '#FFD84A'] };
const MONEDA = { comun: ['Plata', 'plata'], dorada: ['Doradas', 'moneda dorada'], diamante: ['Diamantes', 'diamante'], bq: ['BitQuest (BQ)', 'BQ'] };
const filtrosBazar = { juego: '', rareza: '', moneda: '', orden: 'recientes' };
const nombreJuego = (id) => ([...JUEGOS, ...MULTI].find((j) => j.id === id) || { nombre: { otro: 'Otro', arte: 'Arte (Pegaso)', audio: 'Audio (Nigromante)' }[id] || id }).nombre;
function icoMoneda(m) {
  if (m === 'bq') return el('img', { className: 'ico-bq', src: '/comun/img/bq.png', alt: '' });
  if (m === 'diamante') return el('span', { className: 'ico-diamante', 'aria-hidden': 'true', textContent: '💎' });
  return el('span', { className: m === 'dorada' ? 'ico-moneda dorada-mini' : 'ico-moneda', 'aria-hidden': 'true' });
}
const cifra = (n, m) => Number(n).toLocaleString('es-MX', { maximumFractionDigits: m === 'bq' ? 8 : 2 });
const precioDe = (n, m) => el('span', { className: 'precio-baz', title: `${cifra(n, m)} ${MONEDA[m][1]}` }, icoMoneda(m), ` ${cifra(n, m)}`);
// Coleccionable: número de ejemplar, código y autor; «Historial» muestra dueños y precios de la pieza.
function datosColeccionable(x, pieza) {
  if (!x) return null;
  const chip = (t, clase = '') => el('span', { className: `chip-baz${clase}`, textContent: t });
  const caja = el('div', { className: 'coleccionable' },
    el('div', { className: 'chips-baz' },
      chip('Coleccionable', ' col'),
      chip(x.copias == null ? `Nº ${x.ejemplar || '?'}` : x.ejemplar ? `${x.ejemplar}/${x.copias}` : `de ${x.copias}`, ' num'),
      x.altura ? chip(`${x.altura} cm`) : null,
      x.codigo ? chip(x.codigo, ' codigo') : null),
    el('p', { className: 'sub' }, x.tipo === 'calabaza' ? 'Cultivada por ' : 'De ', el('a', { href: `/jugador/?u=${x.autor}`, textContent: x.autorNombre })));
  const hist = el('div', { className: 'coleccionable-historial', hidden: true });
  const b = el('button', { type: 'button', className: 'enlace-baz', textContent: 'Historial' });
  b.addEventListener('click', async () => {
    if (!hist.hidden) { hist.hidden = true; return; }
    hist.hidden = false; hist.textContent = 'Un momento…';
    try {
      const d = await api(`/api/biblioteca?bazar=pieza&id=${pieza}`); hist.textContent = '';
      const fechaH = (f) => new Date(f).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
      if (d.origen) hist.append(el('p', { className: 'sub' }, `${fechaH(d.origen.fecha)} · Cultivada${d.origen.granja ? ` en «${d.origen.granja}»` : ''} por `, el('a', { href: `/jugador/?u=${d.origen.granjero}`, textContent: d.origen.granjeroNombre }), `, ${d.origen.lugar}º lugar del concurso #${d.origen.concurso}, y llevada de Querencia a Genesis por ${Number(d.origen.oro || 0).toLocaleString('es-MX')} de oro`));
      if (!d.historial.length) hist.append(el('p', { className: 'sub', textContent: 'Aún no cambia de dueño.' }));
      for (const h of d.historial) hist.append(el('p', { className: 'sub' }, `${new Date(h.fecha).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })} · ${h.tipo === 'primera' ? 'Primera venta' : h.tipo === 'venta' ? 'Venta' : 'Reventa'}: `, el('a', { href: `/jugador/?u=${h.vendedor}`, textContent: h.vendedorNombre }), ' → ', el('a', { href: `/jugador/?u=${h.comprador}`, textContent: h.compradorNombre }), ' · ', precioDe(h.precio, h.moneda), h.regalia ? ` · ${cifra(h.regalia, h.moneda)} al autor` : ''));
      hist.append(el('p', { className: 'sub' }, 'Hoy es de ', el('a', { href: `/jugador/?u=${d.pieza.dueno}`, textContent: d.pieza.duenoNombre }), '.'));
    } catch (err) { hist.textContent = err.message; }
  });
  caja.append(b, hist);
  return caja;
}
const etiquetaRareza = (r) => { const [t, c] = RAREZA[rarezaActual(r)] || RAREZA.comun; const s = el('span', { className: 'rareza', textContent: t }); s.style.setProperty('--color', c); return s; };

// Tarjeta de un objeto del Bazar: su imagen a la izquierda (la calabaza con su medalla, o el ícono de su rareza),
// nombre, rareza y descripción a la derecha, y abajo el precio con su botón.
const CAJA = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 18 24 10l16 8v18l-16 8-16-8Z" fill="currentColor" opacity=".18"/><path d="M8 18 24 26l16-8M24 26v18M8 18 24 10l16 8v18l-16 8-16-8Z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/></svg>';
function tarjetaObjeto({ objeto, coleccionable: col, pieza, linea }, pie) {
  const [, color] = RAREZA[rarezaActual(objeto.rareza)] || RAREZA.comun;
  const img = el('div', { className: 'img-baz' }); img.style.setProperty('--color', color);
  img.innerHTML = col && col.tipo === 'calabaza' ? calabazaSVG({ lugar: col.lugar, clase: col.clase }, 96) : CAJA;
  const desc = (col && col.descripcion) || objeto.descripcion;
  const t = el('article', { className: 'objeto-baz' }, img,
    el('div', { className: 'info-baz' },
      el('div', { className: 'titulo-baz' }, el('strong', { textContent: objeto.nombre }), etiquetaRareza(objeto.rareza)),
      linea, desc ? el('p', { className: 'desc-baz', textContent: desc }) : null, datosColeccionable(col, pieza)));
  t.style.setProperty('--color', color);
  if (pie) t.append(el('div', { className: 'pie-baz' }, ...pie));
  return t;
}

export async function pintarBazar() {
  const c = $('bazar-cuerpo'); if (!c) return;
  pintarArteBazar();
  let d; try { d = await api('/api/biblioteca?bazar=1'); } catch (_) { d = null; }
  c.textContent = '';
  if (!d || !d.activo) { c.append(el('section', { className: 'tarjeta' }, el('p', { className: 'sub', textContent: 'El Bazar no está disponible ahora.' }))); return; }
  if (d.nino) { c.append(el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'BAZAR' }), el('p', { textContent: 'El Bazar es para cuentas de adulto.' }))); return; }
  // Filtros.
  const juegos = [...new Set([...d.ventas.map((v) => v.objeto.juego), ...d.bolsaDeObjetos.map((x) => x.objeto.juego)])];
  const opcionesJuego = [['', 'Todos los juegos'], ...[...JUEGOS, ...MULTI].map((j) => [j.id, j.nombre]), ...juegos.filter((j) => ![...JUEGOS, ...MULTI].some((x) => x.id === j)).map((j) => [j, nombreJuego(j)])];
  const select = (clave, opciones, etiqueta) => {
    const s = el('select', { id: `bazar-${clave}` });
    for (const [v, t] of opciones) s.append(el('option', { value: v, textContent: t, selected: v === filtrosBazar[clave] }));
    s.addEventListener('change', () => { filtrosBazar[clave] = s.value; pintarBazar(); });
    return el('label', {}, etiqueta, s);
  };
  const filtros = el('div', { className: 'filtros filtros-cuentas' },
    select('juego', opcionesJuego, 'Juego'), select('rareza', [['', 'Todas'], ...Object.entries(RAREZA).map(([k, [t]]) => [k, t])], 'Rareza'),
    select('moneda', [['', 'Todas'], ...Object.entries(MONEDA).filter(([k]) => !d.monedas || d.monedas.includes(k)).map(([k, [t]]) => [k, t])], 'Moneda'),
    select('orden', [['recientes', 'Más nuevos'], ['barato', 'Precio menor'], ['caro', 'Precio mayor'], ['rareza', 'Más raros']], 'Ordenar'));
  const pasa = (o) => (!filtrosBazar.juego || o.juego === filtrosBazar.juego) && (!filtrosBazar.rareza || o.rareza === filtrosBazar.rareza);
  const orden = Object.keys(RAREZA);
  let ventas = d.ventas.filter((v) => pasa(v.objeto) && (!filtrosBazar.moneda || v.moneda === filtrosBazar.moneda));
  if (filtrosBazar.orden === 'barato') ventas.sort((a, b) => a.precio - b.precio); else if (filtrosBazar.orden === 'caro') ventas.sort((a, b) => b.precio - a.precio);
  else if (filtrosBazar.orden === 'rareza') ventas.sort((a, b) => orden.indexOf(b.objeto.rareza) - orden.indexOf(a.objeto.rareza));
  const t = el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'BAZAR' }), el('p', { className: 'sub', textContent: `Objetos de los juegos y coleccionables. Genesis se queda el ${Math.round(d.comision * 100)} % de cada venta; en la reventa de un coleccionable, su autor recibe el ${Math.round((d.regalia || 0.05) * 100)} %. Lo que está a la venta no se puede mover ni vender dos veces.` }), filtros);
  if (d.saldos) t.append(el('p', { className: 'saldos-baz' }, 'Tienes: ', ...Object.keys(MONEDA).filter((m) => d.saldos[m] !== null).flatMap((m, i) => [i ? ' · ' : '', precioDe(d.saldos[m], m)])));
  const aviso = el('p', { className: 'sub', role: 'status' });
  if (!ventas.length) t.append(el('p', { className: 'sub', textContent: d.ventas.length ? 'Nada coincide con estos filtros.' : 'Aún no hay objetos a la venta.' }));
  const lista = el('div', { className: 'lista-baz' });
  for (const v of ventas) {
    const boton = v.mia ? botonBazar('Quitar de la venta', { accion: 'bazar-quitar', venta: v.id }, aviso) : d.cuenta ? botonBazar('Comprar', { accion: 'bazar-comprar', venta: v.id }, aviso, 'boton') : null;
    lista.append(tarjetaObjeto({ objeto: v.objeto, coleccionable: v.coleccionable, pieza: v.pieza,
      linea: el('p', { className: 'sub', textContent: `${nombreJuego(v.objeto.juego)} · ${v.mia ? 'tu venta' : 'vende '}` }, v.mia ? '' : el('a', { href: `/jugador/?u=${v.vendedorId}`, textContent: v.vendedor })) },
    [el('div', { className: 'precio-grande-baz' }, el('span', { className: 'sub', textContent: 'Precio' }), precioDe(v.precio, v.moneda)), boton]));
  }
  if (!d.cuenta) t.append(el('a', { className: 'boton secundario', href: '#perfil', textContent: 'Entra para comprar y vender' }));
  t.append(lista, aviso); c.append(t);
  c.append(tarjetaMonedas(d));
  // Tu bolsa de objetos: lo que tienes y lo que puedes poner a la venta.
  if (d.cuenta) {
    const tb = el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'TU BOLSA DE OBJETOS' }));
    const mios = d.bolsaDeObjetos.filter((x) => pasa(x.objeto));
    if (!mios.length) tb.append(el('p', { className: 'sub', textContent: d.bolsaDeObjetos.length ? 'Nada coincide con estos filtros.' : 'Aún no tienes objetos. Se consiguen crafteando en los juegos.' }));
    const av = el('p', { className: 'sub', role: 'status' });
    for (const x of mios) {
      const linea = el('p', { className: 'sub', textContent: nombreJuego(x.objeto.juego) });
      let fila;
      if (x.venta) fila = tarjetaObjeto({ objeto: x.objeto, coleccionable: x.coleccionable, pieza: x.id, linea }, [el('span', { className: 'estado-baz', textContent: 'En venta' }), botonBazar('Quitar de la venta', { accion: 'bazar-quitar', venta: x.venta }, av)]);
      else {
        fila = tarjetaObjeto({ objeto: x.objeto, coleccionable: x.coleccionable, pieza: x.id, linea });
        const moneda = el('select', { 'aria-label': `Moneda para ${x.objeto.nombre}` }, ...Object.entries(MONEDA).filter(([k]) => !d.monedas || d.monedas.includes(k)).map(([k, [t2]]) => el('option', { value: k, textContent: t2 })));
        const precio = el('input', { type: 'number', min: 0.00000001, step: 'any', placeholder: 'Precio', 'aria-label': `Precio de ${x.objeto.nombre}` });
        const vender = el('button', { type: 'button', className: 'boton secundario', textContent: 'Vender' });
        vender.addEventListener('click', () => accionBazar({ accion: 'bazar-vender', objeto: x.id, moneda: moneda.value, precio: Number(precio.value) }, av, vender));
        fila.append(el('div', { className: 'pie-baz vender-baz' }, moneda, precio, vender));
      }
      tb.append(fila);
    }
    tb.append(av); c.append(tb);
  }
  // Bolsa interna de Genesis: solo la ven los fundadores (el servidor no la manda a nadie más).
  if (!d.bolsaInterna) return;
  const bi = d.bolsaInterna;
  c.append(el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'BOLSA DE GENESIS · SOLO FUNDADORES' }),
    el('p', { className: 'saldos-baz' }, ...Object.keys(MONEDA).flatMap((m, i) => [i ? ' · ' : '', precioDe(bi[m] || 0, m)])),
    el('p', { className: 'sub', textContent: 'Crece con el 2 % de cada venta del Bazar, la plata que se gasta en las máquinas de Genesis y la parte de Genesis en los libros. Los BQ se minan.' })));
}
// Monedas a la venta: diamantes y BQ a precio libre, cobrando en plata o doradas. Lo que pones a la venta queda apartado.
function tarjetaMonedas(d) {
  const t = el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'MONEDAS A LA VENTA' }),
    el('p', { className: 'sub', textContent: `Diamantes${(d.venderMonedas || []).includes('bq') ? ' y BQ' : ''} a precio libre. Lo que pongas a la venta queda apartado hasta que se venda o lo quites. Genesis se queda el ${Math.round(d.comision * 100)} % del precio.` }));
  const aviso = el('p', { className: 'sub', role: 'status' });
  const ofertas = d.ofertas || [];
  if (!ofertas.length) t.append(el('p', { className: 'sub', textContent: 'Aún no hay monedas a la venta.' }));
  for (const o of ofertas) {
    const fila = el('div', { className: 'objeto-baz moneda-baz' },
      el('div', {}, el('strong', {}, precioDe(o.cantidad, o.moneda)), el('p', { className: 'sub' }, 'vende ', el('a', { href: `/jugador/?u=${o.vendedorId}`, textContent: o.vendedor }))),
      el('div', { className: 'objeto-baz-precio' }, precioDe(o.precio, o.cobra)));
    if (o.mia) fila.lastChild.append(botonBazar('Quitar', { accion: 'bazar-monedas-quitar', oferta: o.id }, aviso));
    else if (d.cuenta) fila.lastChild.append(botonBazar('Comprar', { accion: 'bazar-monedas-comprar', oferta: o.id }, aviso, 'boton'));
    t.append(fila);
  }
  // Vender: diamantes (si eres creador) y BQ (cuando esté abierto).
  const puede = (d.venderMonedas || []).filter((m) => d.saldos && d.saldos[m] !== null && d.saldos[m] !== undefined);
  if (d.cuenta && puede.length) {
    const moneda = el('select', { 'aria-label': 'Qué vendes' }, ...puede.map((m) => el('option', { value: m, textContent: MONEDA[m][0] })));
    const cantidad = el('input', { type: 'number', min: 0.0001, step: 'any', placeholder: 'Cantidad', 'aria-label': 'Cantidad que vendes' });
    const cobra = el('select', { 'aria-label': 'En qué cobras' }, el('option', { value: 'comun', textContent: 'Cobrar en plata' }), el('option', { value: 'dorada', textContent: 'Cobrar en doradas' }));
    const precio = el('input', { type: 'number', min: 0.0001, step: 'any', placeholder: 'Precio total', 'aria-label': 'Precio total' });
    const vender = el('button', { type: 'button', className: 'boton secundario', textContent: 'Poner a la venta' });
    vender.addEventListener('click', () => accionBazar({ accion: 'bazar-monedas-vender', moneda: moneda.value, cantidad: Number(cantidad.value), cobra: cobra.value, precio: Number(precio.value) }, aviso, vender));
    t.append(el('p', { className: 'sub', textContent: 'Vende tus monedas (BQ desde 0.0001):' }), el('div', { className: 'acciones vender-baz vender-monedas' }, moneda, cantidad, cobra, precio, vender));
  }
  t.append(aviso);
  return t;
}
function botonBazar(texto, cuerpo, aviso, clase = 'boton secundario') {
  const b = el('button', { type: 'button', className: clase, textContent: texto });
  b.addEventListener('click', () => accionBazar(cuerpo, aviso, b));
  return b;
}
async function accionBazar(cuerpo, aviso, boton) {
  boton.disabled = true; aviso.textContent = 'Un momento…';
  try { await api('/api/biblioteca', cuerpo); aviso.textContent = ''; refrescarBarra(); pintarBazar(); }
  catch (err) { aviso.textContent = err.message; boton.disabled = false; }
}

async function pintarBiblioteca() {
  const c = $('biblioteca-lista');
  let b; try { b = await api('/api/biblioteca'); } catch (_) { b = null; }
  c.textContent = '';
  if (!b || !b.activo) { c.append(el('p', { className: 'sub', textContent: 'La Biblioteca no está disponible ahora.' })); return; }
  if (!b.libros.length) { c.append(el('p', { className: 'sub', textContent: 'Pronto habrá libros.' })); return; }
  for (const l of b.libros) {
    const info = el('div', {},
      el('p', {}, el('strong', { textContent: l.titulo })),
      el('p', { className: 'sub', textContent: `De ${l.autor} · ${l.edad || 'Todo público'} · ${l.lectores} ${l.lectores === 1 ? 'lector' : 'lectores'}` }),
      l.descripcion ? el('p', { className: 'sub', textContent: l.descripcion }) : null);
    const acc = el('div', { className: 'acciones' });
    const aviso = el('p', { className: 'sub', role: 'status' });
    if (l.comprado || l.mio) {
      const leer = el('button', { type: 'button', className: 'boton', textContent: 'Leer' });
      leer.addEventListener('click', () => abrirLector(l));
      acc.append(leer, el('span', { className: 'sub', textContent: l.mio ? 'Es tuyo' : 'Ya es tuyo' }));
    } else if (!b.conCuenta) {
      acc.append(el('a', { className: 'boton secundario', href: '#perfil', textContent: 'Entra para comprar' }), cifraPlata(l.precio, 'precio'));
    } else {
      const comprar = el('button', { type: 'button', className: 'boton' }, 'Comprar · ', cifraPlata(l.precio));
      comprar.addEventListener('click', async () => {
        comprar.disabled = true; aviso.textContent = 'Comprando…';
        try {
          const r = await api('/api/biblioteca', { accion: 'comprar', id: l.id });
          avisarProgreso(r.progreso); refrescarBarra();
          aviso.textContent = 'Listo: ya es tuyo. Lo lees aquí o en Perfil › Libros.';
          pintarBiblioteca();
        } catch (err) { aviso.textContent = err.message; comprar.disabled = false; }
      });
      acc.append(comprar);
    }
    info.append(acc, aviso);
    c.append(el('div', { className: 'libro-fila' }, portada(l.titulo), info));
  }
}

// ---------- Tus libros (Perfil) ----------
export async function pintarMisLibros() {
  const c = $('mis-libros');
  if (!cuenta.actual()) { c.textContent = ''; c.append(el('p', { textContent: 'Entra a tu cuenta para ver tus libros.' })); return; }
  let b; try { b = await api('/api/biblioteca'); } catch (_) { b = null; }
  c.textContent = '';
  const mios = b && b.activo ? b.libros.filter((l) => l.comprado || l.mio) : [];
  if (!mios.length) { c.append(el('p', { textContent: 'Aún no tienes libros.' })); return; }
  for (const l of mios) {
    const leer = el('button', { type: 'button', className: 'boton', textContent: l.terminado ? 'Leer otra vez' : l.leido ? 'Seguir leyendo' : 'Leer' });
    leer.addEventListener('click', () => abrirLector(l));
    c.append(el('div', { className: 'libro-fila' }, portada(l.titulo), el('div', {}, el('p', {}, el('strong', { textContent: l.titulo })), el('p', { className: 'sub', textContent: `De ${l.autor}${l.terminado ? ' · Terminado' : ''}` }), el('div', { className: 'acciones' }, leer))));
  }
}

// ---------- Lector ----------
async function abrirLector(l) {
  let r;
  try { r = await api('/api/biblioteca', { accion: 'leer', id: l.id }); }
  catch (err) { aviso(err.message, { tipo: 'insignia', icono: '!' }); return; }
  avisarProgreso(r.progreso); refrescarBarra();
  await abrirLibro({
    titulo: r.titulo || l.titulo, url: r.url, formato: r.formato, pagina: r.pagina || 0,
    alGuardar: (pagina) => { api('/api/biblioteca', { accion: 'pagina', id: l.id, pagina }).catch(() => {}); },
    alTerminar: () => { if (l.terminado || l.mio) return; l.terminado = true; api('/api/biblioteca', { accion: 'terminar', id: l.id }).then((x) => { avisarProgreso(x.progreso); refrescarBarra(); }).catch(() => {}); },
  });
}
export function prepararLector(alCambiar) { prepararPantalla(alCambiar); }

// ---------- Equipo (pestaña aparte en Perfil, solo para el equipo) ----------
export async function esDelEquipo() {
  if (!cuenta.actual()) { mostrarBitQuest(false); return false; }
  try { const d = await api('/api/creadores'); mostrarBitQuest(Boolean(d.activo && d.permisos && d.permisos.fundador)); return Boolean(d.activo && d.equipo); } catch (_) { mostrarBitQuest(false); return false; }
}
// BitQuest es solo para fundadores: sus enlaces (mapa de la G y Bazar) solo se ven con una cuenta fundadora.
function mostrarBitQuest(si) { document.querySelectorAll('.solo-fundadores').forEach((x) => x.classList.toggle('oculto', !si)); }
export async function pintarEquipo() {
  const c = $('equipo-cuerpo'); if (!c) return; c.textContent = '';
  let d; try { d = await api('/api/creadores'); } catch (_) { d = null; }
  if (!d || !d.activo || !d.equipo) { c.append(el('section', { className: 'tarjeta' }, el('p', { className: 'sub', textContent: 'Esta parte es solo para el equipo de Genesis.' }))); return; }
  const permisos = d.permisos || {};
  // Una sección a la vez: así cada tarea del equipo tiene su propia vista.
  const partes = [
    ['obras', `Obras${d.porRevisar.length + (d.arteRevision || []).length ? ` (${d.porRevisar.length + (d.arteRevision || []).length})` : ''}`, () => el('div', {}, panelRevision(d.porRevisar), panelArteRevision(d.arteRevision, () => setTimeout(pintarEquipo, 900)))],
    ['errores', 'Errores', () => panelReportes()],
    ['cuentas', permisos.fundador ? 'Cuentas y títulos' : 'Cuentas', () => panelUsuarios(permisos)],
    ['codigos', 'Códigos', () => panelCodigos(d.codigos)],
    ...(permisos.fundador ? [['temporada', 'Temporada', () => panelTemporada(d.temporada)]] : []),
  ];
  if (!partes.some(([k]) => k === parteEquipo)) parteEquipo = 'obras';
  const fila = el('div', { className: 'chips', role: 'tablist', 'aria-label': 'Secciones del equipo' });
  const cuerpo = el('div');
  const mostrar = () => {
    fila.textContent = '';
    for (const [k, nombre] of partes) {
      const b = el('button', { type: 'button', className: `chip${k === parteEquipo ? ' activo' : ''}`, textContent: nombre });
      b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(k === parteEquipo));
      b.addEventListener('click', () => { parteEquipo = k; mostrar(); });
      fila.append(b);
    }
    cuerpo.textContent = ''; cuerpo.append(partes.find(([k]) => k === parteEquipo)[2]());
  };
  c.append(fila, cuerpo); mostrar();
}
let parteEquipo = 'obras';

// ---------- Errores reportados por los jugadores ----------
const LUGARES = { salon: 'Salón', tabla: 'Gran Tabla', tv: 'TV', mercado: 'Mercado', perfil: 'Perfil', otro: 'Otro' };
function panelReportes() {
  const t = el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'EQUIPO · ERRORES REPORTADOS' }));
  let estado = 'nuevo'; let tipo = 'errores';
  const filtros = el('div', { className: 'acciones' }); const lista = el('div', { 'aria-live': 'polite' });
  const boton = (v, x) => { const b = el('button', { type: 'button', className: 'boton secundario', textContent: x }); b.addEventListener('click', () => { estado = v; cargar(); }); return b; };
  const tipoSel = el('select', { 'aria-label': 'Tipo de reporte' }, el('option', { value: 'errores', textContent: 'Errores del juego' }), el('option', { value: 'conducta', textContent: 'Conducta de jugadores' }));
  tipoSel.addEventListener('change', () => { tipo = tipoSel.value; cargar(); });
  filtros.append(tipoSel, boton('nuevo', 'Nuevos'), boton('revisado', 'Revisados'));
  const cargar = async () => {
    lista.textContent = ''; lista.append(el('p', { className: 'sub', textContent: 'Cargando…' }));
    let r; try { r = await api('/api/creadores', { accion: 'reportes', estado, tipo }); } catch (err) { lista.textContent = ''; lista.append(el('p', { className: 'sub', textContent: err.message })); return; }
    lista.textContent = '';
    if (!r.reportes.length) { lista.append(el('p', { className: 'sub', textContent: estado === 'nuevo' ? (tipo === 'conducta' ? 'No hay reportes de conducta nuevos.' : 'No hay errores nuevos.') : 'Aún no hay revisados.' })); return; }
    for (const x of r.reportes) {
      const accion = (txt, cuerpo) => { const b = el('button', { type: 'button', className: 'boton secundario', textContent: txt }); b.addEventListener('click', async () => { b.disabled = true; try { await api('/api/creadores', { accion: 'reporte-revisado', id: x.id, ...cuerpo }); cargar(); } catch (_) { b.disabled = false; } }); return b; };
      const conducta = x.juego === 'conducta';
      const botones = estado === 'nuevo' ? [accion(conducta ? 'Confirmado' : 'Válido (+1 QA)', { valido: true }), accion(conducta ? 'Sin falta' : 'No válido', { valido: false })] : [accion('Volver a nuevos', { reabrir: true })];
      lista.append(el('div', { className: 'obra' },
        el('p', {}, x.sobre ? el('a', { href: `/jugador/?u=${x.sobre}`, textContent: `Sobre ${x.sobreNombre}` }) : el('strong', { textContent: LUGARES[x.juego] || ([...JUEGOS, ...MULTI].find((j) => j.id === x.juego) || { nombre: x.juego }).nombre }), ` · ${x.quien} · ${new Date(x.creado).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}`),
        el('p', { textContent: x.texto }), estado === 'revisado' ? el('p', { className: 'sub', textContent: x.valido ? 'Válido' : 'No válido' }) : null, el('div', { className: 'acciones' }, ...botones)));
    }
  };
  t.append(filtros, lista); cargar();
  return t;
}

// ---------- Usuarios (administradores) y títulos (fundadores) ----------
const TITULOS_EQUIPO = [['', 'Sin título'], ['fundador', 'Fundador'], ['asociado', 'Asociado'], ['interno', 'Interno'], ['pro', 'PRO'], ['colega', 'Colega'], ['administrador', 'Administrador']];
const ROLES_EQUIPO = ROLES; // los roles automáticos, con su personaje en PERSONAJES
// Filtros para buscar a las personas que hacen falta. Los primeros los pidió el fundador; el resto son ideas extra.
const FILTROS_CUENTAS = [['', 'Todas las cuentas'], ['conducta', 'Con reportes de conducta'], ['alertas', 'Con alertas'], ['escritores', 'Escritores'], ['desarrolladores', 'Desarrolladores'], ['streamers', 'Streamers'],
  ['artistas', 'Artistas'], ['musicos', 'Músicos'], ['elite', 'Élite (C, B, A o S)'], ['qa', 'QA con errores confirmados'], ['beta', 'Jugadores Beta (dieron Hype)'], ['revision', 'Creadores con obras en revisión'],
  ['venden', 'Con productos en venta'], ['nuevos', 'Nuevos esta semana'], ['inactivos', 'Sin jugar hace 30 días'], ['ninos', 'Cuentas de niño']];
const ORDEN_CUENTAS = [['nivel', 'Nivel'], ['activos', 'Última vez que jugó'], ['recientes', 'Más nuevas'], ['nombre', 'Nombre']];
const filtrosCuentas = { filtro: '', titulo: '', rol: '', orden: 'nivel', buscar: '' };
function panelUsuarios(permisos) {
  const t = el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: permisos.fundador ? 'EQUIPO · CUENTAS Y TÍTULOS' : 'EQUIPO · CUENTAS' }));
  const buscar = el('input', { maxLength: 24, placeholder: 'Buscar por nombre', 'aria-label': 'Buscar cuenta por nombre', value: filtrosCuentas.buscar });
  const f = el('form', { className: 'formulario' }, buscar, el('button', { type: 'submit', className: 'boton secundario', textContent: 'Buscar' }));
  const select = (clave, opciones, etiqueta) => {
    const sel = el('select', { id: `cuentas-${clave}` });
    for (const [v, x] of opciones) sel.append(el('option', { value: v, textContent: x, selected: v === filtrosCuentas[clave] }));
    sel.addEventListener('change', () => { filtrosCuentas[clave] = sel.value; cargar(); });
    return [el('label', {}, etiqueta, sel), sel];
  };
  const [lMostrar, sMostrar] = select('filtro', FILTROS_CUENTAS, 'Mostrar');
  const [lTitulo] = select('titulo', [['', 'Todos'], ['ninguno', 'Sin título'], ...TITULOS_EQUIPO.filter(([v]) => v)], 'Título');
  const [lRol] = select('rol', [['', 'Todos'], ...Object.entries(ROLES_EQUIPO).map(([k, x]) => [k, `${PERSONAJES[k]} (${x})`])], 'Rol');
  const [lOrden] = select('orden', ORDEN_CUENTAS, 'Ordenar');
  const filtros = el('div', { className: 'filtros filtros-cuentas' }, lMostrar, lTitulo, lRol, lOrden);
  const contador = el('p', { className: 'sub', role: 'status' });
  const lista = el('div', { className: 'lista-cuentas', 'aria-live': 'polite' });
  const cargar = async () => {
    lista.textContent = ''; lista.append(el('p', { className: 'sub', textContent: 'Cargando cuentas…' }));
    let r; try { r = await api('/api/creadores', { accion: 'usuarios', ...filtrosCuentas }); } catch (err) { lista.textContent = ''; lista.append(el('p', { className: 'sub', textContent: err.message })); return; }
    // Cuántas cuentas hay en cada filtro.
    for (const o of sMostrar.options) { const [v, x] = FILTROS_CUENTAS.find(([k]) => k === o.value); o.textContent = v ? `${x} (${(r.cuentas || {})[v] || 0})` : x; }
    lista.textContent = '';
    contador.textContent = r.total > r.usuarios.length ? `${r.total} cuentas · se ven las primeras ${r.usuarios.length}` : `${r.total} ${r.total === 1 ? 'cuenta' : 'cuentas'}`;
    if (!r.usuarios.length) { lista.append(el('p', { className: 'sub', textContent: 'Nadie coincide con estos filtros.' })); return; }
    for (const u of r.usuarios) lista.append(filaUsuario(u, r.fundador, cargar));
  };
  f.addEventListener('submit', (ev) => { ev.preventDefault(); filtrosCuentas.buscar = buscar.value; cargar(); });
  t.append(f, filtros, contador, lista);
  cargar();
  return t;
}
// Cada cuenta en una línea: nombre, nivel, rol y título. Lo demás se abre con «Ver más».
function filaUsuario(u, esFundador, recargar) {
  const n = (x) => Number(x || 0).toLocaleString('es-MX');
  const nombreTitulo = (TITULOS_EQUIPO.find((x) => x[0] === (u.titulo || '')) || ['', ''])[1];
  const etiqueta = [u.titulo ? nombreTitulo : '', u.elite ? `Élite ${u.elite}` : ''].filter(Boolean).join(' · ') || '—';
  const mas = el('button', { type: 'button', className: 'cuenta-mas', textContent: 'Ver más', 'aria-expanded': 'false' });
  const detalle = el('div', { className: 'cuenta-detalle', hidden: true });
  const caja = el('div', { className: `cuenta-fila${u.alertas.length ? ' con-alerta' : ''}` },
    el('div', { className: 'cuenta-linea' },
      el('a', { className: 'cuenta-nombre', href: `/jugador/?u=${u.id}`, textContent: u.nombre }),
      el('span', { className: 'cuenta-dato', textContent: `Nv ${u.nivel}` }),
      el('span', { className: 'cuenta-dato', textContent: u.personaje || PERSONAJES[u.rol] || 'Ninja', title: ROLES_EQUIPO[u.rol] || 'Jugador' }),
      el('span', { className: 'cuenta-dato cuenta-titulo', textContent: etiqueta }),
      mas),
    detalle);
  mas.addEventListener('click', () => { detalle.hidden = !detalle.hidden; mas.textContent = detalle.hidden ? 'Ver más' : 'Ver menos'; mas.setAttribute('aria-expanded', String(!detalle.hidden)); });
  const ultima = u.ultima ? new Date(`${u.ultima}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }) : 'nunca';
  detalle.append(
    el('p', { className: 'sub', textContent: `${n(u.xp)} XP · ${n(u.partidas)} partidas · ${u.insignias} logros · jugó por última vez: ${ultima}${u.tipo === 'nino' ? ' · cuenta de niño' : ''}${u.admin ? ' · administra' : ''}` }),
    el('p', { className: 'sub', textContent: `${n(u.monedas)} de plata · ${u.doradasExtra} doradas guardadas · ${u.premiosSemana} premios semanales · ${u.premiosTemporada} de temporada · ${u.canjes.length} códigos canjeados${u.qa ? ` · ${u.qa} errores confirmados` : ''}` }));
  if (u.alertas.length) detalle.append(el('p', { className: 'alerta-cuenta', textContent: `Revisar: ${u.alertas.join(' · ')}` }));
  if (esFundador) {
    const titulo = el('select', { 'aria-label': `Título de ${u.nombre}` });
    for (const [v, x] of TITULOS_EQUIPO) titulo.append(el('option', { value: v, textContent: x, selected: v === (u.titulo || '') }));
    const admin = el('input', { type: 'checkbox', checked: u.admin });
    const adminCampo = el('label', { className: 'casilla' }, admin, ' Acceso de administrador');
    const mostrarAdmin = () => { adminCampo.hidden = titulo.value !== 'asociado'; };
    titulo.addEventListener('change', mostrarAdmin); mostrarAdmin();
    const aviso = el('p', { className: 'sub', role: 'status' });
    const guardar = el('button', { type: 'button', className: 'boton secundario', textContent: 'Guardar título' });
    guardar.addEventListener('click', async () => {
      guardar.disabled = true; aviso.textContent = 'Guardando…';
      try { await api('/api/creadores', { accion: 'titulo', id: u.id, titulo: titulo.value || null, admin: admin.checked }); aviso.textContent = 'Listo.'; setTimeout(recargar, 800); }
      catch (err) { aviso.textContent = err.message; guardar.disabled = false; }
    });
    detalle.append(el('div', { className: 'acciones' }, titulo, adminCampo, guardar), aviso);
  }
  detalle.append(el('a', { className: 'boton secundario', href: `/jugador/?u=${u.id}`, textContent: 'Ver perfil público' }));
  return caja;
}

// ---------- Creadores ----------
const TIPOS = [['libros', 'Libros'], ['juegos', 'Juegos'], ['arte', 'Arte']];
const EDADES = ['Todo público', '6 a 8 años', '9 a 12 años', '13 años o más'];
const ESTADOS = { subiendo: 'SUBIENDO', revision: 'EN REVISIÓN', aprobada: 'APROBADA', rechazada: 'NO APROBADA' };
const campo = (etiqueta, control) => el('label', {}, etiqueta, control);

export async function pintarCreadores() {
  const c = $('creadores-cuerpo'); c.textContent = '';
  pintarVenderArte();
  if (!cuenta.actual()) { c.append(el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'CREADORES' }), el('p', { textContent: 'Entra a tu cuenta en Perfil › Cuenta para darte de alta como creador.' }))); return; }
  let d; try { d = await api('/api/creadores'); } catch (_) { d = null; }
  if (!d || !d.activo) { c.append(el('section', { className: 'tarjeta' }, el('p', { className: 'sub', textContent: 'Creadores no está disponible ahora.' }))); return; }
  if (!d.creador) { c.append(formularioAlta(null)); return; }
  // Panel del creador.
  const cr = d.creador;
  const panel = el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: `CREADOR · ${cr.nombre.toUpperCase()}` }),
    el('p', { textContent: `💎 ${Math.floor(Number(cr.diamantes || 0) + 1e-9)} ${Math.floor(Number(cr.diamantes || 0) + 1e-9) === 1 ? 'diamante' : 'diamantes'} · ${Number(cr.regalias).toFixed(1)} de plata en regalías · ${cr.fama} de fama · ${d.libros.reduce((t, l) => t + l.lectores, 0)} lectores` }),
    el('p', { className: 'sub', textContent: `Creas: ${cr.tipos.map((t) => (TIPOS.find((x) => x[0] === t) || [t, t])[1]).join(', ')}.` }));
  for (const l of d.libros) panel.append(el('p', { className: 'sub', textContent: `«${l.titulo}»: ${l.lectores} ${l.lectores === 1 ? 'lector' : 'lectores'} · ${l.precio} de plata` }));
  const editar = el('button', { type: 'button', className: 'boton secundario', textContent: 'Cambiar mi perfil de creador' });
  editar.addEventListener('click', () => { panel.replaceWith(formularioAlta(cr)); });
  panel.append(el('div', { className: 'acciones' }, editar));
  c.append(panel, formularioObra());
  // Tus obras.
  const obras = el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'TUS OBRAS' }));
  if (!d.obras.length) obras.append(el('p', { className: 'sub', textContent: 'Aún no postulas ninguna obra.' }));
  for (const o of d.obras) obras.append(el('div', { className: 'obra' }, el('p', {}, el('strong', { textContent: o.titulo }), ` · ${o.tipo}`), el('span', { className: `estado-obra ${o.estado}`, textContent: ESTADOS[o.estado] || o.estado }), o.nota ? el('p', { className: 'sub', textContent: `Nota del equipo: ${o.nota}` }) : null));
  c.append(obras);
}

function formularioAlta(cr) {
  const f = el('form', { className: 'tarjeta formulario' });
  f.append(el('p', { className: 'etiqueta', textContent: cr ? 'TU PERFIL DE CREADOR' : 'DARTE DE ALTA COMO CREADOR' }));
  if (!cr) f.append(el('p', { className: 'sub', textContent: 'Publica tus libros, juegos y arte. Recibes el 80 % de lo que se gaste en tu obra.' }));
  const nombre = el('input', { name: 'nombre', required: true, minLength: 3, maxLength: 24, value: cr ? cr.nombre : '' });
  f.append(campo('Nombre de creador (público)', nombre));
  const casillas = el('div', { className: 'casillas' });
  for (const [v, t] of TIPOS) { const x = el('input', { type: 'checkbox', name: 'tipos', value: v, checked: cr ? cr.tipos.includes(v) : false }); casillas.append(el('label', {}, x, t)); }
  f.append(el('fieldset', { className: 'sin-borde' }, el('legend', { className: 'sub', textContent: '¿Qué vas a crear?' }), casillas));
  const desc = el('textarea', { name: 'descripcion', maxLength: 280, rows: 3, value: cr ? cr.descripcion || '' : '' });
  f.append(campo('Sobre ti como creador (opcional, 280 letras)', desc));
  f.append(campo('País (opcional)', el('input', { name: 'pais', maxLength: 40, value: cr ? cr.pais || '' : '' })));
  f.append(campo('Enlace a tu portafolio (opcional)', el('input', { name: 'portafolio', type: 'url', placeholder: 'https://', value: cr ? cr.portafolio || '' : '' })));
  if (!cr) {
    f.append(el('p', { className: 'etiqueta', textContent: 'REGLAS DE CREADORES' }), el('ul', { className: 'reglas' },
      el('li', { textContent: 'Subes solo obras tuyas o con permiso de sus autores.' }),
      el('li', { textContent: 'El equipo revisa cada obra antes de publicarla.' }),
      el('li', { textContent: 'Dices si usaste inteligencia artificial para crearla.' }),
      el('li', { textContent: 'Recibes el 80 % de lo que se gaste en tu obra, en plata de Genesis.' }),
      el('li', { textContent: 'No pedimos datos personales.' })));
    f.append(el('label', { className: 'casilla' }, el('input', { type: 'checkbox', name: 'acepto', required: true }), ' Acepto las reglas de creadores'));
  }
  const aviso = el('p', { className: 'sub', role: 'status' });
  f.append(el('button', { className: 'boton', type: 'submit', textContent: cr ? 'Guardar' : 'Darme de alta' }), aviso);
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); const d = new FormData(f); aviso.textContent = 'Guardando…';
    try {
      await api('/api/creadores', { accion: 'alta', nombre: d.get('nombre'), tipos: d.getAll('tipos'), descripcion: d.get('descripcion'), pais: d.get('pais'), portafolio: d.get('portafolio'), acepto: d.get('acepto') === 'on' });
      pintarCreadores();
    } catch (err) { aviso.textContent = err.message; }
  });
  return f;
}

// El teléfono no siempre sabe el tipo de un .epub o .zip: se deduce por la extensión.
const EXTENSIONES = { epub: 'application/epub+zip', pdf: 'application/pdf', zip: 'application/zip', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };
const tipoDe = (a) => EXTENSIONES[(a.name.split('.').pop() || '').toLowerCase()] || a.type || 'application/octet-stream';

function formularioObra() {
  const f = el('form', { className: 'tarjeta formulario' });
  f.append(el('p', { className: 'etiqueta', textContent: 'POSTULAR UNA OBRA' }));
  const tipo = el('select', { name: 'tipo' }); for (const [v, t] of [['libro', 'Libro (EPUB, el formato de Kindle)'], ['juego', 'Juego (ZIP o enlace)'], ['arte', 'Arte (PNG, JPG o WEBP)']]) tipo.append(el('option', { value: v, textContent: t }));
  f.append(campo('Qué es', tipo));
  f.append(campo('Título', el('input', { name: 'titulo', required: true, minLength: 3, maxLength: 80 })));
  f.append(campo('De qué trata (600 letras)', el('textarea', { name: 'descripcion', maxLength: 600, rows: 3 })));
  const edad = el('select', { name: 'edad' }); for (const e of EDADES) edad.append(el('option', { value: e, textContent: e }));
  f.append(campo('Para quién', edad));
  f.append(campo('Precio sugerido en plata (0 a 50)', el('input', { name: 'precio', type: 'number', min: 0, max: 50, value: 2 })));
  const archivo = el('input', { name: 'archivo', type: 'file', accept: '.epub,application/epub+zip,image/png,image/jpeg,image/webp,application/zip,.zip' });
  f.append(campo('Archivo (hasta 50 MB)', archivo));
  const enlace = el('input', { name: 'enlace', type: 'url', placeholder: 'https://' });
  const filaEnlace = campo('Enlace del juego (si no subes ZIP)', enlace); filaEnlace.classList.add('oculto');
  f.append(filaEnlace);
  tipo.addEventListener('change', () => filaEnlace.classList.toggle('oculto', tipo.value !== 'juego'));
  f.append(el('label', { className: 'casilla' }, el('input', { type: 'checkbox', name: 'conIa' }), ' Usé inteligencia artificial para crearla'));
  const aviso = el('p', { className: 'sub', role: 'status' });
  const enviar = el('button', { className: 'boton', type: 'submit', textContent: 'Mandar a revisión' });
  f.append(enviar, aviso);
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); const d = new FormData(f); const a = archivo.files[0];
    enviar.disabled = true; aviso.textContent = 'Mandando…';
    try {
      const r = await api('/api/creadores', { accion: 'postular', tipo: d.get('tipo'), titulo: d.get('titulo'), descripcion: d.get('descripcion'), edad: d.get('edad'), precio: Number(d.get('precio')), conIa: d.get('conIa') === 'on', enlace: d.get('enlace'), archivo: a ? { nombre: a.name, tipo: tipoDe(a), tamano: a.size } : null });
      if (r.subida) {
        aviso.textContent = 'Subiendo el archivo…';
        const s = await fetch(r.subida, { method: 'PUT', headers: { 'Content-Type': tipoDe(a), 'x-upsert': 'true' }, body: a });
        if (!s.ok) throw new Error('No se pudo subir el archivo. Inténtalo de nuevo.');
        await api('/api/creadores', { accion: 'listo', id: r.id });
      }
      aviso.textContent = 'Listo: tu obra está en revisión.';
      f.reset(); setTimeout(pintarCreadores, 1200);
    } catch (err) { aviso.textContent = err.message; }
    enviar.disabled = false;
  });
  return f;
}

function panelRevision(lista) {
  const t = el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'EQUIPO · OBRAS POR REVISAR' }));
  if (!lista.length) { t.append(el('p', { className: 'sub', textContent: 'No hay obras por revisar.' })); return t; }
  for (const p of lista) {
    const precio = el('input', { type: 'number', min: 0, max: 50, value: p.precio_sugerido ?? 0, 'aria-label': 'Precio en plata' });
    const nota = el('input', { maxLength: 300, placeholder: 'Nota para el creador (opcional)', 'aria-label': 'Nota para el creador' });
    const aviso = el('p', { className: 'sub', role: 'status' });
    const decidir = async (decision) => {
      aviso.textContent = 'Guardando…';
      try { await api('/api/creadores', { accion: 'revisar', id: p.id, decision, precio: Number(precio.value), nota: nota.value }); pintarEquipo(); }
      catch (err) { aviso.textContent = err.message; }
    };
    const aprobar = el('button', { type: 'button', className: 'boton', textContent: p.tipo === 'libro' ? 'Aprobar y publicar' : 'Aprobar' }); aprobar.addEventListener('click', () => decidir('aprobar'));
    const rechazar = el('button', { type: 'button', className: 'boton secundario', textContent: 'No aprobar' }); rechazar.addEventListener('click', () => decidir('rechazar'));
    t.append(el('div', { className: 'obra formulario' },
      el('p', {}, el('strong', { textContent: p.titulo }), ` · ${p.tipo} · de ${p.creador || 'creador'}`),
      el('p', { className: 'sub', textContent: `${p.edad || 'Todo público'}${p.con_ia ? ' · hecho con ayuda de IA' : ''}${p.descripcion ? ` · ${p.descripcion}` : ''}` }),
      p.ver ? el('a', { href: p.ver, target: '_blank', rel: 'noopener', textContent: 'Ver el archivo' }) : p.enlace ? el('a', { href: p.enlace, target: '_blank', rel: 'noopener noreferrer', textContent: 'Abrir el enlace' }) : null,
      campo('Precio en plata', precio), nota, el('div', { className: 'acciones' }, aprobar, rechazar), aviso));
  }
  return t;
}

// ---------- Códigos promocionales ----------
export function prepararCanje() {
  const f = $('f-codigo'); if (!f) return;
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const aviso = $('codigo-aviso');
    if (!cuenta.actual()) { aviso.textContent = 'Entra a tu cuenta para canjear códigos.'; return; }
    const boton = f.querySelector('button'); boton.disabled = true; aviso.textContent = 'Canjeando…';
    try {
      const r = await api('/api/progreso', { accion: 'canjear', codigo: new FormData(f).get('codigo') });
      if (r.activo === false) throw new Error('Los códigos no están disponibles ahora.');
      const partes = (r.detalle || []).map(([t]) => t).filter((t) => !t.startsWith('Código'));
      aviso.textContent = `¡Listo! ${r.xp ? `+${r.xp} XP` : ''}${partes.length ? `${r.xp ? ' · ' : ''}${partes.join(' · ')}` : ''}`;
      avisarProgreso(r); refrescarBarra(); f.reset();
    } catch (err) { aviso.textContent = err.message; }
    boton.disabled = false;
  });
}

const TIPOS_CODIGO = [['bienvenida', 'Bienvenida'], ['editorial', 'Editorial'], ['comunidad', 'Comunidad (redes)'], ['premio', 'Premio canjeable']];
function panelCodigos(lista) {
  const t = el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'EQUIPO · CÓDIGOS PROMOCIONALES' }));
  const f = el('form', { className: 'formulario' });
  f.append(campo('Código (4 a 24 letras, números o guiones)', el('input', { name: 'codigo', required: true, minLength: 4, maxLength: 24, autocapitalize: 'characters', spellcheck: false })));
  const tipo = el('select', { name: 'tipo' }); for (const [v, x] of TIPOS_CODIGO) tipo.append(el('option', { value: v, textContent: x }));
  f.append(campo('Tipo', tipo));
  f.append(campo('Para qué es (opcional)', el('input', { name: 'descripcion', maxLength: 120 })));
  f.append(campo('Monedas', el('input', { name: 'monedas', type: 'number', min: 0, max: 500, value: 0 })));
  f.append(campo('XP', el('input', { name: 'xp', type: 'number', min: 0, max: 2000, value: 0 })));
  f.append(campo('Monedas doradas extra', el('input', { name: 'doradas', type: 'number', min: 0, max: 5, value: 0 })));
  f.append(campo('Diamantes (solo creadores)', el('input', { name: 'diamantes', type: 'number', min: 0, max: 10, value: 0 })));
  f.append(campo('Usos máximos (vacío = sin límite)', el('input', { name: 'usosMax', type: 'number', min: 1 })));
  f.append(campo('Vence (opcional)', el('input', { name: 'vence', type: 'date' })));
  const aviso = el('p', { className: 'sub', role: 'status' });
  f.append(el('button', { className: 'boton', type: 'submit', textContent: 'Crear código' }), aviso);
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); const d = Object.fromEntries(new FormData(f)); aviso.textContent = 'Creando…';
    try { await api('/api/creadores', { accion: 'codigo-crear', ...d }); pintarEquipo(); }
    catch (err) { aviso.textContent = err.message; }
  });
  t.append(f);
  for (const c of lista || []) {
    const da = [c.monedas && `${c.monedas} de plata`, c.xp && `${c.xp} XP`, c.doradas && `${c.doradas} dorada`, c.diamantes && `${c.diamantes} diamante`].filter(Boolean).join(' · ');
    const alternar = el('button', { type: 'button', className: 'boton secundario', textContent: c.activo ? 'Pausar' : 'Activar' });
    alternar.addEventListener('click', async () => { try { await api('/api/creadores', { accion: 'codigo-activo', codigo: c.codigo, activo: !c.activo }); pintarEquipo(); } catch (_) { /* sin cambio */ } });
    t.append(el('div', { className: 'obra' },
      el('p', {}, el('strong', { textContent: c.codigo }), ` · ${(TIPOS_CODIGO.find((x) => x[0] === c.tipo) || [c.tipo, c.tipo])[1]}${c.activo ? '' : ' · pausado'}`),
      el('p', { className: 'sub', textContent: `${da} · ${c.usos}${c.usos_max ? ` de ${c.usos_max}` : ''} canjes${c.vence ? ` · vence ${new Date(c.vence).toLocaleDateString('es-MX')}` : ''}${c.descripcion ? ` · ${c.descripcion}` : ''}` }),
      el('div', { className: 'acciones' }, alternar)));
  }
  return t;
}

// ---------- Temporada (equipo) ----------
// Cerrar va en dos pasos: confirmar y programar; se cierra sola a la semana y se puede revertir mientras tanto.
const faltaPara = (iso) => { const ms = new Date(iso).getTime() - Date.now(); if (ms <= 0) return 'en cualquier momento'; const d = Math.floor(ms / 86400000); const h = Math.floor((ms % 86400000) / 3600000); return d ? `en ${d} ${d === 1 ? 'día' : 'días'} y ${h} h` : `en ${h} h`; };
function panelTemporada(t) {
  const caja = el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'EQUIPO · TEMPORADA DE LA MONEDA DORADA' }));
  if (!t) { caja.append(el('p', { className: 'sub', textContent: 'No hay una temporada abierta.' })); return caja; }
  const aviso = el('p', { className: 'sub', role: 'status' });
  if (t.cierre_oficial) {
    const cuando = new Date(t.cierre_oficial).toLocaleString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
    caja.append(el('p', {}, el('strong', { textContent: `${t.nombre} se cierra ${faltaPara(t.cierre_oficial)}` }), ` (${cuando}).`),
      el('p', { className: 'sub', textContent: `Cuentan las partidas hasta el ${t.cierre_corte}. Al cerrarse se entregan los premios del top 100 de cada máquina y empieza ${t.cierre_nombre || 'la siguiente'}. Hasta entonces lo puedes revertir.` }));
    const revertir = el('button', { type: 'button', className: 'boton', textContent: 'Revertir el cierre' });
    revertir.addEventListener('click', async () => {
      revertir.disabled = true; aviso.textContent = 'Revirtiendo…';
      try { await api('/api/creadores', { accion: 'temporada-revertir' }); aviso.textContent = `Listo: ${t.nombre} sigue abierta.`; setTimeout(pintarEquipo, 1500); }
      catch (err) { aviso.textContent = err.message; revertir.disabled = false; }
    });
    caja.append(el('div', { className: 'acciones' }, revertir), aviso);
    return caja;
  }
  caja.append(el('p', { textContent: `${t.nombre}, abierta desde el ${t.inicio}.` }),
    el('p', { className: 'sub', textContent: 'Al cerrarla queda programada: se cierra sola en 7 días y durante esa semana la puedes revertir. Cuentan las partidas hasta hoy.' }));
  const nombre = el('input', { maxLength: 40, placeholder: 'Nombre de la siguiente (opcional)', 'aria-label': 'Nombre de la siguiente temporada' });
  const cerrar = el('button', { type: 'button', className: 'boton secundario', textContent: `Cerrar ${t.nombre}` });
  const confirmar = el('div', { className: 'confirmar oculto' },
    el('p', {}, el('strong', { textContent: `¿Programar el cierre de ${t.nombre}?` })),
    el('p', { className: 'sub', textContent: 'Se cierra sola en 7 días y entonces se entregan los premios. Puedes revertirlo durante esa semana.' }));
  const si = el('button', { type: 'button', className: 'boton', textContent: 'Sí, programar el cierre' });
  const no = el('button', { type: 'button', className: 'boton secundario', textContent: 'Cancelar' });
  confirmar.append(el('div', { className: 'acciones' }, si, no));
  cerrar.addEventListener('click', () => { confirmar.classList.remove('oculto'); cerrar.classList.add('oculto'); });
  no.addEventListener('click', () => { confirmar.classList.add('oculto'); cerrar.classList.remove('oculto'); });
  si.addEventListener('click', async () => {
    si.disabled = true; no.disabled = true; aviso.textContent = 'Programando…';
    try { const r = await api('/api/creadores', { accion: 'temporada-cerrar', nombre: nombre.value }); aviso.textContent = `${r.programada} se cierra ${faltaPara(r.oficial)}.`; setTimeout(pintarEquipo, 1500); }
    catch (err) { aviso.textContent = err.message; si.disabled = false; no.disabled = false; }
  });
  caja.append(nombre, el('div', { className: 'acciones' }, cerrar), confirmar, aviso);
  return caja;
}
