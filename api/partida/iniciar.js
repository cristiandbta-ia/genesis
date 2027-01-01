import { emitirPartida, hayServidorDeFirma, hoy } from '../_lib/firma.js';
import { cobrarMoneda, cobrarMonedas, usarDorada, aLaBolsa } from '../_lib/monedas.js';
import { hayBaseDeDatos, sb, usuarioDe } from '../_lib/supabase.js';
import { multiPorId } from '../../multi/catalogo.js';
import { SIMS, juegoPorId, idActual, versionActual, simDe } from '../_lib/juegos.js';

// Entrega una semilla firmada. La moneda dorada (reto) se usa en la máquina rankeable que elija el jugador.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' });
  res.setHeader('Cache-Control', 'no-store');
  if (!hayServidorDeFirma()) return res.status(503).json({ error: 'Las partidas no están disponibles ahora.' });
  const b = req.body || {};
  const modo = b.modo === 'libre' ? 'libre' : 'reto';
  const juego = idActual(String(b.juego || ''));
  // La competencia letal de Descerebrados solo cobra (en línea es gratis y no pasa por aquí): sin semilla firmada, sin repetición y sin puntaje que enviar.
  const enLinea = multiPorId(juego);
  if (enLinea && enLinea.costoLetal) {
    const u = hayBaseDeDatos() && !b.ninos ? await usuarioDe(req).catch(() => null) : null;
    if (!u) return res.status(200).json({ ok: true, juego }); // sin cuenta: paga con las monedas del teléfono
    try {
      const c = await cobrarMonedas(u, enLinea.costoLetal);
      if (!c.cobrada) return res.status(409).json({ error: 'Se acabó tu plata. Mañana recibes 50 más.', sinMonedas: true, saldo: c.saldo });
      await aLaBolsa('comun', enLinea.costoLetal, 'maquina');
      return res.status(200).json({ ok: true, juego, saldo: c.saldo });
    } catch { return res.status(200).json({ ok: true, juego }); }
  }
  if (!SIMS[juego]) return res.status(400).json({ error: 'Máquina desconocida' });
  if (modo === 'reto' && !juegoPorId(juego).rankeable) return res.status(400).json({ error: 'Esta máquina no entra a la Gran Tabla.' });
  // Con cuenta, las monedas se cuentan en el servidor: las mismas en el teléfono y en la PC.
  // Partida libre: gasta una moneda de la semana. Moneda dorada: una por día.
  // En modo niños se juega como invitado: no gasta de la cuenta y la partida no se guarda en ella.
  let saldo; let duenio = null;
  if (hayBaseDeDatos() && !b.ninos) {
    const u = await usuarioDe(req);
    if (u) {
      duenio = u.id;
      try {
        if (modo === 'reto') {
          // Una moneda dorada por máquina al día (la extra del premio semanal se usa en otra máquina).
          const ya = await sb(`retos?select=id&usuario_id=eq.${u.id}&fecha=eq.${hoy()}&juego=eq.${juego}&limit=1`);
          if (ya.length) return res.status(409).json({ error: 'Hoy ya usaste una moneda dorada en esta máquina. Usa la extra en otra.', sinDorada: true });
          if (!(await usarDorada(u))) return res.status(409).json({ error: 'Ya usaste tu moneda dorada de hoy. Mañana tienes otra.', sinDorada: true });
          await aLaBolsa('dorada', 1, 'maquina'); // la moneda gastada en una máquina de Génesis va a la bolsa interna
        } else {
          const c = await cobrarMoneda(u);
          if (!c.cobrada) return res.status(409).json({ error: 'Se acabó tu plata. Mañana recibes 50 más.', sinMonedas: true, saldo: c.saldo });
          saldo = c.saldo;
          await aLaBolsa('comun', 1, 'maquina');
        }
      } catch { /* sin base: la partida sigue con las monedas del teléfono; el índice único evita dos doradas guardadas */ }
    }
  }
  // Con qué reglas se valida: las actuales. Un juego sin Gran Tabla respeta las que el teléfono ya tenía cargadas (una pestaña abierta desde antes de un cambio de reglas;
  // las páginas anteriores al 23-dic-2026 no dicen su versión y son la 1): así esa partida también se puede cobrar.
  const suya = Number(b.version) || 1, version = !juegoPorId(juego).rankeable && simDe(juego, suya) ? suya : versionActual(juego);
  return res.status(200).json({ ...emitirPartida(juego, modo, version, juegoPorId(juego).sinLimite ? 20 : 0, duenio), ...(saldo !== undefined ? { saldo } : {}) });
}
