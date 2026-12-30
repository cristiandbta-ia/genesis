// La cáscara de Génesis en computadora: menú lateral, atajos del teclado, la Plaza y la columna «En vivo».
import { el, svg, escribiendo, area } from './util.js';
import { dibujar } from '../portada.js';
import { iconoPerfil } from '../iconos-perfil.js';
import { armarPlaza } from './plaza.js';
import { armarVivo, tablaDe } from './vivo.js';
import { armarPendones } from './pendones.js';
import { horizonte } from './fondo.js';
import { MUNDOS, mundoPorId, moverClip, pararClip } from './mundos.js';

const ICONO = {
  plaza: ['...########...', '..##########..', '.###oooooo###.', '.##oooooooo##.', '.##oooooooo##.', '.##oooooooo##.', '.##oooooooo##.', '.##oooooooo##.', '.##oooooooo##.', '####oooooo####', '##############'],
  incubadora: ['......##......', '.....####.....', '....##oo##....', '....##oo##....', '....######....', '....######....', '...########...', '..##.####.##..', '..#..####..#..', '.....oooo.....', '......oo......'],
  revista: ['.############.', '.#oooooooooo#.', '.#oo######oo#.', '.#oooooooooo#.', '.#.####.###.#.', '.#.####.....#.', '.#.####.###.#.', '.#..........#.', '.#.########.#.', '.############.'],
  reportar: ['......##......', '.....####.....', '.....#oo#.....', '....##oo##....', '....##oo##....', '...###oo###...', '...########...', '..####oo####..', '..############', '..............'],
};
// Lo que el menú del teléfono no trae. «antes»: va arriba del Salón.
const EXTRA = [
  { id: 'genesis', href: '#genesis', texto: 'Plaza', icono: dibujar(ICONO.plaza), antes: true },
  { id: 'perfil', href: '#perfil', texto: 'Perfil', icono: iconoPerfil('cuenta') },
  { id: 'incubadora', href: '#incubadora', texto: 'Incubadora', icono: dibujar(ICONO.incubadora), corte: true },
  { href: '/revista', texto: 'Revista', icono: dibujar(ICONO.revista) },
  { id: 'reportar', href: '#reportar', texto: 'Reportar', icono: dibujar(ICONO.reportar), abajo: true },
];
const areaDe = () => { const h = location.hash.slice(1); if (h.startsWith('perfil')) return 'perfil'; if (h.startsWith('incubadora')) return 'incubadora'; if (h.startsWith('mercado')) return 'mercado'; return ['genesis', 'reportar', 'tabla', 'repeticiones'].includes(h) ? h : 'salon'; };

function armarMenu() {
  const nav = document.querySelector('nav.menu'); if (!nav) return;
  for (const x of EXTRA) {
    const a = el('a', { href: x.href, className: `solo-pc${x.corte ? ' corte' : ''}${x.abajo ? ' abajo' : ''}`, 'aria-label': x.texto }, svg(x.icono), el('span', { textContent: x.texto }));
    if (x.id) a.dataset.pestana = x.id;
    if (x.antes) nav.prepend(a); else nav.append(a);
  }
  [...nav.querySelectorAll('a')].slice(0, 7).forEach((a, k) => { a.setAttribute('aria-keyshortcuts', String(k + 1)); a.append(el('kbd', { textContent: String(k + 1), 'aria-hidden': 'true' })); });
}
function marcarArea() {
  const p = areaDe(); document.documentElement.dataset.area = p;
  document.querySelectorAll('nav.menu a.solo-pc[data-pestana]').forEach((a) => { const si = a.dataset.pestana === p; a.classList.toggle('activo', si); if (si) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}

// Las máquinas del Salón se mueven al pasar el mouse o al llegar con el teclado, y la columna de la derecha enseña su Gran Tabla.
const idDe = (a) => ((a.getAttribute('href') || '').match(/^\/(?:juegos|multi)\/([a-z0-9-]+)/) || [])[1] || (a.querySelector('input') || {}).value;
function animarSalon() {
  const salon = document.getElementById('salon'); if (!salon) return;
  let actual = null; let espera = 0;
  const entra = (t) => {
    const a = t.closest && t.closest('.maquina,.proximo .marco,.mini'); if (!a || a === actual) return; sale();
    const m = mundoPorId(idDe(a)); if (!m) return; actual = a; a.style.setProperty('--mundo', m.color);
    espera = setTimeout(() => { moverClip(a.classList.contains('marco') ? a : a.querySelector('.marco,.mini-marco'), m); tablaDe(m.id); }, 140);
  };
  function sale() { clearTimeout(espera); if (actual) pararClip(actual); actual = null; }
  salon.addEventListener('pointerover', (ev) => { if (ev.pointerType !== 'touch') entra(ev.target); });
  salon.addEventListener('pointerleave', sale);
  salon.addEventListener('focusin', (ev) => entra(ev.target)); salon.addEventListener('focusout', sale);
}
// Flechas en el Salón: van a la máquina más cercana en esa dirección.
function flechas(ev) {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key]; if (!d) return false;
  const lista = [...document.querySelectorAll('#salon a.maquina,#salon a.reto-jugar,#salon .proximo a.marco')].filter((a) => a.offsetParent);
  const aqui = document.activeElement; if (!lista.length) return false;
  if (!lista.includes(aqui)) { if (aqui && aqui !== document.body) return false; lista[0].focus(); return true; }
  const c = (r) => [r.left + r.width / 2, r.top + r.height / 2]; const [x, y] = c(aqui.getBoundingClientRect()); let mejor = null; let menos = Infinity;
  for (const a of lista) { if (a === aqui) continue; const [i, j] = c(a.getBoundingClientRect()); const dx = i - x; const dy = j - y; const va = dx * d[0] + dy * d[1]; if (va < 12) continue; const lado = Math.abs(d[0] ? dy : dx); if (lado > va * 2.4) continue; const n = va + lado * 2; if (n < menos) { menos = n; mejor = a; } }
  if (mejor) { mejor.focus({ preventScroll: true }); mejor.scrollIntoView({ block: 'nearest', behavior: 'auto' }); }
  return Boolean(mejor);
}

export function armar(medida) {
  // Al abrir el sitio en computadora se llega a la Plaza. Quien vuelve de un juego o trae una sección en el enlace llega a donde iba.
  const propio = document.referrer && new URL(document.referrer).origin === location.origin;
  armarMenu(); marcarArea();
  const h = el('div', { className: 'horizonte', 'aria-hidden': 'true' }); h.innerHTML = horizonte(); document.body.append(h);
  const plaza = armarPlaza({ alElegir: (m) => { if (area() === 'genesis') tablaDe(m.id); } });
  armarVivo(MUNDOS[0].id); armarPendones(); animarSalon();
  window.addEventListener('hashchange', () => { marcarArea(); if (area() === 'genesis') tablaDe(plaza.elegido().id); });
  document.addEventListener('keydown', (ev) => {
    if (!medida.matches || ev.defaultPrevented || escribiendo(ev)) return;
    if (/^[1-7]$/.test(ev.key)) { const a = document.querySelector(`nav.menu a[aria-keyshortcuts="${ev.key}"]`); if (a) { ev.preventDefault(); a.click(); } return; }
    if (area() === 'genesis' ? plaza.tecla(ev) : area() === 'salon' && flechas(ev)) ev.preventDefault();
  });
  if (!location.hash && !propio && location.pathname === '/') location.replace('#genesis');
}
