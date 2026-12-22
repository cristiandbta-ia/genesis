// Ruta Neón · dibujo y sonido. Solo navegador; no cambia la partida.
// Mismo arte que el fondo de carrera del motor de video de Genesis: pixel art a baja resolución (180×320, ×2),
// cielo en bandas tramadas, sol, ciudad con ventanas, zonas (torres, puerto, puente, barrio, sierra, desierto),
// carril de pits con talleres y mecánicos, arco de meta, deportivos vistos de atrás, nitro, roces y choques con chispas, humo y HUD en cajas.
// Todo se ubica con una sola cámara: cam = distancia del jugador − PJ; cada cosa está a (su distancia − cam) de la cámara.
import { ANCHO, ALTO, PIT_X, NITRO_PASOS, MENU_PASOS, CUENTA_PASOS, TABLA, RIVALES as N_RIVALES, LLEGADA_PASOS, GAS_BAJA, GAS_PARA_PITS, AVISO_PITS, PIT_TOCA, PIT_ANTES } from './sim.js';
import { MAPAS, AUTOS, curvaEn, zonaEn, rumboEn, largoMapa, barrera, formaPits, PIT_IN, PIT_ANCHO, BARRERA, inicioCurva } from './datos.js';
import { musica } from '../../comun/musica.js';
import { tocar, apagar, destello, VARIANTE_DE_MAPA } from './musica.js';

const BW = 180, BH = 320, HOR = 150, ZK = 18000, PJ = 150; // lienzo bajo, horizonte, profundidad y distancia del jugador a la cámara
const ZMIN = ZK / (BH - HOR), SEG = 320, ESC = 0.00088, ANCHO_AUTO = 480; // un poco más angosto que un carril (560), igual que en las reglas
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const rgb = (a) => `rgb(${a[0] | 0},${a[1] | 0},${a[2] | 0})`;
const mez = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const som = (a, k) => a.map((v) => Math.max(0, Math.min(255, v * k)));
const suave = (x) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
function rnd(s) { let x = (s >>> 0) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
const lienzo = (w, h) => (typeof document === 'undefined' ? null : Object.assign(document.createElement('canvas'), { width: w, height: h }));
const mod = (a, n) => ((a % n) + n) % n;
const xCarril = (c) => (c - 1) * 560;

// ---------- cielos y escenarios (colores del motor de video)
const CIELOS = {
  atardecer: { bandas: [[24, 8, 56], [44, 12, 78], [78, 18, 98], [122, 26, 112], [176, 40, 122], [230, 64, 120], [255, 108, 96], [255, 156, 88], [255, 198, 110]],
    estrellas: 26, sol: { y: 128, r: 30, c0: [255, 232, 96], c1: [255, 52, 140], franjas: true } },
  amanecer: { bandas: [[34, 60, 110], [70, 90, 140], [130, 110, 160], [200, 130, 170], [240, 150, 160], [255, 176, 150], [255, 200, 150], [255, 224, 170], [255, 240, 200]],
    estrellas: 10, sol: { y: 146, r: 24, c0: [255, 252, 214], c1: [255, 204, 130], halo: true } },
  noche: { bandas: [[6, 6, 24], [10, 10, 38], [18, 12, 58], [32, 16, 78], [54, 20, 96], [86, 26, 110], [124, 34, 118], [168, 44, 120], [214, 70, 130]],
    estrellas: 70, sol: { y: 92, r: 13, c0: [240, 240, 255], c1: [196, 196, 232], halo: true, luna: true } },
};
// lados: objetos de la orilla (se alternan); lejos/cerca: ciudad del horizonte.
const ZONAS = {
  torres: { suelo: [[52, 30, 96], [44, 24, 84]], bordillo: [[255, 255, 255], [255, 60, 160]], asfalto: [[66, 52, 110], [58, 44, 98]], lejos: true, cerca: 'ciudad', lados: ['torre', 'farol', 'torre2', 'farol'] },
  puerto: { suelo: [[78, 70, 110], [70, 62, 100]], bordillo: [[255, 255, 255], [60, 230, 255]], asfalto: [[70, 58, 116], [60, 48, 104]], mar: true, lejos: true, lados: ['contenedor', 'farol', 'grua', 'contenedor', 'farol'] },
  puente: { suelo: [[34, 52, 130], [28, 42, 112]], bordillo: [[240, 240, 255], [200, 210, 240]], asfalto: [[64, 60, 108], [56, 52, 96]], mar: true, lejos: true, baranda: true, lados: [], torreta: true },
  barrio: { suelo: [[236, 150, 170], [226, 140, 156]], bordillo: [[255, 255, 255], [255, 60, 160]], asfalto: [[76, 58, 118], [66, 50, 106]], lejos: true, cerca: 'casas', lados: ['palma', 'casa', 'farol', 'palma', 'casa'] },
  sierra: { suelo: [[150, 196, 170], [136, 184, 160]], bordillo: [[255, 255, 255], [255, 150, 130]], asfalto: [[104, 108, 150], [92, 96, 138]], montes: true, lados: ['pino', 'pino', 'poste'] },
  desierto: { suelo: [[232, 176, 120], [222, 164, 110]], bordillo: [[255, 255, 255], [255, 120, 60]], asfalto: [[110, 96, 130], [98, 86, 118]], mesas: true, lados: ['cactus', 'poste', 'cactus'] },
};
// los objetos de la orilla van detrás de la barrera (BARRERA en datos.js): entre la barrera y el bordillo solo hay tierra
const LAT = { torre: 2450, torre2: 2450, grua: 2300, contenedor: 2000, casa: 2100, palma: 1850, farol: 1720, pino: 1950, cactus: 1900, poste: 1780 };
const RIVALES = [[255, 236, 60], [60, 230, 255], [240, 240, 250], [255, 150, 40], [130, 255, 150], [170, 120, 255], [255, 200, 120], [90, 255, 210]];
const CONT = [[226, 70, 70], [60, 190, 200], [255, 170, 50], [70, 120, 230], [240, 230, 200], [130, 200, 110], [200, 90, 200]];
const CASAS = [[236, 150, 140], [240, 196, 120], [150, 204, 184], [196, 156, 224], [244, 226, 160], [130, 180, 236], [240, 130, 170]];
const EQUIPO = [[255, 90, 60], [60, 200, 255], [255, 210, 60], [200, 120, 255]];

// ---------- capas que se dibujan una vez
const cache = {};
function capaCielo(nombre) {
  if (cache['c' + nombre] !== undefined) return cache['c' + nombre];
  const L = lienzo(BW, HOR); cache['c' + nombre] = L; if (!L) return null;
  const g = L.getContext('2d'), S = CIELOS[nombre], b = S.bandas, alto = Math.floor(HOR / (b.length - 1));
  for (let i = 0; i < b.length - 1; i += 1) {
    const y0 = i * alto, y1 = i === b.length - 2 ? HOR : (i + 1) * alto;
    g.fillStyle = rgb(b[i]); g.fillRect(0, y0, BW, y1 - y0);
    g.fillStyle = rgb(b[i + 1]);
    for (let y = y1 - 4; y < y1; y += 1) for (let x = (y & 1) + (y1 - y === 4 ? 2 : 0); x < BW; x += y1 - y === 4 ? 4 : 2) g.fillRect(x, y, 1, 1); // trama
  }
  const r = rnd(nombre.length * 97 + 5); g.fillStyle = '#fff0ff';
  for (let k = 0; k < S.estrellas; k += 1) g.fillRect(Math.floor(r() * BW), Math.floor(r() * 70), 1, 1);
  return L;
}

function edificio(g, b, bx, base, dim, conVentana) {
  const c = som(b.c, dim), y0 = base - b.h, sd = Math.max(3, b.w >> 2);
  if (b.kind === 4) { // casa
    g.fillStyle = rgb(c); g.fillRect(bx, y0, b.w, b.h);
    poli(g, [[bx - 1, y0], [bx + b.w / 2, y0 - b.w / 3], [bx + b.w + 1, y0]], rgb(som(c, 0.8)));
    const r = rnd(b.seed); for (let wx = bx + 2; wx < bx + b.w - 2; wx += 4) { g.fillStyle = r() < 0.45 ? '#ffe678' : rgb(som(c, 0.7)); g.fillRect(wx, y0 + 3, 2, 2); }
    return;
  }
  g.fillStyle = rgb(c); g.fillRect(bx, y0, b.w, b.h);
  poli(g, [[bx + b.w, y0], [bx + b.w + sd, y0 - sd / 2], [bx + b.w + sd, base - sd / 2], [bx + b.w, base]], rgb(som(c, 0.58)));
  poli(g, [[bx, y0], [bx + sd, y0 - sd / 2], [bx + b.w + sd, y0 - sd / 2], [bx + b.w, y0]], rgb(som(c, 1.15)));
  if (b.kind === 1) { g.fillStyle = rgb(som(c, 0.92)); g.fillRect(bx + b.w / 6, y0 - 7, (b.w * 2) / 3, 7); }
  if (b.kind === 3) poli(g, [[bx + b.w / 3, y0], [bx + b.w / 2, y0 - 12], [bx + (2 * b.w) / 3, y0]], rgb(som(c, 0.9)));
  if (b.kind === 2) { g.fillStyle = '#ff3c3c'; g.fillRect(bx + (b.w >> 1), y0 - 7, 1, 7); }
  if (conVentana) {
    const r = rnd(b.seed);
    for (let wy = y0 + 4; wy < base - 3; wy += 5) for (let wx = bx + 2; wx < bx + b.w - 2; wx += 4) {
      const on = r(); g.fillStyle = on < 0.38 ? '#ffe678' : on < 0.5 ? '#3ce6ff' : rgb(som(c, 0.72)); g.fillRect(wx, wy, 2, 2);
    }
    if (b.neon) { g.fillStyle = b.neon; g.fillRect(bx, y0 + 2, b.w, 1); }
  }
}

// Ciudad del horizonte en una tira de 2 pantallas (para el desplazamiento): lejos sin ventanas, cerca con ventanas.
function capaCiudad(tipo, cerca) {
  const k = `${tipo}${cerca}`; if (cache[k] !== undefined) return cache[k];
  const L = lienzo(BW * 2, 80); cache[k] = L; if (!L) return null;
  const g = L.getContext('2d'), r = rnd(cerca ? 41 : 17), base = 80;
  const pal = cerca ? [[255, 122, 200], [60, 214, 196], [170, 120, 255], [255, 170, 120], [90, 190, 255]] : [[112, 54, 128], [96, 50, 120], [128, 66, 134]];
  const casas = [[196, 120, 130], [200, 160, 110], [120, 170, 160], [160, 130, 196], [204, 190, 140], [110, 150, 200]];
  for (let x = 0; x < BW * 2 - 12;) {
    const esCasa = tipo === 'casas';
    const w = esCasa ? 10 + Math.floor(r() * 6) : (cerca ? 10 : 8) + Math.floor(r() * (cerca ? 12 : 10));
    const h = esCasa ? 8 + Math.floor(r() * 6) : (cerca ? 16 : 14) + Math.floor(r() * (cerca ? 34 : 26));
    const b = { w, h, c: esCasa ? casas[Math.floor(r() * casas.length)] : pal[Math.floor(r() * pal.length)], kind: esCasa ? 4 : Math.floor(r() * 4), seed: Math.floor(r() * 99999), neon: r() < 0.3 ? (r() < 0.5 ? '#ff3ccb' : '#3ce6ff') : null };
    edificio(g, b, x, base, cerca ? 1 : 0.85, cerca);
    x += w + 1 + Math.floor(r() * 3);
  }
  return L;
}

function capaMontes(tipo) {
  if (cache['m' + tipo] !== undefined) return cache['m' + tipo];
  const L = lienzo(BW * 2, 70); cache['m' + tipo] = L; if (!L) return null;
  const g = L.getContext('2d');
  if (tipo === 'mesas') {
    const r = rnd(9);
    for (let x = 0; x < BW * 2; x += 40 + Math.floor(r() * 30)) {
      const w = 30 + Math.floor(r() * 30), h = 14 + Math.floor(r() * 24), sl = 5;
      poli(g, [[x, 70], [x + sl, 70 - h], [x + w - sl, 70 - h], [x + w, 70]], '#b4644a');
      g.fillStyle = '#d88a64'; g.fillRect(x + sl, 70 - h, w - 2 * sl, 2);
      poli(g, [[x + w - sl, 70 - h], [x + w, 70], [x + w - w / 4, 70]], '#8c4c3c');
    }
    return L;
  }
  const capas = [[[158, 124, 176], 62, 40, [[3, 0.2, 1], [7, 1.1, 0.6], [13, 2, 0.3]]], [[96, 112, 156], 70, 24, [[5, 0.7, 1], [11, 1.6, 0.5], [17, 0.3, 0.3]]]];
  for (const [col, base, amp, armonicos] of capas) {
    const tot = armonicos.reduce((s, a) => s + a[2], 0), pts = [[0, 70]];
    for (let x = 0; x <= BW * 2; x += 2) {
      const xx = (x / (BW * 2)) * 2 * Math.PI;
      pts.push([x, base - amp * (armonicos.reduce((s, [k, ph, w]) => s + w * (1 - Math.abs(Math.sin(k * xx * 0.5 + ph))), 0) / tot)]);
    }
    pts.push([BW * 2, 70]); poli(g, pts, rgb(col));
  }
  return L;
}
const tira = (g, L, off, y) => { if (!L) return; const o = mod(off, L.width); g.drawImage(L, -o, y); g.drawImage(L, L.width - o, y); };

// ---------- texto de píxeles 3×5 para los letreros
const FUENTE = { P: ['111', '101', '111', '100', '100'], I: ['111', '010', '010', '010', '111'], T: ['111', '010', '010', '010', '010'], S: ['111', '100', '111', '001', '111'], ' ': ['000', '000', '000', '000', '000'] };
function pixTexto(g, cx, top, t, ph, color) {
  if (ph < 0.45) return;
  const x0 = cx - ((t.length * 4 - 1) * ph) / 2; g.fillStyle = color;
  [...t].forEach((ch, k) => (FUENTE[ch] || FUENTE[' ']).forEach((fila, ry) => [...fila].forEach((v, rx) => { if (v === '1') g.fillRect(x0 + (k * 4 + rx) * ph, top + ry * ph, Math.max(1, ph), Math.max(1, ph)); })));
}

// ---------- piezas sueltas (pixel art propio). (x, y) = base del objeto en pantalla; s = tamaño en píxeles.
function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); }
function poli(g, pts, c) { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); }
function linea(g, x0, y0, x1, y1, c, w = 1) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }

