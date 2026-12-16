// Catálogo de juegos de la Comunidad (juegos de afuera, no se juegan aquí): cualquiera con cuenta de adulto
// publica la ficha de un juego con el link de dónde está y el de su trailer. Cualquiera reseña (estrellas 1 a 5
// y comentario), da me gusta y marca «lo compré». Las cuentas de niño solo miran.
//   GET  ?catalogo=1[&buscar=&orden=recientes|estrellas|gusta]   → lista
//   GET  ?catalogo=j<id>                                         → ficha con reseñas
//   POST { accion: 'cat-publicar', titulo, genero, descripcion, enlace, trailer }
//   POST { accion: 'cat-resena', juego, estrellas, texto }      (una por cuenta; se puede cambiar)
//   POST { accion: 'cat-reaccion', juego, gusta?, comprado? }
//   POST { accion: 'cat-borrar', juego } | { accion: 'cat-borrar-resena', juego, usuario }  (quien lo puso o un administrador)
import { sb } from './supabase.js';
import { permisosDe } from './permisos.js';

const esId = (x) => /^[0-9a-f-]{36}$/.test(String(x || ''));
const limpio = (x, max) => String(x || '').replace(/\s+/g, ' ').trim().slice(0, max);
const linkSeguro = (x) => {
  let t = String(x || '').trim(); if (!t) return null;
  if (!/^[a-z]+:\/\//i.test(t)) t = `https://${t}`;
  try { const u = new URL(t); if (u.protocol !== 'https:' || u.username || u.password || !u.hostname.includes('.') || t.length > 300) return undefined; return u.href; } catch (_) { return undefined; }
};
export const GENEROS_CAT = ['Acción', 'Aventura', 'Arcade', 'Carreras', 'Deportes', 'Estrategia', 'Lucha', 'Mundo abierto', 'Pelea', 'Plataformas', 'Puzle', 'Rol (RPG)', 'Shooter', 'Simulación', 'Terror', 'Mesa', 'Otro'];
const err = (res, estado, error) => res.status(estado).json({ error });

async function resumenes(ids) {
  if (!ids.length) return {};
  const [res, rea] = await Promise.all([
    sb(`cat_resenas?select=juego_id,estrellas&juego_id=in.(${ids.join(',')})`),
    sb(`cat_reacciones?select=juego_id,gusta,comprado&juego_id=in.(${ids.join(',')})`),
  ]);
  const r = Object.fromEntries(ids.map((i) => [i, { resenas: 0, estrellas: 0, gusta: 0, comprado: 0 }]));
  for (const x of res) { r[x.juego_id].resenas += 1; r[x.juego_id].estrellas += x.estrellas; }
  for (const x of rea) { if (x.gusta) r[x.juego_id].gusta += 1; if (x.comprado) r[x.juego_id].comprado += 1; }
  for (const k of ids) r[k].promedio = r[k].resenas ? Math.round((r[k].estrellas / r[k].resenas) * 10) / 10 : null;
  return r;
}
async function nombres(ids) {
  if (!ids.length) return {};
  const f = await sb(`perfiles?select=id,nombre_visible&id=in.(${ids.join(',')})`);
  return Object.fromEntries(f.map((x) => [x.id, x.nombre_visible]));
}

export async function catalogo(req, res, u) {
  const yo = u ? (await sb(`perfiles?select=tipo&id=eq.${u.id}`))[0] : null;
  const nino = Boolean(yo && yo.tipo === 'nino');
  try {
    if (req.method === 'GET') {
      const q = req.query || {};
      // ?catalogo=1 es la lista; ?catalogo=j<id> es la ficha de un juego.
      const ficha = /^j(\d+)$/.exec(String(q.catalogo || ''));
      const id = ficha ? Number(ficha[1]) : null;
      if (id) {
        const [j] = await sb(`cat_juegos?select=id,autor,titulo,genero,descripcion,enlace,trailer,creado&id=eq.${id}`);
        if (!j) return err(res, 404, 'Ese juego ya no está en el catálogo.');
        const resenas = await sb(`cat_resenas?select=usuario_id,estrellas,texto,actualizado&juego_id=eq.${id}&order=actualizado.desc&limit=100`);
        const n = await nombres([...new Set([j.autor, ...resenas.map((r) => r.usuario_id)])]);
        const mia = u ? await sb(`cat_reacciones?select=gusta,comprado&juego_id=eq.${id}&usuario_id=eq.${u.id}`) : [];
        const admin = u ? (await permisosDe(u)).admin : false;
        return res.status(200).json({
          activo: true, juego: { ...j, autorNombre: n[j.autor] || 'Jugador', ...(await resumenes([id]))[id] },
          resenas: resenas.map((r) => ({ usuario: r.usuario_id, nombre: n[r.usuario_id] || 'Jugador', estrellas: r.estrellas, texto: r.texto, fecha: r.actualizado })),
          mio: { gusta: Boolean(mia[0] && mia[0].gusta), comprado: Boolean(mia[0] && mia[0].comprado), resena: resenas.find((r) => u && r.usuario_id === u.id) || null },
          puedoBorrar: Boolean(u && (u.id === j.autor || admin)), admin, nino, cuenta: Boolean(u),
        });
      }
      const buscar = limpio(q.buscar, 40).replace(/[%*,()]/g, '');
      const filtro = buscar.length >= 2 ? `&titulo=ilike.*${encodeURIComponent(buscar)}*` : '';
      const juegos = await sb(`cat_juegos?select=id,autor,titulo,genero,enlace,trailer,creado${filtro}&order=creado.desc&limit=200`);
      const r = await resumenes(juegos.map((j) => j.id));
      const n = await nombres([...new Set(juegos.map((j) => j.autor))]);
      let lista = juegos.map((j) => ({ ...j, autorNombre: n[j.autor] || 'Jugador', ...r[j.id] }));
      if (q.orden === 'estrellas') lista.sort((a, b) => (b.promedio || 0) - (a.promedio || 0) || b.resenas - a.resenas);
      if (q.orden === 'gusta') lista.sort((a, b) => b.gusta - a.gusta);
      return res.status(200).json({ activo: true, juegos: lista, generos: GENEROS_CAT, cuenta: Boolean(u), nino });
    }
    if (!u) return err(res, 401, 'Entra a tu cuenta para participar en el catálogo.');
    if (nino) return err(res, 403, 'Las cuentas de niño pueden ver el catálogo, pero no publicar ni comentar.');
    const b = req.body || {};
    if (b.accion === 'cat-publicar') {
      const titulo = limpio(b.titulo, 60); if (titulo.length < 2) return err(res, 400, 'Escribe el nombre del juego.');
      const enlace = linkSeguro(b.enlace); const trailer = linkSeguro(b.trailer);
      if (enlace === undefined || trailer === undefined) return err(res, 400, 'Los links deben empezar con https://');
      if (!enlace) return err(res, 400, 'Pon el link de dónde está el juego (tienda o página oficial).');
      const genero = GENEROS_CAT.includes(b.genero) ? b.genero : 'Otro';
      const hoy = new Date(Date.now() - 864e5).toISOString();
      if ((await sb(`cat_juegos?select=id&autor=eq.${u.id}&creado=gte.${hoy}`)).length >= 5) return err(res, 429, 'Ya publicaste 5 juegos hoy.');
      try {
        const [j] = await sb('cat_juegos', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ autor: u.id, titulo, genero, descripcion: limpio(b.descripcion, 500) || null, enlace, trailer }) });
        return res.status(200).json({ activo: true, ok: true, id: j.id });
      } catch (e) { return err(res, 400, JSON.stringify(e.detalle || '').includes('cat_juegos_titulo') ? 'Ese juego ya está en el catálogo. Búscalo y deja tu reseña.' : 'No se pudo publicar. Inténtalo de nuevo.'); }
    }
    const juego = Number(b.juego);
    if (!Number.isInteger(juego)) return err(res, 400, 'Juego desconocido.');
    const [j] = await sb(`cat_juegos?select=id,autor&id=eq.${juego}`); if (!j) return err(res, 400, 'Ese juego ya no está en el catálogo.');
    if (b.accion === 'cat-resena') {
      const estrellas = Number(b.estrellas); if (![1, 2, 3, 4, 5].includes(estrellas)) return err(res, 400, 'Elige de 1 a 5 estrellas.');
      await sb('cat_resenas?on_conflict=juego_id,usuario_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ juego_id: juego, usuario_id: u.id, estrellas, texto: limpio(b.texto, 600) || null, actualizado: new Date().toISOString() }) });
      return res.status(200).json({ activo: true, ok: true });
    }
    if (b.accion === 'cat-reaccion') {
      const [a] = await sb(`cat_reacciones?select=gusta,comprado&juego_id=eq.${juego}&usuario_id=eq.${u.id}`);
      const fila = { juego_id: juego, usuario_id: u.id, gusta: b.gusta === undefined ? Boolean(a && a.gusta) : Boolean(b.gusta), comprado: b.comprado === undefined ? Boolean(a && a.comprado) : Boolean(b.comprado) };
      await sb('cat_reacciones?on_conflict=juego_id,usuario_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(fila) });
      return res.status(200).json({ activo: true, ok: true, ...fila });
    }
    if (b.accion === 'cat-borrar' || b.accion === 'cat-borrar-resena') {
      const admin = (await permisosDe(u)).admin;
      if (b.accion === 'cat-borrar') {
        if (j.autor !== u.id && !admin) return err(res, 403, 'Solo quien lo publicó o un administrador puede quitarlo.');
        await sb(`cat_juegos?id=eq.${juego}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
      } else {
        const quien = esId(b.usuario) ? b.usuario : u.id;
        if (quien !== u.id && !admin) return err(res, 403, 'Solo quien la escribió o un administrador puede quitarla.');
        await sb(`cat_resenas?juego_id=eq.${juego}&usuario_id=eq.${quien}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
      }
      return res.status(200).json({ activo: true, ok: true });
    }
    return err(res, 400, 'Acción desconocida.');
  } catch (_) { return res.status(200).json({ activo: false, error: 'El catálogo no está disponible ahora.' }); }
}
