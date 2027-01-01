import { ANCHO, ALTO, CARRILES, LINEA_Y } from './sim.js';
import { fondo, brillo, sinBrillo, puntos, cuadros } from '../../pantalla.js';
const xCarril = (c) => (ANCHO / CARRILES) * (c + 0.5);

export function dibujar(g, e, C, f) {
  fondo(g, C);
  for (let c = 0; c < CARRILES; c += 1) { g.fillStyle = c % 2 ? C.carrilA : C.carrilB; g.fillRect((ANCHO / CARRILES) * c, 0, ANCHO / CARRILES, ALTO); }
  g.fillStyle = C.linea; g.fillRect(0, LINEA_Y + 26, ANCHO, 4);
  for (const o of e.objs) {
    const x = xCarril(o.c), y = o.y;
    brillo(g, o.tipo === 'piedra' ? C.a3 : o.tipo === 'estrella' ? C.a2 : C.a1);
    if (o.tipo === 'ficha') { g.fillStyle = C.a1; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); g.fillStyle = C.fondo; g.fillRect(x - 3, y - 7, 6, 14); }
    else if (o.tipo === 'estrella') { g.fillStyle = C.a2; g.fillRect(x - 14, y - 4, 28, 8); g.fillRect(x - 4, y - 14, 8, 28); g.fillStyle = C.a1; g.fillRect(x - 4, y - 4, 8, 8); }
    else { g.fillStyle = C.a3; g.fillRect(x - 15, y - 15, 30, 30); g.fillStyle = C.fondo; g.fillRect(x - 9, y - 9, 18, 18); g.fillStyle = C.a3; g.fillRect(x - 4, y - 4, 8, 8); }
    sinBrillo(g);
  }
  brillo(g, C.a1, 12);
  const px = xCarril(e.carril), py = LINEA_Y;
  g.fillStyle = e.ultimo === 'piedra' ? C.tinta : C.a2; g.fillRect(px - 22, py - 12, 44, 22);
  g.fillStyle = C.a1; g.fillRect(px - 18, py - 20, 36, 8);
  g.fillStyle = C.tinta; g.fillRect(px - 16, py + 10, 8, 8); g.fillRect(px + 8, py + 10, 8, 8);
  sinBrillo(g);
  puntos(g, C, f, e.puntos); cuadros(g, C.a2, e.vidas);
}