function sol(g, S, cx, paso) {
  if (S.halo) for (const [hr, a] of [[S.r + 10, 0.12], [S.r + 5, 0.24]]) { g.fillStyle = `rgba(${S.c0.join(',')},${a})`; g.beginPath(); g.arc(cx, S.y, hr, S.luna ? 0 : Math.PI, S.luna ? Math.PI * 2 : 0); g.fill(); }
  if (S.luna) { // luna llena con cráteres
    for (let y = S.y - S.r; y <= S.y + S.r; y += 1) { const dx = Math.floor(Math.sqrt(Math.max(0, S.r * S.r - (y - S.y) * (y - S.y)))); g.fillStyle = rgb(mez(S.c0, S.c1, (y - (S.y - S.r)) / (2 * S.r))); g.fillRect(cx - dx, y, dx * 2, 1); }
    g.fillStyle = rgb(som(S.c1, 0.84)); for (const [ox, oy, r] of [[-4, -3, 3], [5, 2, 2], [-1, 6, 2], [3, -6, 1]]) g.fillRect(cx + ox - r, S.y + oy - r, r * 2, r * 2);
    return;
  }
  for (let y = S.y - S.r; y <= S.y; y += 1) {
    if (S.franjas && y > S.y - 18 && (y + Math.floor(paso / 6)) % 6 < 1 + Math.floor((y - (S.y - 18)) / 6)) continue;
    const dx = Math.floor(Math.sqrt(Math.max(0, S.r * S.r - (y - S.y) * (y - S.y))));
    g.fillStyle = rgb(mez(S.c0, S.c1, (y - (S.y - S.r)) / S.r)); g.fillRect(cx - dx, y, dx * 2, 1);
  }
}

// Deportivo visto de atrás (mismo diseño que el motor de video). s = ancho en píxeles; inclina = giro de la cabina.
// vira: de -1 a 1, cuánto apunta el auto hacia un lado; se ve el costado y la rueda del lado de afuera.
function auto(g, cx, by, s, cuerpo, paso, inclina, freno, placa = true, vira = 0) {
  const u = s / 100, F = (x, y, w, h, c) => R(g, cx + x * u, by + y * u, w * u, h * u, c);
  inclina += vira * 9;
  const P = (pts, c) => poli(g, pts.map(([x, y, l]) => [cx + (x + (l ? inclina : 0)) * u, by + y * u]), c);
  const osc = '#1c1230';
  F(-56 - Math.abs(vira) * 14 * (vira > 0 ? 1 : 0), -4, 112 + Math.abs(vira) * 14, 8, 'rgba(24,14,40,0.8)');
  if (Math.abs(vira) > 0.08) { // costado: del lado contrario al giro (si dobla a la derecha se ve el lado izquierdo)
    const lado = vira > 0 ? -1 : 1, a = Math.min(1, Math.abs(vira)), x0 = lado * 50, ancho = 24 * a;
    P([[x0, -34], [x0 + lado * ancho, -29, 1], [x0 + lado * ancho, -9], [x0, -9]], rgb(som(cuerpo, 0.62)));
    P([[x0, -34], [x0 + lado * ancho * 0.7, -46, 1], [x0 + lado * ancho, -29, 1]], rgb(som(cuerpo, 0.5)));
    F(x0 + lado * ancho * 0.45 - 8, -24, 16, 23, '#16161e'); F(x0 + lado * ancho * 0.45 - 4, -18, 8, 10, '#5a5a70');
  }
  for (const sx of [-1, 1]) { F(sx * 46 - 8, -24, 16, 23, '#16161e'); F(sx * 46 - 8, -24, 2, 23, '#46465a'); }
  F(-50, -34, 100, 26, rgb(cuerpo)); F(-50, -34, 100, 3, rgb(som(cuerpo, 1.3)));
  P([[-36, -34], [-27, -58, 1], [27, -58, 1], [36, -34]], rgb(som(cuerpo, 0.85)));
  P([[-31, -36], [-24, -55, 1], [24, -55, 1], [31, -36]], '#344c8c');
  P([[-24, -52, 1], [-8, -52, 1], [-16, -38], [-28, -38]], '#6e8cd2');
  F(-47 + inclina * 0.6, -52, 94, 6, osc); for (const sx of [-1, 1]) F(sx * 36 - 3 + inclina * 0.3, -46, 6, 12, osc);
  const luz = freno ? '#ffc8c8' : (Math.floor(paso / 10) % 7 ? '#ff1e32' : '#be1e32');
  for (const sx of [-1, 1]) { if (freno) F(sx * 38 - 14, -31, 28, 15, '#ff4646'); F(sx * 38 - 11, -28, 22, 10, luz); F(sx * 38 - 11, -28, 22, 2, '#ff8c96'); }
  F(-13, -24, 26, 12, placa ? '#f0f0fa' : osc); if (placa && u > 0.4) F(-9, -20, 18, 4, '#3c3c82');
  F(-50, -9, 100, 7, osc); for (const sx of [-1, 1]) F(sx * 18 - 4, -6, 8, 4, '#78788c');
}

function fuego(g, cx, by, s, paso, k) {
  const u = s / 100, r = rnd(paso * 31 + 7);
  for (const sx of [-1, 1]) {
    const x = cx + sx * 18 * u, y0 = by - 2 * u, L = 60 * u * k * (0.8 + 0.3 * r()), j = (r() * 4 - 2) * u;
    g.fillStyle = 'rgba(150,40,20,0.7)'; g.beginPath(); g.ellipse(x, y0 + u, 11 * u, 8 * u, 0, 0, Math.PI * 2); g.fill();
    for (const [w, ln, c] of [[9, 1, '#ff4614'], [6.6, 0.8, '#ffa024'], [4.2, 0.58, '#ffe882'], [2.2, 0.36, '#ffffec']]) {
      const ww = w * u, l = L * ln;
      poli(g, [[x - ww, y0], [x + ww, y0], [x + ww * 1.25, y0 + l * 0.28], [x + ww * 0.6 + j / 2, y0 + l * 0.7], [x + j, y0 + l], [x - ww * 0.6 + j / 2, y0 + l * 0.7], [x - ww * 1.25, y0 + l * 0.28]], c);
    }
    for (let i = 0; i < Math.floor(7 * k); i += 1) R(g, x + (r() * 36 - 18) * u, y0 + L * (0.35 + r() * 0.95), 1, 1, '#ffdc5a');
  }
}

