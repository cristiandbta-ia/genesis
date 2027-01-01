// Bazar (Mercado › Bazar): la lista de objetos y coleccionables a la venta, tu bolsa y la página de cada producto.
// La tarjeta de la lista es compacta y no crece; al tocarla se abre la página del producto (#mercado-pieza-55),
// con su descripción, sus datos y su historial completo.
import { pintarArteBazar, reproductorMuestra } from './arte-venta.js';
import { cuenta } from './genesis.js';
import { refrescarBarra } from './barra.js';
import { LINEA_COMISION, rarezaActual } from './progreso.js';
import { JUEGOS } from '../juegos/catalogo.js';
import { MULTI } from '../multi/catalogo.js';
import { calabazaSVG } from '../multi/querencia/calabaza-svg.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null) n.append(h);
  return n;
};
async function api(ruta, cuerpo) {
  const r = await fetch(ruta, cuerpo ? { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify(cuerpo) } : { headers: await cuenta.cabeceras() });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'No se pudo. Inténtalo de nuevo.'), j);
  return j;
}

// Objetos de los juegos que venden y compran los jugadores, solo en plata. Filtros por juego y rareza.
const RAREZA = { comun: ['Común', 'var(--suave)'], 'poco-comun': ['Poco común', 'var(--acento)'], rara: ['Rara', '#2EE6E6'], epica: ['Épica', '#FF3DCB'], legendaria: ['Legendaria', '#FF8A1F'], mitica: ['Mítica', '#C77DFF'], magnifica: ['Magnífica', '#FFD84A'] };
const MONEDA = { comun: ['Plata', 'plata'], dorada: ['Doradas', 'moneda dorada'], diamante: ['Diamantes', 'diamante'] };
const filtrosBazar = { juego: '', rareza: '', orden: 'recientes' };
const nombreJuego = (id) => ([...JUEGOS, ...MULTI].find((j) => j.id === id) || { nombre: { otro: 'Otro', arte: 'Arte (Pegaso)', audio: 'Audio (Nigromante)' }[id] || id }).nombre;
function icoMoneda(m) {
  if (m === 'diamante') return el('span', { className: 'ico-diamante', 'aria-hidden': 'true', textContent: '💎' });
  return el('span', { className: m === 'dorada' ? 'ico-moneda dorada-mini' : 'ico-moneda', 'aria-hidden': 'true' });
}
const cifra = (n) => Number(n).toLocaleString('es-MX', { maximumFractionDigits: 2 });
const precioDe = (n, m) => el('span', { className: 'precio-baz', title: `${cifra(n)} ${(MONEDA[m] || MONEDA.comun)[1]}` }, icoMoneda(m), ` ${cifra(n)}`);
const etiquetaRareza = (r) => { const [t, c] = RAREZA[rarezaActual(r)] || RAREZA.comun; const s = el('span', { className: 'rareza', textContent: t }); s.style.setProperty('--color', c); return s; };
const colorDe = (r) => (RAREZA[rarezaActual(r)] || RAREZA.comun)[1];
const jugador = (id, nombre) => el('a', { href: `/jugador/?u=${id}`, textContent: nombre });

// La imagen de un objeto: la calabaza con su medalla, la obra de arte (en su página) o una caja del color de su rareza.
const CAJA = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 18 24 10l16 8v18l-16 8-16-8Z" fill="currentColor" opacity=".18"/><path d="M8 18 24 26l16-8M24 26v18M8 18 24 10l16 8v18l-16 8-16-8Z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/></svg>';
function imagenDe(objeto, col) {
  const img = el('div', { className: 'img-baz' });
  if (col && col.imagen) img.append(el('img', { src: col.imagen, alt: objeto.nombre, draggable: false }));
  else img.innerHTML = col && col.tipo === 'calabaza' ? calabazaSVG({ lugar: col.lugar, clase: col.clase }, 96) : CAJA;
  return img;
}

