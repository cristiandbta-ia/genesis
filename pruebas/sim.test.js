import { simular, entradasValidas } from '../juegos/motor.js';
import * as carrera from '../juegos/carrera/sim.js';
const a = simular(carrera, 12345, [[10, -1], [40, 1], [90, 1]]);
const b = simular(carrera, 12345, [[10, -1], [40, 1], [90, 1]]);
if (a.puntos !== b.puntos || a.paso !== b.paso) throw new Error('no determinista');
if (entradasValidas([[5, 1], [5, -1]], carrera)) throw new Error('acepta pasos repetidos');
if (!entradasValidas([[1, 1], [2, -1]], carrera)) throw new Error('rechaza válidas');
console.log('ok', a.puntos, a.paso);
