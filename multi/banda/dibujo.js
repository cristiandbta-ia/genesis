import { ANCHO, ALTO, CARRILES, LINEA_Y, INICIO, TIEMPOS, TOP, DOBLE_PASOS, NOMBRE_INSTRUMENTO, multiplicador, yNota, yFin, ranking } from './sim.js';
import { fondo, brillo, sinBrillo, texto } from '../../juegos/pantalla.js';
import { musica } from '../../comun/musica.js';
const ancho = ANCHO / CARRILES; const xc = (c) => ancho * (c + 0.5);
const MENSAJE = { exacto: '¡EXACTO!', bien: 'BIEN', tomada: 'TOMADA', fallo: 'SE ESCAPÓ', mantener: '¡MANTÉN!', larga: '¡LARGA!', cortada: 'LA SOLTASTE', moneda: '+5', estrella: '¡×2!' };
const ORO = '#FFD84A';

function estrella(g, x, y, r, color) {
  g.fillStyle = color; g.beginPath();
  [[0, -1], [0.29, -0.4], [0.95, -0.31], [0.47, 0.15], [0.59, 0.81], [0, 0.5], [-0.59, 0.81], [-0.47, 0.15], [-0.95, -0.31], [-0.29, -0.4]]
    .forEach(([a, b], k) => (k ? g.lineTo(x + a * r, y + b * r) : g.moveTo(x + a * r, y + b * r)));
  g.closePath(); g.fill();
}

// El top en vivo: posición, nombre e instrumento, puntos, racha, ×2 y energía de cada quien.
function top(g, e, C, f, yo, nombres) {
  const col = [C.a1, C.a2, C.acento, C.a3];
  g.fillStyle = C.fondo; g.globalAlpha = 0.92; g.fillRect(0, 0, ANCHO, TOP); g.globalAlpha = 1;
  g.fillStyle = C.linea; g.fillRect(0, TOP - 1, ANCHO, 1);
  const orden = ranking(e); const alto = Math.min(21, Math.floor((TOP - 4) / Math.max(1, e.n)));
  orden.forEach((j, k) => {
    const p = e.jug[j]; const y = 3 + k * alto; const tam = alto >= 20 ? 13 : 12;
    if (j === yo) { g.fillStyle = 'rgba(243,234,255,.10)'; g.fillRect(0, y - 1, ANCHO, alto); }
    const apagado = p.fuera ? C.linea : null;
    texto(g, C, f, `${k + 1}º`, 8, y + 2, apagado || C.suave, tam, 'left');
    g.fillStyle = apagado || col[j]; g.beginPath(); g.arc(38, y + alto / 2, 5, 0, 7); g.fill();
    const nombre = (nombres[j] || `Jugador ${j + 1}`).slice(0, 10) + (j === yo ? ' (tú)' : '');
    texto(g, C, f, nombre, 48, y + 2, apagado || C.tinta, tam, 'left');
    texto(g, C, f, NOMBRE_INSTRUMENTO[p.instrumento], 150, y + 2, apagado || C.suave, 11, 'left');
    if (p.fuera) texto(g, C, f, 'FUERA', 230, y + 2, C.a3, 11, 'left');
    else {
      if (p.combo >= 10) {
        // Racha: llamita y el número de notas seguidas.
        const fx = 214, fy = y + alto / 2; brillo(g, ORO, 10); g.fillStyle = C.a3; g.beginPath(); g.moveTo(fx, fy - 7); g.quadraticCurveTo(fx + 7, fy, fx, fy + 6); g.quadraticCurveTo(fx - 7, fy, fx, fy - 7); g.fill();
        g.fillStyle = ORO; g.beginPath(); g.moveTo(fx, fy - 2); g.quadraticCurveTo(fx + 3, fy + 2, fx, fy + 5); g.quadraticCurveTo(fx - 3, fy + 2, fx, fy - 2); g.fill(); sinBrillo(g);
        texto(g, C, f, String(p.combo), 222, y + 2, ORO, tam, 'left');
      }
      if (p.doble > 0) texto(g, C, f, '×2', 262, y + 2, ORO, tam, 'left');
      g.fillStyle = C.carrilA; g.fillRect(284, y + alto / 2 - 2, 24, 4);
      g.fillStyle = p.energia > 40 ? C.acento : p.energia > 20 ? ORO : C.a3; g.fillRect(284, y + alto / 2 - 2, Math.round(0.24 * p.energia), 4);
    }
    texto(g, C, f, String(p.puntos), ANCHO - 8, y + 1, apagado || C.acento, tam + 1, 'right');
  });
}

