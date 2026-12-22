// Revisa las canciones que escribe Ritmo: cuenta los momentos que piden más de dos dedos
// y los momentos con una nota larga activa en que llegan dos notas más a la vez.
// Uso: node herramientas/revisar-ritmo.mjs [canciones] [secciones]
import * as sim from '../juegos/ritmo/sim.js';
const CANCIONES = Number(process.argv[2] || 300), SECCIONES = Number(process.argv[3] || 18);
const JUNTAS = 4; // notas a menos de 4 pasos (67 ms) cuentan como tocadas a la vez

export function notasDe(semilla, secciones = SECCIONES) {
  const e = sim.crear(semilla); const vistas = new Set();
  while (e.seccion < secciones && e.paso < sim.PASOS_MAX) {
    for (const n of e.notas) vistas.add(n);
    e.energia = 100; sim.avanzar(e, 0);
  }
  for (const n of e.notas) vistas.add(n);
  return [...vistas].filter((n) => n.tipo !== 'moneda').sort((a, b) => a.p - b.p);
}

export function revisar(notas) {
  let tresDedos = 0, dosConLarga = 0;
  for (const n of notas) {
    const t = n.p;
    const sostenidas = notas.filter((x) => x.tipo === 'larga' && x !== n && x.p < t - JUNTAS && x.p + x.dur > t);
    const juntas = notas.filter((x) => Math.abs(x.p - t) < JUNTAS);
    const carriles = new Set([...juntas.map((x) => x.c), ...sostenidas.map((x) => x.c)]);
    if (carriles.size > 2) tresDedos += 1;
    if (sostenidas.length && new Set(juntas.map((x) => x.c)).size > 1) dosConLarga += 1;
  }
  return { tresDedos, dosConLarga };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let total = { notas: 0, tresDedos: 0, dosConLarga: 0, conProblema: 0 };
  for (let s = 1; s <= CANCIONES; s += 1) {
    const notas = notasDe(s * 7919); const r = revisar(notas);
    total.notas += notas.length; total.tresDedos += r.tresDedos; total.dosConLarga += r.dosConLarga;
    if (r.tresDedos || r.dosConLarga) total.conProblema += 1;
  }
  console.log(`ritmo v${sim.VERSION}: ${CANCIONES} canciones de ${SECCIONES} secciones, ${total.notas} notas`);
  console.log(`momentos que piden 3 dedos: ${total.tresDedos} · notas dobles con una larga activa: ${total.dosConLarga} · canciones con algún problema: ${total.conProblema}`);
}
