// La repetición debe mostrar exactamente los mismos objetos que la partida original.
import { crear, avanzar, simular, PASOS_POR_SEGUNDO } from '../juegos/fichas/sim.js';
for (let k = 0; k < 100; k++) {
  const semilla = 1 + k * 7919;
  const e = crear(semilla); const ent = []; const fotos = []; let r = 12345 + k;
  const azar = () => { r = (r * 1103515245 + 12345) % 2147483648; return r / 2147483648; };
  while (!e.fin) { let d = 0; if (azar() < 0.05) { d = azar() < 0.5 ? -1 : 1; ent.push([e.paso, d]); } avanzar(e, d); fotos.push(JSON.stringify([e.carril, e.objs])); }
  for (const inicio of [0, Math.max(0, e.paso - 30 * PASOS_POR_SEGUNDO)]) {
    const x = simular(semilla, ent, inicio); let i = ent.findIndex((y) => y[0] >= inicio); if (i < 0) i = ent.length;
    while (!x.fin) {
      let d = 0; if (i < ent.length && ent[i][0] === x.paso) { d = ent[i][1]; i++; }
      avanzar(x, d);
      if (fotos[x.paso - 1] !== JSON.stringify([x.carril, x.objs])) throw new Error(`repetición distinta, semilla ${semilla}, paso ${x.paso}`);
    }
  }
}
console.log('repeticion ok');
