import { ANCHO, ALTO, CARRILES, NAVE_Y, PISO_Y, xCarril } from './sim.js';
import { fondo, brillo, sinBrillo, puntos, cuadros } from '../../pantalla.js';

export function dibujar(g, e, C, f) {
  fondo(g, C);
  // Estrellas que bajan (dependen del paso, igual en la repetición).
  g.fillStyle = C.linea;
  for (let k = 0; k < 40; k += 1) { const x = (k * 97) % ANCHO; const y = (k * 53 + e.paso * (1 + (k % 3))) % ALTO; g.fillRect(x, y, 2, 2); }
  for (let c = 1; c < CARRILES; c += 1) { g.fillStyle = C.carrilA; g.fillRect((ANCHO / CARRILES) * c, 0, 1, ALTO); }
  brillo(g, C.a3, 10); g.fillStyle = C.a3; g.fillRect(0, PISO_Y + 8, ANCHO, 3); sinBrillo(g);
  for (const b of e.bonos) { const x = xCarril(b.c); brillo(g, C.a2, 14); g.fillStyle = C.a2; g.fillRect(x - 4, b.y - 12, 8, 24); g.fillRect(x - 10, b.y - 2, 20, 4); sinBrillo(g); }
  for (const r of e.rocas) {
    const x = xCarril(r.c); const t = 10 + r.max * 5;
    brillo(g, C.a3, 10); g.fillStyle = r.golpe > 0 ? C.tinta : C.a3; g.fillRect(x - t, r.y - t, t * 2, t * 2);
    g.fillStyle = C.fondo; g.fillRect(x - t + 5, r.y - t + 5, t * 2 - 10, t * 2 - 10);
    g.fillStyle = C.a3; for (let k = 0; k < r.hp; k += 1) g.fillRect(x - 3 - (r.hp - 1) * 4 + k * 8, r.y - 3, 6, 6);
    sinBrillo(g);
  }
  brillo(g, C.acento, 8); g.fillStyle = C.acento; for (const b of e.balas) g.fillRect(xCarril(b.c) - 2, b.y - 8, 4, 14); sinBrillo(g);
  // Nave
  const x = e.x, y = NAVE_Y;
  brillo(g, e.triple > 0 ? C.a2 : C.a1, 16);
  g.fillStyle = e.ultimo === 'choque' || e.ultimo === 'piso' ? C.tinta : C.a1;
  g.beginPath(); g.moveTo(x, y - 26); g.lineTo(x + 20, y + 14); g.lineTo(x - 20, y + 14); g.closePath(); g.fill();
  g.fillStyle = e.triple > 0 ? C.a2 : C.fondo; g.fillRect(x - 4, y - 8, 8, 10);
  sinBrillo(g);
  puntos(g, C, f, e.puntos); cuadros(g, C.a2, Math.max(0, e.escudos));
}
