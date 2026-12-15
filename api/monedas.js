// Monedas de tu cuenta: GET → { saldo, dorada } (dorada = true si aún tienes la de hoy).
import { hayBaseDeDatos, usuarioDe } from './_lib/supabase.js';
import { leerMonedas } from './_lib/monedas.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!hayBaseDeDatos()) return res.status(200).json({ activo: false });
  const u = await usuarioDe(req);
  if (!u) return res.status(200).json({ activo: true, sinCuenta: true });
  try { return res.status(200).json({ activo: true, ...(await leerMonedas(u)) }); }
  catch { return res.status(200).json({ activo: false }); }
}
