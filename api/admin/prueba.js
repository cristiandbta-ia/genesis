// TEMPORAL: prueba de punta a punta contra Supabase en la vista previa, y luego limpia lo que creó.
import cuenta from '../cuenta.js';
import iniciar from '../reto/iniciar.js';
import enviar from '../reto/enviar.js';
import tabla from '../tabla.js';
import { simular } from '../../juegos/fichas/sim.js';
import { sb, authAdmin } from '../_lib/supabase.js';

const llamar = async (fn, req) => {
  const r = { code: 200, body: null, setHeader() {} };
  r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; };
  await fn({ headers: {}, query: {}, ...req }, r); return { code: r.code, body: r.body };
};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (process.env.VERCEL_ENV !== 'preview') return res.status(404).json({ error: 'No disponible' });
  const pasos = []; let id = null;
  const nota = (nombre, ok, extra) => pasos.push({ nombre, ok: Boolean(ok), ...(extra ? { extra } : {}) });
  const correo = `claude.prueba.${Date.now()}@prueba.invalid`; const nombre = 'PruebaClaude';
  try {
    const c = await llamar(cuenta, { method: 'POST', query: { accion: 'crear' }, body: { nombre, correo, clave: 'clave-de-prueba-123' } });
    nota('crear cuenta', c.code === 200 && c.body.sesion && c.body.perfil && c.body.perfil.saldo === 70, { code: c.code, perfil: c.body.perfil, error: c.body.error });
    if (c.code !== 200) throw new Error('sin cuenta');
    const auth = { authorization: `Bearer ${c.body.sesion.access_token}` };
    const yo = await llamar(cuenta, { method: 'GET', query: { accion: 'yo' }, headers: auth });
    nota('ver perfil con sesión', yo.code === 200 && yo.body.perfil.nombre === nombre);
    id = (await sb(`perfiles?select=id&nombre_visible=eq.${nombre}`))[0]?.id;

    const dup = await llamar(cuenta, { method: 'POST', query: { accion: 'crear' }, body: { nombre, correo, clave: 'clave-de-prueba-123' } });
    nota('correo repetido rechazado', dup.code === 409, { code: dup.code });
    const mala = await llamar(cuenta, { method: 'POST', query: { accion: 'entrar' }, body: { correo, clave: 'otra-clave-999' } });
    nota('contraseña mala rechazada', mala.code === 401, { code: mala.code });
    const ent = await llamar(cuenta, { method: 'POST', query: { accion: 'entrar' }, body: { correo, clave: 'clave-de-prueba-123' } });
    nota('entrar', ent.code === 200 && ent.body.sesion);
    const ren = await llamar(cuenta, { method: 'POST', query: { accion: 'renovar' }, body: { refresh_token: ent.body.sesion.refresh_token } });
    nota('renovar sesión', ren.code === 200 && ren.body.sesion.access_token);

    const entradas = [[30, -1], [70, 1], [120, 1], [200, -1]];
    // Invitado: válido, pero no entra a la tabla.
    const ri = await llamar(iniciar, { method: 'POST', body: { juego: 'fichas' } });
    const pi = simular(ri.body.semilla, entradas).puntos;
    const ei = await llamar(enviar, { method: 'POST', body: { token: ri.body.token, entradas, puntos: pi } });
    nota('invitado validado sin guardar', ei.body.valido && !ei.body.guardado && ei.body.aviso === 'invitado', ei.body);
    // Con cuenta: entra a la tabla.
    const r1 = await llamar(iniciar, { method: 'POST', headers: auth, body: { juego: 'fichas' } });
    const p1 = simular(r1.body.semilla, entradas).puntos;
    const e1 = await llamar(enviar, { method: 'POST', headers: auth, body: { token: r1.body.token, entradas, puntos: p1 } });
    nota('reto con cuenta guardado', e1.body.valido && e1.body.guardado, e1.body);
    const t = await llamar(tabla, { method: 'GET' });
    nota('aparece en la Gran Tabla', t.body.activa && t.body.filas.some((f) => f.nombre_visible === nombre && f.puntos === p1), t.body);
    const r2 = await llamar(iniciar, { method: 'POST', headers: auth, body: { juego: 'fichas' } });
    nota('segundo reto del día bloqueado', r2.code === 409, { code: r2.code, error: r2.body.error });
    const inflado = await llamar(enviar, { method: 'POST', headers: auth, body: { token: r1.body.token, entradas, puntos: p1 + 99 } });
    nota('puntaje inflado rechazado', inflado.body.valido === false);
  } catch (err) {
    nota('error', false, String(err.message || err));
  } finally {
    try {
      if (id) { await sb(`retos?usuario_id=eq.${id}`, { method: 'DELETE' }); await authAdmin(`admin/users/${id}`, { method: 'DELETE' }); }
      const resto = await sb(`perfiles?select=id&nombre_visible=eq.${nombre}`);
      nota('limpieza', !resto.length);
    } catch (e) { nota('limpieza', false, String(e.message || e)); }
  }
  return res.status(200).json({ todo_bien: pasos.every((p) => p.ok), pasos });
}
