// Buzón de cartas: los jugadores escriben al equipo, con hasta 3 imágenes PNG o JPG. Tabla, almacén y topes: supabase/cartas.sql.
//   GET  /api/creadores?carta=mias                    → tus cartas
//   GET  /api/creadores?carta=imagen&id=…&n=0         → una imagen, solo para quien la mandó y el equipo. No hay enlaces que se puedan pasar.
//   POST /api/creadores { accion: 'carta-enviar', clave, texto, imagenes: [base64] }
//                       { accion: 'carta-lista', estado, antes } → la bandeja (equipo)
//                       { accion: 'carta-leida', id, leida }     → equipo
//                       { accion: 'carta-borrar', id }           → solo fundadores: carta e imágenes
// Las cuentas de niño escriben, pero no mandan imágenes.
import { sb, bajarArchivo, subirArchivo, borrarArchivos } from './supabase.js';
import { permisosDe } from './permisos.js';
import { limpiarImagen } from './imagenes.js';
import { LIMITES, limpiarTexto } from '../../comun/buzon-reglas.js';

const CAJA = 'cartas'; const POR_HOJA = 20; const ES_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const falta = (e) => e && (e.estado === 404 || /PGRST20[245]|42883|42P01/.test(JSON.stringify(e.detalle || '')));
const rutas = (c) => (c.imagenes || []).map((x, k) => `${c.id}/${k}.${x.t}`);
const vista = (c) => ({ id: c.id, texto: c.texto, creado: c.creado, imagenes: (c.imagenes || []).map((x) => ({ w: x.w, h: x.h })) });
const NO = {
  nino: [403, 'Las cuentas de niño mandan solo texto.'], tope: [429, `Ya mandaste ${LIMITES.porDia} cartas en 24 horas. Escríbenos mañana.`],
  lleno: [429, 'El buzón recibió muchas cartas hoy. Inténtalo mañana.'], sin_espacio: [429, 'Hoy ya no caben más imágenes. Manda tu carta sin ellas.'],
};

export const cartasNuevas = async () => { try { return (await sb('cartas?select=id&estado=eq.nueva&limit=100')).length; } catch { return 0; } };

// Borra las cartas de hace más de un año y las que se quedaron a medio mandar. La corre el cron diario.
export async function limpiarCartas(ahora = Date.now()) {
  const antes = (ms) => new Date(ahora - ms).toISOString(); let n = 0;
  try {
    for (const filtro of [`creado=lt.${antes(365 * 864e5)}`, `estado=eq.subiendo&creado=lt.${antes(36e5)}`]) {
      for (const c of await sb(`cartas?select=id,imagenes&${filtro}&order=creado.asc&limit=200`)) { await borrar(c); n += 1; }
    }
  } catch { /* sin tabla, o el almacén no respondió: mañana sigue */ }
  return n;
}
async function borrar(c) {
  if (rutas(c).length) await borrarArchivos(CAJA, rutas(c)); // primero las imágenes: si falla, la carta sigue ahí para reintentar
  await sb(`cartas?id=eq.${c.id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
}

async function enviar(res, u, b) {
  const mal = (estado, error) => res.status(estado).json({ error });
  const clave = String(b.clave || ''); if (!ES_ID.test(clave)) return mal(400, 'Vuelve a abrir el buzón e inténtalo de nuevo.');
  const texto = limpiarTexto(b.texto);
  if ([...texto].length < LIMITES.min) return mal(400, 'Cuéntanos un poco más.');
  if ([...texto].length > LIMITES.max) return mal(400, `Tu carta puede tener hasta ${LIMITES.max} letras.`);
  const crudas = Array.isArray(b.imagenes) ? b.imagenes : []; if (crudas.length > LIMITES.imagenes) return mal(400, `Puedes mandar hasta ${LIMITES.imagenes} imágenes.`);
  const imagenes = [];
  for (const x of crudas) {
    if (typeof x !== 'string' || x.length > LIMITES.peso * 1.4) return mal(400, 'Una imagen pesa de más.');
    const i = limpiarImagen(Buffer.from(x, 'base64')); if (!i) return mal(400, 'Solo imágenes PNG, JPG o JPEG.');
    if (i.datos.length > LIMITES.peso) return mal(400, 'Una imagen pesa de más.');
    imagenes.push(i);
  }
  const r = await sb('rpc/apartar_carta', { method: 'POST', body: JSON.stringify({ p_usuario: u.id, p_clave: clave, p_texto: texto, p_imagenes: imagenes.map((i) => ({ t: i.tipo, b: i.datos.length, w: i.w, h: i.h })) }) });
  if (NO[r.estado]) return mal(...NO[r.estado]);
  if (r.estado === 'ok') {
    // Se espera a que terminen todas, también si una falla: así no queda ninguna suelta en el almacén.
    const subidas = await Promise.allSettled(imagenes.map((i, k) => subirArchivo(CAJA, `${r.id}/${k}.${i.tipo}`, i.datos, i.mime)));
    if (subidas.some((x) => x.status === 'rejected')) { await borrar({ id: r.id, imagenes: imagenes.map((i) => ({ t: i.tipo })) }).catch(() => {}); return mal(502, 'No se pudieron subir las imágenes. Inténtalo de nuevo.'); }
    const lista = await sb(`cartas?id=eq.${r.id}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ estado: 'nueva' }) });
    if (!lista.length) return mal(502, 'No se pudo enviar. Inténtalo de nuevo.'); // otro intento de la misma carta falló y la quitó
  }
  return res.status(200).json({ activo: true, ok: true });
}

