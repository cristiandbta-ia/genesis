// Revista de Genesis · vive dentro de /api/biblioteca (el plan de Vercel permite 12 funciones y ya están todas).
//   GET ?revista=<ruta>            → páginas armadas en el servidor: portada, sobre, anunciate, <sección>, <sección>/<artículo>,
//                                     sitemap.xml y rss.xml. /revista y /revista/* llegan aquí por vercel.json.
//   GET ?revista=_redaccion        → (con cuenta) tus artículos, formatos y, si eres del equipo, lo que espera revisión.
//   POST { accion: 'rev-guardar', id?, seccion, titulo, entrada, cuerpo, ficha, fuentes, conIA, patrocinado } → borrador
//   POST { accion: 'rev-enviar', id }            → manda el borrador a revisión (valida el formato fijo)
//   POST { accion: 'rev-revisar', id, decision: 'publicar'|'cambios', nota } → solo el equipo
//   POST { accion: 'rev-retirar', id, nota }     → solo el equipo: quita un artículo publicado
//   POST { accion: 'rev-borrar', id }            → el autor borra un borrador suyo
//   GET ?revista=promociona | promocionados      → «Promociona tu juego» (plan y formulario) y la vitrina de juegos promocionados
//   GET ?revista=_promos                         → (JSON) juegos en promoción hoy, para los espacios de anuncios
//   POST { accion: 'rev-promo-postular', ... }   → un colega (cuenta adulta) postula su juego externo
//   POST { accion: 'rev-promo-revisar', id, decision: 'aceptar'|'rechazar', inicio, nota } → solo el equipo
//   POST { accion: 'rev-promo-terminar', id } · { accion: 'rev-promo-resena', id, resena } → solo el equipo
// Escriben: fundadores, administradores y cuentas con perfil de creador (no niños). Revisa y publica el equipo.
// Los artículos de la redacción viven en la tabla «articulos» (supabase/revista.sql). Sin esa tabla, la revista
// muestra solo los artículos del repositorio y la redacción avisa que falta activarla.
import { sb, hayBaseDeDatos } from '../supabase.js';
import { permisosDe } from '../permisos.js';
import { SECCIONES, seccionPorId, FORMATOS, LIMITES, CRITERIOS, ESCALA, EDADES, COPIAS, NOMBRE, ESPACIOS, PROMO } from './config.js';
import { cambiarProgresoDe } from '../progreso.js';
import { slugDe, enlaceSeguro, enlaceYouTube } from './texto.js';
import { ARTICULOS } from './contenido.js';
import { portada, paginaSeccion, paginaArticulo, paginaSobre, paginaAnunciate, noEncontrada, sitemap, rss, paginaPromociona, paginaPromocionados } from './plantilla.js';

const COLUMNAS = 'id,autor_id,seccion,slug,titulo,entrada,cuerpo,ficha,fuentes,con_ia,patrocinado,estado,nota,creado,actualizado,publicado';
const faltaTabla = (e) => e && (e.estado === 404 || /articulos|promociones/.test(JSON.stringify(e.detalle || '')) && /exist|schema cache|PGRST205/.test(JSON.stringify(e.detalle || '')));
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
  if (ruta === 'promociona') return enviar(res, 200, html, paginaPromociona(origen));
  if (ruta === 'promocionados') return enviar(res, 200, html, paginaPromocionados(await promosActivas(), origen));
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

