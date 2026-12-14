import { ANCHO, ALTO, SUELO, X, puestosDe, PIDE } from './sim.js';
import { fondo, brillo, sinBrillo, puntos, cuadros, texto } from '../../juegos/pantalla.js';
// Expedición · arte con personalidad: Kai, exploradora chibi de medio lado (cabeza grande, sombrero
// de ala ancha y bufanda larga que ondea), y criaturas de las ruinas: el cactus enojón (saltar),
// el tótem colgante de ojos amarillos (agacharse) y el escarabajo cornudo (disparar).
const AVISO = { saltar: '¡SALTA!', agacharse: '¡AGÁCHATE!', disparar: '¡DISPARA!' };
const NOMBRE = { saltar: 'SALTAR', agacharse: 'AGACHARSE', disparar: 'DISPARAR', escudo: 'ESCUDO' };
const CONTORNO = '#120A22';
const COL = { piel: '#F6C9A0', pielS: '#D89A72', pelo: '#2B1640', sombrero: '#D9A35B', sombreroS: '#A8743A', chaqueta: '#2EE6E6', chaquetaS: '#1FA6B0', pantalon: '#4A2C7A', bota: '#FF8A1F', mochila: '#B0662E', mochilaS: '#7E4520', bufanda: '#FF3DCB', bufandaS: '#C2209A', ojo: '#FFFFFF', pupila: '#1A0F2E' };

// Dibuja piezas con un contorno oscuro común: primero todos los contornos, después los rellenos.
function piezas(g, lista) {
  g.fillStyle = CONTORNO; for (const [x, y, w, h] of lista) g.fillRect(Math.round(x) - 2, Math.round(y) - 2, w + 4, h + 4);
  for (const [x, y, w, h, c] of lista) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); }
}

function kai(g, e) {
  const agachado = e.agachado > 0; const enAire = e.y < SUELO - 1;
  const x = X; const y = Math.round(e.y);
  const cuadro = Math.floor(e.metros * 2.2) % 4; // carrera de 4 cuadros
  const baja = agachado ? 24 : 0; const rebote = !enAire && !agachado && cuadro % 2 ? 2 : 0;
  const p = [];
  // Bufanda: larga, ondea hacia atrás (velocidad y firma del personaje).
  const onda = (k) => Math.floor(((e.paso + k * 5) % 20) / 5) - 1;
  for (let k = 0; k < 5; k += 1) p.push([x - 12 - k * 7, y - 36 + baja + rebote + onda(k) * 2 + k, 8, 5, k % 2 ? COL.bufandaS : COL.bufanda]);
  // Piernas y botas.
  if (enAire) p.push([x - 7, y - 16, 6, 8, COL.pantalon], [x + 1, y - 14, 6, 6, COL.pantalon], [x - 9, y - 9, 8, 5, COL.bota], [x + 2, y - 9, 8, 5, COL.bota]);
  else if (agachado) p.push([x - 9, y - 10, 16, 6, COL.pantalon], [x - 11, y - 5, 9, 5, COL.bota], [x + 3, y - 5, 9, 5, COL.bota]);
  else {
    const zancada = [[-6, 3], [-2, 0], [3, -5], [-2, 0]][cuadro];
    p.push([x - 5 + zancada[0], y - 14, 6, 10, COL.pantalon], [x - 1 + zancada[1], y - 14, 6, 10, COL.pantalon]);
    p.push([x - 7 + zancada[0], y - 5, 9, 5, COL.bota], [x - 3 + zancada[1], y - 5, 9, 5, COL.bota]);
  }
  // Mochila, cuerpo y brazo con el lanzador.
  const t = y - 32 + baja + rebote; const corto = agachado ? 6 : 0;
  p.push([x - 17, t - 2, 8, 15, COL.mochila], [x - 17, t - 2, 8, 4, COL.mochilaS]);
  p.push([x - 10, t, 18, 18 - corto, COL.chaqueta], [x - 10, t + 12 - corto, 18, 4, COL.chaquetaS]);
  p.push([x + 4, t + 5, 10, 5, COL.chaqueta], [x + 13, t + 4, 7, 7, COL.piel], [x + 18, t + 5, 6, 4, COL.pantalon]);
  // Cabeza grande (ternura y carisma) con sombrero de ala ancha de viajera.
  const cy = y - 58 + baja + rebote;
  p.push([x - 12, cy, 25, 24, COL.piel], [x - 12, cy + 18, 25, 6, COL.pielS], [x - 13, cy, 8, 14, COL.pelo]);
  p.push([x - 19, cy - 2, 38, 5, COL.sombrero], [x - 9, cy - 11, 20, 10, COL.sombrero], [x - 9, cy - 4, 20, 3, COL.bufanda], [x - 19, cy + 1, 38, 2, COL.sombreroS]);
  piezas(g, p);
  // Un ojo grande que mira hacia adelante, mejilla y sonrisa.
  g.fillStyle = COL.ojo; g.fillRect(x + 3, cy + 7, 7, 8);
  g.fillStyle = COL.pupila; g.fillRect(x + 6, cy + 8, 4, 6);
  g.fillStyle = '#FFFFFF'; g.fillRect(x + 6, cy + 8, 2, 2);
  g.fillStyle = COL.bufandaS; g.fillRect(x + 1, cy + 17, 4, 2);
  g.fillStyle = COL.pupila; g.fillRect(x + 8, cy + 18, 4, 2);
  // Polvo bajo los pies al correr (empuje).
  if (!enAire && e.paso % 12 < 6) { g.fillStyle = 'rgba(217,200,245,.5)'; g.fillRect(x - 20, y - 4, 4, 3); g.fillRect(x - 26, y - 7, 3, 2); }
}

