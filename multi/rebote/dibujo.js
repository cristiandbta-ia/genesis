import { ANCHO, ALTO, PALETA, Y0, Y1, META } from './sim.js';
import { fondo, brillo, sinBrillo, texto } from '../../juegos/pantalla.js';

// Cada jugador ve su paleta abajo: para el jugador 2 el campo se gira.
export function dibujar(g, e, C, f, yo = 0) {
  const gx = (x) => (yo === 1 ? ANCHO - x : x); const gy = (y) => (yo === 1 ? ALTO - y : y);
  fondo(g, C);
  g.fillStyle = C.linea; for (let x = 0; x < ANCHO; x += 24) g.fillRect(x, ALTO / 2 - 1, 12, 2);
  const col = [C.a1, C.a2];
  for (let j = 0; j < 2; j += 1) { brillo(g, col[j], 14); g.fillStyle = col[j]; g.fillRect(gx(e.x[j]) - PALETA / 2, gy(j === 0 ? Y0 : Y1) - 6, PALETA, 12); sinBrillo(g); }
  if (!e.fin) { brillo(g, C.tinta, 14); g.fillStyle = C.tinta; g.fillRect(gx(e.bola.x) - 7, gy(e.bola.y) - 7, 14, 14); sinBrillo(g); }
  const mio = e.marcador[yo], suyo = e.marcador[1 - yo];
  texto(g, C, f, String(suyo), ANCHO / 2, ALTO / 2 - 60, col[1 - yo], 34);
  texto(g, C, f, String(mio), ANCHO / 2, ALTO / 2 + 24, col[yo], 34);
  texto(g, C, f, `A ${META}`, 14, ALTO / 2 - 8, C.suave, 12, 'left');
  if (e.espera > 0 && !e.fin) texto(g, C, f, 'LISTOS…', ANCHO / 2, ALTO / 2 + 80, C.suave, 14);
}
