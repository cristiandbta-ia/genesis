import { emitirReto, hayServidorDeFirma, hoy } from '../_lib/firma.js';
import { hayBaseDeDatos, sb, usuarioDe } from '../_lib/supabase.js';

const JUEGOS = new Set(['fichas']);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' });
  if (!hayServidorDeFirma()) return res.status(503).json({ error: 'El reto aún no está encendido en el servidor.' });
  const juego = (req.body && req.body.juego) || 'fichas';
  if (!JUEGOS.has(juego)) return res.status(400).json({ error: 'Juego desconocido' });
  res.setHeader('Cache-Control', 'no-store');
  // Con cuenta, la moneda dorada se cuenta en el servidor: una por día aunque cambies de teléfono.
  if (hayBaseDeDatos()) {
    const u = await usuarioDe(req);
    if (u) {
      try {
        const [m] = await sb(`monedas?select=ultima_dorada&usuario_id=eq.${u.id}`);
        if (m && m.ultima_dorada === hoy()) return res.status(409).json({ error: 'Ya usaste tu moneda dorada de hoy. Mañana tienes otra.' });
      } catch { /* si falla la lectura, el índice único igual evita un segundo reto guardado */ }
    }
  }
  return res.status(200).json(emitirReto(juego));
}
