// Videos de YouTube en TV: Canal oficial y Creadores. Los elige un fundador en Equipo › Videos; nada entra solo.
//   GET  /api/tabla?tipo=videos           → las dos filas (público)
//   GET  /api/tabla?tipo=miniatura&v=<id> → la imagen de un video de la lista, para no conectar a nadie con YouTube hasta que toca un video
//   POST /api/creadores { accion: 'video-…' } → lista, agregar, primero, mover, quitar (solo fundadores)
// El título y el canal se piden a YouTube una vez, al agregarlo (oEmbed: sin clave ni cuota). Tabla: supabase/videos.sql.
import { hayBaseDeDatos, sb } from './supabase.js';
import { permisosDe } from './permisos.js';
import { EJEMPLOS } from './videos-ejemplo.js';

export const FILAS = ['oficial', 'creadores'];
export const POR_FILA = 12; // los que se ven en TV
const MAX = 100; // los que caben en total
const CAMPOS = 'id,youtube,fila,titulo,canal,vertical';
const faltaTabla = (e) => Boolean(e && (e.estado === 404 || /PGRST205|42P01/.test(JSON.stringify(e.detalle || ''))));
const enVistaPrevia = () => process.env.VERCEL_ENV === 'preview';

// El código de 11 letras de un enlace de YouTube; null si no es de un video.
export function videoDe(valor) {
  const t = String(valor || '').trim(); if (!t || t.length > 300) return null;
  let u; try { u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.port) return null;
  const sitio = u.hostname.toLowerCase().replace(/^(www|m|music)\./, ''); const [a, b] = u.pathname.split('/').filter(Boolean);
  const id = sitio === 'youtu.be' ? a : sitio !== 'youtube.com' ? null : a === 'watch' ? u.searchParams.get('v') : ['shorts', 'live', 'embed'].includes(a) ? b : null;
  return /^[A-Za-z0-9_-]{11}$/.test(id || '') ? { id, vertical: a === 'shorts' && sitio === 'youtube.com' } : null;
}
// Título y canal, o { error } con lo que hay que decirle a la persona.
export async function datosDeYouTube({ id, vertical }) {
  const enlace = vertical ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`;
  let r; try { r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(enlace)}`, { signal: AbortSignal.timeout(6000) }); }
  catch { return { error: 'YouTube no respondió. Inténtalo de nuevo.' }; }
  if (r.status === 401 || r.status === 403) return { error: 'Ese video es privado o su dueño no deja verlo fuera de YouTube.' };
  if (r.status === 400 || r.status === 404) return { error: 'YouTube no encuentra ese video.' };
  const d = r.ok ? await r.json().catch(() => null) : null;
  if (!d || typeof d.title !== 'string') return { error: 'YouTube no respondió. Inténtalo de nuevo.' };
  return { titulo: d.title.trim().slice(0, 120) || 'Video', canal: String(d.author_name || '').trim().slice(0, 80) };
}

const paraVer = (filas) => Object.fromEntries(FILAS.map((f) => [f, filas.filter((x) => x.fila === f).slice(0, POR_FILA).map(({ youtube, titulo, canal, vertical }) => ({ v: youtube, titulo, canal, vertical }))]));
// Mientras no exista la tabla, la vista previa enseña videos de ejemplo; la oficial, nada.
async function ejemplos() { return Promise.all(EJEMPLOS.map(async (x) => { const d = await datosDeYouTube({ id: x.youtube, vertical: x.vertical }); return d.error ? x : { ...x, ...d }; })); }
export async function videosTV() {
  if (!hayBaseDeDatos()) return { activa: false, ...paraVer([]) };
  try { return { activa: true, ...paraVer(await sb(`videos_tv?select=${CAMPOS}&order=orden.desc&limit=${MAX}`)) }; }
  catch (e) {
    if (!faltaTabla(e)) throw e;
    return enVistaPrevia() ? { activa: true, ejemplo: true, ...paraVer(await ejemplos()) } : { activa: false, ...paraVer([]) };
  }
}
export async function miniatura(req, res) {
  const v = String((req.query || {}).v || ''); const no = () => { res.setHeader('Cache-Control', 's-maxage=60'); return res.status(404).json({ error: 'Sin imagen' }); };
  if (!/^[A-Za-z0-9_-]{11}$/.test(v) || !hayBaseDeDatos()) return no();
  let esta = false;
  try { esta = (await sb(`videos_tv?select=id&youtube=eq.${v}`)).length > 0; } catch (e) { esta = faltaTabla(e) && enVistaPrevia() && EJEMPLOS.some((x) => x.youtube === v); }
  if (!esta) return no();
  try {
    const r = await fetch(`https://i.ytimg.com/vi/${v}/hqdefault.jpg`, { signal: AbortSignal.timeout(6000) });
    if (!r.ok || !/^image\/jpeg/.test(r.headers.get('content-type') || '')) return no();
    const imagen = Buffer.from(await r.arrayBuffer());
    res.setHeader('Content-Type', 'image/jpeg'); res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
    return res.status(200).send(imagen);
  } catch { return no(); }
}

// Equipo › Videos.
export async function videos(req, res, u) {
  if (!(await permisosDe(u)).fundador) return res.status(403).json({ error: 'Solo los fundadores eligen los videos.' });
  const b = req.body || {}; const mal = (error) => res.status(400).json({ error });
  const lista = async () => res.status(200).json({ activo: true, videos: await sb(`videos_tv?select=${CAMPOS}&order=orden.desc&limit=${MAX}`) });
  try {
    if (b.accion === 'video-lista') return await lista();
    if (b.accion === 'video-agregar') {
      const v = videoDe(b.enlace); if (!v) return mal('Pega el enlace de un video de YouTube.');
      if (!FILAS.includes(b.fila)) return mal('Elige en qué fila va.');
      const hay = await sb(`videos_tv?select=youtube&limit=${MAX}`);
      if (hay.some((x) => x.youtube === v.id)) return mal('Ese video ya está en la lista.');
      if (hay.length >= MAX) return mal(`Caben ${MAX} videos. Quita alguno primero.`);
      const d = await datosDeYouTube(v); if (d.error) return mal(d.error);
      try { await sb('videos_tv', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ youtube: v.id, vertical: v.vertical, fila: b.fila, ...d, orden: Date.now(), creado_por: u.id }) }); }
      catch (e) { if (e.estado === 409) return mal('Ese video ya está en la lista.'); throw e; }
      return await lista();
    }
    const id = Number(b.id); if (!Number.isInteger(id) || id < 1) return mal('Video desconocido.');
    const uno = `videos_tv?id=eq.${id}`; const cambia = (x) => sb(uno, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(x) });
    if (b.accion === 'video-primero') await cambia({ orden: Date.now() });
    else if (b.accion === 'video-mover') { if (!FILAS.includes(b.fila)) return mal('Elige en qué fila va.'); await cambia({ fila: b.fila, orden: Date.now() }); }
    else if (b.accion === 'video-quitar') await sb(uno, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
    else return mal('Acción desconocida.');
    return await lista();
  } catch (e) {
    if (faltaTabla(e)) return res.status(200).json({ activo: true, pendiente: true });
    return res.status(200).json({ activo: false, error: 'Los videos no están disponibles ahora.' });
  }
}