// ---------- Promociona tu juego ----------
const hoyMx = () => fechaMx(new Date().toISOString());
const COLUMNAS_PROMO = 'id,usuario_id,juego,estudio,tienda,datos,estado,nota,inicio,fin,resena,creado,actualizado';
export async function promosActivas() {
  if (!hayBaseDeDatos()) return [];
  const hoy = hoyMx();
  try { return await sb(`promociones?select=${COLUMNAS_PROMO}&estado=eq.aceptada&inicio=lte.${hoy}&fin=gte.${hoy}&order=inicio.asc&limit=20`); } catch { return []; }
}
// Aviso pequeño la próxima vez que la cuenta entra a Genesis.
async function avisar(usuarioId, texto) {
  try { await cambiarProgresoDe(usuarioId, (s) => { s.cont.pendientes = [...(s.cont.pendientes || []), [texto, 0]].slice(-30); }); } catch { /* el aviso no es crítico */ }
}
const listaEnlaces = (v, max) => [...new Set((Array.isArray(v) ? v : String(v || '').split(/\s+/)).map((x) => enlaceSeguro(x).slice(0, 300)).filter(Boolean))].slice(0, max);
function limpiarPromo(b) {
  const d = {
    pais: txt(b.pais, 40), genero: txt(b.genero, 60), etapa: PROMO.etapas.includes(b.etapa) ? b.etapa : '',
    donde: [...new Set((Array.isArray(b.donde) ? b.donde : []).filter((x) => PROMO.tiendas.includes(x)))],
    enlaces: listaEnlaces(b.enlaces, PROMO.maxEnlaces), redes: listaEnlaces(b.redes, PROMO.maxRedes),
    lanzamiento: txt(b.lanzamiento, 40), precio: txt(b.precio, 40), trailer: enlaceYouTube(b.trailer).slice(0, 300), prensa: enlaceSeguro(b.prensa).slice(0, 300),
    descripcion: txt(b.descripcion, 400), edad: EDADES.includes(b.edad) ? b.edad : '', copia: PROMO.copias.includes(b.copia) ? b.copia : '',
    pide: (Array.isArray(b.pide) ? b.pide : []).filter((x) => PROMO.pide.includes(x)),
    derechos: b.derechos === true, material: b.material === true, honesta: b.honesta === true,
  };
  return { juego: txt(b.juego, 80), estudio: txt(b.estudio, 80), tienda: enlaceSeguro(b.tienda).slice(0, 300), datos: d };
}
export function faltaEnPromo(p) {
  const f = [];
  if (p.juego.length < 2) f.push('Nombre del juego');
  if (p.estudio.length < 2) f.push('Estudio');
  if (!p.tienda) f.push('Enlace oficial del juego (https)');
  if (!(p.datos.donde || []).length) f.push('Dónde está o estará tu juego');
  if (!p.datos.trailer) f.push('Tu video promocional en YouTube');
  if (!p.datos.etapa) f.push('Etapa');
  if (p.datos.descripcion.length < 40) f.push('Descripción (mínimo 40 letras)');
  if (!p.datos.edad) f.push('Para quién es');
  if (!p.datos.copia) f.push('Copia para la reseña');
  if (!p.datos.derechos || !p.datos.material || !p.datos.honesta) f.push('Las tres casillas de permiso');
  return f;
}
async function accionPromo(req, res, u, q) {
  const b = req.body || {}; const ahora = new Date().toISOString();
  if (b.accion === 'rev-promo-postular') {
    if (q.nino) return res.status(403).json({ error: 'Las cuentas de niño no pueden postular juegos.' });
    const p = limpiarPromo(b); const f = faltaEnPromo(p);
    if (f.length) return res.status(400).json({ error: `Falta: ${f.join(', ')}.`, faltan: f });
    const abiertas = (await sb(`promociones?select=id&usuario_id=eq.${u.id}&estado=eq.revision`)).length;
    if (abiertas >= 2) return res.status(409).json({ error: 'Ya tienes 2 juegos esperando revisión.' });
    const [nueva] = await sb('promociones', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ ...p, usuario_id: u.id, estado: 'revision' }) });
    return res.status(200).json({ ok: true, id: nueva.id });
  }
  if (!q.admin) return res.status(403).json({ error: 'Solo el equipo revisa las promociones.' });
  const id = Number(b.id); if (!Number.isInteger(id)) return res.status(400).json({ error: 'Promoción desconocida.' });
  const [p] = await sb(`promociones?select=${COLUMNAS_PROMO}&id=eq.${id}`); if (!p) return res.status(404).json({ error: 'No encontré esa promoción.' });
  const nota = txt(b.nota, 600) || null;
  if (b.accion === 'rev-promo-revisar') {
    if (p.estado !== 'revision') return res.status(409).json({ error: 'Ya fue revisada.' });
    if (b.decision === 'rechazar') {
      if (!nota) return res.status(400).json({ error: 'Explica por qué no entra.' });
      await sb(`promociones?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado: 'rechazada', nota, revisado_por: u.id, actualizado: ahora }) });
      await avisar(p.usuario_id, `Tu juego ${p.juego} no entró a la promoción. Mira la nota en la revista.`);
      return res.status(200).json({ ok: true });
    }
    if (b.decision !== 'aceptar') return res.status(400).json({ error: 'Decide aceptar o rechazar.' });
    const inicio = /^\d{4}-\d{2}-\d{2}$/.test(String(b.inicio || '')) ? b.inicio : hoyMx();
    const fin = new Date(`${inicio}T12:00:00Z`); fin.setUTCDate(fin.getUTCDate() + PROMO.semanas * 7 - 1);
    await sb(`promociones?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado: 'aceptada', nota, inicio, fin: fin.toISOString().slice(0, 10), revisado_por: u.id, actualizado: ahora }) });
    await avisar(p.usuario_id, `¡${p.juego} entró a la promoción de Genesis! Empieza el ${inicio}.`);
    return res.status(200).json({ ok: true });
  }
  if (b.accion === 'rev-promo-terminar') {
    await sb(`promociones?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado: 'terminada', actualizado: ahora }) });
    return res.status(200).json({ ok: true });
  }
  if (b.accion === 'rev-promo-resena') {
    const r = String(b.resena || '').trim();
    if (r && !/^\/revista\/[a-z]+\/[a-z0-9-]+$/.test(r)) return res.status(400).json({ error: 'Usa la dirección de la reseña en la revista, como /revista/resenas/nombre.' });
    await sb(`promociones?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ resena: r || null, actualizado: ahora }) });
    return res.status(200).json({ ok: true });
  }
  return res.status(400).json({ error: 'Acción desconocida.' });
}

