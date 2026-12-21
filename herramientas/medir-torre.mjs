// Mide el retraso de Torre: toca justo cuando el bloque que se ve está alineado con el piso de abajo
// y cuenta cuántos de esos toques quedan exactos. Sin retraso, todos deberían ser exactos.
// Uso: node herramientas/medir-torre.mjs
import * as sim from '../juegos/torre/sim.js';
const PISOS = Number(process.argv[2] || 60);
let exactos = 0, toques = 0;
for (let semilla = 1; semilla <= 20; semilla += 1) {
  const e = sim.crear(semilla * 104729);
  while (!e.fin && e.pisos.length <= PISOS) {
    const top = e.pisos[e.pisos.length - 1];
    // El jugador ve el bloque después de cada paso; toca cuando lo ve alineado (a menos de medio paso).
    if (Math.abs(e.mov.x - top.x) <= e.vel / 2) {
      sim.avanzar(e, 1); toques += 1;
      if (e.ultimo === 'exacto') exactos += 1;
    } else sim.avanzar(e, 0);
  }
}
console.log(`torre v${sim.VERSION || 1}: ${toques} toques alineados en pantalla, ${exactos} exactos (${Math.round((100 * exactos) / toques)} %)`);