function humo(g, cx, by, s, paso, fuerte) {
  const u = s / 100, n = fuerte ? 9 : 4;
  g.globalAlpha = fuerte ? 1 : 0.6;
  for (let k = 0; k < n; k += 1) {
    const edad = (paso / 40 + k / n) % 1, x = cx + ((k % 3) - 1) * 16 * u + Math.sin(paso / 12 + k * 2.1) * 6 * u;
    const y = by - 30 * u - edad * 70 * u, r = (3 + 11 * edad) * u;
    g.fillStyle = rgb(mez(fuerte ? [30, 28, 40] : [58, 56, 72], fuerte ? [120, 118, 138] : [170, 168, 188], edad));
    g.beginPath(); g.ellipse(x, y, fuerte ? r : r * 0.7, (fuerte ? r : r * 0.7) * 0.8, 0, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
}

// Chispas de roce y choque: salen del costado, suben y caen. edad = pasos desde el golpe.
function chispas(g, x, y, lado, edad, fuerza, semilla) {
  const n = Math.floor(12 + 30 * fuerza);
  for (let j = 0; j < n; j += 1) {
    const r = rnd(semilla * 1009 + j * 7 + 1), nace = r() * 10, vida = 10 + r() * 14, t = edad - nace;
    if (t < 0 || t > vida) continue;
    const vx = (r() * 1.6 - 0.8) + lado * (0.3 + r() * 1.2), vy = -(0.6 + r() * 2.2), f = t / vida, t0 = Math.max(0, t - 1.5);
    linea(g, x + vx * t0, y + vy * t0 + 0.06 * t0 * t0, x + vx * t, y + vy * t + 0.06 * t * t, f < 0.18 ? '#ffffec' : f < 0.45 ? '#ffe878' : f < 0.75 ? '#ffa034' : '#e85428');
  }
}

function palma(g, x, y, s, lado, paso) {
  const tw = Math.max(1, s * 0.07), inc = -lado * 0.5 + Math.sin(paso / 40 + x) * 0.15;
  const pts = []; for (let i = 0; i <= 7; i += 1) { const k = i / 7; pts.push([x + inc * s * 0.22 * k * k, y - s * k]); }
  for (let i = 0; i < 7; i += 1) linea(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], i % 2 ? '#784a28' : '#603a1e', tw);
  const [tx, ty] = pts[7];
  for (const [ang, ln, dr, c] of [[-170, 1, 0.55, '#127846'], [-140, 1.1, 0.35, '#1caa64'], [-105, 0.8, 0.1, '#127846'], [-75, 0.8, 0.1, '#1caa64'], [-40, 1.1, 0.35, '#127846'], [-10, 1, 0.55, '#1caa64'], [-125, 0.7, 0.7, '#0e603c'], [-55, 0.7, 0.7, '#0e603c']]) {
    const Lr = s * 0.42 * ln, a = (ang * Math.PI) / 180, ex = tx + Math.cos(a) * Lr, ey = ty + Math.sin(a) * Lr * 0.55 + Lr * dr * 0.6;
    const mx = tx + Math.cos(a) * Lr * 0.55, my = ty + Math.sin(a) * Lr * 0.55 - Lr * 0.12, nx = -Math.sin(a) * Lr * 0.13, ny = Math.cos(a) * Lr * 0.13;
    poli(g, [[tx, ty], [mx + nx, my + ny], [ex, ey], [mx - nx, my - ny]], c);
  }
}

function farol(g, x, y, s, lado, c) {
  const pw = Math.max(1, s * 0.045), top = y - s * 0.95, ax = x - lado * s * 0.24;
  R(g, x - pw / 2, top, pw, s * 0.95, '#4a466c'); R(g, Math.min(x, ax), top, Math.abs(ax - x), pw, '#4a466c');
  g.fillStyle = `rgba(${c.join(',')},0.18)`; g.beginPath(); g.arc(ax, top + 2, s * 0.14, 0, Math.PI * 2); g.fill();
  R(g, ax - s * 0.08, top, s * 0.16, Math.max(1, s * 0.04), rgb(c));
}

function torre(g, x, y, s, lado, semilla, variante) {
  const r = rnd(semilla + 1), pal = [[70, 40, 130], [40, 60, 130], [110, 50, 140], [50, 100, 140]], c = pal[semilla % 4], bw = s * 0.55, st = Math.max(3, Math.floor(s * 0.14));
  const ventanas = (x0, x1, y0, y1) => { for (let wy = y0 + st; wy < y1 - st * 0.5; wy += st) for (let wx = x0 + st * 0.5; wx < x1 - st * 0.5; wx += st) { const on = r(); R(g, wx, wy, st / 3, st / 3, on < 0.4 ? '#ffda78' : on < 0.52 ? '#78dcff' : rgb(som(c, 0.72))); } };
  const cara = (x0, w, y0, h) => { // fachada + muro lateral del lado de la ruta (el que se ve desde la calle)
    R(g, lado < 0 ? x0 + w : x0 - s * 0.16, y0 + s * 0.06, s * 0.16, h - s * 0.06, rgb(som(c, 0.55)));
    R(g, x0, y0, w, h, rgb(c)); R(g, x0, y0, w, Math.max(1, s * 0.04), rgb(som(c, 1.4))); ventanas(x0, x0 + w, y0, y0 + h);
  };
  if (variante === 1) { // escalonada
    let yy = y; for (const [k, h] of [[1, 0.9], [0.74, 0.8], [0.5, 0.7]]) { cara(x - bw * k, bw * 2 * k, yy - s * h, s * h); yy -= s * h; }
    R(g, x, yy - s * 0.4, 1, s * 0.4, '#aaaac8');
  } else { const bh = s * (2.1 + 0.8 * r()); cara(x - bw, bw * 2, y - bh, bh); R(g, x - bw, y - bh * 0.62, bw * 2, Math.max(1, s * 0.03), lado < 0 ? '#ff3ccb' : '#3ce6ff'); }
}

function contenedores(g, x, y, s, semilla) {
  const r = rnd(semilla + 3), n = 1 + Math.floor(r() * 3), cw = s * 0.5, ch = s * 0.24;
  for (let lv = 0; lv < n; lv += 1) {
    const c = CONT[Math.floor(r() * CONT.length)], y1 = y - lv * ch, y0 = y1 - ch;
    R(g, x - cw, y0, cw * 2, ch, rgb(c)); R(g, x - cw, y0, cw * 2, Math.max(1, ch * 0.1), rgb(som(c, 1.25)));
    if (s > 16) for (let q = 1; q < 7; q += 1) R(g, x - cw + (q * 2 * cw) / 7, y0 + ch * 0.12, 1, ch * 0.8, rgb(som(c, 0.72)));
    R(g, x - cw, y1 - Math.max(1, ch * 0.08), cw * 2, Math.max(1, ch * 0.08), rgb(som(c, 0.5)));
  }
}

function grua(g, x, y, s, lado, paso, semilla) {
  const H = s * 2.3, w = s * 0.55, col = '#424870', lw = Math.max(1, s * 0.05);
  linea(g, x - w / 2, y, x - w * 0.3, y - H, col, lw); linea(g, x + w / 2, y, x + w * 0.3, y - H, col, lw);
  for (let q = 0; q < 5; q += 1) { const s1 = q % 2 ? 1 : -1; linea(g, x + s1 * w * (0.5 - (0.2 * q) / 5), y - (H * q) / 5, x - s1 * w * (0.5 - (0.2 * (q + 1)) / 5), y - (H * (q + 1)) / 5, '#5a6090'); }
  const bx = x - lado * s, ty = y - H; // pluma hacia la ruta
  R(g, Math.min(x, bx) - 1, ty - s * 0.05, Math.abs(bx - x) + 2, Math.max(1, s * 0.08), '#ff963c');
  const cx = bx - lado * s * 0.1, c = CONT[semilla % CONT.length]; linea(g, cx, ty + s * 0.03, cx, ty + s * 0.5, '#b4b4c8');
  R(g, cx - s * 0.18, ty + s * 0.5, s * 0.36, s * 0.16, rgb(c));
  if ((paso >> 5) % 2) R(g, x - 1, ty - s * 0.12, 2, 2, '#ff3c3c');
}

function casa(g, x, y, s, lado, semilla) {
  const r = rnd(semilla + 5), c = CASAS[Math.floor(r() * CASAS.length)], w = s * (0.42 + 0.16 * r()), h = s * (0.42 + 0.3 * r()), rh = s * 0.16;
  R(g, lado < 0 ? x + w : x - w - s * 0.14, y - h + s * 0.06, s * 0.14, h - s * 0.06, rgb(som(c, 0.58)));
  R(g, x - w, y - h, w * 2, h, rgb(c));
  poli(g, [[x - w - 2, y - h], [x, y - h - rh], [x + w + 2, y - h]], r() < 0.6 ? '#964646' : '#5a6096');
  const ws = Math.max(1, s * 0.07);
  for (let fl = 0; fl < 2; fl += 1) for (let q = 0; q < 2; q += 1) R(g, x - w * 0.62 + q * w * 0.78, y - h + h * 0.12 + fl * h * 0.42, ws * 1.6, ws * 1.5, r() < 0.5 ? '#ffe082' : '#3c4678');
  R(g, x - w * 0.15, y - h * 0.34, w * 0.3, h * 0.34, rgb(som(c, 0.45)));
}

function pino(g, x, y, s) {
  R(g, x - s * 0.04, y - s * 0.25, s * 0.08, s * 0.25, '#5a3a24');
  for (let k = 0; k < 3; k += 1) poli(g, [[x, y - s * (0.6 + k * 0.22)], [x - s * (0.3 - k * 0.06), y - s * (0.2 + k * 0.22)], [x + s * (0.3 - k * 0.06), y - s * (0.2 + k * 0.22)]], k % 2 ? '#2e8a5a' : '#226c48');
}

function cactus(g, x, y, s) {
  const tw = Math.max(2, s * 0.13);
  R(g, x - tw / 2, y - s, tw, s, '#2e8a54'); R(g, x + tw / 4, y - s, tw / 4, s, '#1c6440');
  R(g, x - tw * 2, y - s * 0.55, tw * 2, tw * 0.7, '#2e8a54'); R(g, x - tw * 2, y - s * 0.85, tw * 0.7, s * 0.3, '#2e8a54');
  R(g, x + tw / 2, y - s * 0.4, tw * 1.5, tw * 0.7, '#2e8a54'); R(g, x + tw * 1.4, y - s * 0.65, tw * 0.7, s * 0.25, '#2e8a54');
}

function poste(g, x, y, s, c) { R(g, x - 1, y - s * 0.5, 2, s * 0.5, '#3c2864'); R(g, x - s * 0.06, y - s * 0.56, s * 0.12, s * 0.08, c); }

function letreroPits(g, x, y, s, entrada, paso) {
  const w = s * 1.02, h = s * 0.56, post = s * 0.42;
  for (const sx of [-0.36, 0.36]) R(g, x + w * sx, y - post, Math.max(1, s * 0.04), post, '#9696b0');
  const top = y - post - h;
  R(g, x - w / 2, top, w, h, '#12348e'); g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(x - w / 2 + 0.5, top + 0.5, w - 1, h - 1);
  pixTexto(g, x, top + h * 0.12, 'PITS', (h * 0.36) / 5, '#ffe23c');
  const ay = top + h * 0.78, aw = w * 0.5;
  R(g, x - aw / 2, ay - h * 0.05, aw - h * 0.12, h * 0.1, '#fff');
  poli(g, [[x + aw / 2 - h * 0.2, ay - h * 0.15], [x + aw / 2 + h * 0.08, ay], [x + aw / 2 - h * 0.2, ay + h * 0.15]], '#fff');
  if (entrada && (paso >> 4) % 2 === 0) { R(g, x - w / 2 - 1, top - 3, 3, 3, '#ffc83c'); R(g, x + w / 2 - 1, top - 3, 3, 3, '#ffc83c'); }
}

function taller(g, x, y, s, semilla) {
  const c = [[236, 80, 90], [60, 200, 230], [255, 190, 60], [150, 110, 240]][mod(semilla, 4)], w = s * 0.86, h = s * 0.62;
  R(g, x - w / 2 - s * 0.14, y - h + s * 0.06, s * 0.14, h - s * 0.06, '#2a2848'); // muro lateral hacia la ruta
  R(g, x - w / 2, y - h, w, h, '#3c3a60'); R(g, x - w / 2, y - h, w, Math.max(1, s * 0.05), '#5a5888');
  const dw = w * 0.62, dx0 = x - dw / 2, dy0 = y - h * 0.7;
  R(g, dx0, dy0, dw, h * 0.7, '#0e0a1c'); R(g, dx0 + dw * 0.08, dy0 + h * 0.05, dw * 0.84, Math.max(1, h * 0.04), '#ffecaa');
  R(g, dx0 - 1, dy0 - h * 0.12, dw + 2, h * 0.12, rgb(c));
  for (let q = 0; q < 8; q += 2) R(g, dx0 - 1 + (q * (dw + 2)) / 8, dy0 - h * 0.12, (dw + 2) / 8, h * 0.1, rgb(som(c, 0.65)));
  if (s > 24) for (let q = 0; q < 3; q += 1) R(g, dx0 + dw * 0.1, y - (q + 1) * h * 0.085, h * 0.22, h * 0.08, '#1a1822');
}

function mecanico(g, x, y, s, k, activo, paso) {
  if (s < 4) return;
  const u = s / 100, c = rgb(EQUIPO[k % 4]), mov = activo ? Math.sin(paso / 2 + k * 2) * 6 * u : 0;
  R(g, x - 6 * u, y - 22 * u, 5 * u, 22 * u, '#1e1c32'); R(g, x + 1 * u, y - 22 * u, 5 * u, 22 * u, '#1e1c32');
  R(g, x - 8 * u, y - 46 * u, 16 * u, 26 * u, c); R(g, x - 8 * u, y - 34 * u, 16 * u, 3 * u, rgb(som(EQUIPO[k % 4], 0.6)));
  R(g, x - 6 * u, y - 62 * u, 12 * u, 15 * u, '#fafafa'); R(g, x - 4 * u, y - 56 * u, 8 * u, 5 * u, '#f0c8a0');
  linea(g, x - 8 * u, y - 42 * u, x - 16 * u, y - 34 * u + mov, c, Math.max(1, 4 * u));
  linea(g, x + 8 * u, y - 42 * u, x + 16 * u, y - 46 * u - mov, c, Math.max(1, 4 * u));
  if (activo) R(g, x + 12 * u, y - 56 * u - mov, 12 * u, 12 * u, '#1a1822'); // pistola de neumáticos
}

// Arco de aviso antes de la curva 3: «PITS» con flecha y surtidor, parpadeando en naranja.
function arcoPits(g, cx, hw, y, s, paso) {
  const xl = cx - hw * 1.3, xr = cx + hw * 1.3, top = y - s * 1.2, pw = Math.max(1, s * 0.05), bh = Math.max(4, s * 0.3), on = (paso >> 3) % 2 === 0;
  R(g, xl - pw / 2, top, pw, y - top, '#d6d2ec'); R(g, xr - pw / 2, top, pw, y - top, '#d6d2ec');
  R(g, xl, top, xr - xl, bh, on ? '#ff8a1f' : '#c85a14'); R(g, xl, top, xr - xl, Math.max(1, bh * 0.1), '#ffd29a');
  const ph = (bh * 0.55) / 5; pixTexto(g, cx - bh * 0.6, top + bh * 0.22, 'PITS', ph, '#1a1028');
  const ax = cx + bh * 1.3, ay = top + bh * 0.5; R(g, ax - bh * 0.5, ay - bh * 0.08, bh * 0.6, bh * 0.16, '#1a1028'); poli(g, [[ax + bh * 0.1, ay - bh * 0.25], [ax + bh * 0.45, ay], [ax + bh * 0.1, ay + bh * 0.25]], '#1a1028');
  const sx = cx - bh * 2.4; R(g, sx - bh * 0.25, top + bh * 0.2, bh * 0.4, bh * 0.62, '#1a1028'); R(g, sx - bh * 0.17, top + bh * 0.28, bh * 0.24, bh * 0.16, on ? '#ff8a1f' : '#c85a14'); // surtidor
}

function arcoMeta(g, cx, hw, y, s, paso) {
  const xl = cx - hw * 1.3, xr = cx + hw * 1.3, top = y - s * 1.15, pw = Math.max(1, s * 0.05), bh = Math.max(3, s * 0.24), n = 18, cw = (xr - xl) / n;
  R(g, xl - pw / 2, top, pw, y - top, '#d6d2ec'); R(g, xr - pw / 2, top, pw, y - top, '#d6d2ec');
  for (let f = 0; f < 2; f += 1) for (let k = 0; k < n; k += 1) R(g, xl + k * cw, top + (f * bh) / 2, cw, bh / 2, (k + f) % 2 ? '#181228' : '#ffffff');
  for (let k = 0; k < 5; k += 1) R(g, xl + ((xr - xl) * (k + 0.5)) / 5 - 1, top + bh + 1, 2, 1 + s * 0.02, (paso >> 3) % 2 ? '#ffe296' : '#ffb43c');
}

// Curva «suavizada» alrededor de d: promedio un poco hacia adelante, para que la vista entre y salga de la curva sin saltos.
const GIRO_VISTA = 0.075; // cuánto se corre el punto de fuga por punto de curva
function giroVista(M, d) { let s = 0; for (let k = -2; k <= 8; k += 1) s += curvaEn(M, d + k * 180); return s / 11; }

// 29 rivales: 8 colores en 4 tonos
const colorRival = (k) => som(RIVALES[k % RIVALES.length], [1, 0.78, 1.18, 0.62][Math.floor(k / RIVALES.length) % 4]);

// ---------- escena completa en el lienzo bajo
const filas = new Float32Array(BH + 2);
const distFila = new Float64Array(BH + 2);
// Forma del carril de pits (0 fuera, 1 completo) en la distancia w.

function escena(g, e, sinJugador = false) {
  const M = MAPAS[e.mapa], A = AUTOS[e.auto], CI = CIELOS[M.cielo], L = largoMapa(M);
  const cam = e.dist - PJ, Zh = ZONAS[zonaEn(M, e.dist + 4000)], rumbo = rumboEn(M, e.dist) / 4000;
  const camX = e.x * (0.6 + 0.35 * suave((Math.abs(e.x) - 900) / 800)); // la cámara sigue al auto, más cuando entra a pits
  const desliza = giroVista(M, e.dist) * 1.6; // el fondo se desliza hacia afuera de la curva
  const quiere = e.pit === 0 && e.fase === 'carrera' && (e.gas < GAS_PARA_PITS || e.vidas < 3); // la boca de pits late cuando te conviene entrar

  // cielo, sol y horizonte (se mueven con el rumbo en las curvas)
  const cielo = capaCielo(M.cielo);
  if (cielo) g.drawImage(cielo, 0, 0); else { g.fillStyle = rgb(CI.bandas[0]); g.fillRect(0, 0, BW, HOR); }
  const sx = mod(BW / 2 - rumbo * 1.3 - desliza + BW, BW * 3) - BW;
  sol(g, CI.sol, sx, e.paso);
  if (Zh.mar) {
    for (let y = HOR - 10; y < HOR; y += 1) { g.fillStyle = rgb(mez([40, 60, 140], [20, 28, 90], (y - HOR + 10) / 10)); g.fillRect(0, y, BW, 1); }
    g.fillStyle = '#ffbe6e'; for (let k = 0; k < 5; k += 1) { const w = 14 - k * 3 + (((e.paso >> 3) + k) % 3); g.fillRect(sx - w, HOR - 9 + k * 2, w * 2, 1); }
  }
  if (Zh.montes) tira(g, capaMontes('montes'), rumbo * 1.8 + desliza, HOR - 70);
  if (Zh.mesas) tira(g, capaMontes('mesas'), rumbo * 1.8 + desliza, HOR - 70);
  if (Zh.lejos) tira(g, capaCiudad('ciudad', false), rumbo * 2.1 + desliza * 1.2, HOR - (Zh.mar ? 88 : 82));
  g.fillStyle = 'rgba(30,16,70,0.55)'; g.fillRect(0, HOR - 5, BW, 5);
  if (Zh.cerca) tira(g, capaCiudad(Zh.cerca, true), rumbo * 3.2 + desliza * 1.6, HOR - 79);

  // ruta: cada fila es una franja a distancia z de la cámara; la curva se acumula hacia el horizonte
  // En una curva la cámara se queda atrás del giro de la ruta: el punto de fuga se corre hacia la curva y la ruta
  // cruza la pantalla en diagonal desde abajo (la ruta se mueve, no solo el auto). Además la curva se dobla más lejos.
  const giro = giroVista(M, e.dist) * GIRO_VISTA;
  let dx = 0, xw = 0, zprev = ZMIN;
  for (let y = BH; y > HOR; y -= 1) {
    const z = ZK / (y - HOR), w = cam + z, dz = z - zprev; zprev = z;
    dx += curvaEn(M, w) * dz * 2.4e-5; xw += dx * dz;
    filas[y] = xw + giro * (z - PJ);
    distFila[y] = w;
    const p = (y - HOR) * ESC, cx = BW / 2 + (filas[y] - camX) * p, hw = 1000 * p, X = (lat) => cx + lat * p;
    const ZZ = ZONAS[zonaEn(M, w)], par = Math.floor(w / SEG) & 1, f = mod(w, L);
    g.fillStyle = rgb(ZZ.suelo[par]); g.fillRect(0, y, BW, 1);
    g.fillStyle = rgb(ZZ.bordillo[par]); g.fillRect(cx - hw * 1.12, y, hw * 2.24, 1);
    g.fillStyle = rgb(ZZ.asfalto[par]); g.fillRect(cx - hw, y, hw * 2, 1);
    g.fillStyle = 'rgba(200,190,230,0.9)'; g.fillRect(X(-900), y, Math.max(1, hw * 0.025), 1); g.fillRect(X(875), y, Math.max(1, hw * 0.025), 1);
    if (par) { g.fillStyle = '#ffdc3c'; g.fillRect(X(-300), y, Math.max(1, hw * 0.04), 1); g.fillRect(X(260), y, Math.max(1, hw * 0.04), 1); }
    if (f < 140) { const n = 12; for (let k = 0; k < n; k += 1) { g.fillStyle = (k + (y >> 1)) % 2 ? '#141024' : '#fff'; g.fillRect(cx - hw + (k * 2 * hw) / n, y, (2 * hw) / n + 0.5, 1); } } // meta a cuadros
    // fuera de las barreras el suelo se oscurece: adentro se puede manejar (despacio en la tierra)
    const bI = X(-barrera(M, w, -1)), bD = X(barrera(M, w, 1));
    g.fillStyle = 'rgba(8,4,20,0.28)'; if (bI > 0) g.fillRect(0, y, bI, 1); if (bD < BW) g.fillRect(bD, y, BW - bD, 1);
    g.fillStyle = 'rgba(150,96,46,0.22)'; g.fillRect(bI, y, X(-1120) - bI, 1); g.fillRect(X(1120), y, bD - X(1120), 1); // franja de tierra
    if (ZZ.suelo !== ZONAS.puente.suelo && (Math.floor(w / 90) + (y & 3)) % 7 === 0) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(X(-1500 + ((w * 7) % 300)), y, Math.max(1, p * 30), 1); g.fillRect(X(1250 + ((w * 13) % 300)), y, Math.max(1, p * 30), 1); } // piedritas en la tierra
    // boca de pits: franjas naranja y blancas en la orilla derecha y una línea gruesa en x = PIT_TOCA: al tocarla entras (si te hace falta)
    for (const [ent, caja, sal] of M.pits) {
      if (f > ent - PIT_ANTES && f < caja - 900) {
        const en = f < ent ? 0.55 : 1, franja = Math.floor(w / 130) % 2 === 0, pulso = quiere && (e.paso >> 3) % 2 === 0;
        g.fillStyle = franja ? (pulso ? '#ffe23c' : '#ff8a1f') : '#fff'; g.globalAlpha = 0.9 * en;
        g.fillRect(X(PIT_TOCA - 60), y, X(PIT_IN) - X(PIT_TOCA - 60), 1);
        g.fillStyle = '#ff8a1f'; g.fillRect(X(PIT_TOCA - 60), y, Math.max(2, hw * 0.07), 1);
        g.globalAlpha = 1;
      }
    }
    const pit = formaPits(M, w);
    if (pit > 0.02) { // carril de pits afuera del bordillo derecho: asfalto, raya y caja amarilla (el muro es la barrera)
      const fin = PIT_IN + PIT_ANCHO * pit;
      g.fillStyle = rgb(mez(ZZ.asfalto[par], [150, 146, 184], 0.3)); g.fillRect(X(PIT_IN), y, X(fin) - X(PIT_IN), 1);
      g.fillStyle = '#fff'; g.fillRect(X(PIT_IN), y, Math.max(1, hw * 0.035), 1);
      if (pit > 0.5 && par) { g.fillStyle = '#ffd23c'; g.fillRect(X(PIT_IN + 100), y, Math.max(1, hw * 0.03), 1); }
      const dc = Math.min(...M.pits.map((q) => Math.abs(f - q[1])));
      if (dc < 260) { g.fillStyle = '#ffd23c'; g.fillRect(X(PIT_X - 330), y, Math.max(1, hw * 0.03), 1); g.fillRect(X(PIT_X + 300), y, Math.max(1, hw * 0.03), 1); if (dc > 236) g.fillRect(X(PIT_X - 330), y, X(PIT_X + 330) - X(PIT_X - 330), 1); }
    }
  }
  // barreras, de lejos a cerca (si no, cada fila de la ruta las taparía): baranda en el puente, muro en pits, guardarraíl en el resto
  for (let y = HOR + 1; y <= BH; y += 1) {
    const w = distFila[y], p = (y - HOR) * ESC, cx = BW / 2 + (filas[y] - camX) * p, X = (lat) => cx + lat * p;
    const ZZ = ZONAS[zonaEn(M, w)], par = Math.floor(w / SEG) & 1;
    for (const lado of [-1, 1]) {
      const b = barrera(M, w, lado), xb = X(lado * b), muro = lado > 0 && b > BARRERA[zonaEn(M, w)] + 1;
      const alto = 2 + p * (ZZ.baranda ? 34 : muro ? 30 : 40), bw = Math.max(1, p * (muro ? 6 : 5)), x0 = lado < 0 ? xb - bw : xb;
      if (ZZ.baranda || muro) { g.fillStyle = par ? '#c8c4e0' : '#8a84b0'; g.fillRect(x0, y - alto, bw, alto); g.fillStyle = '#ffffff'; g.fillRect(x0, y - alto, bw, Math.max(1, alto * 0.12)); }
      else { // guardarraíl: poste oscuro y riel con franjas blancas y rojas
        g.fillStyle = '#4a4670'; g.fillRect(x0, y - alto * 0.55, bw, alto * 0.55);
        g.fillStyle = (Math.floor(w / 200) & 1) ? '#ffffff' : '#ff3c50'; g.fillRect(x0, y - alto, bw, alto * 0.45);
      }
    }
  }
  // brillo de los bordillos (como el neón del video)
  g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,60,160,0.10)';
  for (let y = HOR + 20; y < BH; y += 2) { const p = (y - HOR) * ESC, cx = BW / 2 + (filas[y] - camX) * p, hw = 1000 * p; g.fillRect(cx - hw * 1.2, y, hw * 0.12, 2); g.fillRect(cx + hw * 1.08, y, hw * 0.12, 2); }
  g.globalCompositeOperation = 'source-over';

  // proyección: lateral en el mundo y distancia a la cámara → pantalla
  const proy = (lat, z) => {
    if (z <= ZMIN || z > ZK) return null;
    const y = HOR + ZK / z, yi = Math.max(HOR + 1, Math.min(BH, Math.round(y))), p = (y - HOR) * ESC;
    return { x: BW / 2 + (filas[yi] + lat - camX) * p, y, p };
  };

  // todo lo que va sobre la ruta, de lejos a cerca: orilla, pits, meta, rivales y jugador
  const items = [], PASO_PROP = 900, LEJOS = 9500;
  for (let k = Math.ceil((cam + ZMIN) / PASO_PROP); k * PASO_PROP < cam + LEJOS; k += 1) {
    const d = k * PASO_PROP, ZZ = ZONAS[zonaEn(M, d)], f = mod(d, L);
    const libreDer = M.pits.some(([ent, , sal]) => f > ent - 3200 && f < sal + 900), cerca = f > L - 400 || f < 400; // orilla derecha libre en pits; nada sobre la meta
    if (ZZ.torreta && k % 3 === 0 && !cerca) items.push({ z: d - cam, tipo: 'torreta' });
    for (const lado of [-1, 1]) {
      if ((lado > 0 && libreDer) || cerca || !ZZ.lados.length) continue;
      const tipo = ZZ.lados[(k + (lado > 0 ? 2 : 0)) % ZZ.lados.length];
      items.push({ z: d - cam, tipo, lado, lat: lado * LAT[tipo], semilla: k * 7 + (lado > 0 ? 3 : 0) });
    }
  }
  for (const vuelta of [Math.floor(cam / L), Math.floor(cam / L) + 1]) {
    const b = vuelta * L;
    items.push({ z: b - cam, tipo: 'meta' });
    for (const [ENT, CAJA, SAL] of M.pits) {
      [2600, 1800, 1000].forEach((atras, j) => { if (b + ENT - atras > 0) items.push({ z: b + ENT - atras - cam, tipo: 'letrero', lat: 1800, entrada: j === 2 }); }); // no antes de la salida
      for (let x = ENT + 700, n = 0; x < SAL - 600; x += 650, n += 1) items.push({ z: b + x - cam, tipo: 'taller', lat: 2950, semilla: n + vuelta + ENT });
      if ((e.pit === 1 || e.pit === 2) && Math.abs(b + CAJA - e.pitCaja) < 10) [[-70, -400], [-70, 400], [90, -400], [90, 400]].forEach(([dz, lat], q) => items.push({ z: b + CAJA + dz - cam, tipo: 'mecanico', lat: PIT_X + lat, q })); // el equipo sale cuando llegas
    }
    // curva 3: arco sobre la ruta que pide entrar a pits cuando la gasolina está baja (o el auto dañado)
    if ((e.gas < GAS_BAJA || e.vidas < 3) && e.pit === 0) items.push({ z: b + inicioCurva(M, 3) - 250 - cam, tipo: 'arcoPits' });
    // boca de pits: arco naranja justo donde empiezan las franjas, siempre que te convenga entrar
    if (quiere) for (const [ENT] of M.pits) items.push({ z: b + ENT - PIT_ANTES - cam, tipo: 'arcoPits' });
    // aviso de curva: tres flechas afuera de la curva antes de entrar
    let d0 = b;
    for (const [largo, curva] of M.tramos) {
      if (curva) for (const [atras, n] of [[900, 0], [600, 1], [300, 2]]) items.push({ z: d0 - atras - cam, tipo: 'flecha', lat: (curva > 0 ? -1 : 1) * 1820, dir: curva > 0 ? 1 : -1, n });
      d0 += largo;
    }
  }
  for (const q of e.rivales) items.push({ z: q.z - cam, rival: q });
  items.push({ z: PJ - 0.5, jugador: true });
  items.sort((a, b) => b.z - a.z);

  for (const it of items) {
    if (it.jugador) { if (!sinJugador) jugador(g, e, A, camX); continue; }
    if (it.rival) {
      const q = it.rival, P = proy(q.x, it.z); if (!P) continue;
      const s = ANCHO_AUTO * P.p, roza = q.roce === 1 && e.roceT > 0 && Math.abs(q.z - e.dist) < 220;
      const tiembla = roza ? (rnd(e.paso * 5 + 3)() - 0.5) * 2 : 0;
      const giro = q.estado === 2 ? Math.sin(e.paso / 3) * 10 : 0, viraQ = q.estado === 2 ? Math.sin(e.paso / 5) * 0.8 : Math.max(-1, Math.min(1, (giroVista(M, q.z) / 45) * 0.5 + (xCarril(q.c) - q.x) / 260));
      auto(g, P.x + tiembla, P.y, s, q.estado === 2 ? [110, 104, 120] : colorRival(q.k), e.paso + q.k * 13, giro, q.estado === 2 || roza || q.vel < q.v - 1.5, false, viraQ);
      if (q.estado === 2) humo(g, P.x, P.y, s, e.paso + q.k * 9, true);
      continue;
    }
    if (it.tipo === 'torreta') { const P = proy(0, it.z); if (P) torreta(g, P, it.z, proy, e.paso); continue; }
    if (it.tipo === 'arcoPits') { const P = proy(0, it.z); if (P && P.p > 0.004) arcoPits(g, P.x, 1000 * P.p, P.y, 1200 * P.p, e.paso); continue; }
    if (it.tipo === 'meta') { const P = proy(0, it.z); if (P && P.p > 0.004) arcoMeta(g, P.x, 1000 * P.p, P.y, 1200 * P.p, e.paso); continue; }
    const P = proy(it.lat, it.z); if (!P) continue;
    const s = 1000 * P.p * 0.9; if (s < 2) continue;
    if (it.tipo === 'letrero') letreroPits(g, P.x, P.y, s * 0.9, it.entrada, e.paso);
    else if (it.tipo === 'taller') taller(g, P.x, P.y, s * 1.15, it.semilla);
    else if (it.tipo === 'mecanico') mecanico(g, P.x, P.y, s * 0.55, it.q, e.pit === 2 && Math.abs(it.z - PJ) < 300, e.paso);
    else if (it.tipo === 'torre' || it.tipo === 'torre2') { if (s < 60) torre(g, P.x, P.y, s, it.lado, it.semilla, it.tipo === 'torre2' ? 1 : 0); }
    else if (it.tipo === 'grua') { if (s < 50) grua(g, P.x, P.y, s, it.lado, e.paso, it.semilla); }
    else if (it.tipo === 'contenedor') contenedores(g, P.x, P.y, s * 0.95, it.semilla);
    else if (it.tipo === 'casa') casa(g, P.x, P.y, s, it.lado, it.semilla);
    else if (it.tipo === 'palma') palma(g, P.x, P.y, s, it.lado, e.paso);
    else if (it.tipo === 'farol') farol(g, P.x, P.y, s * 1.05, it.lado, it.semilla % 4 ? [255, 226, 140] : [140, 230, 255]);
    else if (it.tipo === 'pino') pino(g, P.x, P.y, s);
    else if (it.tipo === 'cactus') cactus(g, P.x, P.y, s * 0.8);
    else if (it.tipo === 'flecha') chevron(g, P.x, P.y, s * 0.8, it.dir, e.paso, it.n);
    else if (it.tipo === 'poste') poste(g, P.x, P.y, s, it.semilla % 2 ? '#ff3ccb' : '#3ce6ff');
  }
  g.fillStyle = 'rgba(10,4,22,0.25)'; g.fillRect(0, 0, BW, 6); g.fillRect(0, BH - 4, BW, 4);
}