export async function cartas(req, res, u) {
  const mal = (estado, error) => res.status(estado).json({ error });
  if (!u) return mal(401, 'Entra a tu cuenta para usar el buzón.');
  const b = req.body || {}; const q = req.query || {};
  try {
    if (req.method === 'GET' && q.carta === 'mias') {
      const [[yo], mias] = await Promise.all([sb(`perfiles?select=tipo&id=eq.${u.id}`), sb(`cartas?select=id,texto,imagenes,creado&usuario_id=eq.${u.id}&estado=neq.subiendo&order=creado.desc&limit=${POR_HOJA}`)]);
      return res.status(200).json({ activo: true, nino: !yo || yo.tipo === 'nino', cartas: mias.map(vista) });
    }
    if (req.method === 'GET' && q.carta === 'imagen') {
      const n = Number(q.n); const [c] = ES_ID.test(String(q.id)) ? await sb(`cartas?select=id,usuario_id,imagenes&id=eq.${q.id}&estado=neq.subiendo`) : [];
      const i = c && Number.isInteger(n) && c.imagenes[n];
      if (!i || (c.usuario_id !== u.id && !(await permisosDe(u)).admin)) return mal(404, 'Esa imagen no está.');
      const datos = await bajarArchivo(CAJA, rutas(c)[n]);
      res.setHeader('Content-Type', i.t === 'png' ? 'image/png' : 'image/jpeg'); res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      return res.status(200).send(datos);
    }
    if (req.method !== 'POST') return mal(400, 'Acción desconocida.');
    if (b.accion === 'carta-enviar') return await enviar(res, u, b);
    const yo = await permisosDe(u); if (!yo.admin) return mal(403, 'Solo el equipo de Génesis lee el buzón.');
    if (b.accion === 'carta-lista') {
      const estado = b.estado === 'leida' ? 'leida' : 'nueva'; const antes = Date.parse(b.antes) ? `&creado=lt.${encodeURIComponent(String(b.antes))}` : '';
      const lista = await sb(`cartas?select=id,usuario_id,texto,imagenes,creado&estado=eq.${estado}${antes}&order=creado.desc&limit=${POR_HOJA + 1}`);
      const ids = [...new Set(lista.map((c) => c.usuario_id).filter(Boolean))]; const quien = ids.length ? await sb(`perfiles?select=id,nombre_visible,tipo&id=in.(${ids.join(',')})`) : [];
      const de = (id) => { const p = quien.find((x) => x.id === id); return p ? { id: p.id, nombre: p.nombre_visible, nino: p.tipo === 'nino' } : null; };
      return res.status(200).json({ activo: true, fundador: yo.fundador, mas: lista.length > POR_HOJA, cartas: lista.slice(0, POR_HOJA).map((c) => ({ ...vista(c), de: de(c.usuario_id) })) });
    }
    if (!ES_ID.test(String(b.id))) return mal(400, 'Carta desconocida.');
    if (b.accion === 'carta-leida') {
      await sb(`cartas?id=eq.${b.id}&estado=neq.subiendo`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(b.leida ? { estado: 'leida', leida_por: u.id } : { estado: 'nueva', leida_por: null }) });
      return res.status(200).json({ activo: true, ok: true });
    }
    if (b.accion === 'carta-borrar') {
      if (!yo.fundador) return mal(403, 'Solo los fundadores borran cartas.');
      const [c] = await sb(`cartas?select=id,imagenes&id=eq.${b.id}`); if (c) await borrar(c);
      return res.status(200).json({ activo: true, ok: true });
    }
    return mal(400, 'Acción desconocida.');
  } catch (e) {
    if (falta(e)) return res.status(200).json({ activo: true, pendiente: true });
    return mal(502, 'No hubo respuesta. Inténtalo de nuevo.');
  }
}
