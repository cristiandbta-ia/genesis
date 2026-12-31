// Calificaciones de los libros: de 1 a 5 estrellas, una por cuenta y libro, que se puede cambiar.
// Viven en el progreso de cada cuenta (cont.estrellas = { idDelLibro: 1 a 5 }), así que no hace falta otra tabla.
import { sb } from './supabase.js';

export const esCalificacion = (n) => Number.isInteger(n) && n >= 1 && n <= 5;
const TANDA = 1000;

// Todas las calificaciones: { idDelLibro: { promedio, total } } y las de «usuarioId». Nunca dice quién dio cada una.
export async function calificaciones(usuarioId = null) {
  const suma = {}; let mias = {};
  for (let desde = 0; ; desde += TANDA) {
    const filas = await sb(`progreso?select=u:usuario_id,e:estado->cont->estrellas&estado->cont->estrellas=not.is.null&order=usuario_id.asc&limit=${TANDA}&offset=${desde}`);
    for (const f of filas) {
      const e = Object.fromEntries(Object.entries(f.e || {}).filter(([, n]) => esCalificacion(n)));
      if (usuarioId && f.u === usuarioId) mias = e;
      for (const [id, n] of Object.entries(e)) { const x = suma[id] || (suma[id] = { puntos: 0, total: 0 }); x.puntos += n; x.total += 1; }
    }
    if (filas.length < TANDA) break;
  }
  const libros = {}; for (const [id, x] of Object.entries(suma)) libros[id] = { promedio: Math.round((10 * x.puntos) / x.total) / 10, total: x.total };
  return { libros, mias };
}
// Para las listas: si las calificaciones fallan, los libros se ven igual, sin estrellas.
export const calificacionesSiHay = (usuarioId) => calificaciones(usuarioId).catch(() => ({ libros: {}, mias: {} }));