// Torre del puente atirantado: dos columnas a los lados y tirantes que bajan a la orilla, más adelante.
function torreta(g, P, z, proy, paso) {
  const hw = 1000 * P.p, s = hw * 1.2; if (s < 4) return;
  const xl = P.x - hw * 1.32, xr = P.x + hw * 1.32, H = s * 2.45, top = P.y - H, pw = Math.max(1, s * 0.075);
  for (const xx of [xl, xr]) { R(g, xx - pw / 2, top, pw, H, '#e2def4'); R(g, xx + pw * 0.1, top, pw * 0.4, H, '#9692be'); }
  R(g, xl - pw / 2, top, xr - xl + pw, Math.max(2, s * 0.08), '#e2def4'); R(g, xl - pw / 2, top + H * 0.3, xr - xl + pw, Math.max(1, s * 0.05), '#9692be');
  for (let q = 1; q < 6; q += 1) {
    const Q = proy(0, z + q * 500); if (!Q) break;
    for (const [sx, xx] of [[-1, xl], [1, xr]]) linea(g, xx, top + H * 0.02 + q * s * 0.02, Q.x + sx * 1000 * Q.p * 1.12, Q.y - (1 + Q.p * 26), 'rgba(255,236,200,0.85)');
  }
  if ((paso >> 5) % 2) { R(g, xl - 1, top - 3, 3, 2, '#ff4646'); R(g, xr - 1, top - 3, 3, 2, '#ff4646'); }
}

