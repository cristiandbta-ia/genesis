import { ANCHO, ALTO, SUELO, X, puestosDe, PIDE } from './sim.js';
import { fondo, brillo, sinBrillo, puntos, cuadros, texto } from '../../juegos/pantalla.js';
const AVISO = { saltar: '¡SALTA!', agacharse: '¡AGÁCHATE!', disparar: '¡DISPARA!' };

export function dibujar(g, e, C, f, yo = 0) {
  fondo(g, C);
  const corrido = Math.floor(e.metros * 10) % 60;
  g.fillStyle = C.carrilA; for (let x = -corrido; x < ANCHO; x += 60) g.fillRect(x, 120, 30, 220);
  brillo(g, C.a2, 8); g.fillStyle = C.a2; g.fillRect(0, SUELO + 2, ANCHO, 3); sinBrillo(g);
  for (const o of e.obs) {
    if (o.tipo === 'valla') { brillo(g, C.a3, 10); g.fillStyle = C.a3; g.fillRect(o.x - 12, SUELO - 30, 24, 30); sinBrillo(g); }
    else if (o.tipo === 'barra') { brillo(g, C.a1, 10); g.fillStyle = C.a1; g.fillRect(o.x - 16, SUELO - 120, 32, 86); sinBrillo(g); }
    else if (o.tipo === 'bicho') { brillo(g, C.acento, 10); g.fillStyle = C.acento; g.fillRect(o.x - 15, SUELO - 32, 30, 32); g.fillStyle = C.fondo; g.fillRect(o.x - 9, SUELO - 24, 6, 6); g.fillRect(o.x + 3, SUELO - 24, 6, 6); sinBrillo(g); }
    else { const gy = o.alto ? SUELO - 110 : SUELO - 20; brillo(g, C.a2, 14); g.fillStyle = C.a2; g.beginPath(); g.moveTo(o.x, gy - 12); g.lineTo(o.x + 10, gy); g.lineTo(o.x, gy + 12); g.lineTo(o.x - 10, gy); g.fill(); sinBrillo(g); }
  }
  g.fillStyle = C.acento; for (const t of e.tiros) g.fillRect(t.x - 6, t.y - 2, 12, 4);
  const alto = e.agachado > 0 ? 26 : 56;
  if (e.escudo > 0) { brillo(g, C.a2, 18); g.strokeStyle = C.a2; g.lineWidth = 3; g.beginPath(); g.arc(X, e.y - alto / 2, 40, 0, 7); g.stroke(); sinBrillo(g); }
  if (!(e.invulnerable > 0 && e.paso % 8 < 4)) { brillo(g, C.tinta, 10); g.fillStyle = C.tinta; g.fillRect(X - 12, e.y - alto, 24, alto); g.fillStyle = C.a1; g.fillRect(X - 12, e.y - alto, 24, 8); sinBrillo(g); }
  // Aviso para quien tiene el movimiento que pide el próximo obstáculo.
  const prox = e.obs.find((o) => !o.listo && o.tipo !== 'gema' && o.x > X + 10 && o.x < X + 230);
  const mios = puestosDe(yo, e.n);
  if (prox && mios.includes(PIDE[prox.tipo])) texto(g, C, f, AVISO[PIDE[prox.tipo]], ANCHO / 2, 380, C.acento, 22);
  puntos(g, C, f, e.puntos); cuadros(g, C.a2, e.vidas);
  texto(g, C, f, `${Math.floor(e.metros)} m · NIVEL ${e.nivel}`, ANCHO / 2, 16, C.a2, 14);
  texto(g, C, f, `Tú: ${mios.map((p) => p.toUpperCase()).join(' + ')}`, ANCHO / 2, 540, C.tinta, 13);
  texto(g, C, f, `ESCUDO ${e.cargaEscudo === 0 ? 'LISTO' : '...'}`, 14, 46, e.cargaEscudo === 0 ? C.acento : C.suave, 11, 'left');
}