export function dibujar(g, e, C, f, yo = 0, nombres = []) {
  const col = [C.a1, C.a2, C.acento, C.a3];
  const p = e.jug[Math.min(yo, e.n - 1)];
  fondo(g, C);
  for (let c = 0; c < CARRILES; c += 1) { g.fillStyle = c % 2 ? C.carrilA : C.carrilB; g.fillRect(ancho * c, 0, ancho, ALTO); }
  if (p.doble > 0) { g.fillStyle = 'rgba(255,216,74,.08)'; g.fillRect(0, 0, ANCHO, ALTO); }
  if (e.paso - p.toque < 10) { g.fillStyle = 'rgba(243,234,255,.10)'; g.fillRect(ancho * p.toqueC, 0, ancho, ALTO); }
  const sec = e.secciones[Math.max(0, e.seccion)];
  const latido = e.paso >= INICIO && (e.paso - sec.desde) % sec.pulso < 6;
  brillo(g, C.tinta, latido ? 18 : 6); g.fillStyle = C.tinta; g.fillRect(0, LINEA_Y - 2, ANCHO, latido ? 5 : 3); sinBrillo(g);
  const acierto = e.paso - p.avisoPaso < 14 && !['fallo', 'cortada', 'fuera', 'seccion'].includes(p.aviso);
  for (let c = 0; c < CARRILES; c += 1) {
    if ((acierto && p.avisoC === c) || p.sosten[c]) { brillo(g, col[c], 22); g.fillStyle = col[c]; g.beginPath(); g.arc(xc(c), LINEA_Y, 22, 0, 7); g.fill(); sinBrillo(g); }
    g.strokeStyle = col[c]; g.lineWidth = 3; g.beginPath(); g.arc(xc(c), LINEA_Y, 22, 0, 7); g.stroke();
  }
  for (const n of p.notas) {
    const y = yNota(n, e.paso);
    if (y < -30 && n.tipo !== 'larga') break;
    if ([1, 2, 4, 6].includes(n.j)) continue;
    const color = n.j === 3 || n.j === 7 ? C.linea : col[n.c]; const x = xc(n.c);
    if (n.tipo === 'larga') {
      const y0 = n.j === 5 ? LINEA_Y : y; const y1 = Math.max(-30, yFin(n, e.paso));
      if (y1 > ALTO) continue;
      g.fillStyle = n.j === 5 ? col[n.c] : 'rgba(243,234,255,.25)'; g.fillRect(x - 8, y1, 16, y0 - y1);
      brillo(g, color, 12); g.fillStyle = color; g.fillRect(x - 20, y1 - 6, 40, 10); g.beginPath(); g.arc(x, y0, 18, 0, 7); g.fill();
      g.fillStyle = C.fondo; g.fillRect(x - 7, y0 - 7, 14, 14); sinBrillo(g);
    } else if (n.tipo === 'moneda') {
      brillo(g, ORO, 14); g.fillStyle = ORO; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); sinBrillo(g); g.fillStyle = '#B88A00'; g.fillRect(x - 3, y - 7, 6, 14);
    } else if (n.tipo === 'estrella') {
      brillo(g, ORO, 18); estrella(g, x, y, 20, n.j === 3 ? C.linea : ORO); sinBrillo(g); texto(g, C, f, '×2', x, y - 6, C.fondo, 11);
    } else {
      brillo(g, color, 12); g.fillStyle = color; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); g.fillStyle = C.fondo; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); sinBrillo(g);
    }
  }
  // Tu marcador, debajo del top.
  g.fillStyle = C.carrilA; g.fillRect(10, TOP + 10, 110, 7);
  g.fillStyle = p.energia > 40 ? C.acento : p.energia > 20 ? ORO : C.a3; g.fillRect(10, TOP + 10, Math.round(1.1 * p.energia), 7);
  texto(g, C, f, `x${multiplicador(p.combo) * (p.doble > 0 ? 2 : 1)}`, ANCHO - 10, TOP + 6, p.doble > 0 ? ORO : C.a2, 18, 'right');
  if (p.doble > 0) { g.fillStyle = ORO; g.fillRect(ANCHO - 90, TOP + 28, Math.round(80 * p.doble / DOBLE_PASOS), 5); }
  if (e.paso >= INICIO) texto(g, C, f, `SECCIÓN ${e.seccion + 1}`, ANCHO / 2, TOP + 8, C.suave, 12);
  if (p.combo >= 5) texto(g, C, f, `${p.combo} seguidas`, ANCHO / 2, TOP + 30, C.suave, 13);
  const hace = e.paso - p.avisoPaso;
  if (p.fuera) {
    texto(g, C, f, 'TE QUEDASTE SIN ENERGÍA', ANCHO / 2, 260, C.a3, 18);
    texto(g, C, f, 'Mira cómo sigue la banda en el top', ANCHO / 2, 292, C.tinta, 13);
  } else if (p.aviso === 'seccion' && hace < 90) texto(g, C, f, `SECCIÓN ${e.seccion + 1} · MÁS RÁPIDO`, ANCHO / 2, 250, C.acento, 17);
  else if (hace < 30 && MENSAJE[p.aviso]) {
    const y = Math.max(TOP + 50, p.avisoY - 54 - hace);
    const color = ['fallo', 'cortada'].includes(p.aviso) ? C.a3 : ['moneda', 'estrella'].includes(p.aviso) ? ORO : col[p.avisoC];
    texto(g, C, f, MENSAJE[p.aviso], Math.min(ANCHO - 46, Math.max(46, xc(p.avisoC))), y, color, 14);
  }
  if (e.paso < INICIO) {
    texto(g, C, f, String(Math.ceil((INICIO - e.paso) / 50)), ANCHO / 2, 200, C.a1, 40);
    texto(g, C, f, `Tocas: ${NOMBRE_INSTRUMENTO[p.instrumento]}`, ANCHO / 2, 262, col[Math.min(yo, 3)], 16);
    texto(g, C, f, 'Toca tus notas en la línea o directo', ANCHO / 2, 296, C.tinta, 13);
    texto(g, C, f, 'Notas largas: mantén presionado', ANCHO / 2, 318, C.tinta, 13);
    texto(g, C, f, 'Monedas +5 · Estrella = ×2', ANCHO / 2, 340, ORO, 13);
  }
  top(g, e, C, f, yo, nombres);
}

