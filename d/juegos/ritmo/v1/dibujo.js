import { ANCHO, ALTO, CARRILES, LINEA_Y, LLEGADA, PULSO, INICIO, multiplicador } from './sim.js';
import { fondo, brillo, sinBrillo, puntos, texto } from '../../pantalla.js';
const ancho = ANCHO / CARRILES; const xc = (c) => ancho * (c + 0.5);

export function dibujar(g, e, C, f) {
  fondo(g, C);
  const colores = [C.a1, C.a2, C.acento];
  const golpe = (e.paso - INICIO) % PULSO; const latido = e.paso >= INICIO && golpe >= 0 && golpe < 6;
  for (let c = 0; c < CARRILES; c += 1) { g.fillStyle = c % 2 ? C.carrilA : C.carrilB; g.fillRect(ancho * c, 0, ancho, ALTO); }
  brillo(g, C.tinta, latido ? 18 : 6); g.fillStyle = C.tinta; g.fillRect(0, LINEA_Y - 2, ANCHO, latido ? 5 : 3); sinBrillo(g);
  for (let c = 0; c < CARRILES; c += 1) { g.strokeStyle = colores[c]; g.lineWidth = 3; g.beginPath(); g.arc(xc(c), LINEA_Y, 22, 0, 7); g.stroke(); }
  const vel = (LINEA_Y + 30) / LLEGADA;
  for (let k = e.i0; k < e.notas.length; k += 1) {
    const n = e.notas[k]; const y = LINEA_Y - (n.p - e.paso) * vel;
    if (y < -30) break;
    if (n.j === 1 || n.j === 2) continue;
    const color = n.j === 3 ? C.linea : colores[n.c];
    brillo(g, color, 12); g.fillStyle = color; g.fillRect(xc(n.c) - 26, y - 9, 52, 18); g.fillStyle = C.fondo; g.fillRect(xc(n.c) - 18, y - 3, 36, 6); sinBrillo(g);
  }
  puntos(g, C, f, e.puntos);
  texto(g, C, f, `x${multiplicador(e.combo)}`, ANCHO - 14, 16, C.a2, 20, 'right');
  if (e.combo >= 5) texto(g, C, f, `${e.combo} seguidas`, ANCHO / 2, 100, C.suave, 14);
  const msg = e.paso - e.avisoPaso < 30 ? { exacto: '¡EXACTO!', bien: 'BIEN', fallo: 'FALLO', vacio: 'FUERA DE RITMO' }[e.aviso] : null;
  if (msg) texto(g, C, f, msg, ANCHO / 2, LINEA_Y - 70, e.aviso === 'exacto' ? C.a2 : e.aviso === 'bien' ? C.acento : C.a3, 18);
  if (e.paso < INICIO) texto(g, C, f, String(Math.ceil((INICIO - e.paso) / 40)), ANCHO / 2, 260, C.a1, 40);
}

// Pulso de audio: un golpe corto en cada tiempo y uno más agudo al acertar.
export function sonar(e, audio) {
  if (!audio) return;
  const pulso = e.paso >= INICIO && (e.paso - INICIO) % PULSO === 0;
  const tono = (hz, dur, vol) => { const o = audio.createOscillator(); const v = audio.createGain(); o.frequency.value = hz; v.gain.setValueAtTime(vol, audio.currentTime); v.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur); o.connect(v).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur); };
  if (pulso) tono((e.paso - INICIO) % (PULSO * 4) === 0 ? 110 : 80, 0.12, 0.25);
  if (e.ultimo === 'exacto') tono(880, 0.08, 0.12); else if (e.ultimo === 'bien') tono(660, 0.08, 0.1);
}
