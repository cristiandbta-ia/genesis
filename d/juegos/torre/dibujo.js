import { ANCHO, ALTO, ALTO_PISO } from './sim.js';
import { brillo, sinBrillo, puntos, texto } from '../pantalla.js';
import { lamina, trama, estrellas, relieve } from '../texturas.js';
const BASE_Y = 600;
// El cielo empieza en el atardecer y se llena de estrellas conforme subes. Las nubes pasan más despacio que la torre.
const cielo = () => lamina('torre:cielo', ANCHO, ALTO * 2, (c, w, h) => { trama(c, w, 0, h, ['#0B0518', '#140A2C', '#22124A', '#4A2478', '#8A3A8A', '#D8607E']); estrellas(c, 150, w, 900, 5); });
const nubes = () => lamina('torre:nubes', ANCHO, 640, (c) => { for (const [x, y, w] of [[18, 60, 90], [236, 150, 104], [70, 300, 70], [262, 400, 80], [10, 500, 112]]) { c.fillStyle = 'rgba(217,200,245,.20)'; c.fillRect(x, y, w, 12); c.fillRect(x + 14, y - 8, w - 40, 8); c.fillStyle = 'rgba(122,85,181,.30)'; c.fillRect(x + 8, y + 12, w - 20, 6); } });
function piso(g, x, y, w, color, luz) {
  const h = ALTO_PISO - 2; brillo(g, color, luz); g.fillStyle = color; g.fillRect(x, y, w, h); sinBrillo(g); if (w < 8) return;
  relieve(g, x, y, w, h);
  const n = Math.floor((w - 8) / 16), x0 = x + (w - n * 16) / 2 + 4;
  for (let k = 0; k < n; k += 1) { g.fillStyle = '#0B0518'; g.fillRect(x0 + k * 16 - 1, y + 7, 10, 11); g.fillStyle = '#FFE48A'; g.fillRect(x0 + k * 16 + 1, y + 9, 6, 7); g.fillStyle = 'rgba(180,82,14,.55)'; g.fillRect(x0 + k * 16 + 1, y + 13, 6, 3); }
}

export function dibujar(g, e, C, f) {
  // La cámara sube cuando la torre crece: siempre se ven los últimos pisos.
  const n = e.pisos.length;
  const sube = Math.max(0, (n - 12) * ALTO_PISO);
  const yPiso = (i) => BASE_Y - (i + 1) * ALTO_PISO + sube;
  g.drawImage(cielo(), 0, Math.round(-ALTO + Math.min(ALTO, sube * 0.5)));
  const dy = Math.round((sube * 0.6) % 640); g.drawImage(nubes(), 0, dy); g.drawImage(nubes(), 0, dy - 640);
  g.fillStyle = C.carrilB; g.fillRect(0, BASE_Y + sube, ANCHO, ALTO); g.fillStyle = C.a2; g.fillRect(0, BASE_Y + sube, ANCHO, 3);
  const colores = [C.a1, C.a2, C.a3, C.acento];
  e.pisos.forEach((p, i) => {
    const y = yPiso(i); if (y > ALTO || y < -ALTO_PISO) return;
    piso(g, p.x, y, p.w, colores[i % 4], 6);
  });
  if (e.corte) { const t = e.paso - e.corte.paso; const y = yPiso(e.corte.piso) + t * t * 0.08; if (y < ALTO) { g.globalAlpha = 0.6; g.fillStyle = C.tinta; g.fillRect(e.corte.x, y, e.corte.w, ALTO_PISO - 2); g.globalAlpha = 1; } }
  if (!e.fin) {
    const c = colores[n % 4]; const y = yPiso(n);
    // La grúa que lo sostiene.
    const cx = Math.round(e.mov.x + e.mov.w / 2); g.fillStyle = C.suave; g.fillRect(cx - 1, 0, 2, y - 12); g.fillRect(cx - 14, y - 12, 28, 3); g.fillRect(cx - 14, y - 9, 2, 9); g.fillRect(cx + 12, y - 9, 2, 9);
    piso(g, e.mov.x, y, e.mov.w, c, 14);
    // Guía tenue: dónde quedaría exacto.
    const top = e.pisos[n - 1]; g.fillStyle = C.tinta; g.fillRect(top.x, y + ALTO_PISO - 4, 3, 6); g.fillRect(top.x + top.w - 3, y + ALTO_PISO - 4, 3, 6);
  }
  puntos(g, C, f, e.puntos);
  texto(g, C, f, `${n - 1} pisos`, ANCHO - 14, 18, C.suave, 14, 'right');
  if (e.combo > 0 && !e.fin) texto(g, C, f, e.combo >= 3 ? `¡EXACTO x${e.combo}!` : '¡EXACTO!', ANCHO / 2, 96, C.a2, 18);
}
