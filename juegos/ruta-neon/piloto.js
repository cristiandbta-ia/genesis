// Piloto automático de Ruta Neón: maneja «razonablemente» para que «simular» mida si el juego es justo.
// No es parte del juego ni lo usa el salón (la portada lo usa para mover su auto de muestra). Lee el estado y devuelve una acción (0 = nada).
// crearPiloto({ destreza, modo }) hace pilotos de distinto nivel: 1 = muy bueno, 0.5 = jugador normal, 0 = principiante.
import { VOLANTE, NIVELES, SEGUIR, TOCA, TANQUE_VUELTAS, xCarril } from './sim.js';
import { MAPAS, AUTOS, curvaEn, largoMapa } from './datos.js';

const LUGARES = [-720, -560, -280, 0, 280, 560, 720];
// Cuántos pasos faltan para tocar a alguien si apunta a xT a la velocidad vel (tope 220).
function libreHasta(e, xT, vel, lado, vista) {
  let t = 220;
  for (const q of e.rivales) {
    if (q.pit !== 0) continue;
    const dz = q.z - e.dist; if (dz < -160 || dz > vista) continue;
    const rel = vel - q.vel, qx = q.estado === 2 ? q.x : (q.x + xCarril(q.c)) / 2;
    if (dz > 70 && rel < 0.4) continue;
    const tc = dz > 70 ? (dz - 60) / rel : 0, falta = xT - e.x, x = e.x + Math.max(-lado * tc, Math.min(lado * tc, falta));
    if (Math.abs(x - qx) < 455) { if (tc < t) t = tc; }
    else if (tc < 12 && (qx - e.x) * (qx - xT) < 0) { if (tc < t) t = tc; } // tendría que atravesarlo para llegar
  }
  return t;
}

export function crearPiloto({ destreza = 0.75, modo = 0, pista = 0, auto = null } = {}) {
  let ult = VOLANTE, meta = 560, espera = 0, ruido = 7;
  const azar = () => { ruido = (ruido * 16807) % 2147483647; return ruido / 2147483647; }; // solo para los errores del piloto
  const reaccion = Math.round(4 + (1 - destreza) * 22), vista = 1500 + 2500 * destreza, error = 300 * (1 - destreza);
  return (e) => {
    const f = e.fase;
    if (f !== 'carrera' && f !== 'cuenta') {
      if (e.faseT % 20 !== 19) return 0;
      if (f === 'menu') return TOCA + modo;
      if (f === 'pista') return TOCA + pista;
      if (f === 'auto') return auto !== null && e.auto !== auto ? TOCA + auto : TOCA + 9;
      if (f === 'fiesta' || f === 'cierre' || f === 'llegada') return 0;
      return SEGUIR;
    }
    if (f === 'cuenta') { ult = VOLANTE; meta = 560; return destreza > 0.6 && e.cuentaT === 8 ? 2 : 0; }
    const M = MAPAS[e.mapa], L = largoMapa(M), A = AUTOS[e.auto], lado = A.giro * (0.5 + 0.2 * destreza);
    espera -= 1;
    if (espera <= 0) { // cada cierto tiempo decide a dónde apuntar: el lugar con más camino libre, sin volantear de más
      espera = reaccion;
      const vel = Math.max(e.vel, A.vmax * 0.8);
      let mejor = meta, puntos = -1e9;
      for (const xT of LUGARES) {
        const p = libreHasta(e, xT, vel, lado, vista) - Math.abs(xT - e.x) / 45 - Math.abs(xT) / 90 + (Math.abs(xT - meta) < 60 ? 14 : 0) + (azar() - 0.5) * 60 * (1 - destreza);
        if (p > puntos) { puntos = p; mejor = xT; }
      }
      meta = mejor + (azar() - 0.5) * error;
      const d = ((e.dist % L) + L) % L, p = M.pits[0], rango = (e.gas * TANQUE_VUELTAS * L) / 100, resta = M.vueltas * L - e.dist;
      if (((rango < resta * 1.06 && (rango < L * 1.9 || e.gas < 62)) || e.vidas < 2) && d > p[0] - 2600 && d < p[1] - 900) meta = 900;
      else if (e.turbo >= 100 && e.pit === 0 && Math.abs(e.x - mejor) < 200 && libreHasta(e, mejor, A.vmax * 1.45, lado, vista * 1.5) > 70 + 60 * destreza && azar() < 0.3 + destreza * 0.6) return 2;
    }
    const compensa = ((curvaEn(M, e.dist + e.vel * 3) * e.vel) / 140 / A.giro) * NIVELES * (0.75 + 0.25 * destreza);
    const vol = Math.round(Math.max(-NIVELES, Math.min(NIVELES, (meta - e.x) / (62 - 24 * destreza) - e.lat / 3 + compensa)));
    if (VOLANTE + vol !== ult && e.paso % (destreza > 0.6 ? 2 : 4) === 0) { ult = VOLANTE + vol; return ult; }
    return 0;
  };
}

// El piloto que usa el kit: un jugador bueno que corre el campeonato. Se rehace al empezar cada partida.
let actual = null;
export function piloto(e) {
  if (e.paso === 0 || !actual) actual = crearPiloto({ destreza: 0.75 });
  return actual(e);
}
