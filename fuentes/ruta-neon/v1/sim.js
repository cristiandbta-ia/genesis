// Persever Z · reglas de la versión 1, las del estreno (23-dic-2026): tanque de 4.2 vueltas y el auto se detenía al quedarse seco.
// Sirven para repetir y validar las partidas que se jugaron con ellas. Lo que cambió después está en ../sim.js, marcado con e.v === 1.
import { crear as nueva } from '../sim.js';
export * from '../sim.js';
export const crear = (semilla) => Object.assign(nueva(semilla), { v: 1 });
