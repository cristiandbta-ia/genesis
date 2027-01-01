// Cuentas de jugador (adultos). Una sola función con ?accion=crear|entrar|renovar|yo|correos.
// El servidor crea la cuenta y su perfil; el teléfono solo guarda la sesión.
//   POST ?accion=entrar { nombre, clave } → se entra con el nombre de jugador; el correo nunca sale de aquí
//   GET  ?accion=correos            → si esta cuenta recibe las comunicaciones oficiales por correo
//   POST ?accion=correos { quiero } → las pide (true) o las quita (false); queda la fecha y la versión del texto
import { hayCuentas, sb, authAdmin, authPublico, usuarioDe } from './_lib/supabase.js';
import { altaLibre, crearPerfil, correoDe, nombreLimpio, cabe, correosDe, elegirCorreos } from './_lib/altas.js';
import { VERSION } from '../comun/terminos.js';

const NOMBRE = /^[\p{L}\p{N}][\p{L}\p{N} _.-]{1,14}[\p{L}\p{N}]$/u;
const CORREO = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

const NO = { correo: 'Ese correo ya tiene cuenta. Prueba con «Iniciar sesión».', nombre: 'Ese nombre ya lo usa otro jugador. Elige otro.' };
const MAL = 'Nombre de jugador o contraseña incorrectos.';
const MUCHOS = 'Demasiados intentos seguidos. Espera unos minutos y vuelve a probar.';
// Por qué no se pudo crear la cuenta, según lo que respondió el servicio de cuentas. null: fue otra cosa.
export function motivoDeAlta(e) {
  if (![400, 409, 422].includes(e && e.estado)) return null;
  const d = JSON.stringify(e.detalle || '');
  if (/weak_password|password/i.test(d)) return [400, 'Esa contraseña es muy fácil de adivinar. Prueba con otra.'];
  if (e.estado === 409 || /exists|already|registered/i.test(d)) return [409, NO.correo];
  return [400, 'Revisa el correo.'];
}

const sesion = (s) => ({ access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at || Math.floor(Date.now() / 1000) + (s.expires_in || 3600) });

async function perfilDe(id) {
  const [p] = await sb(`perfiles?select=nombre_visible,tipo&id=eq.${id}`);
  const [m] = await sb(`monedas?select=saldo,ultima_dorada&usuario_id=eq.${id}`);
  return p ? { id, nombre: p.nombre_visible, tipo: p.tipo, saldo: m ? Math.floor(Number(m.saldo) + 1e-9) : null, ultima_dorada: m ? m.ultima_dorada : null } : null;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!hayCuentas()) return res.status(503).json({ error: 'Las cuentas no están disponibles ahora.' });
  const accion = (req.query && req.query.accion) || '';
  const b = req.body || {};
  try {
    if (accion === 'yo' && req.method === 'GET') {
      const u = await usuarioDe(req);
      if (!u) return res.status(401).json({ error: 'Sesión vencida.' });
      return res.status(200).json({ perfil: await perfilDe(u.id) });
    }
    if (accion === 'correos') {
      const u = await usuarioDe(req);
      if (!u) return res.status(401).json({ error: 'Entra a tu cuenta.' });
      if (req.method === 'GET') return res.status(200).json(await correosDe(u.id));
      const [p] = await sb(`perfiles?select=tipo&id=eq.${u.id}`);
      if (!p || p.tipo === 'nino') return res.status(403).json({ error: 'Las cuentas de niño no reciben correos.' });
      if (typeof b.quiero !== 'boolean') return res.status(400).json({ error: 'Elige si quieres recibirlas.' });
      return res.status(200).json(await elegirCorreos(u.id, b.quiero, VERSION));
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' });

    if (accion === 'crear') {
      const nombre = nombreLimpio(b.nombre); const correo = String(b.correo || '').trim().toLowerCase(); const clave = String(b.clave || '');
      if (!NOMBRE.test(nombre)) return res.status(400).json({ error: 'El nombre debe tener de 3 a 16 letras o números.' });
      if (!CORREO.test(correo)) return res.status(400).json({ error: 'Revisa el correo.' });
      if (clave.length < 8 || clave.length > 72) return res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres.' });
      if (!(await cabe(req, 'crear'))) return res.status(429).json({ error: MUCHOS });
      const libre = await altaLibre(correo, nombre);
      if (libre !== 'ok') return res.status(409).json({ error: NO[libre] || NO.correo });
      let u;
      try {
        u = await authAdmin('admin/users', { method: 'POST', body: JSON.stringify({ email: correo, password: clave, email_confirm: true, user_metadata: { nombre } }) });
      } catch (e) {
        const m = motivoDeAlta(e); if (m) return res.status(m[0]).json({ error: m[1] });
        throw e;
      }
      // Si el perfil no se crea, la cuenta a medias se borra: así ese correo no queda ocupado.
      const deshacer = async () => { for (let k = 0; k < 2; k += 1) try { await authAdmin(`admin/users/${u.id}`, { method: 'DELETE' }); return; } catch {} };
      let creado;
      try { creado = await crearPerfil(u.id, correo, nombre, VERSION); } catch (e) { await deshacer(); throw e; }
      if (creado !== 'ok') { await deshacer(); return res.status(409).json({ error: NO[creado] || NO.correo }); }
      const s = await authPublico('token?grant_type=password', { method: 'POST', body: JSON.stringify({ email: correo, password: clave }) });
      return res.status(200).json({ sesion: sesion(s), perfil: await perfilDe(u.id) });
    }

    if (accion === 'entrar') {
      const nombre = nombreLimpio(b.nombre || b.correo); const clave = String(b.clave || '');
      if (nombre.includes('@')) return res.status(400).json({ error: 'Entra con tu nombre de jugador, no con tu correo.' });
      if (!(await cabe(req, 'entrar', nombre))) return res.status(429).json({ error: MUCHOS });
      const correo = NOMBRE.test(nombre) ? await correoDe(nombre) : null; // el mismo aviso si el nombre no existe o si la contraseña no es
      if (!correo) return res.status(401).json({ error: MAL });
      let s;
      try { s = await authPublico('token?grant_type=password', { method: 'POST', body: JSON.stringify({ email: correo, password: clave }) }); }
      catch (e) { if (e.estado === 400 || e.estado === 401) return res.status(401).json({ error: MAL }); if (e.estado === 429) return res.status(429).json({ error: MUCHOS }); throw e; }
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
    return res.status(502).json({ error: 'No hubo respuesta. Intenta de nuevo.' });
  }
}
