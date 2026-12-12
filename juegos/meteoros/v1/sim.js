// Meteoros · disparos. La nave dispara sola; tú la mueves de carril.
import { azar } from '../../motor.js';
export const ID = 'meteoros', ACCIONES = [-1, 1];
export const ANCHO = 360, ALTO = 640, PASOS_POR_SEGUNDO = 60, PASOS_MAX = 60 * 90;
export const CARRILES = 6, NAVE_Y = 560, PISO_Y = 620;
export const xCarril = (c) => (ANCHO / CARRILES) * (c + 0.5);
const VALOR = [0, 1, 3, 5];

export function crear(semilla) {
  return { r: azar(semilla), paso: 0, carril: 2, x: xCarril(2), escudos: 3, puntos: 0, balas: [], rocas: [], bonos: [], triple: 0, fin: false, ultimo: null };
}

export function avanzar(e, a) {
  if (e.fin) return;
  e.ultimo = null;
  if (a === -1 || a === 1) e.carril = Math.max(0, Math.min(CARRILES - 1, e.carril + a));
  const dx = xCarril(e.carril) - e.x;
  e.x += Math.max(-14, Math.min(14, dx));

  if (e.paso % 10 === 0) {
    const carriles = e.triple > 0 ? [e.carril - 1, e.carril, e.carril + 1] : [e.carril];
    for (const c of carriles) if (c >= 0 && c < CARRILES) e.balas.push({ c, y: NAVE_Y - 24 });
  }
  if (e.triple > 0) e.triple -= 1;

  const cada = Math.max(16, 56 - Math.floor(e.paso / 300) * 4);
  if (e.paso % cada === 0) {
    const c = Math.floor(e.r() * CARRILES); const t = e.r();
    const hp = t < 0.55 ? 1 : t < 0.85 ? 2 : 3;
    e.rocas.push({ c, y: -30, hp, max: hp, vel: 1.5 + e.paso / 2000 + (hp === 1 ? 0.5 : 0), golpe: 0 });
    if (e.r() < 0.07) e.bonos.push({ c: Math.floor(e.r() * CARRILES), y: -20 });
  }

  for (const b of e.balas) b.y -= 10;
  for (const r of e.rocas) { r.y += r.vel; if (r.golpe > 0) r.golpe -= 1; }
  for (const b of e.balas) {
    for (const r of e.rocas) {
      if (r.hp > 0 && r.c === b.c && Math.abs(r.y - b.y) < 12 + r.max * 5) {
        b.gastada = true; r.hp -= 1; r.golpe = 6;
        if (r.hp === 0) { e.puntos += VALOR[r.max]; e.ultimo = 'boom'; }
        break;
      }
    }
  }
  for (const r of e.rocas) {
    if (r.hp <= 0) continue;
    if (r.c === e.carril && r.y >= NAVE_Y - 26 && r.y <= NAVE_Y + 18) { r.hp = 0; e.escudos -= 1; e.ultimo = 'choque'; }
    else if (r.y > PISO_Y) { r.hp = 0; e.escudos -= 1; e.ultimo = 'piso'; }
  }
  for (const b of e.bonos) {
    b.y += 2.2;
    if (b.c === e.carril && b.y >= NAVE_Y - 26 && b.y <= NAVE_Y + 18) { b.tomado = true; e.triple = 300; e.ultimo = 'bono'; }
  }
  e.balas = e.balas.filter((b) => !b.gastada && b.y > -20);
  e.rocas = e.rocas.filter((r) => r.hp > 0);
  e.bonos = e.bonos.filter((b) => !b.tomado && b.y < ALTO + 20);
  e.paso += 1;
  if (e.escudos <= 0 || e.paso >= PASOS_MAX) e.fin = true;
}