// Señal de curva: tablero amarillo con flechas hacia donde dobla la ruta.
function chevron(g, x, y, s, dir, paso, n) {
  if (s < 3) return;
  const w = s * 0.9, h = s * 0.5, post = s * 0.45, top = y - post - h;
  R(g, x - 1, y - post, Math.max(1, s * 0.05), post, '#9696b0');
  R(g, x - w / 2, top, w, h, (paso >> 4) % 3 === n ? '#ffe23c' : '#ffc81e'); g.strokeStyle = '#1a1028'; g.lineWidth = 1; g.strokeRect(x - w / 2 + 0.5, top + 0.5, w - 1, h - 1);
  for (let k = 0; k < 2; k += 1) {
    const cx = x + (k - 0.5) * w * 0.36;
    poli(g, [[cx - dir * w * 0.12, top + h * 0.15], [cx + dir * w * 0.1, top + h * 0.5], [cx - dir * w * 0.12, top + h * 0.85], [cx - dir * w * 0.02, top + h * 0.85], [cx + dir * w * 0.2, top + h * 0.5], [cx - dir * w * 0.02, top + h * 0.15]], '#1a1028');
  }
}

// Polvo y pasto que levantan las llantas en la tierra.
function polvo(g, cx, by, s, paso, M, dist) {
  const u = s / 100, z = ZONAS[zonaEn(M, dist)], c = som(z.suelo[0], 0.8);
  for (let k = 0; k < 8; k += 1) {
    const edad = (paso / 18 + k / 8) % 1, lado = k % 2 ? 1 : -1, x = cx + lado * (40 + edad * 30) * u, y = by - 4 * u - edad * 30 * u, r = (4 + 10 * edad) * u;
    g.fillStyle = `rgba(${c.join(',')},${0.75 - edad * 0.6})`; g.beginPath(); g.ellipse(x, y, r, r * 0.7, 0, 0, Math.PI * 2); g.fill();
  }
}

