// Revista de Genesis · vive dentro de /api/biblioteca (el plan de Vercel permite 12 funciones y ya están todas).
//   GET ?revista=<ruta>            → páginas armadas en el servidor: portada, sobre, anunciate, <sección>, <sección>/<artículo>,
//                                     sitemap.xml y rss.xml. /revista y /revista/* llegan aquí por vercel.json.
//   GET ?revista=_redaccion        → (con cuenta) tus artículos, formatos y, si eres del equipo, lo que espera revisión.
//   POST { accion: 'rev-guardar', id?, seccion, titulo, entrada, cuerpo, ficha, fuentes, conIA, patrocinado } → borrador
//   POST { accion: 'rev-enviar', id }            → manda el borrador a revisión (valida el formato fijo)
//   POST { accion: 'rev-revisar', id, decision: 'publicar'|'cambios', nota } → solo el equipo
//   POST { accion: 'rev-retirar', id, nota }     → solo el equipo: quita un artículo publicado
//   POST { accion: 'rev-borrar', id }            → el autor borra un borrador suyo
// Escriben: fundadores, administradores y cuentas con perfil de creador (no niños). Revisa y publica el equipo.
// Los artículos de la redacción viven en la tabla «articulos» (supabase/revista.sql). Sin esa tabla, la revista
// muestra solo los artículos del repositorio y la redacción avisa que falta activarla.
import { sb, hayBaseDeDatos } from '../supabase.js';
import { permisosDe } from '../permisos.js';
import { SECCIONES, seccionPorId, FORMATOS, LIMITES, CRITERIOS, ESCALA, EDADES, COPIAS, NOMBRE, ESPACIOS } from './config.js';
import { slugDe, enlaceSeguro } from './texto.js';
import { ARTICULOS } from './contenido.js';
import { portada, paginaSeccion, paginaArticulo, paginaSobre, paginaAnunciate, noEncontrada, sitemap, rss } from './plantilla.js';

const COLUMNAS = 'id,autor_id,seccion,slug,titulo,entrada,cuerpo,ficha,fuentes,con_ia,patrocinado,estado,nota,creado,actualizado,publicado';
const faltaTabla = (e) => e && (e.estado === 404 || /articulos/.test(JSON.stringify(e.detalle || '')) && /exist|schema cache|PGRST205/.test(JSON.stringify(e.detalle || '')));
const fechaMx = (iso) => new Date(new Date(iso).getTime() - 6 * 3600e3).toISOString().slice(0, 10);

async function nombresDe(ids) {
  const unicos = [...new Set(ids.filter(Boolean))]; if (!unicos.length) return {};
  const [cr, pf] = await Promise.all([
    sb(`creadores?select=usuario_id,nombre&usuario_id=in.(${unicos.join(',')})`).catch(() => []),
    sb(`perfiles?select=id,nombre_visible&id=in.(${unicos.join(',')})`).catch(() => []),
  ]);
  const t = Object.fromEntries(pf.map((p) => [p.id, p.nombre_visible]));
  for (const c of cr) t[c.usuario_id] = c.nombre;
  return t;
}
const aArticulo = (r, nombres) => ({
  id: r.id, slug: r.slug, seccion: r.seccion, titulo: r.titulo, entrada: r.entrada, cuerpo: r.cuerpo, ficha: r.ficha || {}, fuentes: r.fuentes || [],
  autor: nombres[r.autor_id] || 'Redacción', fecha: fechaMx(r.publicado || r.creado), actualizado: fechaMx(r.actualizado || r.publicado || r.creado),
  conIA: r.con_ia, patrocinado: r.patrocinado,
});

// Todos los publicados, del más nuevo al más viejo: los del repositorio y los de la base.
export async function publicados() {
  let deBase = [];
  if (hayBaseDeDatos()) {
    try {
      const filas = await sb(`articulos?select=${COLUMNAS}&estado=eq.publicado&order=publicado.desc&limit=300`);
      const nombres = await nombresDe(filas.map((f) => f.autor_id));
      deBase = filas.map((f) => aArticulo(f, nombres));
    } catch { deBase = []; }
  }
  return [...deBase, ...ARTICULOS].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
}

