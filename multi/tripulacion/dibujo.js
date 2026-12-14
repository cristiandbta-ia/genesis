import { ANCHO, ALTO, CARRILES, NAVE_Y, PISO_Y, xCarril, puestosDe } from './sim.js';
import { fondo, brillo, sinBrillo, puntos, cuadros, texto } from '../../juegos/pantalla.js';
const NOMBRE = { piloto: 'PILOTO', artillero: 'ARTILLERO', escudo: 'ESCUDO', mecanico: 'MECÁNICO' };

export function dibujar(g, e, C, f, yo = 0, nombres = []) {
  fondo(g, C);
  g.fillStyle = C.linea; for (let k = 0; k < 40; k += 1) g.fillRect((k * 97) % ANCHO, (k * 53 + e.paso * (1 + (k % 3))) % ALTO, 2, 2);
  for (let c = 1; c < CARRILES; c += 1) { g.fillStyle = C.carrilA; g.fillRect((ANCHO / CARRILES) * c, 0, 1, ALTO); }
  brillo(g, C.a3, 10); g.fillStyle = C.a3; g.fillRect(0, PISO_Y + 8, ANCHO, 3); sinBrillo(g);
  for (const r of e.rocas) {
    const x = xCarril(r.c), t = 10 + r.max * 5;
    brillo(g, C.a3, 10); g.fillStyle = r.golpe ? C.tinta : C.a3; g.fillRect(x - t, r.y - t, t * 2, t * 2); g.fillStyle = C.fondo; g.fillRect(x - t + 5, r.y - t + 5, t * 2 - 10, t * 2 - 10); sinBrillo(g);
  }
  brillo(g, C.acento, 8); g.fillStyle = C.acento; for (const b of e.balas) g.fillRect(xCarril(b.c) - 2, b.y - 8, 4, 14); sinBrillo(g);
  const x = e.x, y = NAVE_Y;
  if (e.escudo > 0) { brillo(g, C.a2, 18); g.strokeStyle = C.a2; g.lineWidth = 3; g.beginPath(); g.arc(x, y - 4, 34, 0, 7); g.stroke(); sinBrillo(g); }
  brillo(g, C.a1, 16); g.fillStyle = e.ultimo === 'golpe' ? C.tinta : C.a1; g.beginPath(); g.moveTo(x, y - 28); g.lineTo(x + 24, y + 14); g.lineTo(x - 24, y + 14); g.closePath(); g.fill(); sinBrillo(g);
  puntos(g, C, f, e.puntos); cuadros(g, C.a2, e.casco);
  texto(g, C, f, `NIVEL ${e.nivel}`, ANCHO / 2, 16, C.a2, 15);
  // Estado de los puestos: listo o cargando.
  const listos = [['FUEGO', e.fuego ? 'DISPARANDO' : 'MANTÉN', e.fuego], ['ESCUDO', e.cargaEscudo === 0 ? 'LISTO' : '...', e.cargaEscudo === 0], ['REPARAR', e.cargaReparar === 0 && e.casco < 5 ? 'LISTO' : '...', e.cargaReparar === 0 && e.casco < 5]];
  listos.forEach(([t, estado, ok], k) => texto(g, C, f, `${t} ${estado}`, 14, 46 + k * 18, ok ? C.acento : C.suave, 11, 'left'));
  const mios = puestosDe(yo, e.n).map((p) => NOMBRE[p]);
  texto(g, C, f, `TÚ: ${mios.slice(0, 2).join(' + ')}`, ANCHO / 2, mios.length > 2 ? 584 : 600, C.tinta, 12);
  if (mios.length > 2) texto(g, C, f, mios.slice(2).join(' + '), ANCHO / 2, 602, C.tinta, 12);
}
