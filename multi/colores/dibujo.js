import { ANCHO, ALTO, CARRILES, LINEA_Y, xCarril } from './sim.js';
import { fondo, brillo, sinBrillo, puntos, cuadros, texto } from '../../juegos/pantalla.js';

export function dibujar(g, e, C, f, yo = 0) {
  const col = [C.a1, C.a2, C.acento, C.a3];
  fondo(g, C);
  for (let c = 0; c < CARRILES; c += 1) { g.fillStyle = c % 2 ? C.carrilA : C.carrilB; g.fillRect((ANCHO / CARRILES) * c, 0, ANCHO / CARRILES, ALTO); }
  g.fillStyle = C.linea; g.fillRect(0, LINEA_Y + 26, ANCHO, 3);
  for (const o of e.objs) {
    const x = xCarril(o.c), y = o.y;
    if (o.tipo === 'bomba') { g.fillStyle = C.suave; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); g.fillStyle = C.fondo; g.fillRect(x - 6, y - 2, 12, 4); }
    else if (o.tipo === 'estrella') { brillo(g, C.tinta, 16); g.fillStyle = C.tinta; g.fillRect(x - 15, y - 4, 30, 8); g.fillRect(x - 4, y - 15, 8, 30); sinBrillo(g); texto(g, C, f, '2', x, y + 16, C.tinta, 11); }
    else { brillo(g, col[o.tipo], 12); g.fillStyle = col[o.tipo]; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); sinBrillo(g); }
  }
  // Canastas de cada jugador (si comparten carril, se apilan).
  const usados = {};
  e.carriles.forEach((c, j) => {
    const k = usados[c] = (usados[c] || 0) + 1;
    const x = xCarril(c), y = LINEA_Y + (k - 1) * 8;
    brillo(g, col[j], j === yo ? 16 : 6); g.fillStyle = col[j]; g.fillRect(x - 24, y - 6, 48, 14); g.fillRect(x - 24, y - 18, 6, 14); g.fillRect(x + 18, y - 18, 6, 14); sinBrillo(g);
    if (j === yo) texto(g, C, f, 'TÚ', x, y + 12, C.tinta, 10);
  });
  puntos(g, C, f, e.puntos); cuadros(g, C.a2, e.vidas);
  texto(g, C, f, `NIVEL ${e.nivel}`, ANCHO / 2, 16, C.a2, 15);
  if (e.paso < 180) texto(g, C, f, 'Atrapa solo lo de tu color', ANCHO / 2, 260, col[yo], 16);
}