function cactus(g, x, paso) {
  const y = SUELO; const v = '#46C24A'; const vS = '#2D8A3A';
  piezas(g, [[x - 9, y - 30, 18, 30, v], [x - 16, y - 22, 7, 6, v], [x - 16, y - 28, 5, 8, v], [x + 9, y - 18, 7, 6, v], [x + 11, y - 24, 5, 8, v], [x + 3, y - 30, 6, 30, vS]]);
  g.fillStyle = '#F3EAFF'; for (const [a, b] of [[-11, -26], [12, -14], [-4, -33], [6, -33], [-12, -10]]) g.fillRect(x + a, y + b, 2, 3); // espinas
  g.fillStyle = CONTORNO; g.fillRect(x - 6, y - 21, 4, 4); g.fillRect(x + 2, y - 21, 4, 4); // ojos
  g.fillRect(x - 7, y - 25, 5, 2); g.fillRect(x + 2, y - 24, 5, 2); // cejas enojadas
  g.fillRect(x - 3, y - 13, 6, 2 + (paso % 30 < 15 ? 1 : 0)); // boca
}

function totem(g, x, paso) {
  const base = SUELO - 34; const piedra = '#8E7BB0'; const piedraS = '#5E4C82';
  g.fillStyle = '#2D8A3A'; g.fillRect(x - 2, 120, 4, base - 52 - 120); g.fillRect(x - 6, 150, 4, 10); g.fillRect(x + 2, 200, 4, 8); // liana
  piezas(g, [[x - 18, base - 52, 36, 52, piedra], [x - 18, base - 12, 36, 12, piedraS], [x - 22, base - 44, 6, 22, piedraS], [x + 16, base - 44, 6, 22, piedraS]]);
  g.fillStyle = paso % 40 < 20 ? '#FFD84A' : '#E0A800'; g.fillRect(x - 12, base - 38, 9, 4); g.fillRect(x + 3, base - 38, 9, 4); // ojos entrecerrados amarillos = peligro
  g.fillStyle = CONTORNO; g.fillRect(x - 12, base - 42, 10, 3); g.fillRect(x + 2, base - 42, 10, 3);
  g.fillRect(x - 10, base - 22, 20, 7); g.fillStyle = '#F3EAFF'; for (let k = 0; k < 4; k += 1) g.fillRect(x - 9 + k * 5, base - 22, 3, 3); // dientes
}

function escarabajo(g, x, paso) {
  const y = SUELO; const pata = paso % 16 < 8 ? 2 : -2;
  g.fillStyle = CONTORNO; for (const d of [-10, 0, 10]) { g.fillRect(x + d - 1, y - 8, 3, 6); g.fillRect(x + d - 3 + (d === 0 ? -pata : pata), y - 3, 6, 3); }
  piezas(g, [[x - 14, y - 26, 26, 18, '#7CFF4F'], [x - 14, y - 14, 26, 6, '#3F9A2A'], [x - 22, y - 22, 10, 12, '#2B1640'], [x - 28, y - 30, 6, 10, '#F3EAFF']]);
  g.fillStyle = '#FF3D3D'; g.fillRect(x - 19, y - 19, 4, 3); // ojo rojo
  g.fillStyle = '#F3EAFF'; g.fillRect(x - 22, y - 12, 2, 4); g.fillRect(x - 17, y - 12, 2, 4); // colmillos
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - 6, y - 24, 8, 3);
}

function gema(g, o, paso, C) {
  const gy = o.alto ? SUELO - 110 : SUELO - 20; const flota = paso % 40 < 20 ? -2 : 0;
  brillo(g, C.a2, 14); g.fillStyle = C.a2; g.beginPath(); g.moveTo(o.x, gy - 12 + flota); g.lineTo(o.x + 10, gy + flota); g.lineTo(o.x, gy + 12 + flota); g.lineTo(o.x - 10, gy + flota); g.fill(); sinBrillo(g);
  g.fillStyle = '#FFFFFF'; g.fillRect(o.x - 3, gy - 5 + flota, 3, 5);
  if (paso % 30 < 10) { g.fillRect(o.x + 9, gy - 14, 2, 8); g.fillRect(o.x + 6, gy - 11, 8, 2); } // destello
}

