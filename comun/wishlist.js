// Perfil › Wishlist: los juegos que esperas, con su portada, en qué van y su última novedad. Es privada: no sale en el perfil público.
import { cuenta } from './genesis.js';
import { portadaJuego } from './arte.js';
import { hypes, darHype } from './progreso-cliente.js';
import { CORAZON } from './me-gusta.js';
import { cifras, nodoCifras } from './jugadores.js';
import { yaSalieron } from './comunidad.js';
import { juegoPorId } from '../juegos/catalogo.js';
import { multiPorId } from '../multi/catalogo.js';

const el = (tag, props = {}, ...hijos) => { const n = Object.assign(document.createElement(tag), props); n.append(...hijos.filter(Boolean)); return n; };
const ETAPA = { idea: 'Idea', prototipo: 'Prototipo', produccion: 'En producción', demo: 'Demo abierta', qa: 'En pruebas', lanzamiento: 'Ya salió' };
const dia = (x) => new Date(/^\d{4}-\d{2}-\d{2}$/.test(x) ? `${x}T12:00:00` : x).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });

async function pedir(cuerpo, ruta = '/api/progreso') {
  const r = await fetch(ruta, cuerpo ? { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify(cuerpo) } : { headers: await cuenta.cabeceras() });
  const j = await r.json().catch(() => ({})); if (!r.ok || j.error || j.activo === false) throw new Error(j.error || 'No se pudo. Inténtalo de nuevo.'); return j;
}
const likes = (n) => { const s = el('span', { className: 'likes', innerHTML: CORAZON }); s.append(el('b', { textContent: n.toLocaleString('es-MX') }), el('span', { className: 'solo-lector', textContent: ' Hype' })); return s; };
function tarjeta(x, total, alQuitar, salidos = []) {
  const j = x.tipo === 'juego' ? juegoPorId(x.id) || multiPorId(x.id) : null; if (x.tipo === 'juego' && !j) return null;
  const pronto = Boolean(j && j.pronto && !salidos.includes(j.id));
  const nombre = j ? j.nombre : x.titulo; const arcade = Boolean(j && juegoPorId(x.id));
  const enlace = j ? `/${arcade ? 'juegos' : 'multi'}/${j.id}/` : `/#incubadora-${x.id}`;
  const etapa = j ? (pronto ? 'Demo abierta' : 'En el Salón') : ETAPA[x.etapa] || x.etapa;
  // La novedad: lo último que publicó su equipo o, si no hay, la fecha que sigue.
  const novedad = x.novedad ? `${dia(x.novedad.fecha)}: ${x.novedad.texto}` : x.etapa !== 'lanzamiento' && x.lanzamiento ? `Sale el ${dia(x.lanzamiento)}.` : x.etapa !== 'demo' && x.etapa !== 'lanzamiento' && x.demo ? `Demo el ${dia(x.demo)}.` : pronto ? 'Te avisamos en el Salón cuando salga completo.' : '';
  const marco = el('a', { className: 'deseo-marco', href: enlace }, j ? portadaJuego(j) : x.portada ? el('img', { className: 'portada', src: x.portada, alt: '', loading: 'lazy' }) : el('span', { className: 'deseo-letra', textContent: nombre.slice(0, 1).toUpperCase() }));
  marco.setAttribute('aria-label', nombre); marco.tabIndex = -1;
  const quitar = el('button', { type: 'button', className: 'boton secundario', textContent: 'Quitar' }); quitar.setAttribute('aria-label', `Quitar ${nombre} de tu wishlist`);
  const nota = el('p', { className: 'sub' }); nota.setAttribute('role', 'status');
  const art = el('article', { className: 'deseo' }, marco, el('div', { className: 'deseo-texto' },
    el('h3', { textContent: nombre }),
    el('p', { className: 'deseo-datos' }, el('span', { className: 'deseo-etapa', textContent: etapa }), x.hype ? el('span', { textContent: 'Diste Hype' }) : null, j && !arcade && total && total.juegos[j.id].hype ? likes(total.juegos[j.id].hype) : null, j && total ? nodoCifras(total.juegos[j.id]) : null),
    novedad ? el('p', { className: 'deseo-novedad', textContent: novedad }) : null),
    el('div', { className: 'proximo-botones' }, el('a', { className: 'boton', href: enlace, textContent: j ? (pronto ? 'Jugar demo' : 'Jugar') : 'Ver proyecto' }), quitar), nota);
  quitar.addEventListener('click', async () => { quitar.disabled = true; try { await alQuitar(x); art.remove(); } catch (err) { nota.textContent = err.message; quitar.disabled = false; } });
  return art;
}
export async function pintarWishlist(c) {
  if (!c) return; const conCuenta = Boolean(cuenta.actual());
  c.textContent = ''; c.append(el('p', { className: 'sub', textContent: 'Cargando…' }));
  let lista; let total = null;
  try {
    const mios = await hypes(); // lo que diste sin cuenta en este teléfono pasa a ella antes de leerla
    lista = conCuenta ? (await pedir(null, '/api/progreso?wishlist=1')).wishlist : mios.todos.map((id) => ({ tipo: 'juego', id, hype: true })); total = await cifras();
  } catch (err) { c.textContent = ''; c.append(el('p', { className: 'sub', textContent: err.message })); return; }
  const vacio = () => { if (!c.querySelector('.deseo')) { c.textContent = ''; c.append(el('p', { className: 'sub', textContent: 'Aún está vacía. Al darle Hype a un juego, entra aquí solo.' }), el('a', { className: 'boton secundario', href: '#salon', textContent: 'Ver juegos' })); } };
  const quitar = async (x) => {
    if (!conCuenta) { if (!await darHype(x.id, false)) throw new Error('No se pudo. Inténtalo de nuevo.'); }
    else if (x.tipo === 'juego') await pedir({ accion: 'wishlist-quitar', juego: x.id });
    else await pedir({ accion: 'wishlist', id: x.id, quitar: true }, '/api/incubadora');
    setTimeout(vacio, 0);
  };
  const salidos = await yaSalieron(); c.textContent = '';
  if (!conCuenta && lista.length) c.append(el('p', { className: 'sub', textContent: 'Está guardada en este teléfono. Entra en Cuenta para tenerla en todos.' }));
  c.append(el('div', { className: 'deseos' }, ...lista.map((x) => tarjeta(x, total, quitar, salidos)))); vacio();
}
