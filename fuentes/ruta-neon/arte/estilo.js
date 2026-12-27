// Persever Z · colores de los adornos que no van pintados en el auto: luz de piso, flama del nitro y humo. El número es el de garaje.js; t: pasos (algunos cambian mientras corres).
import { rgb } from './marco.js';
import { matiz } from './adornos.js';

const c = (r, g, b) => rgb(r, g, b), arco = (t, s = 1, v = 0.009) => { const m = matiz((((t * v) % 1) + 1) % 1, s, 1); return rgb(m[0] | 0, m[1] | 0, m[2] | 0); };
const PISO = [null, c(40, 230, 255), c(255, 50, 190), c(140, 255, 60), c(255, 160, 40), c(150, 80, 255), c(255, 40, 50), c(190, 220, 255), c(255, 206, 70)];
export function luzPiso(n, t = 0) { if (n === 9) { const u = 0.45 + 0.55 * Math.abs(Math.sin(t * 0.07)) ** 3; return rgb(255 * u | 0, 40 * u | 0, 130 * u | 0); } return n === 10 ? arco(t) : PISO[n] || null; }
// flama: [centro, medio, cola, halo]
const FLAMAS = [[c(120, 250, 255), c(60, 120, 255), c(236, 60, 220), c(90, 130, 255)], [c(255, 240, 130), c(255, 140, 30), c(220, 40, 30), c(255, 130, 40)], [c(220, 255, 140), c(70, 230, 80), c(10, 130, 110), c(80, 230, 90)], [c(255, 220, 240), c(255, 80, 180), c(150, 30, 190), c(255, 80, 180)], [c(226, 200, 255), c(140, 70, 255), c(60, 20, 170), c(130, 70, 255)], [c(255, 252, 210), c(255, 206, 60), c(230, 120, 20), c(255, 200, 70)]];
export function colorFlama(n, t = 0) { return n === 6 ? [arco(t * 3, 0.3), arco(t * 3 + 14), arco(t * 3 + 34), arco(t * 3)] : FLAMAS[n] || FLAMAS[0]; }
const HUMOS = [c(226, 214, 240), c(255, 150, 206), c(130, 236, 250), c(255, 226, 120), c(186, 140, 255), c(150, 240, 150)];
export function colorHumo(n, t = 0) { if (n === 6) { const u = Math.random(); return rgb(255, 110 + 90 * u | 0, 170 - 90 * u | 0); } return n === 7 ? arco(t + Math.random() * 30, 0.55) : HUMOS[n] || HUMOS[0]; }
export const PUNTO_C = [c(120, 236, 255), c(90, 240, 255), c(255, 110, 214), c(255, 214, 84)]; // color de 1, 2 y 3 puntos de rebufo
