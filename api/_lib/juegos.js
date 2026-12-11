// Simulaciones que el servidor usa para validar. Importes fijos para que Vercel las empaquete.
import * as fichas from '../../juegos/fichas/sim.js';
import * as salto from '../../juegos/salto/sim.js';
import * as torre from '../../juegos/torre/sim.js';
import * as meteoros from '../../juegos/meteoros/sim.js';
import * as ritmo from '../../juegos/ritmo/sim.js';
export { JUEGOS, juegoPorId, juegoDelDia, semanaDe } from '../../juegos/catalogo.js';
export const SIMS = { fichas, salto, torre, meteoros, ritmo };