// Tarjeta de la lista: imagen, nombre, rareza, quién lo vende, precio y su botón. Todo lo demás va en la página del producto.
const conocidas = new Map(); // lo que la lista ya sabe de cada pieza, para abrir su página sin esperar
function tarjetaObjeto({ objeto, coleccionable: col, pieza, linea, venta, mia, conCuenta }, izquierda, boton) {
  if (pieza) conocidas.set(pieza, { activo: true, cuenta: conCuenta, mia, venta, pieza: { id: pieza, objeto, coleccionable: col }, historial: null });
  const nombre = pieza ? el('a', { className: 'nombre-baz', href: `#mercado-pieza-${pieza}`, textContent: objeto.nombre }) : el('strong', { className: 'nombre-baz', textContent: objeto.nombre });
  if (pieza) nombre.addEventListener('click', salirDeLaLista);
  const t = el('article', { className: 'objeto-baz' }, imagenDe(objeto, col),
    el('div', { className: 'info-baz' }, nombre, el('p', { className: 'linea-baz sub' }, etiquetaRareza(objeto.rareza), el('span', { textContent: linea }))),
    el('div', { className: 'pie-baz' }, izquierda, boton));
  t.style.setProperty('--color', colorDe(objeto.rareza));
  return t;
}

// ---------- Página del producto ----------
// Al volver, la lista sigue donde estaba: no se pinta otra vez, salvo que algo haya cambiado (una compra, una venta).
let regreso = null; // { y } mientras se ve un producto abierto desde la lista
let cambio = false;
function salirDeLaLista(ev) {
  if (ev && (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button)) return; // en otra pestaña
  regreso = { y: window.scrollY };
  try { history.replaceState(history.state, '', '#mercado-bazar'); } catch (_) { /* sin historial */ }
}
export function volverAlBazar() {
  if (!regreso) return false;
  const { y } = regreso; regreso = null;
  const poner = () => window.scrollTo(0, y);
  if (cambio) { cambio = false; pintarBazar().then(poner); } else { poner(); window.requestAnimationFrame(poner); }
  return true;
}
const fechaDe = (f) => new Date(f).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
const VENTA = { primera: 'Primera venta', venta: 'Venta', reventa: 'Reventa' };
const A_LA_VISTA = 5;
// El historial, de lo más nuevo a lo más viejo. Si es largo se ven los últimos movimientos y un botón muestra el resto.
function historial(d) {
  const caja = el('section', { className: 'tarjeta ficha-historial' }, el('h2', { className: 'etiqueta', textContent: 'HISTORIAL' }));
  if (!d.historial) { caja.append(el('p', { className: 'sub', role: 'status', textContent: d.error || 'Un momento…' })); return caja; }
  caja.append(el('p', {}, 'Hoy es de ', jugador(d.pieza.dueno, d.pieza.duenoNombre), '.'));
  const pasos = d.historial.map((h) => el('li', {},
    el('p', { className: 'paso-baz' }, el('strong', { textContent: VENTA[h.tipo] || 'Venta' }), precioDe(h.precio, h.moneda)),
    el('p', {}, jugador(h.vendedor, h.vendedorNombre), ' → ', jugador(h.comprador, h.compradorNombre)),
    el('p', { className: 'sub' }, fechaDe(h.fecha), h.regalia ? ` · ${cifra(h.regalia)} al autor` : '')));
  const o = d.origen;
  if (o) pasos.unshift(el('li', {},
    el('p', { className: 'paso-baz' }, el('strong', { textContent: 'Cultivada' })),
    el('p', {}, 'Por ', jugador(o.granjero, o.granjeroNombre), o.granja ? ` en «${o.granja}»` : '', o.lugar ? `. ${o.lugar}º lugar del concurso #${o.concurso}` : '', '.'),
    el('p', { className: 'sub', textContent: `${fechaDe(o.fecha)} · llegó de Querencia por ${Number(o.oro || 0).toLocaleString('es-MX')} de oro` })));
  if (!d.historial.length) caja.append(el('p', { className: 'sub', textContent: 'Aún no cambia de dueño.' }));
  if (!pasos.length) return caja;
  pasos.reverse();
  const lista = el('ol', { className: 'pasos-baz' }, ...pasos); caja.append(lista);
  if (pasos.length > A_LA_VISTA + 1) {
    const resto = pasos.slice(A_LA_VISTA); resto.forEach((p) => { p.hidden = true; });
    const mas = el('button', { type: 'button', className: 'boton secundario', textContent: `Ver los ${pasos.length} movimientos` });
    mas.addEventListener('click', () => { resto.forEach((p) => { p.hidden = false; }); mas.remove(); const a = resto[0].querySelector('a'); if (a) a.focus({ preventScroll: true }); });
    caja.append(mas);
  }
  return caja;
}
// Lo que se puede hacer: comprarlo, quitarlo de la venta o ponerlo a la venta si es tuyo.
function acciones(d, aviso) {
  const alTerminar = () => { cambio = true; pintarPieza(d.pieza.id, false); };
  const caja = el('div', { className: 'compra-ficha' });
  if (d.venta) caja.append(el('div', { className: 'precio-grande-baz' }, el('span', { className: 'sub', textContent: d.mia ? 'En venta' : 'Precio' }), precioDe(d.venta.precio, d.venta.moneda)));
  if (d.mia && d.venta) caja.append(botonBazar('Quitar de la venta', { accion: 'bazar-quitar', venta: d.venta.id }, aviso, 'boton secundario', alTerminar));
  else if (d.mia) {
    const precio = el('input', { type: 'number', min: 0.0001, step: 'any', inputMode: 'decimal', placeholder: 'Precio', required: true, 'aria-label': `Precio en plata de ${d.pieza.objeto.nombre}` });
    const f = el('form', { className: 'vender-baz' }, icoMoneda('comun'), precio, el('button', { type: 'submit', className: 'boton', textContent: 'Vender' }));
    f.addEventListener('submit', (ev) => { ev.preventDefault(); accionBazar({ accion: 'bazar-vender', objeto: d.pieza.id, precio: Number(precio.value) }, aviso, f.querySelector('button'), alTerminar); });
    // Quien revende algo de otra persona también le deja su parte al autor.
    const autor = d.pieza.coleccionable && d.pieza.coleccionable.autor; const yo = (cuenta.actual() || {}).perfil || {};
    caja.append(f, el('p', { className: 'sub nota-comision', textContent: autor && autor !== yo.id ? `${LINEA_COMISION} Su autor, otro 5 %.` : LINEA_COMISION }));
  } else if (d.venta && d.cuenta) caja.append(botonBazar('Comprar', { accion: 'bazar-comprar', venta: d.venta.id }, aviso, 'boton', alTerminar));
  else if (d.venta) caja.append(el('a', { className: 'boton secundario', href: '#perfil', textContent: 'Entra para comprar' }));
  else if (d.historial) caja.append(el('p', { className: 'sub', textContent: 'Ahora no está a la venta.' }));
  return caja;
}
function pagina(d) {
  const { objeto, coleccionable: x } = d.pieza;
  const aviso = el('p', { className: 'sub', role: 'status' });
  const desc = (x && x.descripcion) || objeto.descripcion;
  const datos = [];
  const dato = (nombre, valor) => { if (valor) datos.push(el('div', {}, el('dt', { textContent: nombre }), el('dd', {}, valor))); };
  if (d.venta && !d.mia && (d.vendedorId || d.pieza.dueno)) dato('Vende', jugador(d.vendedorId || d.pieza.dueno, d.vendedor || d.pieza.duenoNombre));
  dato('Juego', nombreJuego(objeto.juego));
  if (x) {
    dato('Coleccionable', x.copias == null ? `Nº ${x.ejemplar || '?'}` : x.ejemplar ? `${x.ejemplar}/${x.copias}` : `de ${x.copias}`);
    dato('Medida', x.altura ? `${x.altura} cm` : null);
    dato('Código', x.codigo);
    dato(x.tipo === 'calabaza' ? 'Cultivada por' : 'Autor', jugador(x.autor, x.autorNombre));
  }
  const titulo = el('h1', { textContent: objeto.nombre, tabIndex: -1 });
  const t = el('section', { className: 'tarjeta ficha-baz' }, imagenDe(objeto, x),
    el('div', { className: 'cabeza-ficha' }, titulo, etiquetaRareza(objeto.rareza)),
    acciones(d, aviso), aviso,
    x && x.muestra ? el('div', { className: 'arte-audio' }, reproductorMuestra(x.muestra), el('span', { className: 'sub', textContent: 'Muestra de 30 s' })) : null,
    desc ? el('p', { textContent: desc }) : null,
    el('dl', { className: 'datos-ficha' }, ...datos));
  t.style.setProperty('--color', colorDe(objeto.rareza));
  return el('article', { className: 'pagina-baz' }, t, historial(d));
}
let turno = 0;
export async function pintarPieza(id, nueva = true) {
  const c = $('m-pieza'); if (!c) return;
  const mio = ++turno;
  const volver = el('a', { className: 'volver-baz', href: '#mercado-bazar', textContent: '‹ Bazar' });
  volver.addEventListener('click', (ev) => { if (regreso) { ev.preventDefault(); history.back(); } });
  const poner = (...x) => { c.textContent = ''; c.append(volver, ...x); };
  const previa = conocidas.get(id);
  if (nueva) {
    poner(previa ? pagina(previa) : el('p', { className: 'sub', role: 'status', textContent: 'Cargando…' }));
    const h = c.querySelector('h1'); if (h) h.focus({ preventScroll: true });
  }
  let d; try { d = await api(`/api/biblioteca?bazar=pieza&id=${id}`); } catch (err) { d = previa && nueva ? { ...previa, error: err.message } : { error: err.message }; }
  if (mio !== turno) return; // ya se abrió otra
  if (d.nino) poner(el('section', { className: 'tarjeta' }, el('p', { textContent: 'El Bazar es para cuentas de adulto.' })));
  else if (!d.pieza) poner(el('section', { className: 'tarjeta' }, el('p', { textContent: d.error || 'El Bazar no está disponible ahora.' })));
  else poner(pagina(d));
}

