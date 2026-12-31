import { hayBaseDeDatos, sb, sbConVersion } from './_lib/supabase.js';

// Repetición de una fila de la Gran Tabla: semilla y acciones (nunca video).
export default async function handler(req, res) {
  const q = req.query || {};
  const de = q.de === 'marcas' ? 'marcas' : q.de === 'retos' ? 'retos' : null;
  const id = /^\d{1,15}$/.test(String(q.id || '')) ? q.id : null;
  if (!de || !id) return res.status(400).json({ error: 'Falta la partida.' });
  if (!hayBaseDeDatos()) return res.status(503).json({ error: 'Las repeticiones no están disponibles ahora.' });
  try {
    const filtro = de === 'retos' ? '&valido=eq.true' : '';
    const [r] = await sbConVersion(`${de}?select=juego,version,semilla,entradas,puntos,nombre_visible,usuario_id&id=eq.${id}${filtro}`);
    if (!r) return res.status(404).json({ error: 'No encontré esa partida.' });
    // En las partidas doradas, «u» es el perfil de quien jugó, para poder seguirlo. Las cuentas de niño no lo llevan.
    const { usuario_id: quien, ...x } = r;
    if (quien && de === 'retos') try { const [p] = await sb(`perfiles?select=tipo&id=eq.${quien}`); if (p && p.tipo && p.tipo !== 'nino') x.u = quien; } catch { /* sin perfil: la repetición se ve igual */ }
    res.setHeader('Cache-Control', 's-maxage=300');
    return res.status(200).json(x);
  } catch {
    return res.status(502).json({ error: 'No se pudo leer la partida.' });
  }
}