// ---------- Redacción ----------
async function quienEscribe(u) {
  if (!u) return { puede: false };
  const p = await permisosDe(u);
  const [perfil] = await sb(`perfiles?select=tipo&id=eq.${u.id}`).catch(() => []);
  if (perfil && perfil.tipo === 'nino') return { puede: false, nino: true, ...p };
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
    else if (c.tipo === 'enlace') { const u = c.id === 'jugar' ? (/^\/(juegos|multi)\/[a-z0-9/_-]*$/i.test(String(v || '').trim()) ? String(v).trim() : '') : c.id === 'video' ? enlaceYouTube(v) : enlaceSeguro(v); if (u) f[c.id] = u.slice(0, 300); }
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
  // Los juegos de Genesis se reseñan sin calificación: no piden nota ni horas.
  const deLaCasa = a.seccion === 'resenas' && (a.ficha || {}).copia === 'Juego de la casa';
  for (const c of FORMATOS[a.seccion] || []) if (c.obligatorio && (a.ficha || {})[c.id] === undefined && !(deLaCasa && ['nota', 'horas'].includes(c.id))) f.push(c.nombre);
  if ((a.seccion === 'noticias' || a.seccion === 'eventos') && !(a.fuentes || []).length) f.push('Al menos una fuente con enlace');
  if (a.seccion === 'resenas' && a.patrocinado) f.push('Las reseñas no pueden ser patrocinadas');
  return f;
}

