import { emitirPartida, hayServidorDeFirma, hoy } from '../_lib/firma.js';
import { cobrarMoneda, usarDorada, aLaBolsa } from '../_lib/monedas.js';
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
  // Con cuenta, las monedas se cuentan en el servidor: las mismas en el teléfono y en la PC.
  // Partida libre: gasta una moneda de la semana. Moneda dorada: una por día.
  let saldo;
  if (hayBaseDeDatos() && !b.ninos) {
    const u = await usuarioDe(req);
    if (u) {
      try {
        if (modo === 'reto') {
          // Una moneda dorada por máquina al día (la extra del premio semanal se usa en otra máquina).
          const ya = await sb(`retos?select=id&usuario_id=eq.${u.id}&fecha=eq.${hoy()}&juego=eq.${juego}&limit=1`);
          if (ya.length) return res.status(409).json({ error: 'Hoy ya usaste una moneda dorada en esta máquina. Usa la extra en otra.', sinDorada: true });
          if (!(await usarDorada(u))) return res.status(409).json({ error: 'Ya usaste tu moneda dorada de hoy. Mañana tienes otra.', sinDorada: true });
          await aLaBolsa('dorada', 1, 'maquina'); // la moneda gastada en una máquina de Genesis va a la bolsa interna
        } else {
          const c = await cobrarMoneda(u);
          if (!c.cobrada) return res.status(409).json({ error: 'Se acabaron tus monedas de la semana. El lunes recibes más.', sinMonedas: true, saldo: c.saldo });
          saldo = c.saldo;
          await aLaBolsa('comun', 1, 'maquina');
        }
      } catch { /* sin base: la partida sigue con las monedas del teléfono; el índice único evita dos doradas guardadas */ }
    }
  }
  return res.status(200).json({ ...emitirPartida(juego, modo, versionActual(juego), juegoPorId(juego).sinLimite ? 20 : 0), ...(saldo !== undefined ? { saldo } : {}) });
}
