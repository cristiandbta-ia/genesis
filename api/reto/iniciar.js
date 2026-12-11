import { emitirReto, hayServidorDeFirma } from '../_lib/firma.js';

const JUEGOS = new Set(['fichas']);

export default function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' });
  if (!hayServidorDeFirma()) return res.status(503).json({ error: 'El reto aún no está encendido en el servidor.' });
  const juego = (req.body && req.body.juego) || 'fichas';
  if (!JUEGOS.has(juego)) return res.status(400).json({ error: 'Juego desconocido' });
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json(emitirReto(juego));
}
