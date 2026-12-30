// Los mundos de la Plaza: todos los juegos del Salón, en su orden, con su color y su clip.
import { JUEGOS } from '../../juegos/catalogo.js';
import { MULTI } from '../../multi/catalogo.js';

const COLOR = { salto: '#7C93FF', 'ruta-neon': '#FF7FA6', carrera: '#F2A65A', torre: '#B98CFF', meteoros: '#FF9A5C', ritmo: '#7FE08A', galactica: '#5CC8E8', vitral: '#E58AD0', banda: '#8FE39A', expedicion: '#D9AE6A', descerebrados: '#FFA94F', ajedrez: '#E2BD78', rebote: '#F07AC0', frente: '#6FC3F0', querencia: '#9BD66B', mazmorras: '#A78BFA' };
// Clips de partidas reales, sin sonido. Un juego nuevo sin clip muestra su miniatura.
const CLIPS = new Set(Object.keys(COLOR));
const grupoDe = (j) => (j.tipo === 'duelo' ? 'duelos' : j.tipo === 'solo' ? 'propios' : 'equipo');
export const GRUPOS_MUNDO = [['', 'Todos'], ['arcade', 'Arcade'], ['equipo', 'En equipo'], ['duelos', '1 vs 1'], ['propios', 'A tu ritmo']];
export const MUNDOS = [
  ...JUEGOS.map((j) => ({ j, grupo: 'arcade', enlace: `/juegos/${j.id}/`, costo: j.costo || 1 })),
  ...MULTI.filter((j) => !j.prueba && !j.pronto).map((j) => ({ j, grupo: grupoDe(j), enlace: `/multi/${j.id}/` })),
  ...MULTI.filter((j) => !j.prueba && j.pronto).map((j) => ({ j, grupo: grupoDe(j), enlace: `/multi/${j.id}/`, demo: true })),
].map((m) => ({ ...m, id: m.j.id, nombre: m.j.nombre, color: COLOR[m.j.id] || '#B9A2E6', clip: CLIPS.has(m.j.id) }));
export const mundoPorId = (id) => MUNDOS.find((m) => m.id === id) || null;
export const jugadoresDe = (m) => (m.grupo === 'arcade' || m.j.tipo === 'solo' ? '1 jugador' : m.j.tipo === 'duelo' ? '2 jugadores' : `1 a ${m.j.max} jugadores`);

const quieto = window.matchMedia('(prefers-reduced-motion:reduce)');
export const conMovimiento = () => !quieto.matches;
export const cuadroDe = (m) => (m.clip ? `/comun/pc/clips/${m.id}.webp` : m.j.miniatura || `/comun/img/juegos/${m.id}.png`);
// Pone el juego en movimiento dentro de «caja», encima de su imagen, y lo quita. Con «reducir movimiento» no hace nada.
export function moverClip(caja, m) {
  if (!m || !m.clip || !conMovimiento() || caja.querySelector('video.clip')) return;
  const v = document.createElement('video');
  Object.assign(v, { className: 'clip', src: `/comun/pc/clips/${m.id}.mp4`, muted: true, loop: true, playsInline: true, preload: 'auto' });
  v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
  v.addEventListener('playing', () => v.classList.add('listo'), { once: true });
  caja.append(v); const p = v.play(); if (p && p.catch) p.catch(() => {});
}
export function pararClip(caja) { const v = caja.querySelector('video.clip'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); } }