// Música: el acompañamiento sigue el pulso y cada jugador suena con su instrumento (tú más fuerte, al centro).
let seccionOida = 0;
export function sonar(e, audio, yo = 0) {
  const M = musica(audio); if (!M || e.paso <= 0) return;
  const paso = e.paso - 1;
  const idx = e.secciones.findLastIndex((x) => x.desde <= paso);
  const sec = e.secciones[idx];
  const numero = sec ? idx * TIEMPOS + Math.floor((paso - sec.desde) / sec.pulso) : 0;
  const yoP = e.jug[yo] || e.jug[0];
  const previa = e.oir === 'previa', oficial = e.oir === 'oficial'; // en línea: lo tuyo suena al instante; lo de los demás, al confirmarse
  if (!oficial && idx < seccionOida) seccionOida = Math.max(0, idx); // partida nueva
  if (!oficial && sec && (paso - sec.desde) % sec.pulso === 0) M.pulso(numero, 3600 / sec.pulso, Math.min(3, Math.floor(idx / 3)), yoP.doble > 0);
  if (!oficial && idx > seccionOida) { seccionOida = idx; M.efecto('seccion', numero); }
  e.jug.forEach((p, j) => {
    if (!p.ultimo) return;
    const mio = j === yo; if (mio ? oficial : previa) return; const pan = mio ? (p.avisoC - 1.5) * 0.2 : [-0.6, 0.6, -0.35, 0.35][j];
    const voz = p.avisoC + (p.instrumento === 'shaku' ? 1 : 0); const clave = `${j}:${p.avisoC}`;
    const fx = (nombre) => { if (mio) M.efecto(nombre, numero, pan); };
    switch (p.ultimo) {
      case 'exacto': case 'bien': case 'tomada': M.nota(p.instrumento, voz, numero, mio ? p.ultimo : 'tomada', pan); break;
      case 'estrella': M.nota(p.instrumento, voz, numero, 'exacto', pan); fx('estrella'); break;
      case 'moneda': fx('moneda'); break;
      case 'mantener': { const n = p.sosten[p.avisoC]; if (n) M.larga(clave, p.instrumento, voz, numero, Math.max(0.1, (n.p + n.dur - paso) / 60), pan); break; }
      case 'larga': M.terminar(clave); fx('larga'); break;
      case 'cortada': M.cortar(clave); fx('cortada'); break;
      case 'fallo': fx('fallo'); break;
      case 'fuera': for (let c = 0; c < CARRILES; c += 1) M.cortar(`${j}:${c}`); if (mio) M.efecto('fin', numero); break;
      default:
    }
  });
  if (e.fin) M.efecto('fin', numero);
}
