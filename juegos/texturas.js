// Genesis · texturas y figuras en pixel art para las máquinas (solo navegador).
// Cada pieza se dibuja una vez en un lienzo aparte y después solo se copia: se ve mejor y el juego corre más ligero.
// Aquí no hay azar: la repetición se ve igual que la partida.
import { ANCHO, ALTO } from './pantalla.js';
const hojas = new Map();
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export function lamina(clave, w, h, pintar) {
  let l = hojas.get(clave);
  if (!l) { l = document.createElement('canvas'); l.width = w; l.height = h; pintar(l.getContext('2d'), w, h); hojas.set(clave, l); }
  return l;
}
// Figura por filas de letras («.» es transparente), con contorno oscuro y resplandor opcional. Se coloca por su centro.
export function figura(g, clave, filas, colores, x, y, { k = 2, luz = null, abajo = false } = {}) {
  const m = luz ? 14 : k; const fw = filas[0].length * k, fh = filas.length * k;
  const l = lamina(`f:${clave}`, fw + m * 2, fh + m * 2, (c) => {
    const f = abajo ? [...filas].reverse() : filas;
    const todas = (pinta) => f.forEach((q, j) => { for (let i = 0; i < q.length; i += 1) if (q[i] !== '.') pinta(m + i * k, m + j * k, q[i]); });
    if (luz) { c.shadowColor = luz; c.shadowBlur = 10; }
    c.fillStyle = '#0B0518'; c.beginPath(); todas((a, b) => c.rect(a - k, b - k, k * 3, k * 3)); c.fill();
    c.shadowBlur = 0;
    todas((a, b, ch) => { c.fillStyle = colores[ch]; c.fillRect(a, b, k, k); });
  });
  g.drawImage(l, Math.round(x - l.width / 2), Math.round(y - l.height / 2));
}
// Degradado vertical con trama de puntos.
export function trama(c, w, y0, y1, tonos, k = 2) {
  for (let y = y0; y < y1; y += k) {
    const t = ((y - y0) / (y1 - y0)) * (tonos.length - 1), n = Math.min(tonos.length - 2, Math.floor(t));
    c.fillStyle = tonos[n]; c.fillRect(0, y, w, k); c.fillStyle = tonos[n + 1];
    for (let x = 0; x < w; x += k) if (t - n > (BAYER[((y / k) % 4) * 4 + ((x / k) % 4)] + 0.5) / 16) c.fillRect(x, y, k, k);
  }
}
export function estrellas(c, n, w, h, sem = 7) {
  let a = sem; const z = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  for (let i = 0; i < n; i += 1) { const x = Math.floor(z() * w / 2) * 2, y = Math.floor(z() * h / 2) * 2, t = z(); c.fillStyle = t > 0.8 ? '#F3EAFF' : t > 0.4 ? '#9A7FD0' : '#5B3A8C'; c.fillRect(x, y, 2, 2); }
}
// Disco pixelado (lunas, planetas).
export function disco(c, cx, cy, r, color, k = 2) { c.fillStyle = color; for (let y = -r; y <= r; y += k) { const w = Math.floor(Math.sqrt(r * r - y * y) / k) * k; c.fillRect(cx - w, cy + y, w * 2, k); } }
// Copia una lámina repetida hacia abajo (dy) o hacia la izquierda (dx), sin costuras.
export function bajar(g, l, dy) { for (let y = (dy % l.height) - l.height; y < ALTO; y += l.height) g.drawImage(l, 0, Math.floor(y)); }
export function correr(g, l, dx, y) { for (let x = -(dx % l.width); x < ANCHO; x += l.width) g.drawImage(l, Math.floor(x), y); }
// Bloque con luz arriba y sombra abajo, sobre el color que ya trae el juego.
export function relieve(g, x, y, w, h, b = 3) {
  g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(x, y, w, b); g.fillStyle = 'rgba(11,5,24,.38)'; g.fillRect(x, y + h - b, w, b); g.fillRect(x + w - b, y + b, b, h - b * 2);
}
// Moneda redonda con borde, brillo y ranura.
export function moneda(g, x, y, r, color) {
  const d = r * 2 + 24;
  const l = lamina(`m:${r}:${color}`, d, d, (c) => {
    const o = d / 2; c.shadowColor = color; c.shadowBlur = 9; c.fillStyle = color; c.beginPath(); c.arc(o, o, r, 0, 7); c.fill(); c.shadowBlur = 0;
    c.strokeStyle = 'rgba(11,5,24,.45)'; c.lineWidth = 2; c.beginPath(); c.arc(o, o, r - 2.5, 0, 7); c.stroke();
    c.fillStyle = 'rgba(11,5,24,.7)'; c.fillRect(o - 1.5, o - r * 0.45, 3, r * 0.9);
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2; c.beginPath(); c.arc(o, o, r - 2.5, 3.4, 4.5); c.stroke();
  });
  g.drawImage(l, Math.round(x - d / 2), Math.round(y - d / 2));
}
// Nave de Genesis: punta arriba (o abajo si `abajo`), con la flama que parpadea según el paso.
const NAVE = ['......a......', '......a......', '.....aba.....', '.....aba.....', '....abbba....', '....abwba....', '....abwba....', '...aabbbaa...', '..aaabbbaaa..', '.aacabbbacaa.', 'aaccabbbaccaa', 'aac.addda.caa', 'a...ad.da...a'];
export function nave(g, x, y, color, paso, { abajo = false, golpe = false, luz = color } = {}) {
  const s = abajo ? -1 : 1, larga = Math.floor(paso / 4) % 2 ? 11 : 7;
  g.fillStyle = '#FF8A1F'; g.fillRect(x - 4, s > 0 ? y + 17 : y - 17 - larga, 8, larga);
  g.fillStyle = '#FFE48A'; g.fillRect(x - 2, s > 0 ? y + 17 : y - 17 - larga + 4, 4, larga - 4);
  const a = golpe ? '#FFFFFF' : color;
  figura(g, `nave:${a}:${luz}:${abajo}`, NAVE, { a, b: '#F3EAFF', c: golpe ? '#FFFFFF' : '#5B3A8C', d: '#7A55B5', w: luz === color ? '#1690A8' : luz }, x, y, { k: 3, luz, abajo });
}