async function redaccion(req, res, u) {
  const q = await quienEscribe(u);
  const base = { nombre: NOMBRE, secciones: SECCIONES, formatos: FORMATOS, criterios: CRITERIOS, escala: ESCALA, edades: EDADES, copias: COPIAS, limites: LIMITES, espacios: ESPACIOS, promo: PROMO };
  if (!u) return res.status(200).json({ ...base, conCuenta: false });
  let misPromos = []; let promos = [];
  try {
    misPromos = await sb(`promociones?select=${COLUMNAS_PROMO}&usuario_id=eq.${u.id}&order=creado.desc&limit=20`);
    if (q.admin) promos = await sb(`promociones?select=${COLUMNAS_PROMO}&estado=in.(revision,aceptada)&order=creado.asc&limit=100`);
  } catch { /* sin tabla todavía */ }
  if (!q.puede) return res.status(200).json({ ...base, conCuenta: true, puede: false, nino: Boolean(q.nino), misPromos });
  try {
    const mios = await sb(`articulos?select=${COLUMNAS}&autor_id=eq.${u.id}&order=actualizado.desc&limit=50`);
    let porRevisar = [];
    if (q.admin) {
      porRevisar = await sb(`articulos?select=${COLUMNAS}&estado=in.(revision,publicado)&order=actualizado.desc&limit=100`);
      const nombres = await nombresDe(porRevisar.map((x) => x.autor_id));
      porRevisar = porRevisar.map((x) => ({ ...x, autor: nombres[x.autor_id] || 'Cuenta' }));
    }
    return res.status(200).json({ ...base, conCuenta: true, puede: true, equipo: q.admin, activa: true, mios, porRevisar, misPromos, promos });
  } catch (e) {
    if (faltaTabla(e)) return res.status(200).json({ ...base, conCuenta: true, puede: true, equipo: q.admin, activa: false, mios: [], porRevisar: [] });
    throw e;
  }
}

async function accion(req, res, u) {
  const b = req.body || {};
  const q = await quienEscribe(u);
  if (!u) return res.status(401).json({ error: String(b.accion || '').startsWith('rev-promo') ? 'Entra a tu cuenta de Genesis para postular tu juego.' : 'Entra a tu cuenta para escribir en la revista.' });
  if (String(b.accion || '').startsWith('rev-promo')) {
    try { return await accionPromo(req, res, u, q); }
    catch (e) { if (faltaTabla(e) || (e && /promociones/.test(JSON.stringify(e.detalle || '')))) return res.status(503).json({ error: 'Las postulaciones abren muy pronto: falta un cambio en la base de datos.' }); throw e; }
  }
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
        await avisar(a.autor_id, `La redacción pidió cambios en «${a.titulo}».`);
        return res.status(200).json({ ok: true });
      }
      if (b.decision !== 'publicar') return res.status(400).json({ error: 'Decide publicar o pedir cambios.' });
      const f = faltantes(a); if (f.length) return res.status(400).json({ error: `Falta: ${f.join(', ')}.` });
      // Dirección del artículo: el título sin acentos; si ya existe, se le suma el número.
      let slug = slugDe(a.titulo);
      const ocupado = ARTICULOS.some((x) => x.slug === slug) || (await sb(`articulos?select=id&slug=eq.${slug}&id=neq.${id}`)).length > 0;
      if (ocupado) slug = `${slug}-${id}`;
      await sb(`articulos?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado: 'publicado', slug, nota, revisado_por: u.id, publicado: ahora, actualizado: ahora }) });
      await avisar(a.autor_id, `Se publicó «${a.titulo}» en la revista.`);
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
  if (req.method === 'GET' && req.query.revista === '_promos') {
    const lista = (await promosActivas()).map((p) => ({ id: p.id, juego: p.juego, estudio: p.estudio, texto: String((p.datos || {}).descripcion || '').slice(0, 110), edad: (p.datos || {}).edad || '' }));
    res.setHeader('Cache-Control', 's-maxage=300'); return res.status(200).json({ promos: lista });
  }
  if (req.method === 'GET') return pagina(req, res);
  return accion(req, res, u);
}
