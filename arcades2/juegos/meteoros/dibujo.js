import { ANCHO, ALTO, CARRILES, NAVE_Y, PISO_Y, xCarril, MAX_BOMBAS, TRIPLE_PASOS, NOVEDAD, OLEADA, CALMA } from './sim.js';
import { musica } from '../../comun/musica.js';
import { brillo, sinBrillo, puntos, cuadros, texto } from '../pantalla.js';
import { lamina, trama, disco, nave } from '../texturas.js';
const AVISO = { bomba: '¡BOMBA!', triple: 'TRIPLE DISPARO', reparar: 'ESCUDO REPARADO' };

function bono(g, C, b, derecho) {
  let x = xCarril(b.c), y = b.y;
  if (derecho) { g.save(); g.translate(x, y); g.rotate(-Math.PI / 2); x = 0; y = 0; } // acostado: el dibujo del poder queda derecho
  const color = b.tipo === 'triple' ? C.a2 : b.tipo === 'reparar' ? C.acento : C.a1;
  brillo(g, color, 14); g.strokeStyle = color; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 15, 0, 7); g.stroke(); g.fillStyle = color;
  if (b.tipo === 'triple') { for (const d of [-7, 0, 7]) g.fillRect(x + d - 1, y - 8, 3, 14); }
  else if (b.tipo === 'reparar') { g.fillRect(x - 3, y - 9, 6, 18); g.fillRect(x - 9, y - 3, 18, 6); }
  else { g.beginPath(); g.arc(x, y + 2, 7, 0, 7); g.fill(); g.fillRect(x - 1, y - 10, 3, 6); }
  sinBrillo(g); if (derecho) g.restore();
}

