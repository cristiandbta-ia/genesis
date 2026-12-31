// Arte (imágenes JPG) y audio (MP3) a la venta por copias: roles Pegaso y Nigromante. Desde nivel 16; niños no.
// El equipo aprueba cada obra antes de que se venda. Cada copia comprada es un objeto en la bolsa del Bazar;
// cada copia es un coleccionable numerado (ejemplar 7/100, código GEN-P12-7) y en cada reventa el autor recibe el 5 %
// (lo hace la base en baz_comprar; en la primera venta no hay regalía). Del audio solo se oye una muestra de 30 s.
//   GET  ?arte=1                    → obras a la venta (con imagen o muestra)
//   GET  ?arte=mias                 → tus obras y cuántas vendiste
//   GET  ?arte=muestra&id=          → los primeros 30 segundos del audio (sin el archivo completo)
//   GET  ?arte=mini&id=             → miniatura cuadrada de una imagen, para la repisa de quien la compró
//   GET  ?arte=archivo&id=          → el archivo completo, solo si tienes una copia o eres su autor
//   POST { accion: 'arte-subir', tipo, nombre, descripcion, copias, precio, bytes, duracion } → enlace para subir (se vende solo en plata)
//   POST { accion: 'arte-listo', id } → el archivo subió: se revisa que sea JPG o MP3 y pasa a revisión del equipo
//   POST { accion: 'arte-comprar', id } → compras una copia al autor
//   POST { accion: 'arte-retirar', id } → el autor deja de venderla (las copias vendidas siguen en sus bolsas)
//   POST { accion: 'arte-revisar', id, decision, nota } → solo el equipo
import { sb, enlaceSubida, enlaceLectura } from './supabase.js';
import { permisosDe } from './permisos.js';
import { miniatura } from './miniatura.js';
import { MONEDAS_BAZAR, SOLO_PLATA } from './bazar.js';
import { cambiarProgresoDe, ahoraMexico } from './progreso.js';
import { nivelDe, registrarObraEnVenta, registrarVentaArte, registrarCompraBazar } from '../../comun/progreso.js';

export const NIVEL_ARTE = 16;
export const LIMITES = { imagen: { mime: 'image/jpeg', ext: 'jpg', bytes: 5 * 1024 * 1024 }, audio: { mime: 'audio/mpeg', ext: 'mp3', bytes: 10 * 1024 * 1024, segundos: 300 } };
const MUESTRA = 30;
const limpio = (x, max) => String(x || '').replace(/\s+/g, ' ').trim().slice(0, max);
const err = (res, estado, error) => res.status(estado).json({ error });
// Rareza del objeto según cuántas copias hay: una sola es única.
export const rarezaPorCopias = (n) => (n <= 1 ? 'legendaria' : n <= 10 ? 'epica' : n <= 100 ? 'rara' : 'poco-comun');

