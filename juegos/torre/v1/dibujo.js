import { ANCHO, ALTO, ALTO_PISO } from './sim.js';
import { fondo, brillo, sinBrillo, puntos, texto } from '../../pantalla.js';
const BASE_Y = 600;

export function dibujar(g, e, C, f) {
  fondo(g, C);
  // La cámara sube cuando la torre crece: siempre se ven los últimos pisos.
  const n = e.pisos.length;
  const sube = Math.max(0, (n - 12) * ALTO_PISO);
  const yPiso = (i) => BASE_Y - (i + 1) * ALTO_PISO + sube;
  g.fillStyle = C.carrilA; for (let y = (sube % 40) - 40; y < ALTO; y += 40) g.fillRect(0, y, ANCHO, 1);
  g.fillStyle = C.carrilB; g.fillRect(0, BASE_Y + sube, ANCHO, ALTO);
  const colores = [C.a1, C.a2, C.a3, C.acento];
  e.pisos.forEach((p, i) => {
    const y = yPiso(i); if (y > ALTO || y < -ALTO_PISO) return;
    const c = colores[i % 4]; brillo(g, c, 8); g.fillStyle = c; g.fillRect(p.x, y, p.w, ALTO_PISO - 2);
    g.fillStyle = C.fondo; g.fillRect(p.x + 4, y + 9, Math.max(0, p.w - 8), 4); sinBrillo(g);
  });
  if (e.corte) { const t = e.paso - e.corte.paso; const y = yPiso(e.corte.piso) + t * t * 0.08; if (y < ALTO) { g.globalAlpha = 0.6; g.fillStyle = C.tinta; g.fillRect(e.corte.x, y, e.corte.w, ALTO_PISO - 2); g.globalAlpha = 1; } }
  if (!e.fin) {
    const c = colores[n % 4]; const y = yPiso(n);
    brillo(g, c, 14); g.fillStyle = c; g.fillRect(e.mov.x, y, e.mov.w, ALTO_PISO - 2); sinBrillo(g);
    // Guía tenue: dónde quedaría exacto.
    const top = e.pisos[n - 1]; g.fillStyle = C.linea; g.fillRect(top.x, y + ALTO_PISO - 4, 3, 6); g.fillRect(top.x + top.w - 3, y + ALTO_PISO - 4, 3, 6);
  }
  puntos(g, C, f, e.puntos);
  texto(g, C, f, `${n - 1} pisos`, ANCHO - 14, 18, C.suave, 14, 'right');
  if (e.combo > 0 && !e.fin) texto(g, C, f, e.combo >= 3 ? `¡EXACTO x${e.combo}!` : '¡EXACTO!', ANCHO / 2, 96, C.a2, 18);
}