// Meteoro redondo con borde irregular, cráteres y un punto por golpe que le queda. Su forma sale del carril y el tamaño
// (no del azar), así que se ve igual en la partida y en la repetición. Gira despacio mientras cae.
const BULTOS = [1, 0.93, 0.98, 0.91, 1, 0.95, 0.9, 0.97, 1, 0.92, 0.96, 0.9, 0.99, 0.94];
function roca(g, C, r, x, t, color) {
  const giro = r.y / 90 + r.c, n = BULTOS.length;
  const borde = (rad) => { g.beginPath(); for (let k = 0; k < n; k += 1) { const a = giro + (k / n) * Math.PI * 2; const b = rad * BULTOS[(k + r.c * 3 + r.max) % n]; const px = x + Math.cos(a) * b, py = r.y + Math.sin(a) * b; if (k) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); };
  brillo(g, color, 10); g.fillStyle = r.golpe > 0 ? C.tinta : color; borde(t + 2); g.fill(); sinBrillo(g);
  // Cuerpo de piedra: tono oscuro del mismo color, con luz arriba a la izquierda.
  g.fillStyle = '#1A0F2E'; borde(t - 2); g.fill();
  g.save(); borde(t - 2); g.clip(); g.globalAlpha = 0.34; g.fillStyle = color; g.fillRect(x - t, r.y - t, t * 2, t * 2); g.globalAlpha = 0.3; g.beginPath(); g.arc(x - t * 0.35, r.y - t * 0.4, t * 0.85, 0, 7); g.fill(); g.restore();
  // Cráteres: dos o tres huecos con borde del color de la roca.
  g.strokeStyle = color; g.lineWidth = 1.5;
  for (let k = 0; k < Math.min(3, r.max); k += 1) { const a = giro * 0.7 + 0.9 + k * 2.1, d = t * 0.58; g.beginPath(); g.arc(x + Math.cos(a) * d, r.y + Math.sin(a) * d, Math.max(1.8, t * 0.14), 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = C.tinta; for (let k = 0; k < r.hp; k += 1) { g.beginPath(); g.arc(x - (r.hp - 1) * 4 + k * 8, r.y, 3.2, 0, Math.PI * 2); g.fill(); }
  if (r.parte) { g.strokeStyle = C.tinta; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 2, r.y - t + 3); g.lineTo(x + 3, r.y - 2); g.lineTo(x - 1, r.y + 3); g.lineTo(x + 2, r.y + t - 3); g.stroke(); }
}

// Espacio con una nebulosa y un planeta con anillo.
const espacio = () => lamina('meteoros:espacio', ANCHO, ALTO, (c, w, h) => {
  trama(c, w, 0, h, ['#07040F', '#100826', '#1A0F2E', '#2C1238']);
  disco(c, 70, 470, 46, '#2E1C54'); disco(c, 62, 462, 36, '#3E2870'); disco(c, 54, 454, 20, '#55398E');
  c.fillStyle = '#6E3A8A'; for (let k = -74; k <= 74; k += 2) c.fillRect(70 + k, 470 - Math.round(k * 0.13) * 2, 2, 4);
  disco(c, 300, 190, 14, '#33204F'); disco(c, 296, 186, 8, '#4A3170');
});

export function dibujar(g, e, C, f) {
  g.drawImage(espacio(), 0, 0);
  if (e.lluvia) { g.fillStyle = 'rgba(255,138,31,.07)'; g.fillRect(0, 0, ANCHO, ALTO); }
  g.fillStyle = C.linea;
  for (let k = 0; k < 40; k += 1) { const x = (k * 97) % ANCHO; const y = (k * 53 + e.paso * (1 + (k % 3)) * (e.lluvia ? 2 : 1)) % ALTO; const t = 1 + (k % 3); g.globalAlpha = 0.35 + t * 0.2; g.fillRect(x, y, 2, t * (e.lluvia ? 4 : 1) + 1); }
  g.globalAlpha = 1;
  mundo(g, e, C);
  if (e.flash > 0) { g.fillStyle = `rgba(255,255,255,${(e.flash / 40).toFixed(2)})`; g.fillRect(0, 0, ANCHO, ALTO); }
  marcador(g, e, C, f);
}

// Lo que pasa en el juego: carriles, poderes, meteoros, disparos y nave. Acostado se dibuja igual, con el lienzo girado.
function mundo(g, e, C, acostado = false) {
  for (let c = 1; c < CARRILES; c += 1) { g.fillStyle = C.carrilA; g.fillRect((ANCHO / CARRILES) * c, 0, 1, ALTO); }
  brillo(g, C.a3, 10); g.fillStyle = C.a3; g.fillRect(0, PISO_Y + 8, ANCHO, 3); sinBrillo(g);
  for (const b of e.bonos) bono(g, C, b, acostado);
  for (const r of e.rocas) {
    const x = xCarril(r.c); const t = r.cometa ? 9 : 10 + r.max * 5;
    const color = r.cometa ? C.a2 : r.zig ? C.a1 : C.a3;
    for (let k = 1; k < 6; k += 1) { g.globalAlpha = 0.34 - k * 0.055; g.fillStyle = color; const w = t * (1.5 - k * 0.24); g.fillRect(x - w / 2, r.y - t * 0.5 - k * (r.cometa ? 11 : 7), w, r.cometa ? 11 : 7); } g.globalAlpha = 1; // estela
    roca(g, C, r, x, t, color);
    sinBrillo(g);
  }
  brillo(g, C.acento, 8); g.fillStyle = C.acento; for (const b of e.balas) g.fillRect(xCarril(b.c) - 2, b.y - 8, 4, 14); sinBrillo(g); g.fillStyle = '#FFFFFF'; for (const b of e.balas) g.fillRect(xCarril(b.c) - 1, b.y - 8, 2, 8);
  const x = e.x, y = NAVE_Y;
  nave(g, x, y - 5, C.a1, e.paso, { golpe: e.ultimo === 'choque' || e.ultimo === 'piso', luz: e.triple > 0 ? C.a2 : C.a1 });
}

// Marcador: puntos, escudos, oleada, bombas guardadas y triple disparo.
function marcador(g, e, C, f) {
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

// ---------- Pantalla acostada ----------
// El mundo gira un cuarto de vuelta: la nave queda a la izquierda, los meteoros llegan por la derecha y los carriles van de arriba a abajo.
// Se ve exactamente el mismo tramo de 640 que con el teléfono parado; lo que sobra a la derecha se tapa para no avisar antes qué viene.
const cielo = (W, H) => lamina(`meteoros:cielo:${W}x${H}`, W, H, (c, w, h) => {
  trama(c, w, 0, h, ['#07040F', '#100826', '#1A0F2E', '#2C1238']);
  const x = Math.floor(w * 0.36), y = Math.floor(h * 0.74);
  disco(c, x, y, 54, '#2E1C54'); disco(c, x - 8, y - 8, 42, '#3E2870'); disco(c, x - 18, y - 18, 24, '#55398E');
  c.fillStyle = '#6E3A8A'; for (let n = -86; n <= 86; n += 2) c.fillRect(x + n, y - Math.round(n * 0.13) * 2, 2, 4);
  const x2 = Math.floor(w * 0.74), y2 = Math.floor(h * 0.2); disco(c, x2, y2, 16, '#33204F'); disco(c, x2 - 4, y2 - 4, 8, '#4A3170');
});
// Parte un texto en renglones de hasta n letras.
const renglones = (t, n) => t.split(' ').reduce((r, p) => { const u = r[r.length - 1]; if (u && `${u} ${p}`.length <= n) r[r.length - 1] = `${u} ${p}`; else r.push(p); return r; }, []);

export function dibujarAcostado(g, e, C, f, { W, H, ox, oy }) {
  const fin = ox + ALTO, medio = ox + ALTO / 2;
  g.drawImage(cielo(W, H), 0, 0);
  if (e.lluvia) { g.fillStyle = 'rgba(255,138,31,.07)'; g.fillRect(0, 0, W, H); }
  g.fillStyle = C.linea;
  for (let k = 0; k < 56; k += 1) { const y = (k * 97) % H, t = 1 + (k % 3), x = W - ((k * 53 + e.paso * t * (e.lluvia ? 2 : 1)) % W); g.globalAlpha = 0.35 + t * 0.2; g.fillRect(x, y, t * (e.lluvia ? 4 : 1) + 1, 2); }
  g.globalAlpha = 1;
  g.save(); g.beginPath(); g.rect(0, oy, fin, ANCHO); g.clip(); g.transform(0, 1, -1, 0, fin, oy); mundo(g, e, C, true); g.restore();
  if (W > fin) { g.fillStyle = 'rgba(7,4,15,.82)'; g.fillRect(fin, 0, W - fin, H); g.fillStyle = C.linea; g.fillRect(fin, 74, 2, H - 74); }
  if (oy > 0) { g.fillStyle = C.linea; g.fillRect(0, oy, fin, 1); g.fillRect(0, oy + ANCHO, fin, 1); }
  if (e.flash > 0) { g.fillStyle = `rgba(255,255,255,${(e.flash / 40).toFixed(2)})`; g.fillRect(0, 0, W, H); }

  // Marcador: a la izquierda, detrás de la nave, puntos y escudos; a la derecha, oleada, bombas y triple disparo.
  texto(g, C, f, String(e.puntos), 12, 10, C.acento, 22, 'left');
  g.fillStyle = C.a2; for (let v = 0; v < Math.max(0, e.escudos); v += 1) g.fillRect(12 + v * 20, 40, 14, 14);
  texto(g, C, f, `OLEADA ${e.oleada}`, W - 12, 12, e.lluvia ? C.a3 : C.a2, 15, 'right');
  for (let k = 0; k < MAX_BOMBAS; k += 1) {
    const bx = W - 22 - (MAX_BOMBAS - 1 - k) * 26, by = 46;
    g.strokeStyle = C.a1; g.lineWidth = 2; g.beginPath(); g.arc(bx, by, 9, 0, 7); g.stroke();
    if (k < e.bombas) { brillo(g, C.a1, 10); g.fillStyle = C.a1; g.beginPath(); g.arc(bx, by, 6, 0, 7); g.fill(); sinBrillo(g); }
  }
  if (e.triple > 0) { const w = Math.floor(80 * e.triple / TRIPLE_PASOS); g.fillStyle = C.a2; g.fillRect(W - 12 - w, 62, w, 4); }
  const faltan = CALMA - (e.paso % OLEADA);
  if (!e.lluvia && faltan <= 180) texto(g, C, f, `LLUVIA EN ${Math.ceil(faltan / 60)}`, medio, oy + 14, C.a3, 18);

  const hace = e.paso - e.avisoPaso;
  if (e.aviso === 'oleada' && hace < 120 && e.paso > 0) { // antes de empezar, ahí va el botón de jugar
    const nota = NOVEDAD[e.oleada] ? renglones(NOVEDAD[e.oleada], 24) : [], alto = 50 + nota.length * 18, y = oy + (ANCHO - alto) / 2;
    g.fillStyle = 'rgba(26,15,46,.66)'; g.fillRect(medio - 118, y, 236, alto);
    texto(g, C, f, `OLEADA ${e.oleada}`, medio, y + 10, C.acento, 28);
    nota.forEach((t, k) => texto(g, C, f, t, medio, y + 44 + k * 18, C.tinta, 13));
  } else if (e.aviso === 'lluvia' && hace < 90) texto(g, C, f, '¡LLUVIA DE METEOROS!', medio, oy + 170, C.a3, 20);
  else if (AVISO[e.aviso] && hace < 60) texto(g, C, f, AVISO[e.aviso], fin - NAVE_Y + 40, oy + Math.max(8, e.x - 34), C.a2, 15, 'left');
}

// Sonido con el motor de música de Génesis: acompañamiento que se acelera en la lluvia y efectos afinados con el acorde.
const estados = new WeakMap();
export function sonar(e, audio) {
  const M = musica(audio); if (!M || e.paso <= 0) return;
  const paso = e.paso - 1; // sonar se llama después de avanzar
  let st = estados.get(e); if (!st) { st = { pulso: 0, siguiente: 0, aviso: -1 }; estados.set(e, st); }
  const lluvia = paso % OLEADA >= CALMA, nivel = Math.min(3, (lluvia ? 2 : 0) + (e.oleada >= 3 ? 1 : 0));
  const largo = lluvia ? 15 : 24; // pasos por tiempo: 240 bpm en la lluvia, 150 en la calma
  if (paso >= st.siguiente) { M.pulso(st.pulso, 3600 / largo, nivel, e.triple > 0); st.pulso += 1; st.siguiente = paso + largo; }
  if (e.avisoPaso === paso && e.avisoPaso !== st.aviso) { st.aviso = paso; if (e.aviso === 'oleada' && paso > 0) M.efecto('nivel', st.pulso); else if (e.aviso === 'lluvia') M.efecto('seccion', st.pulso); }
  const pan = (e.carril - (CARRILES - 1) / 2) * 0.25;
  switch (e.ultimo) {
    case 'boom': M.nota('taiko', 2, st.pulso, 'exacto', pan); M.nota('koto', 3, st.pulso, 'bien', pan); break;
    case 'bomba': if (e.flash === 23) { M.nota('taiko', 0, st.pulso, 'exacto', 0); M.efecto('fin', st.pulso); } else M.efecto('moneda', st.pulso, pan); break; // usar la bomba o recogerla
    case 'choque': case 'piso': M.nota('taiko', 0, st.pulso, 'bien', pan); M.efecto('cortada', st.pulso, pan); break;
    case 'triple': case 'reparar': M.efecto('estrella', st.pulso, pan); break;
    default:
  }
  if (e.fin) M.efecto('fin', st.pulso);
}
