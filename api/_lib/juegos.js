// Simulaciones que el servidor usa para validar. Importes fijos para que Vercel las empaquete.
// Cada máquina guarda sus versiones de reglas: una partida se valida y se repite con la versión en que se jugó.
import * as carrera from '../../juegos/carrera/sim.js';
import * as carrera1 from '../../juegos/carrera/v1/sim.js';
import * as carrera2 from '../../juegos/carrera/v2/sim.js';
import * as rutaNeon from '../../juegos/ruta-neon/sim.js';
import * as rutaNeon1 from '../../juegos/ruta-neon/v1/sim.js';
import * as rutaNeon2 from '../../juegos/ruta-neon/v2/sim.js';
import * as rutaNeon3 from '../../juegos/ruta-neon/v3/sim.js';
import * as salto from '../../juegos/salto/sim.js';
import * as salto1 from '../../juegos/salto/v1/sim.js';
import * as salto2 from '../../juegos/salto/v2/sim.js';
import * as salto3 from '../../juegos/salto/v3/sim.js';
import * as salto4 from '../../juegos/salto/v4/sim.js';
import * as salto5 from '../../juegos/salto/v5/sim.js';
import * as salto6 from '../../juegos/salto/v6/sim.js';
import * as torre from '../../juegos/torre/sim.js';
import * as torre1 from '../../juegos/torre/v1/sim.js';
import * as meteoros from '../../juegos/meteoros/sim.js';
import * as meteoros1 from '../../juegos/meteoros/v1/sim.js';
import * as ritmo from '../../juegos/ritmo/sim.js';
import * as ritmo1 from '../../juegos/ritmo/v1/sim.js';
import * as ritmo2 from '../../juegos/ritmo/v2/sim.js';
import * as ritmo3 from '../../juegos/ritmo/v3/sim.js';
import { juegoPorId, idActual } from '../../juegos/catalogo.js';
export { JUEGOS, RANKEABLES, juegoPorId, idActual, semanaDe, inicioDeMes, mesDeMomento, cruceDeMes, claveDeMes } from '../../juegos/catalogo.js';
export const SIMS = { carrera, 'ruta-neon': rutaNeon, salto, torre, meteoros, ritmo };
const VERSIONES = { 'ruta-neon': { 1: rutaNeon1, 2: rutaNeon2, 3: rutaNeon3, 4: rutaNeon }, carrera: { 1: carrera1, 2: carrera2, 3: carrera }, salto: { 1: salto1, 2: salto2, 3: salto3, 4: salto4, 5: salto5, 6: salto6, 7: salto }, torre: { 1: torre1, 2: torre }, meteoros: { 1: meteoros1, 2: meteoros }, ritmo: { 1: ritmo1, 2: ritmo2, 3: ritmo3, 4: ritmo } };
export const versionActual = (juego) => (juegoPorId(juego) || {}).version || 1;
export function simDe(juego, version) {
  const id = idActual(juego);
  return (VERSIONES[id] && VERSIONES[id][version || 1]) || null;
}
