import { ANCHO, ALTO, CARRILES, LINEA_Y, INICIO, TIEMPOS, multiplicador, yNota, yFin, DOBLE_PASOS } from './sim.js';
import { fondo, brillo, sinBrillo, puntos, texto } from '../pantalla.js';
import { musica } from '../../comun/musica.js';
const ancho = ANCHO / CARRILES; const xc = (c) => ancho * (c + 0.5);
const MENSAJE = { exacto: '¡EXACTO! +3', bien: 'BIEN +1', tomada: 'TOMADA +1', fallo: 'SE ESCAPÓ', mantener: '¡MANTÉN!', larga: '¡LARGA COMPLETA!', cortada: 'LA SOLTASTE', moneda: 'MONEDA +5', estrella: '¡×2 POR 10 s!' };

function estrella(g, x, y, r, color) {
  g.fillStyle = color; g.beginPath();
  const puntas = [[0, -1], [0.29, -0.4], [0.95, -0.31], [0.47, 0.15], [0.59, 0.81], [0, 0.5], [-0.59, 0.81], [-0.47, 0.15], [-0.95, -0.31], [-0.29, -0.4]];
  puntas.forEach(([a, b], k) => (k ? g.lineTo(x + a * r, y + b * r) : g.moveTo(x + a * r, y + b * r)));
  g.closePath(); g.fill();
}

export function dibujar(g, e, C, f) {
  fondo(g, C);
  const colores = [C.a1, C.a2, C.acento];
  const sec = e.secciones[Math.max(0, e.seccion)] || { desde: INICIO, pulso: 30 };
  const latido = e.paso >= INICIO && (e.paso - sec.desde) % sec.pulso < 6;
  for (let c = 0; c < CARRILES; c += 1) { g.fillStyle = c % 2 ? C.carrilA : C.carrilB; g.fillRect(ancho * c, 0, ancho, ALTO); }
  if (e.doble > 0) { g.fillStyle = 'rgba(255,216,74,.08)'; g.fillRect(0, 0, ANCHO, ALTO); }
  if (e.paso - e.toque < 10) { g.fillStyle = 'rgba(243,234,255,.10)'; g.fillRect(ancho * e.toqueC, 0, ancho, ALTO); }
  brillo(g, C.tinta, latido ? 18 : 6); g.fillStyle = C.tinta; g.fillRect(0, LINEA_Y - 2, ANCHO, latido ? 5 : 3); sinBrillo(g);
  const acierto = e.paso - e.avisoPaso < 14 && e.aviso !== 'fallo' && e.aviso !== 'cortada';
  for (let c = 0; c < CARRILES; c += 1) {
    const prendido = (acierto && e.avisoC === c) || e.sosten[c];
    if (prendido) { brillo(g, colores[c], 22); g.fillStyle = colores[c]; g.beginPath(); g.arc(xc(c), LINEA_Y, 24, 0, 7); g.fill(); sinBrillo(g); }
    g.strokeStyle = colores[c]; g.lineWidth = 3; g.beginPath(); g.arc(xc(c), LINEA_Y, 24, 0, 7); g.stroke();
  }
  for (const n of e.notas) {
    const y = yNota(n, e.paso);
    if (y < -30 && n.tipo !== 'larga') break;
    if ([1, 2, 4, 6].includes(n.j)) continue;
    const color = n.j === 3 || n.j === 7 ? C.linea : colores[n.c];
    const x = xc(n.c);
    if (n.tipo === 'larga') {
      // Nota larga: cola hasta su final; mientras la sostienes, la cabeza se queda en la línea.
      const y0 = n.j === 5 ? LINEA_Y : y; const y1 = Math.max(-30, yFin(n, e.paso));
      if (y1 > ALTO) continue;
      g.fillStyle = n.j === 5 ? colores[n.c] : 'rgba(243,234,255,.25)'; g.fillRect(x - 9, y1, 18, y0 - y1);
      brillo(g, color, 12); g.fillStyle = color; g.fillRect(x - 22, y1 - 6, 44, 10); g.beginPath(); g.arc(x, y0, 20, 0, 7); g.fill();
      g.fillStyle = C.fondo; g.fillRect(x - 8, y0 - 8, 16, 16); sinBrillo(g);
    } else if (n.tipo === 'moneda') {
      brillo(g, '#FFD84A', 14); g.fillStyle = '#FFD84A'; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); sinBrillo(g);
      g.fillStyle = '#B88A00'; g.fillRect(x - 3, y - 8, 6, 16);
    } else if (n.tipo === 'estrella') {
      brillo(g, '#FFD84A', 18); estrella(g, x, y, 22, n.j === 3 ? C.linea : '#FFD84A'); sinBrillo(g);
      texto(g, C, f, '×2', x, y - 7, C.fondo, 12);
    } else {
      brillo(g, color, 12); g.fillStyle = color; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); g.fillStyle = C.fondo; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); sinBrillo(g);
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 14, 3.5, 5); g.stroke();
    }
  }
  // Marcador: puntos, multiplicador, energía, sección y ×2.
  puntos(g, C, f, e.puntos);
  texto(g, C, f, `x${multiplicador(e.combo) * (e.doble > 0 ? 2 : 1)}`, ANCHO - 14, 16, e.doble > 0 ? '#FFD84A' : C.a2, 20, 'right');
  g.fillStyle = C.carrilA; g.fillRect(14, 46, 120, 8);
  g.fillStyle = e.energia > 40 ? C.acento : e.energia > 20 ? '#FFD84A' : C.a3; g.fillRect(14, 46, Math.round(1.2 * e.energia), 8);
  texto(g, C, f, 'ENERGÍA', 14, 58, C.suave, 10, 'left');
  if (e.paso >= INICIO) texto(g, C, f, `SECCIÓN ${e.seccion + 1}`, ANCHO / 2, 16, C.suave, 13);
  if (e.doble > 0) { g.fillStyle = '#FFD84A'; g.fillRect(ANCHO - 94, 46, Math.round(80 * e.doble / DOBLE_PASOS), 6); }
  if (e.combo >= 5) texto(g, C, f, `${e.combo} seguidas`, ANCHO / 2, 100, C.suave, 14);
  // Racha: aviso grande al subir el multiplicador y al ganar el bono de 25, 50 o 100 seguidas.
  if (e.racha && e.paso - e.racha.paso < 70) {
    const r = e.racha, t = e.paso - r.paso, color = r.bono ? '#FFD84A' : C.acento;
    g.globalAlpha = Math.min(1, (70 - t) / 20);
    texto(g, C, f, r.bono ? `¡${r.n} SEGUIDAS!` : `RACHA ×${r.x}`, ANCHO / 2, 150 - Math.floor(t / 4), color, 26);
    if (r.bono) texto(g, C, f, `+${r.bono}`, ANCHO / 2, 186 - Math.floor(t / 4), color, 18);
    g.globalAlpha = 1;
  }
  const hace = e.paso - e.avisoPaso;
  if (e.aviso === 'seccion' && hace < 90) texto(g, C, f, `SECCIÓN ${e.seccion + 1} · MÁS RÁPIDO`, ANCHO / 2, 250, C.acento, 18);
  else {
    const msg = hace < 30 ? MENSAJE[e.aviso] : null;
    if (msg) {
      const y = Math.max(60, e.avisoY - 56 - hace);
      const color = e.aviso === 'fallo' || e.aviso === 'cortada' ? C.a3 : e.aviso === 'moneda' || e.aviso === 'estrella' ? '#FFD84A' : colores[e.avisoC];
      texto(g, C, f, msg, Math.min(ANCHO - 70, Math.max(70, xc(e.avisoC))), y, color, 15);
    }
  }
  if (e.paso < INICIO) {
    texto(g, C, f, String(Math.ceil((INICIO - e.paso) / 50)), ANCHO / 2, 200, C.a1, 40);
    texto(g, C, f, 'Toca cada nota en la línea', ANCHO / 2, 270, C.tinta, 13);
    texto(g, C, f, 'En las largas, mantén presionado', ANCHO / 2, 292, C.tinta, 13);
    texto(g, C, f, 'La estrella da puntos dobles', ANCHO / 2, 314, '#FFD84A', 13);
  }
}

