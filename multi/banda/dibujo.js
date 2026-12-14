import { ANCHO, ALTO, CARRILES, LINEA_Y, INICIO, PULSO, multiplicador, carrilesDe, yNota } from './sim.js';
import { fondo, brillo, sinBrillo, puntos, texto } from '../../juegos/pantalla.js';
const ancho = ANCHO / CARRILES; const xc = (c) => ancho * (c + 0.5);
const MENSAJE = { exacto: '¡EXACTO!', bien: 'BIEN', tomada: 'TOMADA', fallo: 'SE ESCAPÓ' };

export function dibujar(g, e, C, f, yo = 0) {
  const col = [C.a1, C.a2, C.acento, C.a3];
  fondo(g, C);
  const mios = carrilesDe(yo, e.n);
  for (let c = 0; c < CARRILES; c += 1) {
    g.fillStyle = mios.includes(c) ? 'rgba(243,234,255,.08)' : c % 2 ? C.carrilA : C.carrilB; g.fillRect(ancho * c, 0, ancho, ALTO);
    // El carril que se tocó se ilumina un instante: así se ve qué tecla se apretó.
    if (e.paso - e.toques[c] < 10) { g.fillStyle = 'rgba(243,234,255,.12)'; g.fillRect(ancho * c, 0, ancho, ALTO); }
  }
  const latido = e.paso >= INICIO && (e.paso - INICIO) % PULSO < 6;
  brillo(g, C.tinta, latido ? 18 : 6); g.fillStyle = C.tinta; g.fillRect(0, LINEA_Y - 2, ANCHO, latido ? 5 : 3); sinBrillo(g);
  const acierto = e.paso - e.avisoPaso < 14 && e.aviso !== 'fallo';
  for (let c = 0; c < CARRILES; c += 1) {
    const jugador = c % e.n;
    if (acierto && e.avisoC === c) { brillo(g, col[jugador], 22); g.fillStyle = col[jugador]; g.beginPath(); g.arc(xc(c), LINEA_Y, 24, 0, 7); g.fill(); sinBrillo(g); }
    g.strokeStyle = col[jugador]; g.lineWidth = 3; g.beginPath(); g.arc(xc(c), LINEA_Y, 24, 0, 7); g.stroke();
    if (mios.includes(c)) texto(g, C, f, 'TÚ', xc(c), LINEA_Y + 30, C.tinta, 11);
  }
  for (let k = e.i0; k < e.notas.length; k += 1) {
    const n = e.notas[k]; const y = yNota(n, e.paso);
    if (y < -30) break; if (n.j === 1 || n.j === 4) continue;
    const color = n.j === 3 ? C.linea : col[n.c % e.n];
    brillo(g, color, 12); g.fillStyle = color; g.beginPath(); g.arc(xc(n.c), y, 18, 0, 7); g.fill(); g.fillStyle = C.fondo; g.beginPath(); g.arc(xc(n.c), y, 8, 0, 7); g.fill(); sinBrillo(g);
  }
  puntos(g, C, f, e.puntos);
  texto(g, C, f, `x${multiplicador(e.combo)}`, ANCHO - 14, 16, C.a2, 20, 'right');
  if (e.combo >= 5) texto(g, C, f, `${e.combo} seguidas`, ANCHO / 2, 100, C.suave, 14);
  // El aviso sale encima del carril y de la nota tocada, no en el centro.
  if (e.paso - e.avisoPaso < 30 && MENSAJE[e.aviso]) {
    const y = Math.max(60, e.avisoY - 56 - (e.paso - e.avisoPaso));
    texto(g, C, f, MENSAJE[e.aviso], Math.min(ANCHO - 46, Math.max(46, xc(e.avisoC))), y, e.aviso === 'fallo' ? C.a3 : col[e.avisoC % e.n], 14);
  }
  if (e.paso < INICIO) {
    texto(g, C, f, String(Math.ceil((INICIO - e.paso) / 50)), ANCHO / 2, 240, C.a1, 40);
    texto(g, C, f, 'Toca tus notas en la línea o', ANCHO / 2, 320, C.tinta, 13);
    texto(g, C, f, 'directo mientras bajan', ANCHO / 2, 340, C.tinta, 13);
  }
}
