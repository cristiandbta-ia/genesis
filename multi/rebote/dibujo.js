import { ANCHO, ALTO, PALETA, Y0, Y1, META } from './sim.js';
import { brillo, sinBrillo, texto } from '../../juegos/pantalla.js';
import { lamina, trama, relieve } from '../../juegos/texturas.js';

// Cancha con cuadrícula, orillas y círculo central.
const cancha = (C) => lamina('rebote:cancha', ANCHO, ALTO, (c, w, h) => {
  trama(c, w, 0, h, ['#1C1038', '#120924', '#1C1038']);
  c.fillStyle = 'rgba(122,85,181,.16)'; for (let x = 0; x < w; x += 24) c.fillRect(x, 0, 2, h); for (let y = 8; y < h; y += 24) c.fillRect(0, y, w, 2);
  c.fillStyle = C.linea; c.fillRect(0, 0, 3, h); c.fillRect(w - 3, 0, 3, h); for (let x = 6; x < w; x += 24) c.fillRect(x, h / 2 - 1, 12, 3);
  c.strokeStyle = C.linea; c.lineWidth = 3; c.beginPath(); c.arc(w / 2, h / 2, 74, 0, 7); c.stroke();
});

// Cada jugador ve su paleta abajo: para el jugador 2 el campo se gira.
export function dibujar(g, e, C, f, yo = 0) {
  const gx = (x) => (yo === 1 ? ANCHO - x : x); const gy = (y) => (yo === 1 ? ALTO - y : y);
  g.drawImage(cancha(C), 0, 0);
  const col = [C.a1, C.a2];
  for (let j = 0; j < 2; j += 1) { brillo(g, col[j], 14); g.fillStyle = col[j]; g.fillRect(gx(e.x[j]) - PALETA / 2, gy(j === 0 ? Y0 : Y1) - 6, PALETA, 12); sinBrillo(g); relieve(g, gx(e.x[j]) - PALETA / 2, gy(j === 0 ? Y0 : Y1) - 6, PALETA, 12); }
  if (!e.fin) {
    // Estela hacia donde venía: con más velocidad se alarga.
    const b = e.bola, x = gx(b.x), y = gy(b.y), s = yo === 1 ? -1 : 1;
    if (e.espera <= 0) for (let k = 6; k > 0; k -= 1) { g.globalAlpha = 0.36 - k * 0.05; g.fillStyle = b.vy < 0 ? C.a1 : C.a2; g.beginPath(); g.arc(x - s * b.vx * k * 1.4, y - s * b.vy * k * 1.4, 7.5 - k * 0.8, 0, 7); g.fill(); } g.globalAlpha = 1;
    brillo(g, '#FFD84A', 16); g.fillStyle = '#FFD84A'; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); sinBrillo(g); g.fillStyle = '#FFF8D8'; g.beginPath(); g.arc(x - 2, y - 2, 4, 0, 7); g.fill();
  }
  const mio = e.marcador[yo], suyo = e.marcador[1 - yo];
  texto(g, C, f, String(suyo), ANCHO / 2, ALTO / 2 - 60, col[1 - yo], 34);
  texto(g, C, f, String(mio), ANCHO / 2, ALTO / 2 + 24, col[yo], 34);
  texto(g, C, f, `A ${META}`, 14, ALTO / 2 - 8, C.suave, 12, 'left');
  if (e.espera > 0 && !e.fin) texto(g, C, f, 'LISTOS…', ANCHO / 2, ALTO / 2 + 80, C.suave, 14);
}