// Jugador: volante, nitro, roces, choques, tierra, daño y parada en pits.
function jugador(g, e, A, camX) {
  const M = MAPAS[e.mapa], yj = HOR + ZK / PJ, pj = (yj - HOR) * ESC, sj = ANCHO_AUTO * pj, u = sj / 100;
  let xj = BW / 2 + (filas[Math.round(yj)] + e.x - camX) * pj, by = yj;
  let inclina = Math.max(-4, Math.min(4, e.lat * 0.15)) + (e.pit ? 3 : 0);
  const vira = Math.max(-1, Math.min(1, (giroVista(M, e.dist) / 45) * 0.55 + (e.vol / 8) * 0.6 + e.lat * 0.012));
  if (e.suelo && e.pit === 0 && e.vel > 2) { const r = rnd(e.paso * 19 + 2), k = e.suelo === 2 ? 1.6 : 0.7; xj += (r() - 0.5) * k; by += (r() - 0.5) * k; } // vibración del bordillo y la tierra
  const nitro = e.turboT > 0 ? Math.min(1, e.turboT / 30, (NITRO_PASOS - e.turboT + 10) / 20) : 0;
  if (nitro > 0.05) { const r = rnd(e.paso * 3 + 1); xj += (r() - 0.5) * 2 * nitro; by += (r() - 0.5) * 2 * nitro; }
  if (e.roceT > 0) { const k = e.roceT / 24, r = rnd(e.paso * 7 + 7); xj += (r() - 0.5) * 3 * k; by += (r() - 0.5) * 2 * k; inclina += -e.roceLado * 8 * k * Math.sin(e.roceT * 0.9); }
  if (e.choqueT > 0) { const k = e.choqueT / 40, r = rnd(e.paso * 11 + 3); xj += (r() - 0.5) * 6 * k; by += (r() - 0.5) * 4 * k; inclina += -e.choqueLado * 14 * k * Math.sin(e.choqueT * 0.7); }
  if (e.pit === 2 && e.pitT > 12 && e.pitT < e.pitTotal - 10) by -= 2; // gato: el auto se levanta durante la parada
  // líneas de velocidad: fuertes con nitro, suaves a alta velocidad
  const kl = Math.max(nitro, Math.max(0, (e.vel - A.vmax * 0.9) / (A.vmax * 0.6)) * 0.5);
  if (kl > 0.1) { const r = rnd(e.paso * 3 + 1); g.strokeStyle = `rgba(235,248,255,${0.25 + 0.35 * kl})`; g.lineWidth = 1; g.beginPath(); for (let k = 0; k < Math.floor(18 * kl); k += 1) { const a = 0.2 + r() * 2.7, r0 = 30 + r() * 80, r1 = r0 + 15 + r() * 40; g.moveTo(BW / 2 + Math.cos(a) * r0 * 1.2, HOR + 6 + Math.sin(a) * r0); g.lineTo(BW / 2 + Math.cos(a) * r1 * 1.2, HOR + 6 + Math.sin(a) * r1); } g.stroke(); }
  if (nitro > 0.05) fuego(g, xj, by, sj, e.paso, nitro);
  if (e.suelo === 2 && e.pit === 0 && e.vel > 3) polvo(g, xj, by, sj, e.paso, MAPAS[e.mapa], e.dist);
  const frena = e.choqueT > 0 || e.roceT > 12 || e.pit === 1 || e.pit === 2;
  if (e.inv === 0 || e.choqueT > 0 || (e.paso >> 2) % 2 === 0) auto(g, xj, by, sj, hex(A.color), e.paso, inclina, frena, true, vira);
  if (e.choqueT > 0 || (e.vidas < 3 && e.pit === 0)) humo(g, xj, by, sj, e.paso, e.choqueT > 0);
  if (e.pit === 2 && e.pitT > 12) { const r = rnd(e.paso * 5 + 11); for (const sx of [-1, 1]) for (let k = 0; k < 3; k += 1) R(g, xj + sx * 46 * u + (r() * 10 - 5), by - r() * 22 * u, 1, 1, '#fff0a0'); } // pistolas de neumáticos
  if (e.roceT > 0) {
    const xs = xj + e.roceLado * 0.47 * sj, ys = by - 15 * u, edad = 24 - e.roceT;
    chispas(g, xs, ys, e.roceLado, edad, 0.7, Math.floor(e.dist / 100));
    if (edad < 5) { g.fillStyle = '#ffd664'; g.beginPath(); g.ellipse(xs, ys, 9 * u, 7 * u, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fffcee'; g.beginPath(); g.ellipse(xs, ys, 5 * u, 4 * u, 0, 0, Math.PI * 2); g.fill(); }
  }
  if (e.choqueT > 0) chispas(g, xj + e.choqueLado * 0.46 * sj, by - 16 * u, -e.choqueLado, 40 - e.choqueT, 1, Math.floor(e.dist / 50) + 9);
}

// ---------- HUD en cajas, a resolución completa (como el video)
function caja(g, x, y, w, h, borde) { g.fillStyle = 'rgba(14,6,30,0.72)'; g.fillRect(x, y, w, h); g.strokeStyle = borde; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3); }
function letra(g, f, t, x, y, tam, color, al = 'left') { g.font = `${tam}px ${f}`; g.textAlign = al; g.textBaseline = 'top'; g.fillStyle = color; g.fillText(t, x, y); g.textAlign = 'left'; }
function llama(g, x, y) { poli(g, [[x + 6, y], [x + 12, y + 10], [x + 9, y + 22], [x + 3, y + 22], [x, y + 10]], '#ff6e1e'); R(g, x + 4, y + 12, 4, 10, '#ffe25a'); }

// Minimapa: la vuelta, la meta, los pits (tramo naranja por fuera con una «P»; parpadea cuando se acercan), los rivales y tú.
function minimapa(g, M, e, x0, y0, w, h, f) {
  if (!cache['mapa' + M.id]) { // vuelta del mapa: se integra el rumbo y se cierra el dibujo
    const pts = [], L = largoMapa(M), n = 120, giro = (d) => (curvaEn(M, d) * (L / n)) / 1e5;
    let a = -Math.PI / 2, x = 0, y = 0, total = 0; for (let i = 0; i < n; i += 1) total += giro((i * L) / n);
    const base = (2 * Math.PI - total) / n; // la vuelta completa gira 360°: el dibujo cierra
    for (let i = 0; i <= n; i += 1) { pts.push([x, y]); a += giro((i * L) / n) + base; x += Math.cos(a); y += Math.sin(a); }
    const [ex, ey] = pts[n]; pts.forEach((pt, i) => { pt[0] -= (ex * i) / n; pt[1] -= (ey * i) / n; });
    cache['mapa' + M.id] = pts;
  }
  const pts = cache['mapa' + M.id], L = largoMapa(M), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const mnx = Math.min(...xs), mny = Math.min(...ys), sc = Math.min((w - 16) / (Math.max(...xs) - mnx), (h - 16) / (Math.max(...ys) - mny));
  const mp = ([x, y]) => [x0 + 8 + (x - mnx) * sc, y0 + 8 + (y - mny) * sc], en = (d) => mp(pts[Math.floor((mod(d, L) / L) * (pts.length - 1))]);
  g.fillStyle = 'rgba(14,6,30,0.6)'; g.fillRect(x0, y0, w, h);
  g.lineJoin = 'round';
  for (const [c, lw] of [['#6e64af', 6], ['#3ce6ff', 2]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); pts.forEach(([x, y], i) => { const [px, py] = mp([x, y]); if (i) g.lineTo(px, py); else g.moveTo(px, py); }); g.closePath(); g.stroke(); }
  const [mx, my] = mp(pts[0]); R(g, mx - 4, my - 1, 8, 3, '#fff'); // meta
  // pits: el carril va por fuera, a la derecha del sentido de la carrera
  const n = pts.length - 1, cerca = e.pit === 0 && e.fase === 'carrera' && M.pits.some((q) => mod(q[0] - e.dist, L) < AVISO_PITS), brilla = cerca && (e.paso >> 3) % 2 === 0;
  const fuera = (i, k) => { const [ax, ay] = mp(pts[Math.max(0, i - 1)]), [bx, by] = mp(pts[Math.min(n, i + 1)]), [px, py] = mp(pts[i]), l = Math.hypot(bx - ax, by - ay) || 1; return [px - ((by - ay) / l) * k, py + ((bx - ax) / l) * k]; };
  for (const [ent, caja, sal] of M.pits) {
    const i0 = Math.floor((ent / L) * n), i1 = Math.ceil((sal / L) * n), ic = Math.round((caja / L) * n);
    for (const [c, lw] of [['#1a1028', 6], [brilla ? '#ffe23c' : '#ff961e', 3]]) {
      g.strokeStyle = c; g.lineWidth = lw; g.beginPath();
      for (let i = i0; i <= i1; i += 1) { const [px, py] = fuera(i, 5); if (i === i0) g.moveTo(px, py); else g.lineTo(px, py); }
      g.stroke();
    }
    const [bx, by] = fuera(ic, 14);
    if (cerca) { g.strokeStyle = brilla ? '#ffe23c' : 'rgba(255,150,30,0.6)'; g.lineWidth = 2; g.strokeRect(bx - 8.5, by - 8.5, 17, 17); }
    R(g, bx - 6, by - 6, 12, 12, brilla ? '#ffe23c' : '#ff961e');
    if (f) letra(g, f, 'P', bx, by - 5, 10, '#1a1028', 'center'); else R(g, bx - 2, by - 3, 4, 6, '#1a1028');
  }
  for (const q of e.rivales) { const [rx, ry] = en(q.z); R(g, rx - 1, ry - 1, 3, 3, q.estado === 2 ? '#8a8496' : rgb(colorRival(q.k))); }
  const [px, py] = en(e.dist); g.fillStyle = '#ff3c96'; g.fillRect(px - 4, py - 4, 8, 8); g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(px - 4, py - 4, 8, 8);
}

// Zonas de la palanca y del botón de nitro del motor (comun/maquina.css): el HUD las deja libres.
const PALANCA = { x: 180, y: 591, r: 43 }, BOTON = { x: 310, y: 594, r: 36 };
// Anillo de carga alrededor del botón translúcido de nitro (también se ve en la repetición).
function anilloNitro(g, e, paso, listo) {
  const { x, y, r } = BOTON, activo = e.turboT > 0, lleno = listo || (e.turbo >= 100 && !activo);
  const k = activo ? e.turboT / NITRO_PASOS : lleno ? 1 : e.turbo / 100, brilla = (lleno || activo) && (paso >> 3) % 2 === 0;
  g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,0.14)'; g.beginPath(); g.arc(x, y, r + 5, 0, Math.PI * 2); g.stroke();
  if (brilla) { g.shadowColor = '#ff961e'; g.shadowBlur = 14; }
  g.strokeStyle = activo || lleno ? '#ff961e' : '#2EE6E6'; g.beginPath(); g.arc(x, y, r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); g.stroke();
  g.shadowBlur = 0;
  const s = 0.7; poli(g, [[x, y - 30], [x + 6 * s + 2, y - 20], [x + 3, y - 12], [x - 3, y - 12], [x - 6 * s - 2, y - 20]], lleno || activo ? '#ff6e1e' : 'rgba(255,110,30,0.5)');
}

