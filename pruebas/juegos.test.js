// Cada máquina: determinista, repetición idéntica cuadro a cuadro (desde el inicio y desde los últimos 30 s),
// enlace y guardado no cambian la partida, y las entradas tramposas se rechazan.
import { JUEGOS } from '../juegos/catalogo.js';
import { simular, entradasValidas, foto } from '../juegos/motor.js';

let r = 99;
const azar = () => { r = (r * 1103515245 + 12345) % 2147483648; return r / 2147483648; };
const codificar = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
const decodificar = (t) => JSON.parse(Buffer.from(t, 'base64url').toString());

for (const j of JUEGOS) {
  const sim = await import(`../juegos/${j.id}/sim.js`);
  if (sim.ID !== j.id) throw new Error(`${j.id}: ID distinto`);
  for (const c of j.controles) if (!sim.ACCIONES.includes(c.accion)) throw new Error(`${j.id}: control sin acción`);
  let duracion = 0; let conPuntos = 0;
  for (let k = 0; k < 40; k += 1) {
    const semilla = 1 + k * 7919;
    const e = sim.crear(semilla); const ent = []; const fotos = [];
    while (!e.fin) {
      let a = 0;
      if (azar() < 0.06) a = sim.ACCIONES[Math.floor(azar() * sim.ACCIONES.length)];
      if (a) ent.push([e.paso, a]);
      sim.avanzar(e, a); fotos.push(foto(e));
    }
    duracion = Math.max(duracion, e.paso); if (e.puntos > 0) conPuntos += 1;
    if (!entradasValidas(ent, sim)) throw new Error(`${j.id}: rechaza sus propias entradas`);
    // Enlace de repetición y guardado en el teléfono: ida y vuelta sin cambios.
    const viaje = decodificar(codificar({ s: semilla, e: ent }));
    const guardada = JSON.parse(JSON.stringify(viaje));
    for (const inicio of [0, Math.max(0, e.paso - 30 * sim.PASOS_POR_SEGUNDO)]) {
      const x = simular(sim, guardada.s, guardada.e, inicio);
      let i = guardada.e.findIndex((y) => y[0] >= inicio); if (i < 0) i = guardada.e.length;
      while (!x.fin) {
        let a = 0; if (i < guardada.e.length && guardada.e[i][0] === x.paso) { a = guardada.e[i][1]; i += 1; }
        sim.avanzar(x, a);
        if (fotos[x.paso - 1] !== foto(x)) throw new Error(`${j.id}: repetición distinta, semilla ${semilla}, paso ${x.paso}`);
      }
      if (x.puntos !== e.puntos) throw new Error(`${j.id}: puntos distintos`);
    }
  }
  if (duracion > sim.PASOS_MAX) throw new Error(`${j.id}: partida más larga que el máximo`);
  if (sim.PASOS_MAX > 90 * 60) throw new Error(`${j.id}: no es corta`);
  if (conPuntos < 10) throw new Error(`${j.id}: casi nunca da puntos`);
  // Trampas
  if (entradasValidas([[5, sim.ACCIONES[0]], [5, sim.ACCIONES[0]]], sim)) throw new Error(`${j.id}: acepta pasos repetidos`);
  if (entradasValidas([[5, 7]], sim)) throw new Error(`${j.id}: acepta acción inventada`);
  if (entradasValidas([[sim.PASOS_MAX, sim.ACCIONES[0]]], sim)) throw new Error(`${j.id}: acepta pasos fuera de la partida`);
  if (entradasValidas('x', sim)) throw new Error(`${j.id}: acepta basura`);
  console.log(`${j.id} ok · ${Math.round(sim.PASOS_MAX / 60)} s máximo`);
}
