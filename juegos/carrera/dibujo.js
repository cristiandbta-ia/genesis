import { ANCHO, ALTO, CARRILES, LINEA_Y, PODER_PASOS, NOVEDAD } from './sim.js';
import { fondo, brillo, sinBrillo, puntos, cuadros, texto } from '../pantalla.js';
const anchoC = ANCHO / CARRILES;
const DORADO = '#FFD84A';
const xCarril = (c) => anchoC * (c + 0.5);
const NOMBRE = { escudo: 'ESCUDO', iman: 'IMÁN', doble: 'PUNTOS ×2', vida: '+1 VIDA', aceite: '¡ACEITE! CONTROLES AL REVÉS', salvado: 'EL ESCUDO TE SALVÓ', choque: '¡CHOQUE!' };

function poder(g, C, tipo, x, y) {
  // La vida va en verde lima (como la reparación de Meteoros) para no confundirse con los obstáculos naranjas;
  // el ×2 va en dorado, como en Ritmo.
  const color = { escudo: C.a2, iman: C.a1, doble: DORADO, vida: C.acento }[tipo];
  brillo(g, color, 14); g.strokeStyle = color; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 15, 0, 7); g.stroke();
  g.fillStyle = color;
  if (tipo === 'escudo') { g.fillRect(x - 7, y - 8, 14, 10); g.beginPath(); g.moveTo(x - 7, y + 2); g.lineTo(x, y + 9); g.lineTo(x + 7, y + 2); g.fill(); }
  else if (tipo === 'iman') { g.fillRect(x - 8, y - 8, 4, 14); g.fillRect(x + 4, y - 8, 4, 14); g.fillRect(x - 8, y + 4, 16, 4); }
  else if (tipo === 'doble') { g.font = '13px Rubik, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('×2', x, y + 1); g.textAlign = 'left'; }
  else { // corazón
    g.beginPath(); g.moveTo(x, y + 9); g.lineTo(x - 9, y); g.arc(x - 4.5, y - 3, 5, Math.PI * 0.8, Math.PI * 1.95); g.arc(x + 4.5, y - 3, 5, Math.PI * 1.05, Math.PI * 0.2); g.closePath(); g.fill();
  }
  sinBrillo(g);
}

