// Persever Z · letras para letreros y anuncios: escribe sobre un pincel de números de color con los mismos trazos de letras.js.
import { trazosDe } from './letras.js';
export const VOLTEO = { si: false }; // las cosas que se espejan (del otro lado de la ruta) escriben sus letras al revés: al voltearlas se leen bien
export function letrasEn(L, t, x, y, alto, c, { al = 'i', g = 0.18, i = 0 } = {}) {
  const pl = Math.max(1, Math.round(alto * g)), u = (alto - pl) / 12, tr = trazosDe(t, 2.4 + (pl / u) * 1), an = tr.ancho * u + pl; let X = al === 'c' ? x - an / 2 : al === 'd' ? x - an : x;
  for (const l of tr) for (let k = 0; k < l.length; k += 1) { const [ax, ay] = l[Math.max(0, k - 1)], [bx, by] = l[k], n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * u)); for (let q = 0; q <= n; q += 1) { const px = ax + ((bx - ax) * q) / n, py = ay + ((by - ay) * q) / n; const lx = px * u + i * (12 - py) * u; L.r(VOLTEO.si ? X + an - pl - lx : X + lx, y + py * u, pl, pl, c); } }
}
