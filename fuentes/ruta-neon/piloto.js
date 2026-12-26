// Piloto automático de Persever Z: maneja «razonablemente» para que «simular» mida si el juego es justo.
// No es parte del juego ni lo usa el salón. Lee el estado y devuelve una acción (0 = nada).
// crearPiloto({ destreza, modo, copa, pista, auto }) hace pilotos de distinto nivel: 1 = muy bueno, 0.5 = jugador normal, 0 = principiante.
// Usa todo lo que tiene un jugador: esquiva, nitro, freno para seguir a otro auto, puntos de rebufo, pits y salida de pits calculada.
import { VOLANTE, NIVELES, NITRO, FRENO, SUELTA, SEGUIR, PIT_BOCA, CUADROS, cuadros, vueltasQueFaltan, xCarril, preparacion } from './sim.js';
import { MAPAS, autosDe, curvaEn, largoMapa } from './datos.js';

const LUGARES = [-720, -560, -280, 0, 280, 560, 720];
// Cuántos pasos faltan para tocar a alguien si apunta a xT a la velocidad vel (tope 220).
function libreHasta(e, xT, vel, lado, vista) {
  let t = 220;
  for (const q of e.rivales) {
    if (q.pit !== 0) continue;
    const dz = q.z - e.dist; if (dz < -160 || dz > vista) continue;
    const rel = vel - q.vel, qx = q.estado ? q.x : (q.x + xCarril(q.c)) / 2;
    if (dz > 70 && rel < 0.4) continue;
    const tc = dz > 70 ? (dz - 60) / rel : 0, falta = xT - e.x, x = e.x + Math.max(-lado * tc, Math.min(lado * tc, falta));
    if (Math.abs(x - qx) < 455) { if (tc < t) t = tc; }
    else if (tc < 12 && (qx - e.x) * (qx - xT) < 0) { if (tc < t) t = tc; } // tendría que atravesarlo para llegar
  }
  return t;
}

