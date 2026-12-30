// Vistas por repetición. Solo llevan cuenta las partidas con moneda dorada (tabla «retos») que valen para la Gran Tabla.
import { sb } from './supabase.js';
import { sumarMonedas } from './monedas.js';
import { VISTAS, vistaConPlata } from '../../comun/progreso.js';

const PAGINA = 1000; // lo más que entrega la base en una consulta
const TOPE = 50; // 50 000 filas por lectura: de sobra por ahora
// Lee una lista completa de vistas, por páginas.
export async function leerVistas(campos, filtro) {
  const todas = [];
  for (let i = 0; i < TOPE; i += 1) {
    const f = await sb(`vistas?select=${campos}&de=eq.retos&${filtro}&order=id.asc&limit=${PAGINA}&offset=${i * PAGINA}`);
    todas.push(...f); if (f.length < PAGINA) break;
  }
  return todas;
}
// Agrega «vistas» a cada fila de una lista de partidas doradas. Si no se puede leer, la lista sale igual, sin el número.
export async function conVistas(filas, esDorada = () => true) {
  const ids = [...new Set(filas.filter((f) => f.id && esDorada(f)).map((f) => f.id))]; if (!ids.length) return filas;
  try {
    const n = {}; for (const v of await leerVistas('partida_id', `partida_id=in.(${ids.join(',')})`)) n[v.partida_id] = (n[v.partida_id] || 0) + 1;
    return filas.map((f) => (f.id && esDorada(f) ? { ...f, vistas: n[f.id] || 0 } : f));
  } catch { return filas; }
}
// Cobra las vistas pendientes de semanas pasadas y entrega su plata. Cada vista se marca antes de pagarla y solo cuenta la que
// marcó esta llamada: con dos teléfonos a la vez, nadie la cobra dos veces. Si la plata no se pudo guardar, la vista vuelve a quedar pendiente.
export async function cobrarVistas(u, semana) {
  let vistas = 0; let plata = 0;
  try {
    for (let i = 0; i < TOPE; i += 1) {
      const pendientes = await sb(`vistas?select=id&duenio=eq.${u.id}&pagada=eq.false&semana=lt.${semana}&order=id.asc&limit=300`);
      if (!pendientes.length) break;
      const mias = await sb(`vistas?id=in.(${pendientes.map((v) => v.id).join(',')})&pagada=eq.false&select=id,creado`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ pagada: true }) });
      if (!mias.length) break;
      const monedas = mias.filter(vistaConPlata).length * VISTAS.monedas;
      if (monedas && !(await sumarMonedas(u, { monedas }).catch(() => false))) {
        await sb(`vistas?id=in.(${mias.map((v) => v.id).join(',')})`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ pagada: false }) });
        break;
      }
      vistas += mias.length; plata += monedas;
    }
  } catch { /* sin vistas: se cobran en la siguiente visita */ }
  return { vistas, plata };
}
