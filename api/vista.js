// Vistas de las repeticiones de la Gran Tabla.
//   POST { de, id, visitante } → cuenta una vista (una por persona y partida; tus propias vistas no cuentan)
//   GET                         → tus partidas con sus vistas (pide sesión)
// Cada vista vale 1 XP para el dueño de la partida; se acumulan y se pagan al empezar la semana siguiente.
import { hayBaseDeDatos, sb, usuarioDe } from './_lib/supabase.js';
import { semanaDe } from './_lib/juegos.js';
import { ahoraMexico } from './_lib/progreso.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!hayBaseDeDatos()) return res.status(200).json({ activo: false });
  const u = await usuarioDe(req);
  const semana = semanaDe(ahoraMexico().fecha);
  try {
    if (req.method === 'GET') {
      if (!u) return res.status(200).json({ activo: true, sinCuenta: true });
      const vistas = await sb(`vistas?select=de,partida_id,semana,pagada&duenio=eq.${u.id}&limit=5000`);
      const porPartida = {};
      for (const v of vistas) { const k = `${v.de}:${v.partida_id}`; porPartida[k] = (porPartida[k] || 0) + 1; }
      const ids = (de) => [...new Set(vistas.filter((v) => v.de === de).map((v) => v.partida_id))];
      const filas = [];
      for (const de of ['marcas', 'retos']) {
        const lista = ids(de); if (!lista.length) continue;
        const partidas = await sb(`${de}?select=id,juego,puntos,creado&id=in.(${lista.join(',')})`);
        for (const p of partidas) filas.push({ de, id: p.id, juego: p.juego, puntos: p.puntos, creado: p.creado, vistas: porPartida[`${de}:${p.id}`] || 0 });
      }
      filas.sort((a, b) => b.vistas - a.vistas);
      return res.status(200).json({
        activo: true, filas: filas.slice(0, 30), total: vistas.length,
        estaSemana: vistas.filter((v) => v.semana === semana).length,
        porPagar: vistas.filter((v) => !v.pagada).length,
      });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Usa GET o POST' });
    const { de, id, visitante } = req.body || {};
    if (!['marcas', 'retos'].includes(de) || !Number.isInteger(id) || typeof visitante !== 'string' || visitante.length > 40) return res.status(400).json({ error: 'Vista incompleta.' });
    const [p] = await sb(`${de}?select=usuario_id&id=eq.${id}`);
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