export function crearPiloto({ destreza = 0.75, modo = 0, copa = 0, pista = 0, auto = 0, look = [], sigue = true } = {}) {
  let ult = VOLANTE, meta = 560, espera = 0, ruido = 7, fase = '', pisa = 0, caza = -1, cazaT = 0, descansa = 0, atorado = 0; const prep = preparacion({ modo, copa, auto, mapa: pista, look });
  const azar = () => { ruido = (ruido * 16807) % 2147483647; return ruido / 2147483647; }; // solo para los errores del piloto
  const reaccion = Math.round(4 + (1 - destreza) * 22), vista = 1500 + 2500 * destreza, error = 300 * (1 - destreza);
  return (e) => {
    const f = e.fase; if (f !== fase) { fase = f; if (f === 'cuenta') { ult = VOLANTE; meta = 560; pisa = 0; caza = -1; descansa = 0; atorado = 0; } }
    if (f === 'listo') return prep[e.cifras.length] || 0;
    if (f !== 'carrera' && f !== 'cuenta') return e.faseT % 20 !== 19 || f === 'llegada' ? 0 : SEGUIR;
    if (f === 'cuenta') return destreza > 0.6 && e.cuentaT === 8 ? NITRO : 0;
    const M = MAPAS[e.mapa], L = largoMapa(M), A = autosDe(e)[e.auto], lado = A.giro * (0.5 + 0.2 * destreza), d = ((e.dist % L) + L) % L, p = M.pits[0], hay = cuadros(e), falta = vueltasQueFaltan(e);
    // pits: sale cuando calcula que le alcanza (el bueno deja menos margen)
    if (e.pit) { pisa = 0; caza = -1; return e.pit === 2 && hay >= Math.min(CUADROS, falta * (1.02 + 0.25 * (1 - destreza)) + 0.12) && e.pitT % 4 === 0 ? NITRO : 0; }
    espera -= 1;
    const quierePits = ((hay < falta && hay < 1.9) || e.vidas < 2) && d > p[0] - 2600 && d < p[0] + PIT_BOCA[1];
    // rebufo: sigue de cerca a un auto casi tan rápido como tú, junta puntos con el freno y sale por el lado libre
    if (descansa > 0) descansa -= 1;
    atorado = e.vel < A.vmax * 0.92 && e.rivales.some((q) => q.z - e.dist > 0 && q.z - e.dist < 150 && !q.pit && Math.abs(q.x - e.x) < 330) ? atorado + 1 : 0; // pegado a la defensa de otro y sin poder abrirse: hay que frenar y tomar aire
    if (caza >= 0) {
      const q = e.rivales.find((o) => o.k === caza); cazaT += 1;
      if (!q || q.pit || q.estado || q.z - e.dist > 1500 || q.z - e.dist < -60 || quierePits || cazaT > 300 || e.vidas < 1) { caza = -1; descansa = 60; if (pisa) { pisa = 0; return SUELTA; } }
      else {
        const lleno = e.pts >= A.rebufo; meta = q.x;
        if (lleno) { let mejor = null, m = 26 + 20 * destreza; for (const xT of [q.x - 500, q.x + 500]) { if (Math.abs(xT) > 860) continue; const l = libreHasta(e, xT, A.vmax * 1.15, lado, vista); if (l > m) { m = l; mejor = xT; } } if (mejor !== null) { meta = mejor; if (pisa) { pisa = 0; return SUELTA; } if (Math.abs(q.x - e.x) > 330) { caza = -1; descansa = 20; espera = 12; } } }
        if (!pisa && (!lleno || Math.abs(meta - q.x) < 100) && q.z - e.dist < 1000) { pisa = 1; return FRENO; }
      }
    } else if (sigue && destreza >= 0.35 && descansa === 0 && !quierePits && e.turboT === 0 && e.resT === 0 && (e.carreraT > 260 || atorado > 30) && e.paso % reaccion === 0) {
      let b = null, dz = 1300; for (const q of e.rivales) { const z = q.z - e.dist; if (z > 60 && z < dz && !q.pit && !q.estado) { dz = z; b = q; } }
      if (b && (b.vel > A.vmax * (1.02 - 0.05 * destreza) || (dz < 500 && b.vel > A.vmax * 0.86 && libreHasta(e, b.x - 560, A.vmax, lado, vista) < 50 && libreHasta(e, b.x + 560, A.vmax, lado, vista) < 50) || (atorado > reaccion * 2 && dz < 200)) && azar() < destreza) { caza = b.k; cazaT = 0; }
    }
    if (caza < 0 && pisa && !(e.freno && libreHasta(e, e.x, e.vel, lado, 900) < 30)) { pisa = 0; return SUELTA; }
    if (espera <= 0 && caza < 0) { // cada cierto tiempo decide a dónde apuntar: el lugar con más camino libre, sin volantear de más
      espera = reaccion;
      const vel = Math.max(e.vel, A.vmax * 0.8);
      let mejor = meta, puntos = -1e9;
      for (const xT of LUGARES) {
        const l = libreHasta(e, xT, vel, lado, vista) - Math.abs(xT - e.x) / 45 - Math.abs(xT) / 90 + (Math.abs(xT - meta) < 60 ? 14 : 0) + (azar() - 0.5) * 60 * (1 - destreza);
        if (l > puntos) { puntos = l; mejor = xT; }
      }
      meta = mejor + (azar() - 0.5) * error;
      if (quierePits) meta = d > p[0] + PIT_BOCA[0] - 250 ? 1330 : 920;
      else if (e.turbo >= 100 && Math.abs(e.x - mejor) < 200 && libreHasta(e, mejor, A.vmax * 1.45, lado, vista * 1.5) > 70 + 60 * destreza && azar() < 0.3 + destreza * 0.6) return NITRO;
      else if (destreza > 0.3 && !pisa && libreHasta(e, e.x, e.vel, lado, 900) < 22 && azar() < destreza) { pisa = 1; return FRENO; } // va a chocar: freno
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