export function dibujar(g, e, C, f, yo = 0) {
  fondo(g, C);
  // Fondo en capas: montañas lejanas, árboles de la selva y ruinas, cada capa a su velocidad.
  const m = e.metros * 10;
  g.fillStyle = '#24163F';
  for (let k = -1; k < 6; k += 1) { const bx = k * 90 - (m * 0.1) % 90; g.beginPath(); g.moveTo(bx, 300); g.lineTo(bx + 45, 200 + (k % 2) * 30); g.lineTo(bx + 90, 300); g.fill(); }
  g.fillStyle = '#1E3A2E';
  for (let k = -1; k < 6; k += 1) { const bx = k * 80 - (m * 0.35) % 80; g.fillRect(bx + 30, 300, 8, 170); g.beginPath(); g.arc(bx + 34, 300, 26, 0, 7); g.fill(); }
  g.fillStyle = '#3A2766';
  for (let k = -1; k < 4; k += 1) { const bx = k * 140 - (m * 0.6) % 140; g.fillRect(bx, 400, 14, 70); g.fillRect(bx + 50, 420, 14, 50); g.fillRect(bx - 4, 396, 22, 6); }
  // Suelo con baldosas de ruina y matas de pasto.
  g.fillStyle = '#3B2560'; g.fillRect(0, SUELO, ANCHO, ALTO - SUELO);
  brillo(g, C.a2, 8); g.fillStyle = C.a2; g.fillRect(0, SUELO, ANCHO, 3); sinBrillo(g);
  g.fillStyle = '#2A1A4A'; for (let x = -(m % 40); x < ANCHO; x += 40) { g.fillRect(x, SUELO + 3, 2, 40); g.fillRect(x + 20, SUELO + 43, 2, 40); }
  g.fillStyle = '#46C24A'; for (let x = -(m % 70) + 10; x < ANCHO; x += 70) { g.fillRect(x, SUELO - 4, 2, 4); g.fillRect(x + 3, SUELO - 6, 2, 6); g.fillRect(x + 6, SUELO - 3, 2, 3); }

  for (const o of e.obs) {
    if (o.tipo === 'valla') cactus(g, o.x, e.paso);
    else if (o.tipo === 'barra') totem(g, o.x, e.paso);
    else if (o.tipo === 'bicho') escarabajo(g, o.x, e.paso);
    else gema(g, o, e.paso, C);
  }
  for (const t of e.tiros) { brillo(g, C.acento, 12); g.fillStyle = C.acento; g.fillRect(t.x - 6, t.y - 3, 12, 6); g.fillStyle = 'rgba(124,255,79,.4)'; g.fillRect(t.x - 18, t.y - 2, 12, 4); sinBrillo(g); }
  const alto = e.agachado > 0 ? 34 : 64;
  if (e.escudo > 0) { brillo(g, C.a2, 18); g.strokeStyle = C.a2; g.lineWidth = 3; g.beginPath(); g.arc(X, e.y - alto / 2, 42, 0, 7); g.stroke(); sinBrillo(g); }
  // Kai se dibuja un poco más grande que su caja de choque para que se lea bien en el celular.
  if (!(e.invulnerable > 0 && e.paso % 8 < 4)) { g.save(); g.translate(X, Math.round(e.y)); g.scale(1.3, 1.3); g.translate(-X, -Math.round(e.y)); kai(g, e); g.restore(); }

  // Aviso para quien tiene el movimiento que pide el próximo obstáculo.
  const prox = e.obs.find((o) => !o.listo && o.tipo !== 'gema' && o.x > X + 10 && o.x < X + 230);
  const mios = puestosDe(yo, e.n);
  if (prox && mios.includes(PIDE[prox.tipo])) texto(g, C, f, AVISO[PIDE[prox.tipo]], ANCHO / 2, 330, C.acento, 22);
  puntos(g, C, f, e.puntos); cuadros(g, C.a2, e.vidas);
  texto(g, C, f, `${Math.floor(e.metros)} m · NIVEL ${e.nivel}`, ANCHO / 2, 16, C.a2, 14);
  // Tus movimientos, en una o dos líneas para que no se corten.
  const nombres = mios.map((p) => NOMBRE[p]);
  texto(g, C, f, 'TÚ:', ANCHO / 2, 540, C.suave, 11);
  texto(g, C, f, nombres.slice(0, 2).join(' + '), ANCHO / 2, 556, C.tinta, 12);
  if (nombres.length > 2) texto(g, C, f, nombres.slice(2).join(' + '), ANCHO / 2, 574, C.tinta, 12);
  texto(g, C, f, `ESCUDO ${e.cargaEscudo === 0 ? 'LISTO' : '...'}`, 14, 46, e.cargaEscudo === 0 ? C.acento : C.suave, 11, 'left');
}