export function dibujar(g, e, C, f) {
  fondo(g, C);
  for (let c = 0; c < CARRILES; c += 1) { g.fillStyle = c % 2 ? C.carrilA : C.carrilB; g.fillRect(anchoC * c, 0, anchoC, ALTO); }
  // Rayas de la pista que bajan con la velocidad (dependen del paso: iguales en la repetición).
  g.fillStyle = C.linea;
  const corrido = (e.paso * (2 + e.nivel)) % 80;
  for (let c = 1; c < CARRILES; c += 1) for (let y = -80 + corrido; y < ALTO; y += 80) g.fillRect(anchoC * c - 1, y, 2, 36);
  g.fillRect(0, LINEA_Y + 26, ANCHO, 4);
  if (e.iman > 0) { g.fillStyle = 'rgba(255,61,203,.12)'; g.fillRect(xCarril(e.carril) - anchoC * 1.5, 0, anchoC * 3, ALTO); }

  for (const o of e.objs) {
    const x = xCarril(o.c), y = o.y;
    if (o.tipo === 'ficha') { brillo(g, C.a1); g.fillStyle = C.a1; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.fillStyle = C.fondo; g.fillRect(x - 3, y - 6, 6, 12); sinBrillo(g); }
    else if (o.tipo === 'cono') { brillo(g, C.a3); g.fillStyle = C.a3; g.beginPath(); g.moveTo(x, y - 18); g.lineTo(x + 14, y + 14); g.lineTo(x - 14, y + 14); g.fill(); g.fillStyle = C.tinta; g.fillRect(x - 8, y, 16, 4); sinBrillo(g); }
    else if (o.tipo === 'auto') {
      brillo(g, C.a3); g.fillStyle = C.a3; g.fillRect(x - 18, y - 20, 36, 40); g.fillStyle = C.fondo; g.fillRect(x - 12, y - 12, 24, 12); sinBrillo(g);
      if (o.cambio > 0) { const d = o.hacia > o.c ? 1 : -1; g.fillStyle = C.tinta; g.beginPath(); g.moveTo(x + d * 30, y); g.lineTo(x + d * 20, y - 8); g.lineTo(x + d * 20, y + 8); g.fill(); }
    } else if (o.tipo === 'camion') {
      const x0 = anchoC * o.c + 8; brillo(g, C.a3); g.fillStyle = C.a3; g.fillRect(x0, y - 34, anchoC * 2 - 16, 68); g.fillStyle = C.fondo; g.fillRect(x0 + 6, y - 26, anchoC * 2 - 28, 20); sinBrillo(g);
    } else if (o.tipo === 'aceite') { g.fillStyle = 'rgba(10,6,20,.9)'; g.beginPath(); g.arc(x - 6, y, 14, 0, 7); g.arc(x + 8, y + 4, 11, 0, 7); g.fill(); g.strokeStyle = C.a2; g.lineWidth = 2; g.beginPath(); g.arc(x - 6, y, 14, 0, 7); g.stroke(); }
    else poder(g, C, o.tipo, x, y);
  }

  // El auto del jugador.
  const px = xCarril(e.carril), py = LINEA_Y;
  // Un anillo por escudo guardado (hasta 3).
  if (e.escudo) { brillo(g, C.a2, 16); g.strokeStyle = C.a2; g.lineWidth = 3; for (let k = 0; k < e.escudo; k += 1) { g.beginPath(); g.arc(px, py, 32 + k * 7, 0, 7); g.stroke(); } sinBrillo(g); }
  brillo(g, C.a1, 12);
  g.fillStyle = e.ultimo === 'choque' ? C.tinta : e.aceite > 0 ? C.a3 : C.a2; g.fillRect(px - 22, py - 12, 44, 22);
  g.fillStyle = C.a1; g.fillRect(px - 18, py - 20, 36, 8);
  g.fillStyle = C.tinta; g.fillRect(px - 16, py + 10, 8, 8); g.fillRect(px + 8, py + 10, 8, 8);
  sinBrillo(g);

  // Marcador: puntos, nivel, vidas y poderes activos con su barra de tiempo.
  puntos(g, C, f, e.puntos); cuadros(g, C.a2, e.vidas);
  texto(g, C, f, `NIVEL ${e.nivel}`, ANCHO / 2, 16, C.a2, 16);
  let fila = 44;
  for (const [k, color, etiqueta] of [['doble', DORADO, '×2'], ['iman', C.a1, 'IMÁN'], ['aceite', C.a3, 'AL REVÉS']]) {
    if (e[k] <= 0) continue;
    const total = k === 'aceite' ? 120 : PODER_PASOS;
    g.fillStyle = color; g.fillRect(14, fila + 16, Math.floor(90 * e[k] / total), 4);
    texto(g, C, f, etiqueta, 14, fila, color, 12, 'left'); fila += 26;
  }
  if (e.escudo) texto(g, C, f, e.escudo > 1 ? `ESCUDO ×${e.escudo}` : 'ESCUDO', 14, fila, C.a2, 12, 'left');

  const hace = e.paso - e.avisoPaso;
  if (e.aviso === 'nivel' && hace < 120) {
    g.fillStyle = 'rgba(26,15,46,.8)'; g.fillRect(0, 230, ANCHO, NOVEDAD[e.nivel] ? 96 : 60);
    texto(g, C, f, `NIVEL ${e.nivel}`, ANCHO / 2, 242, C.acento, 28);
    if (NOVEDAD[e.nivel]) texto(g, C, f, NOVEDAD[e.nivel], ANCHO / 2, 290, C.tinta, 13);
  } else if (NOMBRE[e.aviso] && hace < 60) texto(g, C, f, NOMBRE[e.aviso], ANCHO / 2, LINEA_Y - 80, e.aviso === 'choque' || e.aviso === 'aceite' ? C.a3 : C.a2, 15);
}

// Sonido corto al tomar algo o chocar.
export function sonar(e, audio) {
  if (!audio || !e.ultimo) return;
  const tono = (hz, dur, vol) => { const o = audio.createOscillator(); const v = audio.createGain(); o.frequency.value = hz; v.gain.setValueAtTime(vol, audio.currentTime); v.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur); o.connect(v).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur); };
  const t = { ficha: [880, 0.05, 0.06], choque: [110, 0.25, 0.25], nivel: [660, 0.3, 0.15], salvado: [330, 0.2, 0.15], aceite: [150, 0.2, 0.15] }[e.ultimo] || [520, 0.12, 0.12];
  tono(...t);
}
