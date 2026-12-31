// Los jugadores de un Perfil: Seguidores y Seguidos, con avatar, nombre, nivel y botón. Quien se sigue con alguien sale en las dos.
// Amigos (los que se siguen entre sí, primero quien está en línea) y Recientes (con quién jugaste) solo las ve su dueño. Las cuentas de niño no tienen esta sección.
import { cuenta } from './genesis.js';
import { avatarSVG } from './avatar.js';
import { MULTI } from '../multi/catalogo.js';
import { textoConexion } from './conexion.js';

const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null) n.append(h);
  return n;
};
const LISTAS = [['amigos', 'Amigos'], ['fans', 'Seguidores'], ['siguiendo', 'Seguidos'], ['recientes', 'Recientes']];
const PRIVADAS = ['amigos', 'recientes'];
const VACIO = {
  amigos: ['Aún no tienes amigos.', 'Cuando sigues a alguien y también te sigue, sale aquí y ves si está en línea. Solo tú ves esta lista.'],
  fans: ['Aún no tienes seguidores.', 'Comparte tu perfil público para que te sigan.', 'Aún no tiene seguidores.'],
  siguiendo: ['Aún no sigues a nadie.', 'Toca «Seguir» en Recientes o en el perfil de un jugador.', 'Aún no sigue a nadie.'],
  recientes: ['Aún no hay nadie por aquí.', 'Juega en línea con alguien que tenga cuenta y saldrá aquí.'],
};
export function haceCuanto(f, ahora = new Date()) {
  const dia = (d) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60e3) / 864e5); const x = new Date(f); const n = dia(ahora) - dia(x);
  if (n <= 0) return 'hoy'; if (n === 1) return 'ayer'; if (n < 7) return `hace\u00a0${n}\u00a0días`;
  return x.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
}
const DUELO = '<svg viewBox="0 0 14 14" shape-rendering="crispEdges" aria-hidden="true"><path d="M1 1h2v1h1v1h1v1h1v1h2V4h1V3h1V2h1V1h2v2h-1v1h-1v1h-1v1H9v2h1v1h1V8h2v2h-1v1h1v2h-2v-1h-1v1H8v-2h1v-1H8V9H6v1H5v1h1v2H4v-1H3v1H1v-2h1v-1H1V8h2v1h1V8h1V6H4V5H3V4H2V3H1z" fill="currentColor"/></svg>';
const JUNTOS = '<svg viewBox="0 0 14 14" shape-rendering="crispEdges" aria-hidden="true"><path d="M3 2h3v3H3zM8 2h3v3H8zM1 7h2V6h3v1h2V6h3v1h2v5H8V9H6v3H1z" fill="currentColor"/></svg>';