function hud(g, e, C, f) {
  const M = MAPAS[e.mapa], A = AUTOS[e.auto], L = largoMapa(M), parpadeo = (e.paso >> 3) % 2 === 0;
  // arriba a la izquierda: carrera y auto, y el minimapa; arriba a la derecha: vidas y marcha
  letra(g, f, `${M.nombre} · ${A.nombre}`, 10, 8, 11, C.suave || '#b9a6d9');
  minimapa(g, M, e, 8, 26, 96, 70, f);
  for (let v = 0; v < 3; v += 1) { g.fillStyle = v < e.vidas ? (C.a1 || '#FF3DCB') : 'rgba(255,255,255,0.15)'; g.fillRect(ANCHO - 24 - v * 20, 8, 12, 12); }
  const kmh = Math.floor(e.vel * 6.5), marcha = kmh > 3 ? Math.min(6, 1 + Math.floor(kmh / 55)) : 0;
  caja(g, 256, 26, 96, 52, C.a2 || '#2EE6E6');
  letra(g, f, 'MARCHA', 264, 31, 10, '#c8bee6');
  letra(g, f, marcha ? String(marcha) : 'N', 264, 44, 26, '#fff');
  letra(g, f, String(kmh), 344, 46, 15, e.turboT > 0 ? '#ffb43c' : (C.a2 || '#2EE6E6'), 'right');
  letra(g, f, 'KM/H', 344, 62, 9, '#c8bee6', 'right');
  // arriba al centro: estado (pits o daño), solo cuando hay algo que avisar
  // gasolina: barra bajo la marcha (verde, amarilla, roja)
  const gas = Math.max(0, e.gas), colGas = gas > GAS_BAJA ? '#5aff82' : gas > 18 ? '#ffd23c' : (parpadeo ? '#ff4646' : '#8c283c');
  caja(g, 256, 80, 96, 22, gas > GAS_BAJA ? '#6c5c9c' : colGas);
  letra(g, f, 'GAS', 264, 86, 9, '#c8bee6');
  g.fillStyle = '#2a1e48'; g.fillRect(288, 86, 56, 10); g.fillStyle = colGas; g.fillRect(288, 86, Math.round((56 * gas) / 100), 10);
  // aviso de pits: aparece unos 4 s antes de la entrada. Rojo si ya toca cargar (menos de medio tanque) o reparar;
  // naranja si se puede cargar; celeste si el tanque está casi lleno (ahí el carril de pits solo es un desvío lento).
  const bajo = gas < GAS_BAJA, danado = e.vidas < 3 && e.pit === 0, faltaPits = Math.min(...M.pits.map((q) => mod(q[0] - e.dist, L)));
  const cerca = e.pit === 0 && e.fase === 'carrera' && faltaPits < AVISO_PITS, urge = bajo || danado, sirve = urge || gas < GAS_PARA_PITS;
  const metros = `${Math.max(10, Math.round((faltaPits * 0.03) / 10) * 10)} m`;
  if (gas <= 0 && e.pit === 0) { caja(g, 116, 26, 132, 30, parpadeo ? '#ff4646' : '#8c283c'); letra(g, f, 'SIN GAS', 182, 32, 16, '#ff6464', 'center'); }
  else if (e.suelo === 2 && e.pit === 0) { caja(g, 116, 26, 132, 30, parpadeo ? '#ffb43c' : '#8c5a28'); letra(g, f, '¡FUERA!', 182, 32, 16, '#ffbe46', 'center'); }
  else if (e.pit) {
    caja(g, 116, 26, 132, 30, e.pit === 2 && parpadeo ? '#5aff82' : '#3ce6ff');
    if (e.repT > 0 && e.pit === 1) { caja(g, 116, 26, 132, 30, parpadeo ? '#5aff82' : '#3ce6ff'); letra(g, f, '¡REPARADO!', 182, 32, 14, '#5aff82', 'center'); }
    else if (e.pit === 2) { letra(g, f, 'PITS', 126, 34, 12, '#5ae6ff'); g.fillStyle = '#3a2a5e'; g.fillRect(170, 36, 68, 10); g.fillStyle = '#5aff82'; g.fillRect(170, 36, (68 * (e.pitTotal - e.pitT)) / Math.max(1, e.pitTotal), 10); }
    else letra(g, f, 'PITS', 182, 32, 16, '#5ae6ff', 'center');
  } else if (cerca) {
    const borde = urge ? (parpadeo ? '#ff4646' : '#ffb43c') : sirve ? '#ff961e' : '#3c8cb4';
    caja(g, 116, 26, 132, 30, borde);
    R(g, 125, 33, 9, 14, sirve ? '#ff961e' : '#5ab4dc'); R(g, 127, 35, 5, 4, '#1a1028'); R(g, 134, 37, 3, 8, sirve ? '#ff961e' : '#5ab4dc'); // surtidor
    letra(g, f, `PITS ▶ ${metros}`, 190, 34, 13, urge ? (parpadeo ? '#ffffff' : '#ffb0b0') : sirve ? '#ffd296' : '#9adcf0', 'center');
    if (sirve) { // cómo entrar: pegado a la derecha al pasar la entrada
      g.fillStyle = 'rgba(14,6,30,0.72)'; g.fillRect(116, 58, 132, 16);
      letra(g, f, urge ? (bajo ? '¡CARGA! TOCA LA LÍNEA NARANJA' : '¡REPARA! TOCA LA LÍNEA NARANJA') : 'PARA ENTRAR, TOCA LA LÍNEA NARANJA', 182, 61, 8, urge ? '#ffb0b0' : '#ffd296', 'center');
    }
  } else if (urge && e.fase === 'carrera') {
    caja(g, 116, 26, 132, 30, parpadeo ? '#ff4646' : '#8c283c');
    letra(g, f, bajo ? 'GAS BAJA' : 'DAÑO', 182, 32, bajo ? 14 : 16, '#ff6464', 'center');
  }
  // abajo a la izquierda: posición y vuelta (a un lado de la palanca)
  const destello = e.ultimo === 'adelanto', pos = e.posFinal || e.pos;
  caja(g, 8, 562, 116, 56, destello ? '#ffe23c' : (C.a1 || '#FF3DCB'));
  letra(g, f, 'POS', 18, 568, 10, '#c8bee6');
  letra(g, f, `${pos}°`, 18, 580, 28, destello ? '#ffe23c' : pos === 1 ? '#ffe23c' : '#fff');
  letra(g, f, `/${N_RIVALES + 1}`, 18 + (pos > 9 ? 44 : 30), 592, 13, '#c8bee6');
  letra(g, f, `VUELTA ${e.vuelta}/${M.vueltas}`, 116, 568, 9, '#c8bee6', 'right');
  letra(g, f, `${TABLA[pos - 1]} PTS`, 116, 604, 9, '#ffe296', 'right');
  // abajo a la derecha: carga del nitro alrededor del botón
  anilloNitro(g, e, e.paso, false);
  if (e.turbo >= 100 && e.turboT === 0 && parpadeo) letra(g, f, '¡NITRO!', BOTON.x, BOTON.y - BOTON.r - 26, 12, '#ffbe46', 'center');
}


