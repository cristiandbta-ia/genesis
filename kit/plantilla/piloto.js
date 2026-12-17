// Piloto automático de la plantilla: juega «razonablemente» para que «simular» mida si el juego es justo.
// No es parte del juego ni lo usa el salón. Solo lee el estado y devuelve una acción de ACCIONES (o 0 para no hacer nada).
import { CARRILES, JUGADOR_Y } from './sim.js';

export function piloto(e) {
  // Lo más cercano que viene en cada carril.
  const cerca = Array.from({ length: CARRILES }, () => null);
  for (const x of e.cosas) if (x.y < JUGADOR_Y + 18 && (!cerca[x.c] || x.y > cerca[x.c].y)) cerca[x.c] = x;
  const puntaje = (c) => (cerca[c] ? (cerca[c].estrella ? 2 : -3) : 0);
  // Si el carril de al lado es mejor que el propio, me muevo un carril.
  let mejor = e.carril;
  for (const c of [e.carril - 1, e.carril + 1]) if (c >= 0 && c < CARRILES && puntaje(c) > puntaje(mejor)) mejor = c;
  return mejor < e.carril ? -1 : mejor > e.carril ? 1 : 0;
}
