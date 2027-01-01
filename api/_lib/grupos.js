// Equipos y clanes de Génesis.
//   Equipo: el equipo competitivo, máximo 4 personas. Clan: un grupo más grande, hasta 50 (propuesta).
//   Cada cuenta puede estar en un equipo y en un clan a la vez. Las cuentas de niño no participan.
//   Se entra por invitación del líder o pidiendo entrar (el líder acepta).
//   GET  ?grupos=1                         → tu equipo, tu clan, tus invitaciones y lo que pediste
//   GET  ?grupos=1&buscar=texto            → equipos y clanes por nombre
//   POST { accion: 'grupo-crear', tipo, nombre, etiqueta }
//   POST { accion: 'grupo-invitar', grupo, jugador }      (jugador: id o nombre visible)
//   POST { accion: 'grupo-pedir', grupo }
//   POST { accion: 'grupo-responder', solicitud, aceptar }
//   POST { accion: 'grupo-cancelar', solicitud }
//   POST { accion: 'grupo-salir', grupo }
//   POST { accion: 'grupo-quitar', grupo, jugador }
import { sb } from './supabase.js';
import { literal } from './altas.js';
const esId = (x) => /^[0-9a-f-]{36}$/.test(String(x || ''));

export const CUPO = { equipo: 4, clan: 50 };
export const TIPOS = ['equipo', 'clan'];
const NOMBRE_TIPO = { equipo: 'equipo', clan: 'clan' };
const limpiarNombre = (x) => String(x || '').replace(/\s+/g, ' ').trim();
const etiquetaValida = (x) => { const e = String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return e.length >= 2 && e.length <= 5 ? e : null; };
const err = (res, estado, error) => res.status(estado).json({ error });

async function nombres(ids) {
  if (!ids.length) return {};
  const filas = await sb(`perfiles?select=id,nombre_visible&id=in.(${ids.join(',')})`);
  return Object.fromEntries(filas.map((f) => [f.id, f.nombre_visible]));
}

// Un grupo con sus miembros (nombres incluidos).
export async function grupoCompleto(id) {
  const [g] = await sb(`grupos?select=id,tipo,nombre,etiqueta,lider,creado&id=eq.${id}`);
  if (!g) return null;
  const miembros = await sb(`grupo_miembros?select=usuario_id,rol,unido&grupo_id=eq.${id}&order=unido.asc`);
  const n = await nombres(miembros.map((m) => m.usuario_id));
  return { ...g, cupo: CUPO[g.tipo], miembros: miembros.map((m) => ({ id: m.usuario_id, nombre: n[m.usuario_id] || 'Jugador', rol: m.rol })) };
}

// Los grupos de una cuenta: { equipo, clan } (o null).
export async function gruposDe(usuario) {
  const filas = await sb(`grupo_miembros?select=grupo_id,tipo,rol&usuario_id=eq.${usuario}`);
  const r = { equipo: null, clan: null };
  for (const f of filas) r[f.tipo] = await grupoCompleto(f.grupo_id);
  return r;
}

// Datos cortos para el perfil público.
export async function gruposPublicos(usuario) {
  const g = await gruposDe(usuario);
  const corto = (x) => (x ? { id: x.id, nombre: x.nombre, etiqueta: x.etiqueta, miembros: x.miembros.length, cupo: x.cupo, lider: x.lider } : null);
  return { equipo: corto(g.equipo), clan: corto(g.clan) };
}

async function entrar(grupo, usuario, rol = 'miembro') {
  // La base revisa el cupo (4 o 50) y que no estés ya en otro grupo del mismo tipo.
  await sb('grupo_miembros', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ grupo_id: grupo.id, usuario_id: usuario, tipo: grupo.tipo, rol }) });
  // Lo demás que tenías pendiente para ese tipo de grupo ya no aplica.
  const otros = await sb(`grupo_solicitudes?select=id,grupo_id&usuario_id=eq.${usuario}&estado=eq.pendiente`);
  const mismos = [];
  for (const o of otros) { const [x] = await sb(`grupos?select=tipo&id=eq.${o.grupo_id}`); if (x && x.tipo === grupo.tipo) mismos.push(o.id); }
  if (mismos.length) await sb(`grupo_solicitudes?id=in.(${mismos.join(',')})`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado: 'cancelada', resuelto: new Date().toISOString() }) });
}
const motivo = (e, g) => {
  const t = JSON.stringify((e && e.detalle) || '');
  if (t.includes('grupo lleno')) return g.tipo === 'equipo' ? 'El equipo ya tiene 4 personas.' : `El clan ya tiene ${CUPO.clan} personas.`;
  if (t.includes('usuario_id_tipo') || t.includes('duplicate')) return `Esa cuenta ya está en un ${NOMBRE_TIPO[g.tipo]}.`;
  return 'No se pudo completar. Inténtalo de nuevo.';
};

