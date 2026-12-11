import { leerReto } from '../_lib/firma.js';
import { hayBaseDeDatos, sb, usuarioDe } from '../_lib/supabase.js';
import { simular, entradasValidas } from '../../juegos/fichas/sim.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' });
  res.setHeader('Cache-Control', 'no-store');
  const { token, entradas, puntos } = req.body || {};
  const reto = leerReto(token);
  if (!reto) return res.status(400).json({ valido: false, motivo: 'Reto vencido o alterado.' });
  if (!entradasValidas(entradas)) return res.status(400).json({ valido: false, motivo: 'Partida con entradas imposibles.' });

  // El servidor vuelve a jugar la partida con la misma semilla: el puntaje es el suyo, no el que dice el teléfono.
  const e = simular(reto.s, entradas);
  if (!e.fin) return res.status(400).json({ valido: false, motivo: 'La partida no terminó.' });
  const coincide = e.puntos === puntos;
  const base = { valido: coincide, puntos: e.puntos, pasos: e.paso, guardado: false, motivo: coincide ? null : 'El puntaje no coincide con la repetición.' };
  if (!coincide || !hayBaseDeDatos()) return res.status(200).json({ ...base, aviso: hayBaseDeDatos() ? null : 'sin_base' });

  // La Gran Tabla es para cuentas: una moneda dorada por cuenta y día.
  const u = await usuarioDe(req);
  if (!u) return res.status(200).json({ ...base, aviso: 'invitado' });
  try {
    const [p] = await sb(`perfiles?select=nombre_visible&id=eq.${u.id}`);
    await sb('retos', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ usuario_id: u.id, nombre_visible: p ? p.nombre_visible : null, juego: reto.j, fecha: reto.f, semilla: reto.s, puntos: e.puntos, pasos: e.paso, entradas, valido: true }),
    });
    await sb(`monedas?usuario_id=eq.${u.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ ultima_dorada: reto.f }) });
    return res.status(200).json({ ...base, guardado: true });
  } catch (err) {
    if (err.estado === 409) return res.status(200).json({ ...base, aviso: 'ya_jugaste' });
    return res.status(200).json({ ...base, aviso: 'error_guardar' });
  }
}
