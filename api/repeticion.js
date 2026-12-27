import { hayBaseDeDatos, sbConVersion } from './_lib/supabase.js';

// Repetición de una fila de la Gran Tabla: semilla y acciones (nunca video).
export default async function handler(req, res) {
  const q = req.query || {};
  const de = q.de === 'marcas' ? 'marcas' : q.de === 'retos' ? 'retos' : null;
  const id = /^\d{1,15}$/.test(String(q.id || '')) ? q.id : null;
  if (!de || !id) return res.status(400).json({ error: 'Falta la partida.' });
  if (!hayBaseDeDatos()) return res.status(503).json({ error: 'Las repeticiones no están disponibles ahora.' });
  try {
    const filtro = de === 'retos' ? '&valido=eq.true' : '';
    const [r] = await sbConVersion(`${de}?select=juego,version,semilla,entradas,puntos,nombre_visible&id=eq.${id}${filtro}`);
    if (!r) return res.status(404).json({ error: 'No encontré esa partida.' });
    res.setHeader('Cache-Control', 's-maxage=300');
    return res.status(200).json(r);
  } catch {
    return res.status(502).json({ error: 'No se pudo leer la partida.' });
  }
}
