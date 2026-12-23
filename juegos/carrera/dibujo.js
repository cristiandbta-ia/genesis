import { ANCHO, ALTO, CARRILES, LINEA_Y, PODER_PASOS, NOVEDAD } from './sim.js';
import { brillo, sinBrillo, puntos, cuadros, texto } from '../pantalla.js';
import { lamina, figura, bajar, moneda, relieve } from '../texturas.js';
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

// Autos vistos desde arriba: el tuyo apunta hacia adelante; los del tráfico vienen de frente.
const AUTO = ['....aaaaaaaaaa....', '...aaaaaaaaaaaa...', '..laaaaaaaaaaaal..', '.kaaaaaaaaaaaaaak.', '.kaasaaaaaaaasaak.', '.kaasaaaaaaaasaak.', '..aaassssssssaaa..', '..aawwwwwwwwwwaa..', '..aawwwwwwwwwwaa..', '..aaswwwwwwwwsaa..', '..awsbbbbbbbbswa..', '..awsbbbbbbbbswa..', '..awsbbbbbbbbswa..', '..aasbbbbbbbbsaa..', '..aawwwwwwwwwwaa..', '.kaaawwwwwwwwaaak.', '.kaaaaaaaaaaaaaak.', '.kaasaaaaaaaasaak.', '..aasssssssssaaa..', '..rraaaaaaaaaarr..', '...ssssssssssss...'];
const CONO = ['......aa......', '......aa......', '.....aaaa.....', '.....tttt.....', '....tttttt....', '....aaaaaa....', '....aaaaaa....', '...tttttttt...', '...tttttttt...', '..aaaaaaaaaa..', '..aaaaaaaaaa..', 'ssssssssssssss', 'ssssssssssssss'];
function auto(g, x, y, color, luz, abajo = false) {
  figura(g, `auto:${color}:${luz}:${abajo}`, AUTO, { a: color, s: 'rgba(0,0,0,.35)', b: color, w: '#14304A', k: '#05020C', l: '#FFF4B8', r: '#FF4D4D' }, x, y, { luz, abajo });
}
// Asfalto con grano, carriles alternados y orillas de neón.
function pista(C) {
  return lamina('carrera:pista', ANCHO, 160, (c, w, h) => {
    for (let k = 0; k < CARRILES; k += 1) { c.fillStyle = k % 2 ? C.carrilA : C.carrilB; c.fillRect(anchoC * k, 0, anchoC, h); }
    for (let k = 0; k < 420; k += 1) { c.fillStyle = k % 3 ? 'rgba(11,5,24,.35)' : 'rgba(185,162,230,.13)'; c.fillRect(((k * 131) % 180) * 2, ((k * 89 + (k >> 3) * 7) % 80) * 2, 2, 2); }
    for (let y = 0; y < h; y += 40) for (const [x, a] of [[0, C.a1], [w - 6, C.a2]]) { c.fillStyle = (y / 40) % 2 ? C.tinta : a; c.fillRect(x, y, 6, 40); c.fillStyle = 'rgba(11,5,24,.4)'; c.fillRect(x, y + 36, 6, 4); }
  });
}

export function dibujar(g, e, C, f) {
  // La pista baja con la velocidad (depende del paso: igual en la repetición).
  const corrido = (e.paso * (2 + e.nivel)) % 160;
  bajar(g, pista(C), corrido);
  g.fillStyle = C.linea;
  for (let c = 1; c < CARRILES; c += 1) for (let y = -80 + (corrido % 80); y < ALTO; y += 80) g.fillRect(anchoC * c - 1, y, 3, 36);
  g.fillRect(0, LINEA_Y + 26, ANCHO, 4);
  if (e.iman > 0) { g.fillStyle = 'rgba(255,61,203,.12)'; g.fillRect(xCarril(e.carril) - anchoC * 1.5, 0, anchoC * 3, ALTO); }

  for (const o of e.objs) {
    const x = xCarril(o.c), y = o.y;
    if (o.tipo === 'ficha') moneda(g, x, y, 12, C.a1);
    else if (o.tipo === 'cono') figura(g, 'cono', CONO, { a: C.a3, t: C.tinta, s: '#B4520E' }, x, y - 2, { luz: C.a3 });
    else if (o.tipo === 'auto') {
      auto(g, x, y, C.a3, C.a3, true);
      if (o.cambio > 0) { const d = o.hacia > o.c ? 1 : -1; g.fillStyle = C.tinta; g.beginPath(); g.moveTo(x + d * 30, y); g.lineTo(x + d * 20, y - 8); g.lineTo(x + d * 20, y + 8); g.fill(); }
    } else if (o.tipo === 'camion') {
      const x0 = anchoC * o.c + 8, w = anchoC * 2 - 16;
      g.fillStyle = '#05020C'; for (const k of [14, w - 34]) { g.fillRect(x0 + k, y - 37, 20, 74); }
      brillo(g, C.a3); g.fillStyle = C.a3; g.fillRect(x0, y - 34, w, 68); sinBrillo(g); relieve(g, x0, y - 34, w, 68, 4);
      g.fillStyle = 'rgba(11,5,24,.3)'; for (let k = 14; k < w - 10; k += 14) g.fillRect(x0 + k, y - 28, 3, 32);
      g.fillStyle = '#14304A'; g.fillRect(x0 + 10, y + 10, w - 20, 12); g.fillStyle = '#FFF4B8'; g.fillRect(x0 + 6, y + 26, 14, 5); g.fillRect(x0 + w - 20, y + 26, 14, 5);
    } else if (o.tipo === 'aceite') { g.fillStyle = 'rgba(10,6,20,.9)'; g.beginPath(); g.arc(x - 6, y, 14, 0, 7); g.arc(x + 8, y + 4, 11, 0, 7); g.fill(); g.strokeStyle = C.a2; g.lineWidth = 2; g.beginPath(); g.arc(x - 6, y, 14, 0, 7); g.stroke(); }
    else poder(g, C, o.tipo, x, y);
  }

  // El auto del jugador.
  const px = xCarril(e.carril), py = LINEA_Y;
  // Un anillo por escudo guardado (hasta 3).
  if (e.escudo) { brillo(g, C.a2, 16); g.strokeStyle = C.a2; g.lineWidth = 3; for (let k = 0; k < e.escudo; k += 1) { g.beginPath(); g.arc(px, py, 32 + k * 7, 0, 7); g.stroke(); } sinBrillo(g); }
  auto(g, px, py, e.ultimo === 'choque' ? C.tinta : e.aceite > 0 ? C.a3 : C.a2, C.a1);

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