// Música: el acompañamiento sigue el pulso de la canción y cada acierto suena afinado con el acorde del momento.
const estados = new WeakMap();
export function sonar(e, audio) {
  const M = musica(audio); if (!M || e.paso <= 0) return;
  const paso = e.paso - 1; // sonar se llama después de avanzar
  let st = estados.get(e); if (!st) { st = { seccion: 0 }; estados.set(e, st); }
  const idx = e.secciones.findLastIndex((x) => x.desde <= paso);
  const sec = e.secciones[idx];
  const numero = sec ? idx * TIEMPOS + Math.floor((paso - sec.desde) / sec.pulso) : 0;
  if (sec && (paso - sec.desde) % sec.pulso === 0) M.pulso(numero, 3600 / sec.pulso, Math.min(3, Math.floor(idx / 3)), e.doble > 0);
  if (idx > st.seccion) { st.seccion = idx; M.efecto('seccion', numero); }
  const c = e.avisoC, pan = (c - 1) * 0.35, voz = c * 2;
  switch (e.ultimo) {
    case 'exacto': case 'bien': case 'tomada': M.nota('koto', voz, numero, e.ultimo, pan); break;
    case 'estrella': M.nota('koto', voz, numero, 'exacto', pan); M.efecto('estrella', numero, pan); break;
    case 'moneda': M.efecto('moneda', numero, pan); break;
    case 'mantener': { const n = e.sosten[c]; if (n) M.larga(c, 'koto', voz, numero, Math.max(0.1, (n.p + n.dur - paso) / 60), pan); break; }
    case 'larga': M.terminar(c); M.efecto('larga', numero, pan); break;
    case 'cortada': M.cortar(c); M.efecto('cortada', numero, pan); break;
    case 'fallo': M.efecto('fallo', numero, pan); break;
    default:
  }
  if (e.racha && e.racha.paso === paso) M.efecto(e.racha.bono ? 'estrella' : 'seccion', numero);
  if (e.fin) { for (let k = 0; k < CARRILES; k += 1) M.cortar(k); M.efecto('fin', numero); }
}
