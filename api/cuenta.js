// Cuentas de jugador (adultos). Una sola función con ?accion=crear|entrar|renovar|yo.
// El servidor crea la cuenta y su perfil; el teléfono solo guarda la sesión.
import { hayCuentas, sb, authAdmin, authPublico, usuarioDe } from './_lib/supabase.js';

const NOMBRE = /^[\p{L}\p{N}][\p{L}\p{N} _.-]{1,14}[\p{L}\p{N}]$/u;
const CORREO = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

const sesion = (s) => ({ access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at || Math.floor(Date.now() / 1000) + (s.expires_in || 3600) });

async function perfilDe(id) {
  const [p] = await sb(`perfiles?select=nombre_visible,tipo&id=eq.${id}`);
  const [m] = await sb(`monedas?select=saldo,ultima_dorada&usuario_id=eq.${id}`);
  return p ? { id, nombre: p.nombre_visible, tipo: p.tipo, saldo: m ? Math.floor(Number(m.saldo) + 1e-9) : null, ultima_dorada: m ? m.ultima_dorada : null } : null;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!hayCuentas()) return res.status(503).json({ error: 'Las cuentas aún no están encendidas.' });
  const accion = (req.query && req.query.accion) || '';
  const b = req.body || {};
  try {
    if (accion === 'yo' && req.method === 'GET') {
      const u = await usuarioDe(req);
      if (!u) return res.status(401).json({ error: 'Sesión vencida.' });
      return res.status(200).json({ perfil: await perfilDe(u.id) });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' });

    if (accion === 'crear') {
      const nombre = String(b.nombre || '').trim(); const correo = String(b.correo || '').trim().toLowerCase(); const clave = String(b.clave || '');
      if (!NOMBRE.test(nombre)) return res.status(400).json({ error: 'El nombre debe tener de 3 a 16 letras o números.' });
      if (!CORREO.test(correo)) return res.status(400).json({ error: 'Revisa el correo.' });
      if (clave.length < 8 || clave.length > 72) return res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres.' });
      let u;
      try {
        u = await authAdmin('admin/users', { method: 'POST', body: JSON.stringify({ email: correo, password: clave, email_confirm: true, user_metadata: { nombre } }) });
      } catch (e) {
        if (e.estado === 422 || e.estado === 409 || e.estado === 400) return res.status(409).json({ error: 'Ese correo ya tiene cuenta. Prueba con «Entrar».' });
        throw e;
      }
      try {
        await sb('perfiles', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ id: u.id, tipo: 'adulto', nombre_visible: nombre }) });
        await sb('monedas', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ usuario_id: u.id }) });
      } catch (e) {
        try { await authAdmin(`admin/users/${u.id}`, { method: 'DELETE' }); } catch {}
        throw e;
      }
      const s = await authPublico('token?grant_type=password', { method: 'POST', body: JSON.stringify({ email: correo, password: clave }) });
      return res.status(200).json({ sesion: sesion(s), perfil: await perfilDe(u.id) });
    }

    if (accion === 'entrar') {
      const correo = String(b.correo || '').trim().toLowerCase(); const clave = String(b.clave || '');
      let s;
      try { s = await authPublico('token?grant_type=password', { method: 'POST', body: JSON.stringify({ email: correo, password: clave }) }); }
      catch (e) { if (e.estado === 400 || e.estado === 401) return res.status(401).json({ error: 'Correo o contraseña incorrectos.' }); throw e; }
      return res.status(200).json({ sesion: sesion(s), perfil: await perfilDe(s.user.id) });
    }

    if (accion === 'renovar') {
      let s;
      try { s = await authPublico('token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: String(b.refresh_token || '') }) }); }
      catch { return res.status(401).json({ error: 'Sesión vencida.' }); }
      return res.status(200).json({ sesion: sesion(s) });
    }
    return res.status(400).json({ error: 'Acción desconocida' });
  } catch (e) {
    return res.status(502).json({ error: 'El servidor de cuentas no respondió. Intenta de nuevo.' });
  }
}