async function nombres(ids) {
  if (!ids.length) return {};
  const f = await sb(`perfiles?select=id,nombre_visible&id=in.(${ids.join(',')})`);
  return Object.fromEntries(f.map((x) => [x.id, x.nombre_visible]));
}
const verImagen = (o) => (o.tipo === 'imagen' && o.archivo ? enlaceLectura('obras', o.archivo, 900).catch(() => null) : null);
// Serie de la obra: cada ejemplar suma su número (GEN-P12-7). P = imagen (Pegaso), N = audio (Nigromante).
const serieDe = (o) => `GEN-${o.tipo === 'audio' ? 'N' : 'P'}${o.id}`;
const publica = async (o, n) => ({ serie: serieDe(o), siguiente: o.vendidas < o.copias ? o.vendidas + 1 : null,
  id: o.id, tipo: o.tipo, nombre: o.nombre, descripcion: o.descripcion, duracion: o.duracion, copias: o.copias, vendidas: o.vendidas,
  moneda: o.moneda, precio: Number(o.precio), autor: o.autor, autorNombre: n[o.autor] || 'Jugador', estado: o.estado, nota: o.estado === 'rechazada' ? o.nota : undefined,
  imagen: await verImagen(o), muestra: o.tipo === 'audio' ? `/api/creadores?arte=muestra&id=${o.id}` : null,
});
// Lee los primeros bytes del archivo subido para saber qué es de verdad.
async function primerosBytes(ruta, hasta) {
  const url = await enlaceLectura('obras', ruta, 120);
  const r = await fetch(url, { headers: { Range: `bytes=0-${hasta - 1}` } });
  if (!r.ok && r.status !== 206) throw new Error('archivo');
  const total = Number((r.headers.get('content-range') || '').split('/')[1]) || Number(r.headers.get('content-length')) || 0;
  return { datos: Buffer.from(await r.arrayBuffer()), total };
}
const esJpg = (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
const esMp3 = (b) => b.length > 3 && ((b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0));

// Las imágenes que compraste, para tu repisa (los audios no van ahí): id «inv-<pieza>», como las calabazas. Al venderla deja de ser tuya y sale sola.
// Las cuentas de niño no compran obras, así que tampoco las muestran.
export async function obrasDe(uid) {
  try {
    const filas = await sb(`inventario?select=id,objeto,ejemplar&dueno=eq.${uid}&objeto=like.arte-*&order=obtenido.desc&limit=100`);
    if (!filas.length) return [];
    const [yo] = await sb(`perfiles?select=tipo&id=eq.${uid}`); if (!yo || yo.tipo === 'nino') return [];
    const obras = await sb(`arte_obras?select=id,objeto,nombre,tipo,copias,autor&tipo=eq.imagen&objeto=in.(${[...new Set(filas.map((x) => x.objeto))].join(',')})`);
    const n = await nombres([...new Set(obras.map((o) => o.autor))]);
    return filas.flatMap((x) => {
      const o = obras.find((y) => y.objeto === x.objeto); if (!o) return [];
      return [{ id: `inv-${x.id}`, nombre: o.nombre, icono: '', dibujo: { tipo: 'arte', obra: o.id }, descripcion: `${o.nombre}, de ${n[o.autor] || 'Jugador'}${x.ejemplar ? ` · ${x.ejemplar} de ${o.copias}` : ''}` }];
    });
  } catch (_) { return []; }
}

export async function arte(req, res, u) {
  const q = req.query || {};
  try {
    // Muestra de 30 segundos del audio: se corta en el servidor, así el archivo completo nunca sale.
    if (req.method === 'GET' && q.arte === 'muestra') {
      const id = Number(q.id); if (!Number.isInteger(id)) return err(res, 400, 'Audio desconocido.');
      const [o] = await sb(`arte_obras?select=id,tipo,archivo,bytes,duracion,estado,autor&id=eq.${id}`);
      if (!o || o.tipo !== 'audio' || !o.archivo) return err(res, 404, 'Audio desconocido.');
      const admin = u ? (await permisosDe(u)).admin : false;
      if (o.estado !== 'aprobada' && !(u && (u.id === o.autor || admin))) return err(res, 404, 'Audio desconocido.');
      const porSegundo = o.bytes && o.duracion ? o.bytes / o.duracion : 40000;
      const corte = Math.min(o.bytes || Infinity, Math.ceil(porSegundo * MUESTRA), 4 * 1024 * 1024);
      const { datos } = await primerosBytes(o.archivo, corte);
      res.setHeader('Content-Type', 'audio/mpeg'); res.setHeader('Cache-Control', 'private, max-age=300');
      res.setHeader('Content-Disposition', 'inline'); res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.status(200).send(datos);
    }
    if (req.method === 'GET' && q.arte === 'mini') {
      const id = Number(q.id); const [o] = Number.isInteger(id) ? await sb(`arte_obras?select=tipo,archivo,estado&id=eq.${id}`) : [];
      if (!o || o.tipo !== 'imagen' || !o.archivo || !['aprobada', 'retirada'].includes(o.estado)) return err(res, 404, 'Imagen desconocida.');
      const r = await fetch(await enlaceLectura('obras', o.archivo, 120)); const mini = r.ok ? miniatura(Buffer.from(await r.arrayBuffer())) : null;
      if (!mini) return err(res, 404, 'Imagen desconocida.');
      res.setHeader('Content-Type', 'image/png'); res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400'); res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.status(200).send(mini);
    }
    if (req.method === 'GET' && q.arte === 'archivo') {
      if (!u) return err(res, 401, 'Entra a tu cuenta.');
      const id = Number(q.id); const [o] = Number.isInteger(id) ? await sb(`arte_obras?select=id,autor,objeto,archivo&id=eq.${id}`) : [];
      if (!o || !o.archivo) return err(res, 404, 'Obra desconocida.');
      const mia = o.autor === u.id || (o.objeto && (await sb(`inventario?select=id&objeto=eq.${o.objeto}&dueno=eq.${u.id}&limit=1`)).length);
      if (!mia) return err(res, 403, 'Solo quien tiene una copia puede abrir el archivo completo.');
      return res.status(200).json({ activo: true, url: await enlaceLectura('obras', o.archivo, 600) });
    }
    if (req.method === 'GET') {
      if (q.arte === 'mias') {
        if (!u) return err(res, 401, 'Entra a tu cuenta.');
        const mias = await sb(`arte_obras?select=*&autor=eq.${u.id}&estado=neq.subiendo&order=creado.desc&limit=100`);
        const [prog] = await sb(`progreso?select=xp&usuario_id=eq.${u.id}`);
        const [yo] = await sb(`perfiles?select=tipo&id=eq.${u.id}`);
        const n = await nombres([u.id]);
        return res.status(200).json({ activo: true, monedas: MONEDAS_BAZAR, nivel: nivelDe(prog ? prog.xp : 0).nivel, nivelMinimo: NIVEL_ARTE, nino: Boolean(yo && yo.tipo === 'nino'), limites: LIMITES, obras: await Promise.all(mias.map((o) => publica(o, n))) });
      }
      const lista = (await sb('arte_obras?select=*&estado=eq.aprobada&order=aprobado.desc&limit=100')).filter((o) => MONEDAS_BAZAR.includes(o.moneda));
      const n = await nombres([...new Set(lista.map((o) => o.autor))]);
      return res.status(200).json({ activo: true, obras: await Promise.all(lista.map((o) => publica(o, n))) });
    }
    // ---- Acciones ----
    if (!u) return err(res, 401, 'Entra a tu cuenta.');
    const b = req.body || {};
    const [yo] = await sb(`perfiles?select=tipo&id=eq.${u.id}`);
    if (!yo) return err(res, 400, 'Cuenta desconocida.');
    if (yo.tipo === 'nino') return err(res, 403, 'Las cuentas de niño no pueden vender ni comprar arte o audio.');
    const fecha = ahoraMexico().fecha;
    if (b.accion === 'arte-subir') {
      const tipo = b.tipo === 'audio' ? 'audio' : b.tipo === 'imagen' ? 'imagen' : null; if (!tipo) return err(res, 400, 'Elige imagen o audio.');
      const [prog] = await sb(`progreso?select=xp&usuario_id=eq.${u.id}`);
      if (nivelDe(prog ? prog.xp : 0).nivel < NIVEL_ARTE) return err(res, 403, `Vender arte y audio se abre en el nivel ${NIVEL_ARTE}.`);
      const L = LIMITES[tipo];
      if (b.mime !== L.mime) return err(res, 400, tipo === 'imagen' ? 'Solo se aceptan imágenes JPG.' : 'Solo se aceptan audios MP3.');
      const bytes = Number(b.bytes); if (!(bytes > 0 && bytes <= L.bytes)) return err(res, 400, `El archivo puede pesar hasta ${L.bytes / 1024 / 1024} MB.`);
      const duracion = tipo === 'audio' ? Math.round(Number(b.duracion)) : null;
      if (tipo === 'audio' && !(duracion >= 1 && duracion <= L.segundos)) return err(res, 400, 'El audio puede durar hasta 5 minutos.');
      const nombre = limpio(b.nombre, 40); if (nombre.length < 2) return err(res, 400, 'Ponle nombre.');
      const copias = Math.round(Number(b.copias)); if (!(copias >= 1 && copias <= 1000)) return err(res, 400, 'Elige de 1 a 1000 copias.');
      const moneda = b.moneda === undefined ? 'comun' : String(b.moneda); if (!MONEDAS_BAZAR.includes(moneda)) return err(res, 400, SOLO_PLATA);
      const precio = Math.round(Number(b.precio) * 1e4) / 1e4; if (!(precio > 0 && precio <= 1e6)) return err(res, 400, 'Pon un precio mayor que 0.');
      const pend = await sb(`arte_obras?select=id&autor=eq.${u.id}&estado=in.(subiendo,revision)`);
      if (pend.length >= 10) return err(res, 429, 'Tienes 10 obras esperando revisión. Espera a que el equipo las revise.');
      const [o] = await sb('arte_obras', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ autor: u.id, tipo, nombre, descripcion: limpio(b.descripcion, 300) || null, copias, moneda, precio, bytes, duracion }) });
      const ruta = `arte/${u.id}/${o.id}.${L.ext}`;
      await sb(`arte_obras?id=eq.${o.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ archivo: ruta }) });
      return res.status(200).json({ activo: true, id: o.id, subida: await enlaceSubida('obras', ruta) });
    }
    const id = Number(b.id); if (!Number.isInteger(id)) return err(res, 400, 'Obra desconocida.');
    const [o] = await sb(`arte_obras?select=*&id=eq.${id}`); if (!o) return err(res, 400, 'Obra desconocida.');
    if (b.accion === 'arte-listo') {
      if (o.autor !== u.id || o.estado !== 'subiendo') return err(res, 400, 'Esa obra no está esperando archivo.');
      let leido;
      try { leido = await primerosBytes(o.archivo, 16); } catch (_) { return err(res, 400, 'El archivo no terminó de subir. Inténtalo de nuevo.'); }
      const L = LIMITES[o.tipo];
      const valido = o.tipo === 'imagen' ? esJpg(leido.datos) : esMp3(leido.datos);
      if (!valido || (leido.total && leido.total > L.bytes)) {
        await sb(`arte_obras?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado: 'rechazada', nota: o.tipo === 'imagen' ? 'El archivo no es un JPG válido.' : 'El archivo no es un MP3 válido.' }) });
        return err(res, 400, o.tipo === 'imagen' ? 'El archivo no es un JPG válido.' : 'El archivo no es un MP3 válido.');
      }
      await sb(`arte_obras?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado: 'revision', bytes: leido.total || o.bytes }) });
      return res.status(200).json({ activo: true, ok: true, estado: 'revision' });
    }
    if (b.accion === 'arte-comprar') {
      if (!MONEDAS_BAZAR.includes(o.moneda)) return err(res, 400, SOLO_PLATA);
      let r;
      try { r = await sb('rpc/arte_comprar', { method: 'POST', body: JSON.stringify({ p_obra: id, p_comprador: u.id }) }); }
      catch (e) {
        const t = JSON.stringify((e && e.detalle) || '');
        return err(res, 400, t.includes('fondos') ? 'No te alcanza para comprarla.' : t.includes('agotada') ? 'Ya se vendieron todas las copias.' : t.includes('propia') ? 'Es tu propia obra.' : t.includes('vendedor') ? 'No se pudo completar.' : 'Esa obra ya no está a la venta.');
      }
      const rareza = rarezaPorCopias(o.copias);
      try { await cambiarProgresoDe(u.id, (s) => { registrarCompraBazar(s, rareza, fecha); }); } catch (_) {}
      try { await cambiarProgresoDe(o.autor, (s) => registrarVentaArte(s, o.tipo, fecha)); } catch (_) {}
      return res.status(200).json({ activo: true, ok: true, compra: r });
    }
    if (b.accion === 'arte-retirar') {
      if (o.autor !== u.id) return err(res, 403, 'Solo su autor puede retirarla.');
      await sb(`arte_obras?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado: 'retirada' }) });
      return res.status(200).json({ activo: true, ok: true });
    }
    if (b.accion === 'arte-revisar') {
      if (!(await permisosDe(u)).admin) return err(res, 403, 'Solo el equipo revisa obras.');
      if (o.estado !== 'revision') return err(res, 400, 'Esa obra no está en revisión.');
      if (b.decision !== 'aprobar') {
        await sb(`arte_obras?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado: 'rechazada', nota: limpio(b.nota, 200) || 'No cumple las reglas de Génesis.' }) });
        return res.status(200).json({ activo: true, ok: true });
      }
      const objeto = `arte-${id}`;
      await sb('objetos?on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ id: objeto, juego: o.tipo === 'audio' ? 'audio' : 'arte', nombre: o.nombre, rareza: rarezaPorCopias(o.copias), descripcion: o.descripcion }) });
      await sb(`arte_obras?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado: 'aprobada', objeto, aprobado: new Date().toISOString() }) });
      try { await cambiarProgresoDe(o.autor, (s) => registrarObraEnVenta(s, o.tipo, fecha)); } catch (_) {}
      return res.status(200).json({ activo: true, ok: true });
    }
    return err(res, 400, 'Acción desconocida.');
  } catch (_) { return res.status(200).json({ activo: false, error: 'Arte y audio no está disponible ahora.' }); }
}
