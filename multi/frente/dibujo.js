import { ANCHO, ALTO, CARRILES, Y0, Y1, META, xCarril } from './sim.js';
import { fondo, brillo, sinBrillo, texto } from '../../juegos/pantalla.js';

export function dibujar(g, e, C, f, yo = 0) {
  const gx = (x) => (yo === 1 ? ANCHO - x : x); const gy = (y) => (yo === 1 ? ALTO - y : y);
  fondo(g, C);
  for (let c = 1; c < CARRILES; c += 1) { g.fillStyle = C.carrilA; g.fillRect((ANCHO / CARRILES) * c, 0, 1, ALTO); }
  for (const r of e.rocas) if (r.hp > 0) { brillo(g, C.a3, 8); g.fillStyle = C.a3; g.fillRect(gx(r.x) - 24, gy(r.y) - 14, 48, 28); g.fillStyle = C.fondo; g.fillRect(gx(r.x) - 18, gy(r.y) - 8, 36, 16); g.fillStyle = C.a3; for (let k = 0; k < r.hp; k += 1) g.fillRect(gx(r.x) - 13 + k * 10, gy(r.y) - 3, 6, 6); sinBrillo(g); }
  const col = [C.a1, C.a2];
  for (const b of e.balas) { brillo(g, col[b.j], 8); g.fillStyle = col[b.j]; g.fillRect(gx(b.x) - 2, gy(b.y) - 7, 4, 14); sinBrillo(g); }
  for (let j = 0; j < 2; j += 1) {
    if (e.tocado[j] > 0 && e.paso % 8 < 4) continue;
    const x = gx(xCarril(e.carril[j])); const y = gy(j === 0 ? Y0 : Y1); const punta = (j === 0) === (yo === 0) ? -1 : 1;
    brillo(g, col[j], 16); g.fillStyle = col[j]; g.beginPath(); g.moveTo(x, y + punta * 26); g.lineTo(x + 20, y - punta * 14); g.lineTo(x - 20, y - punta * 14); g.closePath(); g.fill(); sinBrillo(g);
  }
  texto(g, C, f, `${e.marcador[1 - yo]}`, ANCHO - 20, 16, col[1 - yo], 24, 'right');
  texto(g, C, f, `${e.marcador[yo]}`, ANCHO - 20, ALTO - 44, col[yo], 24, 'right');
  texto(g, C, f, `A ${META}`, 14, 16, C.suave, 12, 'left');
  texto(g, C, f, e.arma[yo] === 0 ? 'FUEGO LISTO' : '…', 14, ALTO - 36, e.arma[yo] === 0 ? C.acento : C.suave, 12, 'left');
}
