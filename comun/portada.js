// Portada de Génesis (la G): qué es Génesis y sus seis áreas. Tocar un área abre sus accesos debajo; una a la vez.
import { COLECCIONABLES } from './progreso.js';
import { JUEGOS } from '../juegos/catalogo.js';
import { MULTI } from '../multi/catalogo.js';

// Íconos en píxeles de dos tonos: «#» el color principal, «o» el segundo.
const ICONOS = {
  jugar: ['..##########..', '.############.', '###o######oo##', '##ooo#####oo##', '###o###oo#####', '#######oo#####', '######..######', '#####....#####', '.###......###.'],
  crear: ['....######....', '..##########..', '.###oo##oo###.', '.############.', '##oo######oo##', '############..', '#########.....', '.##oo####.....', '.##oo#####....', '...######.....'],
  compartir: ['...##.....oo..', '..####...oooo.', '..####...oooo.', '...##.....oo..', '.######.oooooo', '########oooooo', '########oooooo', '########oooooo'],
  comercializar: ['.############.', '##oo##oo##oo##', '##oo##oo##oo##', '.#..##..##..#.', '.############.', '.##....######.', '.##....##oo##.', '.##....##oo##.', '.##....######.', '.############.'],
  aprender: ['......##......', '....######....', '..##########..', '##############', '..##########.o', '...oo####oo..o', '...oooooooo..o', '...oooooooo.oo', '....oooooo..oo'],
  emprender: ['.........####.', '.......######.', '......###oo##.', '.....####oo#..', '..#########...', '.#########....', '.##.#####.....', '....####......', '..oo.###......', '.ooo.##.......', 'ooo...........'],
};
export function dibujar(filas) {
  const ancho = Math.max(...filas.map((f) => f.length));
  let r = '';
  filas.forEach((f, y) => { for (const m of f.matchAll(/#+|o+/g)) r += `<rect x="${m.index}" y="${y}" width="${m[0].length}" height="1" fill="var(${m[0][0] === '#' ? '--tinta' : '--p-2'})"/>`; });
  return `<svg viewBox="0 0 ${ancho} ${filas.length}" width="${ancho * 3}" height="${filas.length * 3}" shape-rendering="crispEdges">${r}</svg>`;
}

export function prepararPortada() {
  const areas = document.getElementById('areas'); if (!areas) return;
  for (const s of areas.querySelectorAll('[data-icono]')) s.innerHTML = dibujar(ICONOS[s.dataset.icono]);
  // Las cifras salen del catálogo: juegos que están en el Salón y logros que ya se pueden ganar.
  document.getElementById('portada-juegos').textContent = JUEGOS.length + MULTI.filter((m) => !m.prueba && !m.pronto).length;
  document.getElementById('portada-logros').textContent = COLECCIONABLES.filter((x) => !x.pronto).length;
  const botones = [...areas.querySelectorAll('.area')];
  const panel = (b) => document.getElementById(b.getAttribute('aria-controls'));
  for (const b of botones) {
    b.addEventListener('click', () => {
      const abrir = b.getAttribute('aria-expanded') !== 'true';
      for (const x of botones) { const si = abrir && x === b; x.setAttribute('aria-expanded', String(si)); panel(x).hidden = !si; }
      if (abrir && panel(b).scrollIntoView) panel(b).scrollIntoView({ block: 'nearest' });
    });
  }
}
