// Plantilla de Genesis · dibujo y sonido de Esquiva. Solo navegador; no cambia la partida.
// Es un ejemplo: colores, formas, música y arte son libres. Cámbialos o bórralos.
// dibujar(g, e, C, f): g = contexto 2D del lienzo de 360×640, e = estado, C = colores del salón (úsalos solo si quieres), f = fuente del salón.
// sonar(e, audio) es opcional: el motor lo llama después de cada paso, solo si el jugador ya tocó la pantalla.
import { ANCHO, ALTO, CARRILES, JUGADOR_Y, NIVEL_CADA, xCarril } from './sim.js';
import { fondo, brillo, sinBrillo, puntos, cuadros, texto } from '../pantalla.js';
import { musica } from '../../comun/musica.js';

export function dibujar(g, e, C, f) {
  fondo(g, C);
  const w = ANCHO / CARRILES;
  for (let c = 0; c < CARRILES; c += 1) { g.fillStyle = c % 2 ? C.carrilA : C.carrilB; g.fillRect(c * w, 0, w, ALTO); }
  for (const x of e.cosas) {
    const cx = xCarril(x.c);
    if (x.estrella) { brillo(g, C.a2, 12); g.fillStyle = C.a2; g.fillRect(cx - 9, x.y - 9, 18, 18); }
    else { brillo(g, C.a3, 8); g.fillStyle = C.a3; g.fillRect(cx - 24, x.y - 14, 48, 28); }
    sinBrillo(g);
  }
  // Jugador
  brillo(g, C.acento, 16); g.fillStyle = C.acento; g.fillRect(xCarril(e.carril) - 18, JUGADOR_Y - 18, 36, 36); sinBrillo(g);
  puntos(g, C, f, e.puntos);
  cuadros(g, C.a1, e.vidas);
  texto(g, C, f, `NIVEL ${e.nivel}`, ANCHO / 2, 46, C.suave, 12);
  if (e.racha >= 3 && !e.fin) texto(g, C, f, `RACHA ${e.racha}`, ANCHO / 2, 96, C.a2, 18);
  if (e.paso % NIVEL_CADA < 90 && e.nivel > 1) texto(g, C, f, `¡NIVEL ${e.nivel}!`, ANCHO / 2, 260, C.acento, 26);
}

// Sonido de ejemplo con el motor de sonido de Genesis (comun/musica.js); puedes usar el tuyo o ninguno.
export function sonar(e, audio) {
  const M = musica(audio); if (!M || e.paso <= 0) return;
  const paso = e.paso - 1; const PULSO = 30; // 120 pulsos por minuto
  const numero = Math.floor(paso / PULSO);
  if (paso % PULSO === 0) M.pulso(numero, 120, Math.min(3, e.nivel - 1), e.racha >= 5);
  if (e.ultimo === 'estrella') M.nota('koto', e.carril * 2, numero, 'bien', (e.carril - 1) * 0.35);
  else if (e.ultimo === 'racha') M.efecto('moneda', numero);
  else if (e.ultimo === 'golpe') M.efecto('fallo', numero);
  else if (e.ultimo === 'nivel') M.efecto('seccion', numero);
  else if (e.ultimo === 'fin') M.efecto('fin', numero);
}
