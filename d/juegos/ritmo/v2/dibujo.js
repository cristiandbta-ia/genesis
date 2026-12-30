import { ANCHO, ALTO, CARRILES, LINEA_Y, PULSO, INICIO, multiplicador, yNota } from './sim.js';
import { fondo, brillo, sinBrillo, puntos, texto } from '../../pantalla.js';
const ancho = ANCHO / CARRILES; const xc = (c) => ancho * (c + 0.5);
const MENSAJE = { exacto: '¡EXACTO! +3', bien: 'BIEN +1', tomada: 'TOMADA +1', fallo: 'SE ESCAPÓ' };

export function dibujar(g, e, C, f) {
  fondo(g, C);
  const colores = [C.a1, C.a2, C.acento];
  const golpe = (e.paso - INICIO) % PULSO; const latido = e.paso >= INICIO && golpe >= 0 && golpe < 6;
  for (let c = 0; c < CARRILES; c += 1) { g.fillStyle = c % 2 ? C.carrilA : C.carrilB; g.fillRect(ancho * c, 0, ancho, ALTO); }
  // El carril que tocaste se ilumina un instante: así sabes qué botón apretaste.
  if (e.paso - e.toque < 10) { g.fillStyle = 'rgba(243,234,255,.10)'; g.fillRect(ancho * e.toqueC, 0, ancho, ALTO); }
  brillo(g, C.tinta, latido ? 18 : 6); g.fillStyle = C.tinta; g.fillRect(0, LINEA_Y - 2, ANCHO, latido ? 5 : 3); sinBrillo(g);
  const acierto = e.paso - e.avisoPaso < 14 && e.aviso !== 'fallo';
  for (let c = 0; c < CARRILES; c += 1) {
    const prendido = acierto && e.avisoC === c;
    if (prendido) { brillo(g, colores[c], 22); g.fillStyle = colores[c]; g.beginPath(); g.arc(xc(c), LINEA_Y, 24, 0, 7); g.fill(); sinBrillo(g); }
    g.strokeStyle = colores[c]; g.lineWidth = 3; g.beginPath(); g.arc(xc(c), LINEA_Y, 24, 0, 7); g.stroke();
  }
  for (let k = e.i0; k < e.notas.length; k += 1) {
    const n = e.notas[k]; const y = yNota(n, e.paso);
    if (y < -30) break;
    if (n.j === 1 || n.j === 2 || n.j === 4) continue;
    const color = n.j === 3 ? C.linea : colores[n.c];
    brillo(g, color, 12); g.fillStyle = color; g.beginPath(); g.arc(xc(n.c), y, 18, 0, 7); g.fill(); g.fillStyle = C.fondo; g.beginPath(); g.arc(xc(n.c), y, 8, 0, 7); g.fill(); sinBrillo(g);
  }
  puntos(g, C, f, e.puntos);
  texto(g, C, f, `x${multiplicador(e.combo)}`, ANCHO - 14, 16, C.a2, 20, 'right');
  if (e.combo >= 5) texto(g, C, f, `${e.combo} seguidas`, ANCHO / 2, 100, C.suave, 14);
  // El aviso sale encima del carril y de la nota que tocaste, no en el centro.
  const msg = e.paso - e.avisoPaso < 30 ? MENSAJE[e.aviso] : null;
  if (msg) {
    const y = Math.max(60, e.avisoY - 56 - (e.paso - e.avisoPaso));
    texto(g, C, f, msg, Math.min(ANCHO - 60, Math.max(60, xc(e.avisoC))), y, e.aviso === 'fallo' ? C.a3 : colores[e.avisoC], 15);
  }
  if (e.paso < INICIO) {
    texto(g, C, f, String(Math.ceil((INICIO - e.paso) / 50)), ANCHO / 2, 240, C.a1, 40);
    texto(g, C, f, 'Toca las notas en la línea o', ANCHO / 2, 320, C.tinta, 13);
    texto(g, C, f, 'tócalas directo mientras bajan', ANCHO / 2, 340, C.tinta, 13);
  }
}

export function sonar(e, audio) {
  if (!audio) return;
  const pulso = e.paso >= INICIO && (e.paso - INICIO) % PULSO === 0;
  const tono = (hz, dur, vol) => { const o = audio.createOscillator(); const v = audio.createGain(); o.frequency.value = hz; v.gain.setValueAtTime(vol, audio.currentTime); v.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur); o.connect(v).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur); };
  if (pulso) tono((e.paso - INICIO) % (PULSO * 4) === 0 ? 110 : 80, 0.12, 0.25);
  if (e.ultimo === 'exacto') tono(880, 0.08, 0.12); else if (e.ultimo === 'bien' || e.ultimo === 'tomada') tono(660, 0.08, 0.1);
}
