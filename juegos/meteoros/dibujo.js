import { ANCHO, ALTO, CARRILES, NAVE_Y, PISO_Y, xCarril, MAX_BOMBAS, TRIPLE_PASOS, NOVEDAD, OLEADA, CALMA } from './sim.js';
import { fondo, brillo, sinBrillo, puntos, cuadros, texto } from '../pantalla.js';
const AVISO = { bomba: '¡BOMBA!', triple: 'TRIPLE DISPARO', reparar: 'ESCUDO REPARADO' };

function bono(g, C, b) {
  const x = xCarril(b.c), y = b.y;
  const color = b.tipo === 'triple' ? C.a2 : b.tipo === 'reparar' ? C.acento : C.a1;
  brillo(g, color, 14); g.strokeStyle = color; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 15, 0, 7); g.stroke(); g.fillStyle = color;
  if (b.tipo === 'triple') { for (const d of [-7, 0, 7]) g.fillRect(x + d - 1, y - 8, 3, 14); }
  else if (b.tipo === 'reparar') { g.fillRect(x - 3, y - 9, 6, 18); g.fillRect(x - 9, y - 3, 18, 6); }
  else { g.beginPath(); g.arc(x, y + 2, 7, 0, 7); g.fill(); g.fillRect(x - 1, y - 10, 3, 6); }
  sinBrillo(g);
}

export function dibujar(g, e, C, f) {
  fondo(g, C);
  if (e.lluvia) { g.fillStyle = 'rgba(255,138,31,.07)'; g.fillRect(0, 0, ANCHO, ALTO); }
  g.fillStyle = C.linea;
  for (let k = 0; k < 40; k += 1) { const x = (k * 97) % ANCHO; const y = (k * 53 + e.paso * (1 + (k % 3)) * (e.lluvia ? 2 : 1)) % ALTO; g.fillRect(x, y, 2, 2); }
  for (let c = 1; c < CARRILES; c += 1) { g.fillStyle = C.carrilA; g.fillRect((ANCHO / CARRILES) * c, 0, 1, ALTO); }
  brillo(g, C.a3, 10); g.fillStyle = C.a3; g.fillRect(0, PISO_Y + 8, ANCHO, 3); sinBrillo(g);
  for (const b of e.bonos) bono(g, C, b);
  for (const r of e.rocas) {
    const x = xCarril(r.c); const t = r.cometa ? 9 : 10 + r.max * 5;
    const color = r.cometa ? C.a2 : r.zig ? C.a1 : C.a3;
    if (r.cometa) { g.fillStyle = 'rgba(46,230,230,.35)'; g.fillRect(x - 4, r.y - 46, 8, 36); }
    brillo(g, color, 10); g.fillStyle = r.golpe > 0 ? C.tinta : color; g.fillRect(x - t, r.y - t, t * 2, t * 2);
    g.fillStyle = C.fondo; g.fillRect(x - t + 5, r.y - t + 5, t * 2 - 10, t * 2 - 10);
    g.fillStyle = color; for (let k = 0; k < r.hp; k += 1) g.fillRect(x - 3 - (r.hp - 1) * 4 + k * 8, r.y - 3, 6, 6);
    if (r.parte) { g.fillStyle = C.tinta; g.fillRect(x - 1, r.y - t, 2, t * 2); }
    sinBrillo(g);
  }
  brillo(g, C.acento, 8); g.fillStyle = C.acento; for (const b of e.balas) g.fillRect(xCarril(b.c) - 2, b.y - 8, 4, 14); sinBrillo(g);
  const x = e.x, y = NAVE_Y;
  brillo(g, e.triple > 0 ? C.a2 : C.a1, 16);
  g.fillStyle = e.ultimo === 'choque' || e.ultimo === 'piso' ? C.tinta : C.a1;
  g.beginPath(); g.moveTo(x, y - 26); g.lineTo(x + 20, y + 14); g.lineTo(x - 20, y + 14); g.closePath(); g.fill();
  g.fillStyle = e.triple > 0 ? C.a2 : C.fondo; g.fillRect(x - 4, y - 8, 8, 10);
  sinBrillo(g);
  if (e.flash > 0) { g.fillStyle = `rgba(255,255,255,${(e.flash / 40).toFixed(2)})`; g.fillRect(0, 0, ANCHO, ALTO); }

  // Marcador: puntos, escudos, oleada, bombas guardadas y triple disparo.
  puntos(g, C, f, e.puntos); cuadros(g, C.a2, Math.max(0, e.escudos));
  texto(g, C, f, `OLEADA ${e.oleada}`, ANCHO / 2, 16, e.lluvia ? C.a3 : C.a2, 15);
  for (let k = 0; k < MAX_BOMBAS; k += 1) {
    const bx = 22 + k * 26, by = 60;
    g.strokeStyle = C.a1; g.lineWidth = 2; g.beginPath(); g.arc(bx, by, 9, 0, 7); g.stroke();
    if (k < e.bombas) { brillo(g, C.a1, 10); g.fillStyle = C.a1; g.beginPath(); g.arc(bx, by, 6, 0, 7); g.fill(); sinBrillo(g); }
  }
  if (e.triple > 0) { g.fillStyle = C.a2; g.fillRect(14, 78, Math.floor(80 * e.triple / TRIPLE_PASOS), 4); }
  const faltan = CALMA - (e.paso % OLEADA);
  if (!e.lluvia && faltan <= 180) texto(g, C, f, `LLUVIA EN ${Math.ceil(faltan / 60)}`, ANCHO / 2, 120, C.a3, 18);

  const hace = e.paso - e.avisoPaso;
  if (e.aviso === 'oleada' && hace < 120) {
    g.fillStyle = 'rgba(26,15,46,.8)'; g.fillRect(0, 230, ANCHO, NOVEDAD[e.oleada] ? 96 : 60);
    texto(g, C, f, `OLEADA ${e.oleada}`, ANCHO / 2, 242, C.acento, 28);
    if (NOVEDAD[e.oleada]) texto(g, C, f, NOVEDAD[e.oleada], ANCHO / 2, 290, C.tinta, 13);
  } else if (e.aviso === 'lluvia' && hace < 90) texto(g, C, f, '¡LLUVIA DE METEOROS!', ANCHO / 2, 250, C.a3, 20);
  else if (AVISO[e.aviso] && hace < 60) texto(g, C, f, AVISO[e.aviso], ANCHO / 2, NAVE_Y - 90, C.a2, 15);
}

export function sonar(e, audio) {
  if (!audio || !e.ultimo) return;
  const tono = (hz, dur, vol) => { const o = audio.createOscillator(); const v = audio.createGain(); o.frequency.value = hz; v.gain.setValueAtTime(vol, audio.currentTime); v.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur); o.connect(v).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur); };
  const t = { boom: [220, 0.08, 0.06], bomba: [70, 0.6, 0.35], choque: [110, 0.25, 0.25], piso: [90, 0.25, 0.2] }[e.ultimo] || [700, 0.15, 0.12];
  tono(...t);
}