// ---------- menú: elegir carrera y auto (el fondo es la carrera elegida, en marcha)
function vista(e) { // estado de muestra para el fondo del menú: recorre el mapa elegido
  return { ...e, dist: (e.paso * 55) % largoMapa(MAPAS[e.mapa]) + 200, x: 0, lat: 0, suelo: 0, carril: 1, vel: 0, rivales: [], pit: 0, vidas: 3, turboT: 0, inv: 0, roceT: 0, choqueT: 0, turbo: 0 };
}
function flecha(g, x, y, lado, color) { poli(g, [[x, y - 16], [x + lado * 16, y], [x, y + 16]], color); }
function barra(g, f, nombre, x, y, k, color) {
  letra(g, f, nombre, x, y, 11, '#c8bee6');
  g.fillStyle = '#2a1e48'; g.fillRect(x + 118, y + 1, 150, 10);
  g.fillStyle = color; g.fillRect(x + 118, y + 1, Math.round(150 * Math.max(0.08, Math.min(1, k))), 10);
}
function menu(g, e, C, f) {
  const esMapa = e.fase === 'mapa', M = MAPAS[e.mapa], A = AUTOS[e.auto], v = vista(e);
  // fondo
  if (bajo) {
    const b = bajo.getContext('2d'); escena(b, v, !esMapa);
    if (!esMapa) { // vitrina: el auto grande, con su luz en el piso
      const flota = Math.round(Math.sin(e.paso / 20) * 2);
      b.fillStyle = `rgba(${hex(A.color).join(',')},0.25)`; b.beginPath(); b.ellipse(BW / 2, 262, 66, 10, 0, 0, Math.PI * 2); b.fill();
      auto(b, BW / 2, 258 + flota, 116, hex(A.color), e.paso, Math.sin(e.paso / 30) * 3, false);
    }
    g.imageSmoothingEnabled = false; g.drawImage(bajo, 0, 0, ANCHO, ALTO);
  } else escena(g, v, !esMapa);
  // panel de arriba
  g.fillStyle = 'rgba(14,6,30,0.78)'; g.fillRect(0, 34, ANCHO, esMapa ? 214 : 196);
  g.fillStyle = C.a1 || '#FF3DCB'; g.fillRect(0, 34, ANCHO, 3);
  letra(g, f, esMapa ? '1/2 · ELIGE LA CARRERA' : '2/2 · ELIGE TU AUTO', ANCHO / 2, 48, 12, C.suave || '#b9a6d9', 'center');
  const nombre = esMapa ? M.nombre : A.nombre, color = esMapa ? '#ffe23c' : A.color, n = esMapa ? MAPAS.length : AUTOS.length, sel = esMapa ? e.mapa : e.auto;
  letra(g, f, nombre, ANCHO / 2, 70, 36, color, 'center');
  flecha(g, 34, 90, -1, '#fff'); flecha(g, ANCHO - 34, 90, 1, '#fff');
  for (let k = 0; k < n; k += 1) { g.fillStyle = k === sel ? color : 'rgba(255,255,255,0.25)'; g.fillRect(ANCHO / 2 - n * 10 + k * 20 + 4, 118, 12, 6); }
  if (esMapa) {
    const zonas = `${M.vueltas} VUELTAS · ${N_RIVALES + 1} AUTOS · ` + M.zonas.map(([, z]) => z.toUpperCase()).join(' · ');
    letra(g, f, zonas, ANCHO / 2, 134, 11, '#c8bee6', 'center');
    minimapa(g, M, v, ANCHO / 2 - 60, 154, 120, 84, f);
  } else {
    letra(g, f, A.lema, ANCHO / 2, 134, 11, '#c8bee6', 'center');
    barra(g, f, 'VELOCIDAD', 30, 160, (A.vmax - 28) / 16, '#ff6e1e');
    barra(g, f, 'ACELERACIÓN', 30, 182, (A.acel - 0.25) / 0.5, '#5aff82');
    barra(g, f, 'AGARRE', 30, 204, (A.agarre - 40) / 40, C.a2 || '#2EE6E6');
  }
  // cuánto falta para que elija solo (al pie del panel)
  const pie = esMapa ? 248 : 230;
  g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(0, pie - 4, ANCHO, 4);
  g.fillStyle = color; g.fillRect(0, pie - 4, Math.round(ANCHO * (1 - e.menuT / MENU_PASOS)), 4);
  // abajo: la palanca cambia y el botón de nitro elige
  caja(g, 8, 562, 116, 56, '#8c78be');
  letra(g, f, '◀  ▶', 66, 570, 18, '#fff', 'center'); letra(g, f, 'CAMBIA', 66, 596, 11, '#c8bee6', 'center');
  anilloNitro(g, e, e.paso, true);
  letra(g, f, 'ELIGE', BOTON.x, BOTON.y - BOTON.r - 26, 12, '#ffbe46', 'center');
}

// Cuenta regresiva en la parrilla y «¡YA!» al salir.
function cuenta(g, e, f) {
  const enCuenta = e.fase === 'cuenta', num = enCuenta ? Math.ceil(e.cuentaT / 60) : 0;
  if (!enCuenta && e.carreraT > 50) return;
  const verde = !enCuenta, x0 = ANCHO / 2 - 66;
  g.fillStyle = 'rgba(14,6,30,0.8)'; g.fillRect(x0, 70, 132, 44); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(x0 + 1, 71, 130, 42);
  for (let k = 0; k < 3; k += 1) {
    const encendida = verde || 4 - num > k;
    g.fillStyle = verde ? '#5aff82' : encendida ? '#ff3c3c' : '#3a2030';
    g.beginPath(); g.arc(x0 + 26 + k * 40, 92, 13, 0, Math.PI * 2); g.fill();
  }
  const texto = verde ? '¡YA!' : String(num), t = verde ? e.carreraT / 50 : 1 - (e.cuentaT % 60) / 60;
  g.globalAlpha = verde ? 1 - t : 1;
  letra(g, f, texto, ANCHO / 2, 210 - (verde ? 0 : 10 * (1 - t)), verde ? 64 : 80, verde ? '#5aff82' : '#ffe23c', 'center');
  g.globalAlpha = 1;
}

// «¡ÚLTIMA VUELTA!» y «VUELTA 2» durante los primeros metros de cada vuelta.
function avisoVuelta(g, e, f) {
  const M = MAPAS[e.mapa], L = largoMapa(M), dentro = e.dist - (e.vuelta - 1) * L;
  if (e.fase !== 'carrera' || e.vuelta < 2 || dentro > 2600) return;
  const ultima = e.vuelta === M.vueltas, k = 1 - dentro / 2600;
  g.globalAlpha = Math.min(1, k * 2);
  g.fillStyle = 'rgba(14,6,30,0.75)'; g.fillRect(40, 118, 280, 44);
  letra(g, f, ultima ? '¡ÚLTIMA VUELTA!' : `VUELTA ${e.vuelta}/${M.vueltas}`, ANCHO / 2, 128, 22, ultima ? '#ff6e3c' : '#ffe23c', 'center');
  g.globalAlpha = 1;
}

// Llegada: los autos siguen solos; aparece la posición y los puntos que vale. Bandera a cuadros y confeti en el podio.
function llegada(g, e, f) {
  const t = LLEGADA_PASOS - e.llegadaT, k = Math.min(1, t / 30), pos = e.posFinal, podio = pos <= 3;
  const titulo = e.motivo === 'meta' ? '¡META!' : e.motivo === 'vidas' ? 'SIN VIDAS' : e.motivo === 'gasolina' ? 'SIN GASOLINA' : '¡TIEMPO!';
  if (podio && e.motivo === 'meta') { // confeti
    const r = rnd(7), cols = ['#ffe23c', '#ff3ccb', '#3ce6ff', '#5aff82', '#ff961e'];
    for (let i = 0; i < 70; i += 1) { const x = r() * ANCHO, v = 1.5 + r() * 2.5, y = ((r() * ALTO + t * v * 2) % (ALTO + 20)) - 20; g.fillStyle = cols[i % 5]; g.fillRect(x + Math.sin(t / 9 + i) * 6, y, 4, 6); }
  }
  // bandera a cuadros arriba
  for (let fila = 0; fila < 2; fila += 1) for (let c = 0; c < 18; c += 1) { g.fillStyle = (c + fila) % 2 ? '#141024' : '#ffffff'; g.fillRect(c * 20, 150 + fila * 12 - (1 - k) * 40, 20, 12); }
  g.globalAlpha = k;
  g.fillStyle = 'rgba(14,6,30,0.86)'; g.fillRect(30, 182, 300, 186); g.strokeStyle = podio ? '#ffe23c' : '#8c78be'; g.lineWidth = 3; g.strokeRect(31.5, 183.5, 297, 183);
  letra(g, f, titulo, ANCHO / 2, 194, 26, e.motivo === 'meta' ? '#5aff82' : '#ff6464', 'center');
  letra(g, f, 'TERMINASTE', ANCHO / 2, 232, 11, '#c8bee6', 'center');
  letra(g, f, `${pos}°`, ANCHO / 2 - 10, 248, 56, podio ? '#ffe23c' : '#ffffff', 'center');
  letra(g, f, `de ${N_RIVALES + 1}`, ANCHO / 2 + 52, 280, 14, '#c8bee6', 'left');
  letra(g, f, `= ${TABLA[pos - 1]} PUNTOS`, ANCHO / 2, 316, 20, '#ffe296', 'center');
  letra(g, f, `${e.adel} rebases`, ANCHO / 2, 344, 11, '#c8bee6', 'center');
  g.globalAlpha = 1;
}

let bajo = null;
export function dibujar(g, e, C, f) {
  if (bajo === null && typeof document !== 'undefined') bajo = lienzo(BW, BH);
  if (e.fase === 'mapa' || e.fase === 'auto') { menu(g, e, C, f); return; }
  if (bajo) {
    const b = bajo.getContext('2d'); escena(b, e);
    // sacudida de pantalla al chocar o rozar, y destello blanco del choque
    let sx = 0, sy = 0;
    if (e.choqueT > 4) { const r = rnd(e.paso * 13 + 5), k = (e.choqueT - 4) / 36; sx = Math.round((r() - 0.5) * 6 * k); sy = Math.round((r() - 0.5) * 6 * k); }
    else if (e.roceT > 14) { const r = rnd(e.paso * 17 + 9); sx = Math.round((r() - 0.5) * 4); sy = Math.round((r() - 0.5) * 3); }
    g.imageSmoothingEnabled = false; g.fillStyle = '#000'; g.fillRect(0, 0, ANCHO, ALTO);
    g.drawImage(bajo, sx * 2, sy * 2, ANCHO, ALTO);
    if (e.choqueT > 28) { g.fillStyle = `rgba(255,255,255,${(0.55 * (e.choqueT - 28)) / 12})`; g.fillRect(0, 0, ANCHO, ALTO); }
    else if (e.roceT > 21) { g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(0, 0, ANCHO, ALTO); }
  } else escena(g, e); // fuera del navegador (probador): se dibuja directo
  hud(g, e, C, f);
  cuenta(g, e, f);
  avisoVuelta(g, e, f);
  if (e.fase === 'llegada') llegada(g, e, f);
}

// Sonido: la música synthwave del motor de video (musica.js) y los efectos del motor de Genesis (comun/musica.js).
export function sonar(e, audio) {
  if (!audio) return;
  const variante = VARIANTE_DE_MAPA[e.mapa] || 'vice';
  if (e.fin) apagar(audio, 2.5);
  else tocar(audio, variante, e.fase === 'mapa' || e.fase === 'auto' ? 0.6 : e.pit === 2 ? 0.55 : e.fase === 'llegada' ? 1 : 0.85);
  const M = musica(audio); if (!M || e.paso <= 0) return;
  const numero = Math.floor((e.paso - 1) / 30);
  if (e.ultimo === 'cambio') destello(audio, variante, e.fase === 'mapa' ? e.mapa : e.auto);
  else if (e.ultimo === 'adelanto') destello(audio, variante, e.adel % 3);
  else if (e.ultimo === 'elegir' || e.ultimo === 'turbo') M.efecto('moneda', numero);
  else if (e.ultimo === 'cuenta' || e.ultimo === 'aviso_pits') M.efecto('estrella', numero);
  else if (e.ultimo === 'salida' || e.ultimo === 'pits' || e.ultimo === 'ultima' || e.ultimo === 'vuelta') M.efecto('seccion', numero);
  else if (e.ultimo === 'choque' || e.ultimo === 'roce') M.efecto('fallo', numero);
  else if (e.ultimo === 'reparado' || e.ultimo === 'listo' || e.ultimo === 'meta') M.efecto('nivel', numero);
  else if (e.ultimo === 'fin_carrera' || e.ultimo === 'fin') M.efecto('fin', numero);
}
