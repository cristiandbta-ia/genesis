// Videos de YouTube en TV: Canal oficial y Creadores, solo los que elige el equipo (Equipo › Videos).
// YouTube no se carga hasta que alguien toca un video: las imágenes salen de Génesis y el reproductor es el de privacidad mejorada.
import { cuenta, esNinos } from './genesis.js';

const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null && h !== false) n.append(h);
  return n;
};
export const FILAS = [['oficial', 'Canal oficial'], ['creadores', 'Creadores']];
export const enlaceVideo = (x) => (x.vertical ? `https://www.youtube.com/shorts/${x.v}` : `https://www.youtube.com/watch?v=${x.v}`);
const esVideo = (x) => x && /^[A-Za-z0-9_-]{11}$/.test(x.v || '');

// Las cuentas de niño no ven esta parte: YouTube puede poner anuncios y recomendar otros videos. Si no se sabe de quién es la cuenta, tampoco.
async function puedeVer() {
  if (esNinos()) return false;
  if (!cuenta.actual()) return true;
  const p = await cuenta.perfil().catch(() => null); return Boolean(p && p.tipo !== 'nino');
}

export function abrirVideo(x) {
  const marco = el('iframe', { title: x.titulo, src: `https://www.youtube-nocookie.com/embed/${x.v}?autoplay=1&playsinline=1&rel=0&hl=es`, allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture', allowFullscreen: true, referrerPolicy: 'strict-origin-when-cross-origin' });
  const cerrar = el('button', { type: 'button', className: 'video-cerrar', 'aria-label': 'Cerrar video', textContent: '×' });
  const d = el('dialog', { className: `video-caja${x.vertical ? ' vertical' : ''}`, 'aria-label': x.titulo },
    el('div', { className: 'video-cabeza' }, el('strong', { textContent: x.titulo }), cerrar),
    el('div', { className: 'video-marco' }, marco),
    el('div', { className: 'video-pie' }, el('span', { className: 'sub', textContent: x.canal || '' }), el('a', { href: enlaceVideo(x), target: '_blank', rel: 'noopener nofollow', textContent: 'Abrir en YouTube' })));
  const quitar = () => d.remove(); // al quitar el marco, el video se calla
  cerrar.addEventListener('click', () => d.close()); d.addEventListener('close', quitar);
  d.addEventListener('click', (ev) => { if (ev.target === d) d.close(); }); // fuera de la caja
  window.addEventListener('hashchange', () => { if (d.isConnected) d.close(); }, { once: true });
  document.body.append(d); d.showModal(); return d;
}

const PLAY = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.500 2v8l6-4z" fill="currentColor"/></svg>';
export function tarjetaVideo(x) {
  const img = el('img', { src: `/api/tabla?tipo=miniatura&v=${x.v}`, alt: '', loading: 'lazy', decoding: 'async', width: 480, height: 270 });
  img.addEventListener('error', () => img.remove());
  const play = el('span', { className: 'video-play' }); play.innerHTML = PLAY;
  const b = el('button', { type: 'button', className: 'video', 'aria-label': `Ver «${x.titulo}»${x.canal ? `, de ${x.canal}` : ''}` },
    el('span', { className: 'video-imagen' }, img, play), el('strong', { textContent: x.titulo }), x.canal ? el('span', { className: 'sub', textContent: x.canal }) : null);
  b.addEventListener('click', () => abrirVideo(x));
  return b;
}
// Una fila sin videos no sale; si no hay ninguno, toda la parte se esconde.
export async function pintarVideos(caja) {
  if (!caja) return;
  let d = null; if (await puedeVer()) { try { d = await fetch('/api/tabla?tipo=videos').then((r) => r.json()); } catch (_) { d = null; } }
  caja.textContent = '';
  for (const [k, nombre] of FILAS) {
    const lista = ((d && d[k]) || []).filter(esVideo); if (!lista.length) continue;
    caja.append(el('section', { className: 'tarjeta videos', 'aria-label': `Videos: ${nombre}` }, el('p', { className: 'etiqueta', textContent: nombre.toUpperCase() }),
      d.ejemplo ? el('p', { className: 'sub', textContent: 'Videos de ejemplo.' }) : null,
      el('ul', { className: 'videos-fila' }, ...lista.map((x) => el('li', {}, tarjetaVideo(x))))));
  }
  caja.classList.toggle('oculto', !caja.childNodes.length);
}