export async function grupos(req, res, u) {
  if (!u) return err(res, 401, 'Entra a tu cuenta para formar un equipo o un clan.');
  const [yo] = await sb(`perfiles?select=tipo,nombre_visible&id=eq.${u.id}`);
  if (!yo) return err(res, 400, 'Cuenta desconocida.');
  const nino = yo.tipo === 'nino';
  try {
    if (req.method === 'GET') {
      if (nino) return res.status(200).json({ activo: true, nino: true });
      const q = req.query || {};
      if (q.buscar) {
        const texto = limpiarNombre(q.buscar).replace(/[%*,()]/g, '').slice(0, 24);
        if (texto.length < 2) return res.status(200).json({ activo: true, resultados: [] });
        const lista = await sb(`grupos?select=id,tipo,nombre,etiqueta&nombre=ilike.*${encodeURIComponent(texto)}*&order=creado.desc&limit=20`);
        const resultados = [];
        for (const g of lista) { const m = await sb(`grupo_miembros?select=usuario_id&grupo_id=eq.${g.id}`); resultados.push({ ...g, miembros: m.length, cupo: CUPO[g.tipo] }); }
        return res.status(200).json({ activo: true, resultados });
      }
      const mios = await gruposDe(u.id);
      for (const t of TIPOS) if (mios[t]) mios[t].esLider = mios[t].lider === u.id;
      // Pendientes: invitaciones para ti, lo que pediste tú y, si eres líder, quién pide entrar.
      const pend = await sb(`grupo_solicitudes?select=id,grupo_id,usuario_id,tipo,de,creado&estado=eq.pendiente&usuario_id=eq.${u.id}&order=creado.desc`);
      const lideras = TIPOS.map((t) => mios[t]).filter((g) => g && g.lider === u.id);
      const aMi = lideras.length ? await sb(`grupo_solicitudes?select=id,grupo_id,usuario_id,tipo,creado&estado=eq.pendiente&grupo_id=in.(${lideras.map((g) => g.id).join(',')})&order=creado.desc`) : [];
      const gIds = [...new Set(pend.map((p) => p.grupo_id))];
      const gs = gIds.length ? await sb(`grupos?select=id,tipo,nombre,etiqueta&id=in.(${gIds.join(',')})`) : [];
      const n = await nombres([...new Set([...pend.map((p) => p.de).filter(Boolean), ...aMi.map((p) => p.usuario_id)])]);
      const g = (id) => gs.find((x) => x.id === id) || {};
      return res.status(200).json({
        activo: true, cupo: CUPO, equipo: mios.equipo, clan: mios.clan,
        invitaciones: pend.filter((p) => p.tipo === 'invitacion').map((p) => ({ id: p.id, grupo: g(p.grupo_id), de: n[p.de] || 'Alguien' })),
        pedidas: pend.filter((p) => p.tipo === 'solicitud').map((p) => ({ id: p.id, grupo: g(p.grupo_id) })),
        porAceptar: aMi.map((p) => ({ id: p.id, grupo: p.grupo_id, tipo: p.tipo, jugador: { id: p.usuario_id, nombre: n[p.usuario_id] || 'Jugador' } })),
      });
    }
    const b = req.body || {};
    if (nino) return err(res, 403, 'Las cuentas de niño no pueden unirse a equipos ni clanes.');
    if (b.accion === 'grupo-crear') {
      const tipo = TIPOS.includes(b.tipo) ? b.tipo : null; if (!tipo) return err(res, 400, 'Elige equipo o clan.');
      const nombre = limpiarNombre(b.nombre).slice(0, 24); if (nombre.length < 3) return err(res, 400, 'El nombre necesita al menos 3 letras.');
      const ya = await sb(`grupo_miembros?select=grupo_id&usuario_id=eq.${u.id}&tipo=eq.${tipo}`);
      if (ya.length) return err(res, 400, `Ya estás en un ${NOMBRE_TIPO[tipo]}. Sal de él para crear otro.`);
      let g;
      try { [g] = await sb('grupos', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ tipo, nombre, etiqueta: etiquetaValida(b.etiqueta), lider: u.id }) }); }
      catch (e) { return err(res, 400, JSON.stringify(e.detalle || '').includes('grupos_nombre_unico') ? 'Ese nombre ya existe. Prueba otro.' : 'No se pudo crear. Inténtalo de nuevo.'); }
      try { await entrar(g, u.id, 'lider'); } catch (e) { await sb(`grupos?id=eq.${g.id}`, { method: 'DELETE' }); return err(res, 400, motivo(e, g)); }
      return res.status(200).json({ activo: true, ok: true, grupo: await grupoCompleto(g.id) });
    }
    const leerGrupo = async (id) => (esId(id) ? (await sb(`grupos?select=id,tipo,nombre,lider&id=eq.${id}`))[0] : null);
    if (b.accion === 'grupo-invitar') {
      const g = await leerGrupo(b.grupo); if (!g) return err(res, 400, 'Grupo desconocido.');
      if (g.lider !== u.id) return err(res, 403, 'Solo quien lidera puede invitar.');
      const j = String(b.jugador || '').trim();
      const [otro] = esId(j) ? await sb(`perfiles?select=id,tipo&id=eq.${j}`) : await sb(`perfiles?select=id,tipo&nombre_visible=ilike.${literal(j)}&limit=1`);
      if (!otro) return err(res, 400, 'No encontramos ese jugador. Revisa el nombre.');
      if (otro.id === u.id) return err(res, 400, 'Ya estás en tu grupo.');
      if (otro.tipo === 'nino') return err(res, 400, 'Las cuentas de niño no pueden unirse a equipos ni clanes.');
      const ya = await sb(`grupo_miembros?select=grupo_id&usuario_id=eq.${otro.id}&tipo=eq.${g.tipo}`);
      if (ya.length) return err(res, 400, `Esa cuenta ya está en un ${NOMBRE_TIPO[g.tipo]}.`);
      const m = await sb(`grupo_miembros?select=usuario_id&grupo_id=eq.${g.id}`);
      if (m.length >= CUPO[g.tipo]) return err(res, 400, motivo({ detalle: 'grupo lleno' }, g));
      try { await sb('grupo_solicitudes', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ grupo_id: g.id, usuario_id: otro.id, tipo: 'invitacion', de: u.id }) }); }
      catch (_) { return err(res, 400, 'Ya hay una invitación o solicitud pendiente con esa cuenta.'); }
      return res.status(200).json({ activo: true, ok: true });
    }
    if (b.accion === 'grupo-pedir') {
      const g = await leerGrupo(b.grupo); if (!g) return err(res, 400, 'Grupo desconocido.');
      const ya = await sb(`grupo_miembros?select=grupo_id&usuario_id=eq.${u.id}&tipo=eq.${g.tipo}`);
      if (ya.length) return err(res, 400, `Ya estás en un ${NOMBRE_TIPO[g.tipo]}.`);
      try { await sb('grupo_solicitudes', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ grupo_id: g.id, usuario_id: u.id, tipo: 'solicitud', de: u.id }) }); }
      catch (_) { return err(res, 400, 'Ya tienes una invitación o solicitud pendiente con ese grupo.'); }
      return res.status(200).json({ activo: true, ok: true });
    }
    if (b.accion === 'grupo-responder' || b.accion === 'grupo-cancelar') {
      const id = Number(b.solicitud); if (!Number.isInteger(id)) return err(res, 400, 'Solicitud desconocida.');
      const [s] = await sb(`grupo_solicitudes?select=id,grupo_id,usuario_id,tipo,de,estado&id=eq.${id}`);
      if (!s || s.estado !== 'pendiente') return err(res, 400, 'Esa solicitud ya no está pendiente.');
      const g = await leerGrupo(s.grupo_id); if (!g) return err(res, 400, 'Grupo desconocido.');
      const cerrar = (estado) => sb(`grupo_solicitudes?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado, resuelto: new Date().toISOString() }) });
      if (b.accion === 'grupo-cancelar') {
        if (s.de !== u.id) return err(res, 403, 'Solo quien la envió puede cancelarla.');
        await cerrar('cancelada'); return res.status(200).json({ activo: true, ok: true });
      }
      // Una invitación la responde quien fue invitado; una solicitud, quien lidera el grupo.
      const puede = s.tipo === 'invitacion' ? s.usuario_id === u.id : g.lider === u.id;
      if (!puede) return err(res, 403, s.tipo === 'invitacion' ? 'Esta invitación es para otra cuenta.' : 'Solo quien lidera puede aceptar.');
      if (!b.aceptar) { await cerrar('rechazada'); return res.status(200).json({ activo: true, ok: true }); }
      try { await entrar(g, s.usuario_id); } catch (e) { return err(res, 400, motivo(e, g)); }
      await cerrar('aceptada');
      return res.status(200).json({ activo: true, ok: true, grupo: await grupoCompleto(g.id) });
    }
    if (b.accion === 'grupo-salir' || b.accion === 'grupo-quitar') {
      const g = await leerGrupo(b.grupo); if (!g) return err(res, 400, 'Grupo desconocido.');
      const quien = b.accion === 'grupo-salir' ? u.id : String(b.jugador || '');
      if (b.accion === 'grupo-quitar' && (g.lider !== u.id || !esId(quien) || quien === u.id)) return err(res, 403, 'Solo quien lidera puede quitar a alguien.');
      await sb(`grupo_miembros?grupo_id=eq.${g.id}&usuario_id=eq.${quien}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
      if (quien === g.lider) {
        // Si se va quien lidera, lidera quien lleva más tiempo; si no queda nadie, el grupo se cierra.
        const [sig] = await sb(`grupo_miembros?select=usuario_id&grupo_id=eq.${g.id}&order=unido.asc&limit=1`);
        if (sig) {
          await sb(`grupos?id=eq.${g.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ lider: sig.usuario_id }) });
          await sb(`grupo_miembros?grupo_id=eq.${g.id}&usuario_id=eq.${sig.usuario_id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ rol: 'lider' }) });
        } else await sb(`grupos?id=eq.${g.id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
      }
      return res.status(200).json({ activo: true, ok: true });
    }
    return err(res, 400, 'Acción desconocida.');
  } catch (_) { return res.status(200).json({ activo: false, error: 'No se pudo completar. Inténtalo de nuevo.' }); }
}
