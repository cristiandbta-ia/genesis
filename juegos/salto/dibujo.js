import { ANCHO, ALTO, SUELO, JX, JW, JH } from './sim.js';
import { fondo, brillo, sinBrillo, puntos, cuadros } from '../pantalla.js';

export function dibujar(g, e, C, f) {
  fondo(g, C);
  // Ciudad de neón al fondo: se mueve más lento que el suelo.
  const lejos = (e.dist * 0.25) % 90;
  g.fillStyle = C.carrilA;
  for (let k = -1; k < 6; k += 1) { const x = k * 90 - lejos; const h = 80 + ((k + Math.floor(e.dist / 360)) % 3 + 3) % 3 * 40; g.fillRect(x, SUELO - h - 40, 60, h + 40); }
  g.fillStyle = C.carrilB; g.fillRect(0, SUELO, ANCHO, ALTO - SUELO);
  brillo(g, C.a2, 12); g.fillStyle = C.a2; g.fillRect(0, SUELO, ANCHO, 3); sinBrillo(g);
  g.fillStyle = C.linea; const raya = e.dist % 40; for (let x = -raya; x < ANCHO; x += 40) g.fillRect(x, SUELO + 24, 20, 3);
  for (const m of e.monedas) { brillo(g, C.acento); g.fillStyle = C.acento; g.beginPath(); g.arc(m.x, m.y, 9, 0, 7); g.fill(); g.fillStyle = C.fondo; g.fillRect(m.x - 2, m.y - 5, 4, 10); sinBrillo(g); }
  for (const o of e.obs) {
    const y = SUELO - o.alto - o.h;
    const color = o.tipo === 'ave' || o.tipo === 'bloque' ? C.a3 : C.a1;
    brillo(g, color); g.fillStyle = color; g.fillRect(o.x, y, o.w, o.h);
    g.fillStyle = C.fondo;
    if (o.tipo === 'ave') { g.fillRect(o.x + 4, y + 8, o.w - 8, 4); g.fillRect(o.x + o.w - 9, y + 3, 4, 4); }
    else g.fillRect(o.x + 5, y + 5, o.w - 10, o.h - 10);
    sinBrillo(g);
  }
  // Corredor
  const y = e.y - JH; const golpe = e.ultimo === 'golpe';
  brillo(g, C.a2, 14);
  g.fillStyle = golpe ? C.tinta : C.a2; g.fillRect(JX, y + 8, JW, JH - 14);
  g.fillStyle = C.tinta; g.fillRect(JX + 6, y, JW - 10, 12);
  g.fillStyle = C.fondo; g.fillRect(JX + JW - 10, y + 3, 4, 4);
  const piernas = e.y < SUELO ? 0 : Math.floor(e.paso / 6) % 2;
  g.fillStyle = C.a1; g.fillRect(JX + 3 + piernas * 4, e.y - 6, 7, 6); g.fillRect(JX + JW - 10 - piernas * 4, e.y - 6, 7, 6);
  sinBrillo(g);
  puntos(g, C, f, e.puntos); cuadros(g, C.a2, Math.max(0, e.vidas));
}