const origenDe = (req) => {
  const h = req.headers || {};
  const host = String(h['x-forwarded-host'] || h.host || 'localhost').split(',')[0].trim().replace(/[^a-z0-9.:-]/gi, '');
  const proto = String(h['x-forwarded-proto'] || 'https').split(',')[0].trim() === 'http' ? 'http' : 'https';
  return `${proto}://${host}`;
};

function enviar(res, estado, tipo, cuerpo, cache = true) {
  res.setHeader('Content-Type', tipo);
  res.setHeader('Cache-Control', cache ? 's-maxage=120, stale-while-revalidate=600' : 'no-store');
  return res.status(estado).send(cuerpo);
}

async function pagina(req, res) {
  const ruta = String(req.query.revista || '').replace(/^\/+|\/+$/g, '').toLowerCase();
  const origen = origenDe(req);
  const lista = await publicados();
  const html = 'text/html; charset=utf-8';
  if (!ruta || ruta === 'portada') return enviar(res, 200, html, portada(lista, origen));
  if (ruta === 'sobre') return enviar(res, 200, html, paginaSobre(origen));
  if (ruta === 'anunciate') return enviar(res, 200, html, paginaAnunciate(origen));
  if (ruta === 'sitemap.xml') return enviar(res, 200, 'application/xml; charset=utf-8', sitemap(lista, origen));
  if (ruta === 'rss.xml') return enviar(res, 200, 'application/rss+xml; charset=utf-8', rss(lista, origen));
  const [seccion, slug, ...mas] = ruta.split('/');
  const sec = seccionPorId(seccion);
  if (sec && !slug) return enviar(res, 200, html, paginaSeccion(sec, lista, origen));
  if (sec && slug && !mas.length) {
    const a = lista.find((x) => x.seccion === sec.id && x.slug === slug);
    if (a) return enviar(res, 200, html, paginaArticulo(a, lista, origen));
  }
  return enviar(res, 404, html, noEncontrada(origen));
}

// ---------- Redacción ----------
async function quienEscribe(u) {
  if (!u) return { puede: false };
  const p = await permisosDe(u);
  const [perfil] = await sb(`perfiles?select=tipo&id=eq.${u.id}`).catch(() => []);
  if (perfil && perfil.tipo === 'nino') return { puede: false, ...p };
  const [cr] = await sb(`creadores?select=usuario_id&usuario_id=eq.${u.id}`).catch(() => []);
  return { ...p, creador: Boolean(cr), puede: p.admin || Boolean(cr) };
}

const txt = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
function limpiarFicha(seccion, ficha) {
  const f = {}; const entrada = ficha && typeof ficha === 'object' ? ficha : {};
  for (const c of FORMATOS[seccion] || []) {
    const v = entrada[c.id];
    if (c.tipo === 'nota') { const n = Math.round(Number(v) * 2) / 2; if (v !== '' && v != null && Number.isFinite(n) && n >= 0 && n <= 10) f[c.id] = n; }
    else if (c.tipo === 'lineas') { const l = (Array.isArray(v) ? v : String(v || '').split('\n')).map((x) => txt(String(x), 140)).filter(Boolean).slice(0, c.max || 5); if (l.length) f[c.id] = l; }
    else if (c.tipo === 'select') { if (c.opciones.includes(v)) f[c.id] = v; }
    else if (c.tipo === 'enlace') { const u = enlaceSeguro(v); if (u) f[c.id] = u.slice(0, 300); }
    else if (c.tipo === 'casilla') { if (v === true) f[c.id] = true; }
    else { const t = txt(v, c.max || 200); if (t) f[c.id] = t; }
  }
  return f;
}
function limpiarFuentes(v) {
  return (Array.isArray(v) ? v : []).map((x) => ({ nombre: txt(x && x.nombre, 140), url: enlaceSeguro(x && x.url).slice(0, 400) })).filter((x) => x.url).slice(0, LIMITES.fuentes);
}
// Lo que falta para mandar a revisión.
export function faltantes(a) {
  const f = [];
  const largo = (v) => String(v || '').trim().length;
  if (largo(a.titulo) < LIMITES.titulo[0]) f.push('Título');
  if (largo(a.entrada) < LIMITES.entrada[0]) f.push('Entrada');
  if (largo(a.cuerpo) < LIMITES.cuerpo[0]) f.push(`Texto (mínimo ${LIMITES.cuerpo[0]} letras)`);
  for (const c of FORMATOS[a.seccion] || []) if (c.obligatorio && (a.ficha || {})[c.id] === undefined) f.push(c.nombre);
  if ((a.seccion === 'noticias' || a.seccion === 'eventos') && !(a.fuentes || []).length) f.push('Al menos una fuente con enlace');
  if (a.seccion === 'resenas' && a.patrocinado) f.push('Las reseñas no pueden ser patrocinadas');
  return f;
}

