import { leerPartida } from '../_lib/firma.js';
import { hayBaseDeDatos, sb, usuarioDe } from '../_lib/supabase.js';
import { SIMS, semanaDe } from '../_lib/juegos.js';
import { simular, entradasValidas } from '../../juegos/motor.js';

// Guarda la mejor marca de la semana de una cuenta en una máquina, si la nueva es mayor.
async function guardarMarca(u, nombre, t, e, entradas) {
  const semana = semanaDe(t.f);
  const [antes] = await sb(`marcas?select=puntos&usuario_id=eq.${u.id}&juego=eq.${t.j}&semana=eq.${semana}`);
  if (antes && antes.puntos >= e.puntos) return { mejora: false, anterior: antes.puntos };
  await sb('marcas?on_conflict=usuario_id,juego,semana', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ usuario_id: u.id, nombre_visible: nombre, juego: t.j, semana, semilla: t.s, puntos: e.puntos, pasos: e.paso, entradas, creado: new Date().toISOString() }),
  });
  return { mejora: true, anterior: antes ? antes.puntos : null };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' });
  res.setHeader('Cache-Control', 'no-store');
  const { token, entradas, puntos } = req.body || {};
  const t = leerPartida(token);
  if (!t || !SIMS[t.j]) return res.status(400).json({ valido: false, motivo: 'Partida vencida o alterada.' });
  const sim = SIMS[t.j];
  if (!entradasValidas(entradas, sim)) return res.status(400).json({ valido: false, motivo: 'Partida con entradas imposibles.' });

  // El servidor vuelve a jugar la partida con la misma semilla: el puntaje es el suyo, no el que dice el teléfono.
  const e = simular(sim, t.s, entradas);
  if (!e.fin) return res.status(400).json({ valido: false, motivo: 'La partida no terminó.' });
  const coincide = e.puntos === puntos;
  const base = { valido: coincide, juego: t.j, modo: t.m || 'reto', puntos: e.puntos, pasos: e.paso, guardado: false, motivo: coincide ? null : 'El puntaje no coincide con la repetición.' };
  if (!coincide || !hayBaseDeDatos()) return res.status(200).json({ ...base, aviso: hayBaseDeDatos() ? null : 'sin_base' });

  // La Gran Tabla es para cuentas.
  const u = await usuarioDe(req);
  if (!u) return res.status(200).json({ ...base, aviso: 'invitado' });
  let nombre = null;
  try { const [p] = await sb(`perfiles?select=nombre_visible&id=eq.${u.id}`); nombre = p ? p.nombre_visible : null; } catch {}

  if (base.modo === 'libre') {
    try { const m = await guardarMarca(u, nombre, t, e, entradas); return res.status(200).json({ ...base, guardado: m.mejora, ...m }); }
    catch { return res.status(200).json({ ...base, aviso: 'error_guardar' }); }
  }
  // Reto: una moneda dorada por cuenta y día. También cuenta como marca de la semana.
  try {
    await sb('retos', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ usuario_id: u.id, nombre_visible: nombre, juego: t.j, fecha: t.f, semilla: t.s, puntos: e.puntos, pasos: e.paso, entradas, valido: true }),
    });
    await sb(`monedas?usuario_id=eq.${u.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ ultima_dorada: t.f }) });
  } catch (err) {
    if (err.estado === 409) return res.status(200).json({ ...base, aviso: 'ya_jugaste' });
    return res.status(200).json({ ...base, aviso: 'error_guardar' });
  }
  let m = {}; try { m = await guardarMarca(u, nombre, t, e, entradas); } catch {}
  return res.status(200).json({ ...base, guardado: true, mejora: Boolean(m.mejora) });
}