// d: lo que da /api/progreso?social=…  · propio: es tu perfil · conCuenta: quien mira entró a su cuenta · yo: su id.
// seguir(id): promesa que sigue a esa cuenta. Devuelve la tarjeta; con .abrir(lista) se cambia de lista desde fuera.
export function tarjetaAmigos(d, { propio = false, conCuenta = false, yo = null, seguir = async () => {}, lista = null } = {}) {
  const listas = LISTAS.filter(([k]) => propio || !PRIVADAS.includes(k));
  const enLinea = (id) => Boolean(d.personas[id] && d.personas[id].linea && d.personas[id].linea.enLinea);
  const amigos = [...(d.amigos || [])].sort((a, b) => enLinea(b) - enLinea(a)); // en línea primero; el resto, en su orden
  const listaDe = (k) => (k === 'amigos' ? amigos : d[k]);
  const cuantos = (k) => (k === 'recientes' ? (d.recientes || []).length : k === 'amigos' ? amigos.length : d.totales[k]);
  let cual = lista || (listas.find(([k]) => cuantos(k)) || listas[0])[0];
  const sigo = new Set(d.sigo || []); const juntos = new Set(amigos);
  const fichas = el('div', { className: 'segmentos amigos-listas', role: 'tablist', 'aria-label': 'Listas de jugadores' });
  fichas.style.gridTemplateColumns = `repeat(${listas.length},auto)`;
  const cuerpo = el('div', { role: 'tabpanel' }); const aviso = el('p', { className: 'sub amigos-aviso', role: 'status' });
  const fila = (id, extra) => {
    const p = d.personas[id]; if (!p) return null;
    const cara = el('span', { className: 'cara-mini', 'aria-hidden': 'true' }); cara.innerHTML = avatarSVG(p.avatar, id);
    const pie = el('span', { className: 'sub' });
    if (extra) {
      const rival = extra.como === 'rival'; const ico = el('span', { className: `amigos-como ${extra.como}` }); ico.innerHTML = rival ? DUELO : JUNTOS; ico.append(rival ? 'Rival' : 'En equipo');
      pie.append(ico, ` · ${(MULTI.find((m) => m.id === extra.juego) || { nombre: 'un juego' }).nombre} · ${haceCuanto(extra.fecha)}`);
    } else pie.textContent = `Nivel ${p.nivel}${!propio || cual === 'amigos' ? '' : juntos.has(id) ? ' · se siguen' : cual === 'fans' ? ' · te sigue' : ''}`;
    const con = id === yo ? '' : textoConexion(p.linea); if (p.linea && p.linea.enLinea && con) cara.classList.add('en-linea');
    const datos = el('a', { className: 'amigos-datos', href: `/jugador/?u=${id}` }, cara, el('span', {}, el('strong', { textContent: p.nombre }), pie, con ? el('span', { className: `sub conexion${p.linea.enLinea ? ' activa' : ''}`, textContent: con }) : null));
    let boton = null;
    if (id === yo) boton = el('span', { className: 'sub amigos-tu', textContent: 'Tú' });
    else if (conCuenta && !sigo.has(id)) {
      boton = el('button', { type: 'button', className: 'boton chico', textContent: 'Seguir', 'aria-label': `Seguir a ${p.nombre}` });
      boton.addEventListener('click', async () => { boton.disabled = true; aviso.textContent = ''; try { await seguir(id); } catch (err) { aviso.textContent = err.message; boton.disabled = false; } });
    } else boton = el('a', { className: 'boton secundario chico', href: `/jugador/?u=${id}`, textContent: 'Ver perfil', 'aria-label': `Ver el perfil de ${p.nombre}` });
    return el('li', {}, datos, boton);
  };
  const pintar = () => {
    fichas.textContent = '';
    for (const [k, t] of listas) {
      const conectados = k === 'amigos' ? amigos.filter(enLinea).length : 0; const n = k === 'amigos' ? conectados : cuantos(k); // en Amigos, solo cuántos están en línea
      const b = el('button', { type: 'button', className: `chip${k === cual ? ' activo' : ''}`, role: 'tab', 'aria-selected': String(k === cual) }, el('span', { textContent: t }), n ? el('b', { className: k === 'amigos' ? 'en-linea' : '', textContent: n }) : null);
      if (k === 'amigos' && n) b.setAttribute('aria-label', `Amigos, ${n} en línea`);
      b.addEventListener('click', () => { cual = k; aviso.textContent = ''; pintar(); }); fichas.append(b);
    }
    cuerpo.textContent = '';
    const filas = (cual === 'recientes' ? (d.recientes || []).map((x) => fila(x.id, x)) : listaDe(cual).map((id) => fila(id))).filter(Boolean);
    if (cual === 'recientes' && d.recientes === null) { cuerpo.append(el('div', { className: 'amigos-vacio' }, el('p', { textContent: 'Muy pronto.' }), el('p', { className: 'sub', textContent: 'Aquí verás con quién jugaste en línea.' }))); return; }
    if (!filas.length) { const v = VACIO[cual]; cuerpo.append(el('div', { className: 'amigos-vacio' }, el('p', { textContent: propio ? v[0] : v[2] }), propio ? el('p', { className: 'sub', textContent: v[1] }) : null, propio && cual === 'recientes' ? el('a', { className: 'boton secundario', href: '/#salon', textContent: 'Buscar un juego en línea' }) : null)); return; }
    cuerpo.append(el('ul', { className: 'amigos-lista' }, ...filas));
    const mas = PRIVADAS.includes(cual) ? 0 : d.totales[cual] - filas.length;
    if (mas > 0) cuerpo.append(el('p', { className: 'sub', textContent: `y ${mas} más` }));
  };
  pintar();
  const t = el('section', { className: 'tarjeta amigos', id: 'amigos' }, el('p', { className: 'etiqueta', textContent: propio ? 'AMIGOS Y SEGUIDORES' : 'SEGUIDORES' }), fichas, cuerpo, aviso);
  t.lista = () => cual;
  t.abrir = (k) => { if (!listas.some(([x]) => x === k)) return; cual = k; pintar(); if (t.scrollIntoView) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  return t;
}

// Las cifras de Seguidores y Seguidos de la tarjeta abren su lista.
let abierta = null;
if (typeof document !== 'undefined') document.addEventListener('click', (ev) => { const b = ev.target.closest && ev.target.closest('[data-lista]'); if (b && abierta && abierta.isConnected) abierta.abrir(b.dataset.lista); });

// Pide las listas y las pone en «caja». Al seguir a alguien, se vuelven a pedir y se corrigen las cifras de la tarjeta.
export async function pintarAmigos(caja, id, { propio = false, lista = null } = {}) {
  const conCuenta = Boolean(cuenta.actual());
  const pedir = async (cuerpo, ruta) => {
    const r = await fetch(ruta || '/api/progreso', cuerpo ? { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify(cuerpo) } : { headers: await cuenta.cabeceras() });
    const j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(j.error || 'No se pudo. Inténtalo de nuevo.'); return j;
  };
  try {
    const j = await pedir(null, `/api/progreso?social=${encodeURIComponent(id)}`); const d = j.social;
    if (!d || d.nino) { caja.textContent = ''; return; }
    abierta = tarjetaAmigos(d, { propio, conCuenta, yo: conCuenta ? j.yo : null, lista, seguir: async (otro) => { const donde = abierta.lista(); await pedir({ accion: 'seguir', id: otro, seguir: true }); await pintarAmigos(caja, id, { propio, lista: donde }); } });
    caja.textContent = ''; caja.append(abierta);
    for (const b of document.querySelectorAll('.gamer-stats [data-lista]')) { const n = b.querySelector('b'); const t = b.querySelector('span'); const x = Number(d.totales[b.dataset.lista] || 0); if (n) n.textContent = x.toLocaleString('es-MX'); if (t && b.dataset.lista === 'fans') t.textContent = x === 1 ? 'Seguidor' : 'Seguidores'; }
  } catch (_) { caja.textContent = ''; }
}