async function redaccion(req, res, u) {
  const q = await quienEscribe(u);
  const base = { nombre: NOMBRE, secciones: SECCIONES, formatos: FORMATOS, criterios: CRITERIOS, escala: ESCALA, edades: EDADES, copias: COPIAS, limites: LIMITES, espacios: ESPACIOS };
  if (!u) return res.status(200).json({ ...base, conCuenta: false });
  if (!q.puede) return res.status(200).json({ ...base, conCuenta: true, puede: false });
  try {
    const mios = await sb(`articulos?select=${COLUMNAS}&autor_id=eq.${u.id}&order=actualizado.desc&limit=50`);
    let porRevisar = [];
    if (q.admin) {
      porRevisar = await sb(`articulos?select=${COLUMNAS}&estado=in.(revision,publicado)&order=actualizado.desc&limit=100`);
      const nombres = await nombresDe(porRevisar.map((x) => x.autor_id));
      porRevisar = porRevisar.map((x) => ({ ...x, autor: nombres[x.autor_id] || 'Cuenta' }));
    }
    return res.status(200).json({ ...base, conCuenta: true, puede: true, equipo: q.admin, activa: true, mios, porRevisar });
  } catch (e) {
    if (faltaTabla(e)) return res.status(200).json({ ...base, conCuenta: true, puede: true, equipo: q.admin, activa: false, mios: [], porRevisar: [] });
    throw e;
  }
}

