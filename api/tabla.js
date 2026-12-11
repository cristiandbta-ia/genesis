import { hayBaseDeDatos, sb } from './_lib/supabase.js';
import { hoy } from './_lib/firma.js';
import { SIMS, juegoDelDia, semanaDe } from './_lib/juegos.js';

// Gran Tabla. Sin «juego»: el reto de la moneda dorada de hoy. Con «juego»: las marcas de la semana.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=20');
  const q = req.query || {};
  const fecha = hoy();
  const juego = q.juego && SIMS[q.juego] ? q.juego : null;
  const base = juego ? { tipo: 'semana', juego, semana: semanaDe(fecha) } : { tipo: 'reto', juego: juegoDelDia(fecha), fecha };
  if (!hayBaseDeDatos()) return res.status(200).json({ ...base, activa: false, filas: [] });
  try {
    const filas = juego
      ? await sb(`marcas?select=id,puntos,nombre_visible&juego=eq.${juego}&semana=eq.${base.semana}&order=puntos.desc,creado.asc&limit=10`)
      : await sb(`retos?select=id,puntos,nombre_visible&juego=eq.${base.juego}&fecha=eq.${fecha}&valido=eq.true&usuario_id=not.is.null&order=puntos.desc,creado.asc&limit=10`);
    return res.status(200).json({ ...base, activa: true, de: juego ? 'marcas' : 'retos', filas });
  } catch {
    return res.status(200).json({ ...base, activa: false, filas: [] });
  }
}
