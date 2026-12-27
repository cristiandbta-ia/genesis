import { ANCHO, ALTO, CARRILES, Y0, Y1, META, xCarril } from './sim.js';
import { brillo, sinBrillo, texto } from '../../juegos/pantalla.js';
import { lamina, trama, estrellas, nave } from '../../juegos/texturas.js';

const espacio = () => lamina('frente:espacio', ANCHO, ALTO, (c, w, h) => { trama(c, w, 0, h, ['#0C1C34', '#0E0720', '#07040F', '#0E0720', '#300A28']); estrellas(c, 110, w, h, 31); });
// Asteroide de 48 × 28, del mismo tamaño que su choque.
const asteroide = (C) => lamina('frente:roca', 64, 44, (c) => {
  const forma = (m) => { c.beginPath(); [[8, 2], [22, 0], [38, 1], [47, 8], [48, 19], [40, 27], [24, 28], [7, 26], [0, 17], [1, 8]].forEach(([x, y], k) => { const a = 8 + 24 + (x - 24) * m, b = 8 + 14 + (y - 14) * m; if (k) c.lineTo(a, b); else c.moveTo(a, b); }); c.closePath(); c.fill(); };
  c.shadowColor = C.a3; c.shadowBlur = 7; c.fillStyle = C.a3; forma(1); c.shadowBlur = 0; c.fillStyle = '#6A3A2A'; forma(0.9);
  c.fillStyle = '#935642'; c.fillRect(16, 12, 22, 4); c.fillRect(12, 16, 12, 4); c.fillStyle = '#4A2620'; for (const [x, y, t] of [[40, 14, 6], [16, 26, 5], [44, 26, 4]]) c.fillRect(x, y, t, t);
});

export function dibujar(g, e, C, f, yo = 0) {
  const gx = (x) => (yo === 1 ? ANCHO - x : x); const gy = (y) => (yo === 1 ? ALTO - y : y);
  g.drawImage(espacio(), 0, 0);
  for (let c = 1; c < CARRILES; c += 1) { g.fillStyle = C.carrilA; g.fillRect((ANCHO / CARRILES) * c, 0, 1, ALTO); }
  for (const r of e.rocas) if (r.hp > 0) { const x = Math.round(gx(r.x)), y = Math.round(gy(r.y)); g.drawImage(asteroide(C), x - 32, y - 22); g.fillStyle = C.tinta; for (let k = 0; k < r.hp; k += 1) g.fillRect(x - 13 + k * 10, y - 3, 6, 6); }
  const col = [C.a1, C.a2];
  for (const b of e.balas) { brillo(g, col[b.j], 8); g.fillStyle = col[b.j]; g.fillRect(gx(b.x) - 2, gy(b.y) - 7, 4, 14); sinBrillo(g); }
  for (let j = 0; j < 2; j += 1) {
    if (e.tocado[j] > 0 && e.paso % 8 < 4) continue;
    const x = gx(xCarril(e.carril[j])); const y = gy(j === 0 ? Y0 : Y1); const punta = (j === 0) === (yo === 0) ? -1 : 1;
    nave(g, x, y + punta * 5, col[j], e.paso, { abajo: punta > 0 });
  }
  texto(g, C, f, `${e.marcador[1 - yo]}`, ANCHO - 20, 16, col[1 - yo], 24, 'right');
  texto(g, C, f, `${e.marcador[yo]}`, ANCHO - 20, ALTO - 44, col[yo], 24, 'right');
  texto(g, C, f, `A ${META}`, 14, 16, C.suave, 12, 'left');
  texto(g, C, f, e.arma[yo] === 0 ? 'FUEGO LISTO' : '…', 14, ALTO - 36, e.arma[yo] === 0 ? C.acento : C.suave, 12, 'left');
}