async function accion(req, res, u) {
  const b = req.body || {};
  const q = await quienEscribe(u);
  if (!u) return res.status(401).json({ error: 'Entra a tu cuenta para escribir en la revista.' });
  if (!q.puede) return res.status(403).json({ error: 'Para escribir en la revista, date de alta como creador en Perfil.' });
  const id = b.id == null || b.id === '' ? null : Number(b.id);
  if (id !== null && !Number.isInteger(id)) return res.status(400).json({ error: 'Artículo desconocido.' });
  const ahora = new Date().toISOString();
  const leer = async () => { if (id === null) return null; const [a] = await sb(`articulos?select=${COLUMNAS}&id=eq.${id}`); return a || null; };
  try {
    if (b.accion === 'rev-guardar') {
      const seccion = seccionPorId(b.seccion) ? b.seccion : null;
      if (!seccion) return res.status(400).json({ error: 'Elige una sección.' });
      const datos = {
        seccion, titulo: txt(b.titulo, LIMITES.titulo[1]) || 'Sin título', entrada: txt(b.entrada, LIMITES.entrada[1]), cuerpo: txt(b.cuerpo, LIMITES.cuerpo[1]),
        ficha: limpiarFicha(seccion, b.ficha), fuentes: limpiarFuentes(b.fuentes), con_ia: Boolean(b.conIA), patrocinado: seccion !== 'resenas' && Boolean(b.patrocinado) && q.admin, actualizado: ahora,
      };
      if (id === null) {
        const n = (await sb(`articulos?select=id&autor_id=eq.${u.id}&estado=in.(borrador,cambios)`)).length;
        if (n >= 20) return res.status(409).json({ error: 'Tienes 20 borradores. Termina o borra alguno.' });
        const [nuevo] = await sb('articulos', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ ...datos, autor_id: u.id, estado: 'borrador' }) });
        return res.status(200).json({ ok: true, articulo: nuevo });
      }
      const a = await leer();
      if (!a || a.autor_id !== u.id) return res.status(404).json({ error: 'Ese borrador no es tuyo.' });
      if (!['borrador', 'cambios'].includes(a.estado)) return res.status(409).json({ error: 'Ya está en revisión o publicado.' });
      const [act] = await sb(`articulos?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(datos) });
      return res.status(200).json({ ok: true, articulo: act });
    }
    if (b.accion === 'rev-enviar') {
      const a = await leer();
      if (!a || a.autor_id !== u.id) return res.status(404).json({ error: 'Ese borrador no es tuyo.' });
      if (!['borrador', 'cambios'].includes(a.estado)) return res.status(409).json({ error: 'Ya está en revisión o publicado.' });
      const f = faltantes(a);
      if (f.length) return res.status(400).json({ error: `Falta: ${f.join(', ')}.`, faltan: f });
      const enRevision = (await sb(`articulos?select=id&autor_id=eq.${u.id}&estado=eq.revision`)).length;
      if (enRevision >= 3 && !q.admin) return res.status(409).json({ error: 'Ya tienes 3 piezas esperando revisión.' });
      await sb(`articulos?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado: 'revision', actualizado: ahora }) });
      return res.status(200).json({ ok: true });
    }
    if (b.accion === 'rev-borrar') {
      const a = await leer();
      if (!a || a.autor_id !== u.id || !['borrador', 'cambios'].includes(a.estado)) return res.status(404).json({ error: 'Solo puedes borrar tus borradores.' });
      await sb(`articulos?id=eq.${id}`, { method: 'DELETE' });
      return res.status(200).json({ ok: true });
    }
    if (b.accion === 'rev-revisar' || b.accion === 'rev-retirar') {
      if (!q.admin) return res.status(403).json({ error: 'Solo el equipo revisa.' });
      const a = await leer(); if (!a) return res.status(404).json({ error: 'No encontré ese artículo.' });
      const nota = txt(b.nota, 600) || null;
      if (b.accion === 'rev-retirar') {
        if (a.estado !== 'publicado') return res.status(409).json({ error: 'No está publicado.' });
        await sb(`articulos?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado: 'retirado', nota, revisado_por: u.id, actualizado: ahora }) });
        return res.status(200).json({ ok: true });
      }
      if (a.estado !== 'revision') return res.status(409).json({ error: 'No está esperando revisión.' });
      if (b.decision === 'cambios') {
        if (!nota) return res.status(400).json({ error: 'Dile al autor qué cambiar.' });
        await sb(`articulos?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado: 'cambios', nota, revisado_por: u.id, actualizado: ahora }) });
        return res.status(200).json({ ok: true });
      }
      if (b.decision !== 'publicar') return res.status(400).json({ error: 'Decide publicar o pedir cambios.' });
      const f = faltantes(a); if (f.length) return res.status(400).json({ error: `Falta: ${f.join(', ')}.` });
      // Dirección del artículo: el título sin acentos; si ya existe, se le suma el número.
      let slug = slugDe(a.titulo);
      const ocupado = ARTICULOS.some((x) => x.slug === slug) || (await sb(`articulos?select=id&slug=eq.${slug}&id=neq.${id}`)).length > 0;
      if (ocupado) slug = `${slug}-${id}`;
      await sb(`articulos?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado: 'publicado', slug, nota, revisado_por: u.id, publicado: ahora, actualizado: ahora }) });
      return res.status(200).json({ ok: true, url: `/revista/${a.seccion}/${slug}` });
    }
    return res.status(400).json({ error: 'Acción desconocida.' });
  } catch (e) {
    if (faltaTabla(e)) return res.status(503).json({ error: 'La redacción aún no está activada: falta un cambio en la base de datos.' });
    throw e;
  }
}

export function esDeRevista(req) {
  if (req.method === 'GET') return Boolean(req.query && req.query.revista !== undefined);
  return req.method === 'POST' && req.body && String(req.body.accion || '').startsWith('rev-');
}
export async function revista(req, res, u) {
  if (req.method === 'GET' && req.query.revista === '_redaccion') return redaccion(req, res, u);
  if (req.method === 'GET') return pagina(req, res);
  return accion(req, res, u);
}