export async function pintarBazar() {
  const c = $('bazar-cuerpo'); if (!c) return;
  pintarArteBazar();
  let d; try { d = await api('/api/biblioteca?bazar=1'); } catch (_) { d = null; }
  c.textContent = ''; conocidas.clear();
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
    select('orden', [['recientes', 'Más nuevos'], ['barato', 'Precio menor'], ['caro', 'Precio mayor'], ['rareza', 'Más raros']], 'Ordenar'));
  const pasa = (o) => (!filtrosBazar.juego || o.juego === filtrosBazar.juego) && (!filtrosBazar.rareza || o.rareza === filtrosBazar.rareza);
  const orden = Object.keys(RAREZA);
  let ventas = d.ventas.filter((v) => pasa(v.objeto));
  if (filtrosBazar.orden === 'barato') ventas.sort((a, b) => a.precio - b.precio); else if (filtrosBazar.orden === 'caro') ventas.sort((a, b) => b.precio - a.precio);
  else if (filtrosBazar.orden === 'rareza') ventas.sort((a, b) => orden.indexOf(b.objeto.rareza) - orden.indexOf(a.objeto.rareza));
  const t = el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'BAZAR' }), el('p', { className: 'sub', textContent: 'Compra y vende objetos y coleccionables en plata.' }), filtros);
  if (d.saldos) t.append(el('p', { className: 'saldos-baz' }, 'Tienes: ', precioDe(d.saldos.comun, 'comun')));
  const aviso = el('p', { className: 'sub', role: 'status' });
  if (!ventas.length) t.append(el('p', { className: 'sub', textContent: d.ventas.length ? 'Nada coincide con estos filtros.' : 'Aún no hay objetos a la venta.' }));
  const lista = el('div', { className: 'lista-baz' });
  for (const v of ventas) {
    const boton = v.mia ? botonBazar('Quitar', { accion: 'bazar-quitar', venta: v.id }, aviso) : d.cuenta ? botonBazar('Comprar', { accion: 'bazar-comprar', venta: v.id }, aviso, 'boton') : null;
    const venta = { id: v.id, precio: v.precio, moneda: v.moneda };
    lista.append(tarjetaObjeto({ objeto: v.objeto, coleccionable: v.coleccionable, pieza: v.pieza, venta, mia: v.mia, conCuenta: d.cuenta, linea: v.mia ? 'tu venta' : `vende ${v.vendedor}` }, precioDe(v.precio, v.moneda), boton));
    if (v.pieza && !v.mia) Object.assign(conocidas.get(v.pieza), { vendedor: v.vendedor, vendedorId: v.vendedorId });
  }
  if (!d.cuenta) t.append(el('a', { className: 'boton secundario', href: '#perfil', textContent: 'Entra para comprar y vender' }));
  t.append(lista, aviso); c.append(t);
  if ((d.ofertas || []).length) c.append(tarjetaMonedas(d));
  // Tu bolsa de objetos: lo que tienes y lo que puedes poner a la venta.
  if (d.cuenta) {
    const tb = el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'TU BOLSA DE OBJETOS' }));
    const mios = d.bolsaDeObjetos.filter((x) => pasa(x.objeto));
    if (!mios.length) tb.append(el('p', { className: 'sub', textContent: d.bolsaDeObjetos.length ? 'Nada coincide con estos filtros.' : 'Aún no tienes objetos. Consíguelos jugando o aquí en el Bazar.' }));
    const av = el('p', { className: 'sub', role: 'status' });
    const guardados = el('div', { className: 'lista-baz' });
    for (const x of mios) {
      const v = x.venta ? d.ventas.find((y) => y.id === x.venta) || { id: x.venta } : null;
      const vender = el('a', { className: 'boton secundario', href: `#mercado-pieza-${x.id}`, textContent: 'Vender' }); vender.addEventListener('click', salirDeLaLista);
      const izquierda = v ? el('span', { className: 'estado-baz' }, 'En venta', v.precio ? ' · ' : '', v.precio ? precioDe(v.precio, v.moneda) : '') : el('span', { className: 'sub', textContent: 'En tu bolsa' });
      guardados.append(tarjetaObjeto({ objeto: x.objeto, coleccionable: x.coleccionable, pieza: x.id, linea: nombreJuego(x.objeto.juego), venta: v && v.precio ? { id: v.id, precio: v.precio, moneda: v.moneda } : null, mia: true, conCuenta: true },
        izquierda, v ? botonBazar('Quitar', { accion: 'bazar-quitar', venta: v.id }, av) : vender));
    }
    if (mios.length) tb.append(guardados);
    tb.append(av); c.append(tb);
  }
  // Bolsa interna de Génesis: solo la ven los fundadores (el servidor no la manda a nadie más).
  if (!d.bolsaInterna) return;
  const bi = d.bolsaInterna;
  c.append(el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'BOLSA DE GÉNESIS · SOLO FUNDADORES' }),
    el('p', { className: 'saldos-baz' }, ...Object.keys(MONEDA).flatMap((m, i) => [i ? ' · ' : '', precioDe(bi[m] || 0, m)])),
    el('p', { className: 'sub', textContent: 'Crece con el 2 % de cada venta del Bazar, la plata que se gasta en las máquinas de Génesis y el 5 % de cada libro.' })));
}
// La venta de monedas ya no existe: si quedó una oferta tuya de antes, aquí la quitas y recuperas lo apartado.
function tarjetaMonedas(d) {
  const t = el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'TUS OFERTAS DE MONEDAS' }),
    el('p', { className: 'sub', textContent: 'El Bazar ahora es solo en plata. Quítalas para recuperar tus monedas.' }));
  const aviso = el('p', { className: 'sub', role: 'status' });
  for (const o of d.ofertas) t.append(el('div', { className: 'objeto-baz moneda-baz' }, el('strong', {}, precioDe(o.cantidad, o.moneda)), botonBazar('Quitar', { accion: 'bazar-monedas-quitar', oferta: o.id }, aviso)));
  t.append(aviso);
  return t;
}
function botonBazar(texto, cuerpo, aviso, clase = 'boton secundario', alTerminar = pintarBazar) {
  const b = el('button', { type: 'button', className: clase, textContent: texto });
  b.addEventListener('click', () => accionBazar(cuerpo, aviso, b, alTerminar));
  return b;
}
async function accionBazar(cuerpo, aviso, boton, alTerminar = pintarBazar) {
  boton.disabled = true; aviso.textContent = 'Un momento…';
  try { await api('/api/biblioteca', cuerpo); aviso.textContent = ''; refrescarBarra(); alTerminar(); }
  catch (err) { aviso.textContent = err.message; boton.disabled = false; }
}
