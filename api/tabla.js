import { hayBaseDeDatos, sb } from './_lib/supabase.js';
import { hoy } from './_lib/firma.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=30');
  if (!hayBaseDeDatos()) return res.status(200).json({ activa: false, filas: [] });
  try {
    const filas = await sb(`retos?select=puntos,nombre_visible&juego=eq.fichas&fecha=eq.${hoy()}&valido=eq.true&usuario_id=not.is.null&order=puntos.desc&limit=10`);
    return res.status(200).json({ activa: true, filas });
  } catch {
    return res.status(200).json({ activa: false, filas: [] });
  }
}
