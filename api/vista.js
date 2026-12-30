// Vistas de las repeticiones de la Gran Tabla. Solo cuentan las de partidas con moneda dorada (tabla «retos»).
//   POST { de: 'retos', id, visitante } → cuenta una vista (una por persona con cuenta y partida; tus propias vistas no cuentan)
//   GET                         → tus partidas doradas con sus vistas y las monedas que llevas recibidas por ellas (pide sesión)
// Lo que gana el dueño por cada vista está en VISTAS (comun/progreso.js); se paga al empezar la semana siguiente (api/progreso.js).
import { hayBaseDeDatos, sb, usuarioDe } from './_lib/supabase.js';
import { semanaDe } from './_lib/juegos.js';
import { ahoraMexico, cargar } from './_lib/progreso.js';
import { leerVistas } from './_lib/vistas.js';
import { VISTAS, vistaConPlata } from '../comun/progreso.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!hayBaseDeDatos()) return res.status(200).json({ activo: false });
  const u = await usuarioDe(req);
  const semana = semanaDe(ahoraMexico().fecha);
  try {
    if (req.method === 'GET') {
      if (!u) return res.status(200).json({ activo: true, sinCuenta: true });
      const [partidas, vistas, progreso] = await Promise.all([
        sb(`retos?select=id,juego,puntos,creado&usuario_id=eq.${u.id}&valido=eq.true&order=creado.desc&limit=1000`),
        leerVistas('partida_id,semana,pagada,creado', `duenio=eq.${u.id}`),
        cargar(u).catch(() => null),
      ]);
      const n = {}; for (const v of vistas) n[v.partida_id] = (n[v.partida_id] || 0) + 1;
      const filas = partidas.map((p) => ({ de: 'retos', ...p, vistas: n[p.id] || 0 })).sort((a, b) => b.vistas - a.vistas);
      return res.status(200).json({
        activo: true, filas: filas.slice(0, 30), total: vistas.length,
        estaSemana: vistas.filter((v) => v.semana === semana).length,
        porPagar: vistas.filter((v) => !v.pagada).length,
        plataPorPagar: vistas.filter((v) => !v.pagada && vistaConPlata(v)).length * VISTAS.monedas,
        monedas: Number((progreso && progreso.cont.monedasVistas) || 0),
      });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Usa GET o POST' });
    const { de, id, visitante } = req.body || {};
    if (!['marcas', 'retos'].includes(de) || !Number.isInteger(id) || typeof visitante !== 'string' || visitante.length > 40) return res.status(400).json({ error: 'Vista incompleta.' });
    if (de !== 'retos') return res.status(200).json({ activo: true, contada: false, motivo: 'solo-doradas' });
    const [p] = await sb(`retos?select=usuario_id&id=eq.${id}&valido=eq.true`);
    if (!p || !p.usuario_id) return res.status(200).json({ activo: true, contada: false });
    // Solo cuentan las vistas de personas con cuenta: así nadie infla sus vistas desde un mismo teléfono.
    if (!u) return res.status(200).json({ activo: true, contada: false, motivo: 'sin-cuenta' });
    if (u.id === p.usuario_id) return res.status(200).json({ activo: true, contada: false, motivo: 'propia' });
    try {
      await sb('vistas', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ de, partida_id: id, duenio: p.usuario_id, visitante: `u:${u.id}`, semana }) });
    } catch (err) { if (err.estado === 409) return res.status(200).json({ activo: true, contada: false, motivo: 'repetida' }); throw err; }
    return res.status(200).json({ activo: true, contada: true });
  } catch { return res.status(200).json({ activo: false }); }
}
