// Juegos de la comunidad: lo que ya se lanzó por la Incubadora, hasta abajo de los juegos del Salón. Sin ninguno, la sección no sale.
import { guardado } from './genesis.js';
import { portadaJuego } from './arte.js';
import { botonLike } from './me-gusta.js';
import { multiPorId } from '../multi/catalogo.js';

const CLAVE = 'genesis.comunidad'; // juegos del catálogo que ya salieron: si no hay conexión, no regresan a «Muy pronto»
let pedidos = null;
// Devuelve la lista, o null si no se pudo leer.
export const deLaComunidad = (deNuevo = false) => (!deNuevo && pedidos) || (pedidos = Promise.resolve({ activo: true, juegos: [{ id: 1, juego: 'mazmorras', titulo: 'Mazmorras Maker', resumen: 'Baja a la mazmorra, junta espadas y vence a El Carnicero. También puedes armar la tuya.', genero: 'Acción', creador: 'PLAYER2', precio: 0, enlace: 'x', portada: null }] }).then((j) => {
  if (!j || !j.activo || !Array.isArray(j.juegos)) return null;
  guardado.escribir(CLAVE, j.juegos.map((x) => x.juego).filter(Boolean)); return j.juegos;
}).catch(() => null));
// Ids del catálogo que ya salieron por la Incubadora.
export async function yaSalieron() { const l = await deLaComunidad(); return l ? l.map((x) => x.juego).filter(Boolean) : guardado.leer(CLAVE, []); }

const el = (tag, props = {}, ...hijos) => { const n = Object.assign(document.createElement(tag), props); n.append(...hijos.filter(Boolean)); return n; };
export function tarjetaComunidad(x) {
  const j = x.juego ? multiPorId(x.juego) : null; const fuera = !j && Boolean(x.enlace);
  // Con precio, primero se compra en su página de la Incubadora.
  const a = el('a', { className: 'maquina', href: x.precio > 0 || !(j || x.enlace) ? `/#incubadora-${x.id}` : j ? `/multi/${j.id}/` : x.enlace });
  if (j) a.dataset.juego = j.id;
  if (fuera) { a.target = '_blank'; a.rel = 'noopener noreferrer nofollow'; }
  const imagen = x.portada ? el('img', { className: 'portada nitida', src: x.portada, alt: '', loading: 'lazy', decoding: 'async' }) : j ? portadaJuego(j) : el('span', { className: 'marco-letra', textContent: x.titulo.slice(0, 1).toUpperCase() });
  if (j && !x.portada) imagen.classList.add('nitida');
  a.append(el('span', { className: 'marco' }, imagen), el('span', { className: 'maquina-texto' },
    el('span', { className: 'nombre', textContent: x.titulo }), el('span', { className: 'lema', textContent: [x.genero, x.resumen].filter(Boolean).join(' · ') }),
    el('span', { className: 'de-quien' }, 'De ', el('b', { textContent: x.creador })), x.precio > 0 ? el('span', { className: 'costo', textContent: `${Math.ceil(x.precio)} de plata` }) : null));
  return j ? el('div', { className: 'con-like' }, a, botonLike(j.id, x.titulo)) : a; // el Hype vive con el juego del catálogo
}
export async function pintarComunidad(caja) {
  if (!caja) return; const lista = await deLaComunidad(); if (!lista) return;
  const juegos = caja.querySelector('.maquinas'); juegos.textContent = ''; juegos.append(...lista.map(tarjetaComunidad));
  caja.classList.toggle('oculto', !lista.length);
  const pronto = document.getElementById('pronto-comunidad'); if (pronto) pronto.classList.toggle('oculto', Boolean(lista.length));
}
