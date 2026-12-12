import { ANCHO, ALTO, CARRILES, LINEA_Y, LLEGADA, INICIO, PULSO, multiplicador, carrilesDe } from './sim.js';
import { fondo, brillo, sinBrillo, puntos, texto } from '../../juegos/pantalla.js';
const ancho = ANCHO / CARRILES; const xc = (c) => ancho * (c + 0.5);

export function dibujar(g, e, C, f, yo = 0) {
  const col = [C.a1, C.a2, C.acento, C.a3];
  fondo(g, C);
  const mios = carrilesDe(yo, e.n);
  for (let c = 0; c < CARRILES; c += 1) { g.fillStyle = mios.includes(c) ? 'rgba(243,234,255,.08)' : c % 2 ? C.carrilA : C.carrilB; g.fillRect(ancho * c, 0, ancho, ALTO); }
  const latido = e.paso >= INICIO && (e.paso - INICIO) % PULSO < 6;
  brillo(g, C.tinta, latido ? 18 : 6); g.fillStyle = C.tinta; g.fillRect(0, LINEA_Y - 2, ANCHO, latido ? 5 : 3); sinBrillo(g);
  for (let c = 0; c < CARRILES; c += 1) {
    const jugador = c % e.n; const prendido = e.paso - e.avisoPaso < 12 && e.aviso !== 'fallo' && e.avisoC === c;
    if (prendido) { brillo(g, col[jugador], 22); g.fillStyle = col[jugador]; g.beginPath(); g.arc(xc(c), LINEA_Y, 22, 0, 7); g.fill(); sinBrillo(g); }
    g.strokeStyle = col[jugador]; g.lineWidth = 3; g.beginPath(); g.arc(xc(c), LINEA_Y, 22, 0, 7); g.stroke();
    if (mios.includes(c)) texto(g, C, f, 'TÚ', xc(c), LINEA_Y + 30, C.tinta, 11);
  }
  const vel = (LINEA_Y + 30) / LLEGADA;
  for (let k = e.i0; k < e.notas.length; k += 1) {
    const n = e.notas[k]; const y = LINEA_Y - (n.p - e.paso) * vel;
    if (y < -30) break; if (n.j === 1) continue;
    const color = n.j === 3 ? C.linea : col[n.c % e.n];
    brillo(g, color, 10); g.fillStyle = color; g.fillRect(xc(n.c) - 30, y - 8, 60, 16); sinBrillo(g);
  }
  puntos(g, C, f, e.puntos);
  texto(g, C, f, `x${multiplicador(e.combo)}`, ANCHO - 14, 16, C.a2, 20, 'right');
  if (e.combo >= 5) texto(g, C, f, `${e.combo} seguidas`, ANCHO / 2, 100, C.suave, 14);
  if (e.paso - e.avisoPaso < 30 && e.aviso) texto(g, C, f, { exacto: '¡EXACTO!', bien: 'BIEN', fallo: 'SE ESCAPÓ' }[e.aviso], Math.min(ANCHO - 50, Math.max(50, xc(e.avisoC))), LINEA_Y - 80, e.aviso === 'fallo' ? C.a3 : col[e.avisoC % e.n], 14);
  if (e.paso < INICIO) texto(g, C, f, String(Math.ceil((INICIO - e.paso) / 50)), ANCHO / 2, 260, C.a1, 40);
}
