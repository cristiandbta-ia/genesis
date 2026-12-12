import { emitirPartida, hayServidorDeFirma, hoy } from '../_lib/firma.js';
import { hayBaseDeDatos, sb, usuarioDe } from '../_lib/supabase.js';
import { SIMS, juegoPorId, idActual, versionActual } from '../_lib/juegos.js';

// Entrega una semilla firmada. La moneda dorada (reto) se usa en la máquina rankeable que elija el jugador.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' });
  res.setHeader('Cache-Control', 'no-store');
  if (!hayServidorDeFirma()) return res.status(503).json({ error: 'El servidor de partidas aún no está encendido.' });
  const b = req.body || {};
  const modo = b.modo === 'libre' ? 'libre' : 'reto';
  const juego = idActual(String(b.juego || ''));
  if (!SIMS[juego]) return res.status(400).json({ error: 'Máquina desconocida' });
  if (modo === 'reto' && !juegoPorId(juego).rankeable) return res.status(400).json({ error: 'Esta máquina no entra a la Gran Tabla.' });
  // Con cuenta, la moneda dorada se cuenta en el servidor: una por día aunque cambies de teléfono.
  if (modo === 'reto' && hayBaseDeDatos()) {
    const u = await usuarioDe(req);
    if (u) {
      try {
        const [m] = await sb(`monedas?select=ultima_dorada&usuario_id=eq.${u.id}`);
        if (m && m.ultima_dorada === hoy()) return res.status(409).json({ error: 'Ya usaste tu moneda dorada de hoy. Mañana tienes otra.' });
      } catch { /* si falla la lectura, el índice único igual evita un segundo reto guardado */ }
    }
  }
  return res.status(200).json(emitirPartida(juego, modo, versionActual(juego), juegoPorId(juego).sinLimite ? 20 : 0));
}
