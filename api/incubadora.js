// Incubadora: proyectos de juegos por etapas (idea, prototipo, producción, demo, QA, lanzamiento).
//   GET                    → proyectos por etapa (?etapa=) y, con sesión, tus apoyos (ganancias y participaciones)
//   GET ?comunidad=1       → juegos ya lanzados, para el Salón
//   GET ?id=7              → un proyecto con su equipo, comentarios, Hype, participaciones y órdenes de venta
//   POST { accion, ... }   → crear, editar, etapa, like, comentar, postular, decidir, equipo, hype, acceso,
//                            vender, cancelar-orden, comprar, reclamar, resolver-reclamo, liberar
// Reparto de lo que genera un juego: 75 % creadores (el creador fija a quién y cuánto), 10 % jugadores Beta (Hype,
// partes iguales) y 15 % fundadores. Se paga en monedas con decimales al banco de cada quien (funciones inc_* en la base).
import { hayBaseDeDatos, sb, usuarioDe, enlaceSubida, enlaceLectura } from './_lib/supabase.js';
import { cobrarMonedas, sumarMonedas, r4 } from './_lib/monedas.js';
import { permisosDe } from './_lib/permisos.js';
import { cambiarProgresoDe } from './_lib/progreso.js';
import { juegosDeLaComunidad } from './_lib/comunidad.js';
import { sumarProyecto, HYPE } from '../comun/progreso.js';
// Suma al avance de un rol sin detener la acción si falla.
const contar = async (id, f) => { try { await cambiarProgresoDe(id, (x) => { f(x); }); } catch (_) {} };
import { JUEGOS } from '../juegos/catalogo.js';
import { MULTI } from '../multi/catalogo.js';

export const ETAPAS = ['idea', 'prototipo', 'produccion', 'demo', 'qa', 'lanzamiento'];
// Etapas con mercado de participaciones (y desde las que el reparto del equipo queda fijo).
export const CON_MERCADO = ['demo', 'qa', 'lanzamiento'];
const CREADORES = 75; const BETA = 10; const FUNDADORES = 15;
export const GENEROS = ['Arcade', 'Acción', 'Aventura', 'Plataformas', 'Puzzle', 'Ritmo', 'Estrategia', 'Deportes', 'Carreras', 'RPG', 'Simulación', 'Narrativo', 'Multijugador', 'Otro'];
const NOMBRE_ETAPA = { idea: 'Idea', prototipo: 'Prototipo', produccion: 'Producción', demo: 'Demo', qa: 'QA', lanzamiento: 'Lanzamiento' };
// Imágenes del proyecto: van al almacén privado «obras» y se muestran con un enlace temporal.
const rutaValida = (id, r) => (typeof r === 'string' && new RegExp(`^incubadora/${id}/[a-z0-9-]{8,40}\\.(png|jpg|webp)$`).test(r) ? r : null);
const verImagen = async (r) => (r ? enlaceLectura('obras', r).catch(() => null) : null);
// Avisos: quienes siguen el proyecto (wishlist, Hype, equipo) lo ven la próxima vez que entran.
async function avisar(id, texto, excluir) {
  const [w, h, e] = await Promise.all([sb(`inc_wishlist?select=usuario_id&proyecto=eq.${id}`), sb(`inc_hype?select=usuario_id&proyecto=eq.${id}`), sb(`inc_equipo?select=usuario_id&proyecto=eq.${id}`)]);
  const ids = [...new Set([...w, ...h, ...e].map((x) => x.usuario_id))].filter((x) => x !== excluir).slice(0, 200);
  for (const u of ids) {
    try { await cambiarProgresoDe(u, (s) => { s.cont.pendientes = [...(s.cont.pendientes || []), [texto, 0]].slice(-30); return { xp: 0, insignias: [], detalle: [] }; }); } catch { /* sin progreso */ }
  }
}
const texto = (v, max) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, max);
const enlace = (v) => { const t = String(v || '').trim(); return /^https:\/\/[^\s<>"']{3,300}$/.test(t) ? t : null; };
const fechaValida = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : null);
const numero = (v, max) => { const n = r4(v); return Number.isFinite(n) && n >= 0 && n <= max ? n : null; };
const llamar = (fn, args) => sb(`rpc/${fn}`, { method: 'POST', body: JSON.stringify(args) });
const nombres = async (ids) => {
  const u = [...new Set(ids.filter(Boolean))]; if (!u.length) return {};
  return Object.fromEntries((await sb(`perfiles?select=id,nombre_visible&id=in.(${u.join(',')})`)).map((x) => [x.id, x.nombre_visible]));
};
const sumaPct = (l) => r4(l.reduce((t, x) => t + Number(x.pct || 0), 0));

// Reparte lo que generó el juego y da 1 XP por moneda a cada quien del equipo de desarrollo.
async function repartir(proyecto, monto, concepto) {
  const r = await llamar('inc_reparto', { p_proyecto: proyecto.id, p_monto: monto });
  const xp = Math.round(monto);
  if (xp > 0) {
    const equipo = await sb(`inc_equipo?select=usuario_id&proyecto=eq.${proyecto.id}`);
    for (const m of equipo) {
      try {
        await cambiarProgresoDe(m.usuario_id, (s) => {
          s.xp += xp;
          s.cont.pendientes = [...(s.cont.pendientes || []), [`${proyecto.titulo}: ${concepto} · +${xp} XP`, 0]].slice(-30);
          return { xp, insignias: [], detalle: [] };
        });
      } catch { /* sin progreso */ }
    }
  }
  return r;
}

// El equipo de creadores reparte el 75 %: sus participaciones de «creador» siguen al equipo hasta QA.
async function sincronizarCreadores(id) {
  const equipo = await sb(`inc_equipo?select=usuario_id,pct&proyecto=eq.${id}`);
  await sb(`inc_participaciones?proyecto=eq.${id}&origen=eq.creador`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
  const filas = equipo.filter((m) => Number(m.pct) > 0).map((m) => ({ proyecto: id, usuario_id: m.usuario_id, origen: 'creador', pct: r4(m.pct) }));
  if (filas.length) await sb('inc_participaciones', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(filas) });
}

async function detalle(id, u, yo) {
  const [p] = await sb(`inc_proyectos?select=*&id=eq.${id}`);
  if (!p) return null;
  const [equipo, comentarios, likes, hype, part, ordenes, operaciones, reclamos, postulaciones, accesos, wishlist] = await Promise.all([
    sb(`inc_equipo?select=usuario_id,rol,pct&proyecto=eq.${id}`),
    sb(`inc_comentarios?select=id,usuario_id,tipo,texto,enlace,imagen,etapa,creado&proyecto=eq.${id}&order=creado.desc&limit=100`),
    sb(`inc_likes?select=usuario_id&proyecto=eq.${id}`),
    sb(`inc_hype?select=usuario_id,creado&proyecto=eq.${id}&order=creado.asc`),
    sb(`inc_participaciones?select=usuario_id,origen,pct&proyecto=eq.${id}&pct=gt.0`),
    sb(`inc_ordenes?select=id,vendedor,pct,restante,precio,creado&proyecto=eq.${id}&activa=eq.true&order=precio.asc`),
    sb(`inc_operaciones?select=pct,precio,total,creado&proyecto=eq.${id}&order=creado.desc&limit=200`),
    sb(`inc_reclamos?select=id,usuario_id,texto,estado,creado&proyecto=eq.${id}&order=creado.desc`),
    sb(`inc_postulaciones?select=usuario_id,mensaje,rol,estado,creado&proyecto=eq.${id}&order=creado.asc`),
    u ? sb(`inc_accesos?select=tipo&proyecto=eq.${id}&usuario_id=eq.${u.id}`) : [],
    sb(`inc_wishlist?select=usuario_id&proyecto=eq.${id}`),
  ]);
  const ids = [p.creador_id, ...equipo.map((x) => x.usuario_id), ...comentarios.map((x) => x.usuario_id), ...hype.map((x) => x.usuario_id), ...part.map((x) => x.usuario_id), ...ordenes.map((x) => x.vendedor), ...postulaciones.map((x) => x.usuario_id), ...reclamos.map((x) => x.usuario_id)];
  const n = await nombres(ids); const nom = (x) => n[x] || 'Jugador';
  const enEquipo = Boolean(u && equipo.some((m) => m.usuario_id === u.id));
  const esCreador = Boolean(u && p.creador_id === u.id);
  const tiene = (tipo) => accesos.some((a) => a.tipo === tipo);
  const hoyMx = new Date(Date.now() - 6 * 3600 * 1000).toISOString().slice(0, 10);
  const demoVigente = !p.demo_hasta || p.demo_hasta >= hoyMx;
  const veDemo = ['demo', 'qa', 'lanzamiento'].includes(p.etapa) && (enEquipo || yo.admin || (tiene('demo') && demoVigente));
  const veJuego = p.etapa === 'lanzamiento' && (enEquipo || yo.admin || Number(p.precio_juego) === 0 || tiene('juego'));
  // Promedios por 1 %: compra = lo que se ha pagado en operaciones; venta = lo que se pide en órdenes abiertas.
  const pesoOp = operaciones.reduce((t, o) => t + Number(o.pct), 0); const pesoOr = ordenes.reduce((t, o) => t + Number(o.restante), 0);
  const imagenes = Object.fromEntries(await Promise.all([p.portada, ...comentarios.map((c) => c.imagen)].filter(Boolean).map(async (r) => [r, await verImagen(r)])));
  const porDueno = {};
  for (const x of part) { const k = x.usuario_id; porDueno[k] = porDueno[k] || { nombre: nom(k), pct: 0, origenes: [] }; porDueno[k].pct = r4(porDueno[k].pct + Number(x.pct)); porDueno[k].origenes.push(x.origen); }
  return {
    id: p.id, titulo: p.titulo, resumen: p.resumen, descripcion: p.descripcion, genero: p.genero, buscamos: p.buscamos, portada: imagenes[p.portada] || null, etapa: p.etapa, abierto: p.abierto, creador: nom(p.creador_id),
    wishlist: wishlist.length, enWishlist: Boolean(u && wishlist.some((x) => x.usuario_id === u.id)),
    inspiracion: { tipo: p.inspiracion_tipo, nombre: p.inspiracion }, plataforma: p.plataforma, plataformaNombre: p.plataforma_nombre,
    estudio: p.estudio || null, enlaceOficial: p.enlace_oficial || null,
    fechaDemo: p.fecha_demo, fechaLanzamiento: p.fecha_lanzamiento, precioDemo: Number(p.precio_demo), precioJuego: Number(p.precio_juego), demoHasta: p.demo_hasta,
    enlaceDemo: veDemo ? p.enlace_demo : null, enlaceJuego: veJuego ? p.enlace_juego : null,
    generado: Number(p.generado), distribuido: Number(p.distribuido), retenido: Number(p.retenido),
    equipo: equipo.map((m) => ({ nombre: nom(m.usuario_id), id: esCreador ? m.usuario_id : undefined, rol: m.rol, pct: Number(m.pct) })),
    comentarios: comentarios.map((c) => ({ id: c.id, quien: nom(c.usuario_id), borrable: Boolean(u && (c.usuario_id === u.id || esCreador || yo.admin)), deEquipo: equipo.some((m) => m.usuario_id === c.usuario_id), tipo: c.tipo, texto: c.texto, enlace: c.enlace, imagen: imagenes[c.imagen] || null, etapa: c.etapa, creado: c.creado })),
    likes: likes.length, meGusta: Boolean(u && likes.some((x) => x.usuario_id === u.id)),
    hypes: hype.length, conHype: Boolean(u && hype.some((x) => x.usuario_id === u.id)),
    beta: esCreador || enEquipo || yo.admin ? hype.map((x) => nom(x.usuario_id)) : undefined,
    participaciones: Object.entries(porDueno).map(([k, v]) => ({ ...v, mio: Boolean(u && k === u.id) })).sort((a, b) => b.pct - a.pct),
    sinDueno: r4(Math.max(0, 100 - sumaPct(part))),
    ordenes: ordenes.map((o) => ({ id: o.id, vendedor: nom(o.vendedor), mia: Boolean(u && o.vendedor === u.id), restante: Number(o.restante), precio: Number(o.precio) })),
    promedioCompra: pesoOp ? r4(operaciones.reduce((t, o) => t + Number(o.precio) * Number(o.pct), 0) / pesoOp) : null,
    promedioVenta: pesoOr ? r4(ordenes.reduce((t, o) => t + Number(o.precio) * Number(o.restante), 0) / pesoOr) : null,
    reclamos: reclamos.map((r) => ({ id: r.id, quien: nom(r.usuario_id), texto: yo.admin || esCreador ? r.texto : undefined, estado: r.estado, creado: r.creado })),
    postulaciones: esCreador ? postulaciones.map((x) => ({ id: x.usuario_id, nombre: nom(x.usuario_id), rol: x.rol, resumen: x.mensaje, estado: x.estado })) : undefined,
    miPostulacion: u ? (postulaciones.find((x) => x.usuario_id === u.id) || {}).estado || null : null,
    yo: { creador: esCreador, equipo: enEquipo, admin: yo.admin, fundador: yo.fundador, demo: tiene('demo'), juego: tiene('juego'), cuenta: Boolean(u) },
  };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!hayBaseDeDatos()) return res.status(200).json({ activo: false });
  if (req.method === 'GET' && (req.query || {}).comunidad) {
    try { return res.status(200).json({ activo: true, juegos: await juegosDeLaComunidad() }); } catch { return res.status(200).json({ activo: false }); }
  }
  const u = await usuarioDe(req);
  const yo = await permisosDe(u);
  try {
    if (req.method === 'GET') {
      const q = req.query || {};
      if (q.id) {
        const d = await detalle(Number(q.id) || 0, u, yo);
        return d ? res.status(200).json({ activo: true, proyecto: d }) : res.status(404).json({ error: 'Ese proyecto no existe.' });
      }
      // Mercado de participaciones: ventas abiertas de proyectos en demo, QA o lanzamiento, y lo que tienes tú.
      if (q.mercado) {
        const proys = await sb(`inc_proyectos?select=id,titulo,etapa,generado&etapa=in.(${CON_MERCADO.join(',')})&order=actualizado.desc&limit=200`);
        const ids = proys.map((x) => x.id);
        if (!ids.length) return res.status(200).json({ activo: true, cuenta: Boolean(u), ventas: [], mias: [] });
        const [ordenes, ops, mias] = await Promise.all([
          sb(`inc_ordenes?select=id,proyecto,vendedor,restante,precio,creado&activa=eq.true&restante=gt.0&proyecto=in.(${ids.join(',')})&order=precio.asc&limit=300`),
          sb(`inc_operaciones?select=proyecto,precio&proyecto=in.(${ids.join(',')})&order=creado.desc&limit=500`),
          u ? sb(`inc_participaciones?select=proyecto,pct&usuario_id=eq.${u.id}&proyecto=in.(${ids.join(',')})`) : [],
        ]);
        const vendedores = [...new Set(ordenes.map((o) => o.vendedor))];
        const nombres = vendedores.length ? await sb(`perfiles?select=id,nombre_visible&id=in.(${vendedores.join(',')})`) : [];
        const proy = (id) => proys.find((x) => x.id === id) || {};
        const ultimo = (id) => { const x = ops.find((o) => o.proyecto === id); return x ? Number(x.precio) : null; };
        const ventas = ordenes.map((o) => ({ id: o.id, proyecto: o.proyecto, titulo: proy(o.proyecto).titulo, etapa: proy(o.proyecto).etapa, restante: Number(o.restante), precio: Number(o.precio),
          vendedor: (nombres.find((x) => x.id === o.vendedor) || {}).nombre_visible || 'Jugador', vendedorId: o.vendedor, mia: Boolean(u && o.vendedor === u.id) }));
        const porProyecto = {}; for (const x of mias) porProyecto[x.proyecto] = r4((porProyecto[x.proyecto] || 0) + Number(x.pct));
        const misVentas = (id) => ordenes.filter((o) => u && o.vendedor === u.id && o.proyecto === id).reduce((t, o) => t + Number(o.restante), 0);
        const propias = Object.entries(porProyecto).filter(([, pct]) => pct > 0).map(([id, pct]) => ({ proyecto: Number(id), titulo: proy(Number(id)).titulo, etapa: proy(Number(id)).etapa, pct, libre: r4(pct - misVentas(Number(id))), ultimoPrecio: ultimo(Number(id)), generado: Number(proy(Number(id)).generado || 0) }));
        return res.status(200).json({ activo: true, cuenta: Boolean(u), ventas, mias: propias, proyectos: proys.map((x) => ({ id: x.id, titulo: x.titulo, etapa: x.etapa, ultimoPrecio: ultimo(x.id) })) });
      }
      // Mis proyectos: los que creaste o en los que estás en el equipo, con lo que tienes pendiente.
      if (q.mios) {
        if (!u) return res.status(200).json({ activo: true, cuenta: false, proyectos: [] });
        const eq = await sb(`inc_equipo?select=proyecto,rol&usuario_id=eq.${u.id}`);
        const ids = eq.map((x) => x.proyecto);
        if (!ids.length) return res.status(200).json({ activo: true, cuenta: true, proyectos: [], generos: GENEROS });
        const lista = await sb(`inc_proyectos?select=id,titulo,resumen,etapa,creador_id,portada,generado,fecha_demo,fecha_lanzamiento&id=in.(${ids.join(',')})&order=actualizado.desc`);
        const semana = new Date(Date.now() - 7 * 86400000).toISOString();
        const [post, coms, likes, wish, hype] = await Promise.all([
          sb(`inc_postulaciones?select=proyecto&proyecto=in.(${ids.join(',')})&estado=eq.pendiente`),
          sb(`inc_comentarios?select=proyecto,usuario_id,tipo&proyecto=in.(${ids.join(',')})&creado=gte.${semana}`),
          sb(`inc_likes?select=proyecto&proyecto=in.(${ids.join(',')})`), sb(`inc_wishlist?select=proyecto&proyecto=in.(${ids.join(',')})`), sb(`inc_hype?select=proyecto&proyecto=in.(${ids.join(',')})`),
        ]);
        const equipos = await sb(`inc_equipo?select=proyecto,usuario_id&proyecto=in.(${ids.join(',')})`);
        const portadas = Object.fromEntries(await Promise.all(lista.filter((x) => x.portada).map(async (x) => [x.id, await verImagen(x.portada)])));
        const cuenta = (l, id) => l.filter((x) => x.proyecto === id).length;
        const proyectos = lista.map((x) => ({
          id: x.id, titulo: x.titulo, resumen: x.resumen, etapa: x.etapa, portada: portadas[x.id] || null, creador: x.creador_id === u.id, rol: (eq.find((e) => e.proyecto === x.id) || {}).rol,
          postulantes: cuenta(post, x.id), likes: cuenta(likes, x.id), wishlist: cuenta(wish, x.id), hypes: cuenta(hype, x.id), generado: Number(x.generado),
          comentariosSemana: coms.filter((c) => c.proyecto === x.id && !equipos.some((e) => e.proyecto === x.id && e.usuario_id === c.usuario_id)).length,
          fechaDemo: x.fecha_demo, fechaLanzamiento: x.fecha_lanzamiento,
        }));
        return res.status(200).json({ activo: true, cuenta: true, proyectos, generos: GENEROS });
      }
      const etapa = ETAPAS.includes(q.etapa) ? q.etapa : null;
      const lista = await sb(`inc_proyectos?select=id,titulo,resumen,descripcion,genero,portada,etapa,creador_id,abierto,generado,creado${etapa ? `&etapa=eq.${etapa}` : ''}&order=creado.desc&limit=60`);
      const ids = lista.map((x) => x.id);
      const [likes, hype, wish] = ids.length ? await Promise.all([sb(`inc_likes?select=proyecto&proyecto=in.(${ids.join(',')})`), sb(`inc_hype?select=proyecto&proyecto=in.(${ids.join(',')})`), sb(`inc_wishlist?select=proyecto,usuario_id&proyecto=in.(${ids.join(',')})`)]) : [[], [], []];
      const portadas = Object.fromEntries(await Promise.all(lista.filter((x) => x.portada).map(async (x) => [x.id, await verImagen(x.portada)])));
      const n = await nombres(lista.map((x) => x.creador_id));
      const proyectos = lista.map((x) => ({ id: x.id, titulo: x.titulo, descripcion: (x.resumen || x.descripcion).slice(0, 160), genero: x.genero, portada: portadas[x.id] || null, wishlist: wish.filter((l) => l.proyecto === x.id).length, enWishlist: Boolean(u && wish.some((l) => l.proyecto === x.id && l.usuario_id === u.id)), etapa: x.etapa, abierto: x.abierto, creador: n[x.creador_id] || 'Jugador', generado: Number(x.generado), likes: likes.filter((l) => l.proyecto === x.id).length, hypes: hype.filter((l) => l.proyecto === x.id).length }));
      // Tus apoyos: cuánto ganaste por cada juego y qué participaciones tienes.
      let apoyos = null;
      if (u) {
        const [g, p] = await Promise.all([sb(`inc_ganancias?select=proyecto,monto&usuario_id=eq.${u.id}`), sb(`inc_participaciones?select=proyecto,origen,pct&usuario_id=eq.${u.id}&pct=gt.0`)]);
        const pids = [...new Set([...g.map((x) => x.proyecto), ...p.map((x) => x.proyecto)])];
        const titulos = pids.length ? Object.fromEntries((await sb(`inc_proyectos?select=id,titulo,etapa&id=in.(${pids.join(',')})`)).map((x) => [x.id, x])) : {};
        apoyos = pids.map((id) => ({ id, titulo: (titulos[id] || {}).titulo, etapa: (titulos[id] || {}).etapa, ganado: r4((g.find((x) => x.proyecto === id) || {}).monto || 0), pct: sumaPct(p.filter((x) => x.proyecto === id)) }));
      }
      return res.status(200).json({ activo: true, proyectos, apoyos, generos: GENEROS, cuenta: Boolean(u) });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Usa GET o POST' });
    if (!u) return res.status(401).json({ error: 'Entra a tu cuenta para participar.' });
    const b = req.body || {};

    if (b.accion === 'crear') {
      const titulo = texto(b.titulo, 60); const descripcion = texto(b.descripcion, 1500); const resumen = texto(b.resumen, 160);
      if (titulo.length < 3) return res.status(400).json({ error: 'Ponle un nombre a tu idea.' });
      if (resumen.length < 10) return res.status(400).json({ error: 'Escribe la idea en una frase.' });
      if (!GENEROS.includes(b.genero)) return res.status(400).json({ error: 'Elige el género.' });
      if (descripcion.length < 10) return res.status(400).json({ error: 'Cuenta un poco más de tu idea.' });
      let tipo = ['ninguna', 'interna', 'externa'].includes(b.inspiracionTipo) ? b.inspiracionTipo : 'ninguna';
      if (tipo === 'interna' && !b.inspiracion) tipo = 'ninguna'; // «No aplica»
      let inspiracion = texto(b.inspiracion, 80) || null;
      if (tipo === 'interna') { const j = [...JUEGOS, ...MULTI].find((x) => x.id === b.inspiracion); if (!j) return res.status(400).json({ error: 'Elige el juego de Génesis que te inspiró.' }); inspiracion = j.nombre; }
      if (tipo === 'externa' && !inspiracion) return res.status(400).json({ error: 'Escribe cómo se llama el juego que te inspiró.' });
      const enlaceOficial = b.enlaceOficial ? enlace(b.enlaceOficial) : null;
      if (b.enlaceOficial && !enlaceOficial) return res.status(400).json({ error: 'El link oficial debe empezar con https://' });
      const recientes = await sb(`inc_proyectos?select=id&creador_id=eq.${u.id}&creado=gte.${new Date(Date.now() - 86400000).toISOString()}`);
      if (recientes.length >= 3) return res.status(429).json({ error: 'Puedes postular hasta 3 ideas al día.' });
      const [p] = await sb('inc_proyectos', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ creador_id: u.id, titulo, resumen, descripcion, genero: b.genero, buscamos: b.abierto ? texto(b.buscamos, 120) || null : null, plataforma: ['genesis', 'externo', 'exclusivo'].includes(b.plataforma) ? b.plataforma : null, abierto: Boolean(b.abierto), inspiracion_tipo: tipo, inspiracion: tipo === 'ninguna' ? null : inspiracion, estudio: texto(b.estudio, 60) || null, enlace_oficial: enlaceOficial }) });
      // Reparto inicial: 75 % al creador, 15 % a los fundadores en partes iguales. El 10 % Beta llega con el Hype.
      await sb('inc_equipo', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ proyecto: p.id, usuario_id: u.id, rol: 'Creador', pct: CREADORES }) });
      await sincronizarCreadores(p.id);
      await contar(u.id, (x) => { x.cont.proyectosLider = (x.cont.proyectosLider || 0) + 1; }); // rol Desarrollador (Mago)
      const fundadores = await sb('titulos?select=usuario_id&titulo=eq.fundador');
      if (fundadores.length) await sb('inc_participaciones', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(fundadores.map((f) => ({ proyecto: p.id, usuario_id: f.usuario_id, origen: 'fundador', pct: r4(FUNDADORES / fundadores.length) }))) });
      return res.status(200).json({ activo: true, id: p.id });
    }

    const id = Number(b.id); if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Proyecto desconocido.' });
    const [p] = await sb(`inc_proyectos?select=*&id=eq.${id}`);
    if (!p) return res.status(404).json({ error: 'Ese proyecto no existe.' });
    const esCreador = p.creador_id === u.id;
    const equipo = await sb(`inc_equipo?select=usuario_id,pct&proyecto=eq.${id}`);
    const enEquipo = equipo.some((m) => m.usuario_id === u.id);
    const ok = (extra = {}) => res.status(200).json({ activo: true, ok: true, ...extra });

    if (b.accion === 'editar') {
      if (!esCreador && !yo.fundador) return res.status(403).json({ error: 'Solo el creador cambia su proyecto.' });
      const c = {};
      if (b.descripcion !== undefined) { const d = texto(b.descripcion, 1500); if (d.length < 10) return res.status(400).json({ error: 'La descripción es muy corta.' }); c.descripcion = d; }
      if (b.abierto !== undefined) c.abierto = Boolean(b.abierto);
      if (b.resumen !== undefined) { const r = texto(b.resumen, 160); if (r.length < 10) return res.status(400).json({ error: 'El resumen es muy corto.' }); c.resumen = r; }
      if (b.genero !== undefined) { if (!GENEROS.includes(b.genero)) return res.status(400).json({ error: 'Elige el género.' }); c.genero = b.genero; }
      if (b.buscamos !== undefined) c.buscamos = texto(b.buscamos, 120) || null;
      if (b.portada !== undefined) { c.portada = b.portada ? rutaValida(id, b.portada) : null; if (b.portada && !c.portada) return res.status(400).json({ error: 'Imagen no válida.' }); }
      if (b.plataforma !== undefined) c.plataforma = ['genesis', 'externo', 'exclusivo'].includes(b.plataforma) ? b.plataforma : null;
      if (b.plataformaNombre !== undefined) c.plataforma_nombre = texto(b.plataformaNombre, 40) || null;
      if (b.estudio !== undefined) c.estudio = texto(b.estudio, 60) || null;
      if (b.enlaceOficial !== undefined) { c.enlace_oficial = b.enlaceOficial ? enlace(b.enlaceOficial) : null; if (b.enlaceOficial && !c.enlace_oficial) return res.status(400).json({ error: 'El link oficial debe empezar con https://' }); }
      if (b.fechaDemo !== undefined) c.fecha_demo = fechaValida(b.fechaDemo);
      if (b.fechaLanzamiento !== undefined) c.fecha_lanzamiento = fechaValida(b.fechaLanzamiento);
      if (b.demoHasta !== undefined) c.demo_hasta = fechaValida(b.demoHasta);
      if (b.precioDemo !== undefined) { const n = numero(b.precioDemo, 1000); if (n === null) return res.status(400).json({ error: 'El precio de la demo va de 0 a 1000 de plata.' }); c.precio_demo = n; }
      if (b.precioJuego !== undefined) { const n = numero(b.precioJuego, 1000); if (n === null) return res.status(400).json({ error: 'El precio del juego va de 0 a 1000 de plata.' }); c.precio_juego = n; }
      if (b.enlaceDemo !== undefined) { c.enlace_demo = b.enlaceDemo ? enlace(b.enlaceDemo) : null; if (b.enlaceDemo && !c.enlace_demo) return res.status(400).json({ error: 'El enlace de la demo debe empezar con https://' }); }
      if (b.enlaceJuego !== undefined) { c.enlace_juego = b.enlaceJuego ? enlace(b.enlaceJuego) : null; if (b.enlaceJuego && !c.enlace_juego) return res.status(400).json({ error: 'El enlace del juego debe empezar con https://' }); }
      // Ya lanzado, el juego sale en el Salón: solo un fundador cambia a dónde lleva.
      if (p.etapa === 'lanzamiento' && !yo.fundador && c.enlace_juego !== undefined && c.enlace_juego !== p.enlace_juego) return res.status(403).json({ error: 'Un fundador cambia el enlace de un juego lanzado.' });
      if (!Object.keys(c).length) return ok();
      await sb(`inc_proyectos?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ ...c, actualizado: new Date().toISOString() }) });
      return ok();
    }

    // Subir una imagen (portada o novedad): devuelve un enlace para mandar el archivo directo al almacén.
    if (b.accion === 'imagen') {
      if (!enEquipo && !yo.fundador) return res.status(403).json({ error: 'Solo el equipo sube imágenes.' });
      const ext = ['png', 'jpg', 'webp'].includes(b.ext) ? b.ext : null; if (!ext) return res.status(400).json({ error: 'Usa PNG, JPG o WebP.' });
      const ruta = `incubadora/${id}/${Math.random().toString(36).slice(2, 12)}-${Date.now().toString(36)}.${ext}`;
      return ok({ ruta, subida: await enlaceSubida('obras', ruta) });
    }
    // Wishlist: guardar el proyecto para seguirlo y recibir avisos.
    if (b.accion === 'wishlist') {
      if (b.quitar) await sb(`inc_wishlist?proyecto=eq.${id}&usuario_id=eq.${u.id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
      else { await sb('inc_wishlist?on_conflict=proyecto,usuario_id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ proyecto: id, usuario_id: u.id }) }); if (!enEquipo) await contar(u.id, (x) => sumarProyecto(x, 'wishProy', id)); }
      return ok();
    }
    // Avanzar de etapa: el creador hasta producción; demo, QA y lanzamiento los autoriza un fundador.
    if (b.accion === 'etapa') {
      const i = ETAPAS.indexOf(p.etapa); const destino = ETAPAS[i + 1];
      if (!destino) return res.status(400).json({ error: 'Ya está lanzado.' });
      const deFundador = ['demo', 'qa', 'lanzamiento'].includes(destino);
      if (deFundador ? !yo.fundador : !(esCreador || yo.fundador)) return res.status(403).json({ error: deFundador ? 'Un fundador autoriza esta etapa.' : 'Solo el creador avanza su proyecto.' });
      if (destino === 'demo' && !(p.enlace_demo && Number(p.precio_demo) >= 0)) return res.status(400).json({ error: 'Falta el enlace de la demo.' });
      if (destino === 'lanzamiento' && !p.enlace_juego) return res.status(400).json({ error: 'Falta el enlace del juego.' });
      const movido = await sb(`inc_proyectos?id=eq.${id}&etapa=eq.${p.etapa}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ etapa: destino, actualizado: new Date().toISOString() }) });
      if (movido.length) {
        await sb('inc_comentarios', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ proyecto: id, usuario_id: u.id, tipo: 'novedad', texto: `${p.titulo} pasó a ${NOMBRE_ETAPA[destino]}.`, etapa: destino }) });
        await avisar(id, `${p.titulo} pasó a ${NOMBRE_ETAPA[destino]}`, u.id);
        await contar(p.creador_id, (x) => { x.cont.etapasLider = (x.cont.etapasLider || 0) + 1; }); // rol Desarrollador (Mago)
      }
      return ok({ etapa: destino });
    }

    // Borrar una publicación: quien la escribió, el creador del proyecto o un administrador.
    if (b.accion === 'borrar-comentario') {
      const [c] = await sb(`inc_comentarios?select=id,usuario_id&id=eq.${Number(b.comentario) || 0}&proyecto=eq.${id}`);
      if (!c) return res.status(404).json({ error: 'Esa publicación ya no existe.' });
      if (!(c.usuario_id === u.id || esCreador || yo.admin)) return res.status(403).json({ error: 'No puedes borrar esta publicación.' });
      await sb(`inc_comentarios?id=eq.${c.id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
      return ok();
    }
    if (b.accion === 'like') {
      if (b.quitar) await sb(`inc_likes?proyecto=eq.${id}&usuario_id=eq.${u.id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
      else { await sb('inc_likes?on_conflict=proyecto,usuario_id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ proyecto: id, usuario_id: u.id }) }); if (!enEquipo) await contar(u.id, (x) => sumarProyecto(x, 'likeProy', id)); }
      return ok();
    }

    if (b.accion === 'comentar') {
      const t = texto(b.texto, 800); if (t.length < 2) return res.status(400).json({ error: 'Escribe algo.' });
      let tipo = ['comentario', 'mejora', 'bug', 'esbozo', 'equipo', 'novedad'].includes(b.tipo) ? b.tipo : 'comentario';
      if ((tipo === 'esbozo' || tipo === 'novedad') && !enEquipo) tipo = 'comentario';
      const imagen = b.imagen ? rutaValida(id, b.imagen) : null;
      if (b.imagen && (!imagen || !enEquipo)) return res.status(400).json({ error: 'Imagen no válida.' });
      if (tipo === 'equipo' && !yo.admin) tipo = 'comentario';
      if (tipo === 'bug' && !['demo', 'qa', 'lanzamiento'].includes(p.etapa)) tipo = 'mejora';
      const link = b.enlace ? enlace(b.enlace) : null;
      if (b.enlace && !link) return res.status(400).json({ error: 'El enlace debe empezar con https://' });
      const hoy = await sb(`inc_comentarios?select=id&usuario_id=eq.${u.id}&creado=gte.${new Date(Date.now() - 86400000).toISOString()}`);
      if (hoy.length >= 40) return res.status(429).json({ error: 'Llegaste al límite de comentarios de hoy.' });
      await sb('inc_comentarios', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ proyecto: id, usuario_id: u.id, tipo, texto: t, enlace: link, imagen, etapa: p.etapa }) });
      if (tipo === 'novedad' && b.avisar) await avisar(id, `Novedad en ${p.titulo}`, u.id);
      if (!enEquipo) await contar(u.id, (x) => sumarProyecto(x, 'comentProy', id)); // rol Interesado (Visionario)
      return ok();
    }

    // Postularse al equipo: solo si el creador lo abrió, y en idea, prototipo o producción.
    if (b.accion === 'postular') {
      if (!p.abierto || !['idea', 'prototipo', 'produccion'].includes(p.etapa)) return res.status(400).json({ error: 'Este equipo no recibe postulaciones.' });
      if (enEquipo) return res.status(400).json({ error: 'Ya eres parte del equipo.' });
      await sb('inc_postulaciones?on_conflict=proyecto,usuario_id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ proyecto: id, usuario_id: u.id, rol: texto(b.rol, 30) || null, mensaje: texto(b.resumen || b.mensaje, 300) || null }) });
      return ok();
    }
    if (b.accion === 'decidir') {
      if (!esCreador) return res.status(403).json({ error: 'Solo el creador elige a su equipo.' });
      const quien = String(b.usuario || ''); if (!/^[0-9a-f-]{36}$/.test(quien)) return res.status(400).json({ error: 'Cuenta desconocida.' });
      const acepta = Boolean(b.aceptar); let nuevoEnEquipo = [];
      await sb(`inc_postulaciones?proyecto=eq.${id}&usuario_id=eq.${quien}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado: acepta ? 'aceptada' : 'rechazada' }) });
      if (acepta) nuevoEnEquipo = await sb('inc_equipo?on_conflict=proyecto,usuario_id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify({ proyecto: id, usuario_id: quien, rol: texto(b.rol, 30) || (await sb(`inc_postulaciones?select=rol&proyecto=eq.${id}&usuario_id=eq.${quien}`))[0]?.rol || 'Equipo', pct: 0 }) });
      if (nuevoEnEquipo && nuevoEnEquipo.length) await contar(quien, (x) => { x.cont.equipos = (x.cont.equipos || 0) + 1; }); // rol Desarrollador (Constructor del reino)
      return ok();
    }
    // Equipo y porcentajes: el creador reparte el 75 % entre su equipo. Se fija hasta QA (después son participaciones).
    if (b.accion === 'equipo') {
      if (!esCreador) return res.status(403).json({ error: 'Solo el creador reparte el 75 %.' });
      if (CON_MERCADO.includes(p.etapa)) return res.status(400).json({ error: 'Desde la demo el reparto ya quedó fijo: ahora son participaciones.' });
      const lista = Array.isArray(b.equipo) ? b.equipo.slice(0, 20) : [];
      const conPct = lista.map((m) => ({ usuario_id: String(m.id || ''), rol: texto(m.rol, 30) || 'Equipo', pct: numero(m.pct, CREADORES) }));
      if (conPct.some((m) => m.pct === null || !equipo.some((e) => e.usuario_id === m.usuario_id))) return res.status(400).json({ error: 'Revisa los porcentajes (0 a 75) y que todos sean del equipo.' });
      if (Math.abs(sumaPct(conPct) - CREADORES) > 0.001) return res.status(400).json({ error: `Los porcentajes deben sumar ${CREADORES} %. Ahora suman ${sumaPct(conPct)} %.` });
      if (!conPct.some((m) => m.usuario_id === p.creador_id)) return res.status(400).json({ error: 'El creador sigue en el equipo.' });
      for (const m of conPct) await sb(`inc_equipo?proyecto=eq.${id}&usuario_id=eq.${m.usuario_id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ rol: m.rol, pct: m.pct }) });
      const fuera = equipo.filter((e) => !conPct.some((m) => m.usuario_id === e.usuario_id)).map((e) => e.usuario_id);
      if (fuera.length) await sb(`inc_equipo?proyecto=eq.${id}&usuario_id=in.(${fuera.join(',')})`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
      await sincronizarCreadores(id);
      return ok();
    }

    // Hype: 1 moneda básica, uno por jugador, solo en producción. Quien da Hype es Jugador Beta.
    if (b.accion === 'hype') {
      if (p.etapa !== 'produccion') return res.status(400).json({ error: 'El Hype se da en producción.' });
      // Regla: los juegos que se publican solo fuera de Génesis no reciben Hype (el Hype que ya tenían se queda).
      if (p.plataforma === 'externo') return res.status(400).json({ error: 'Este juego se publica solo fuera de Génesis: no recibe Hype.' });
      if (enEquipo) return res.status(400).json({ error: 'El equipo no da Hype a su propio juego.' });
      const cobro = await cobrarMonedas(u, 1);
      if (!cobro.cobrada) return res.status(409).json({ error: 'Necesitas 1 de plata.', sinMonedas: true });
      try { await llamar('inc_dar_hype', { p_proyecto: id, p_usuario: u.id }); }
      catch (err) { await sumarMonedas(u, { monedas: 1 }); return res.status(400).json({ error: err.estado === 409 ? 'Ya diste Hype a este juego.' : 'No se pudo dar Hype.' }); }
      await repartir(p, 1, 'Hype');
      // Rol de Inversionista: cada Hype dado.
      // Su Hype da experiencia (una vez por proyecto: inc_hype no se repite ni se quita) y el proyecto entra a su wishlist.
      try { await sb('inc_wishlist?on_conflict=proyecto,usuario_id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ proyecto: id, usuario_id: u.id }) }); } catch (_) {}
      try { await cambiarProgresoDe(u.id, (x) => { x.cont.hypes = (x.cont.hypes || 0) + 1; sumarProyecto(x, 'wishProy', id); x.xp += HYPE.xp; }); } catch (_) {}
      return ok({ saldo: cobro.saldo, xp: HYPE.xp });
    }

    // Acceso a la demo (solo jugadores Beta) o al juego lanzado. Lo que se paga se reparte.
    if (b.accion === 'acceso') {
      const tipo = b.tipo === 'juego' ? 'juego' : 'demo';
      if (tipo === 'demo' && !['demo', 'qa'].includes(p.etapa)) return res.status(400).json({ error: 'La demo no está abierta.' });
      if (tipo === 'juego' && p.etapa !== 'lanzamiento') return res.status(400).json({ error: 'El juego aún no se lanza.' });
      if (tipo === 'demo') {
        const [h] = await sb(`inc_hype?select=usuario_id&proyecto=eq.${id}&usuario_id=eq.${u.id}`);
        if (!h) return res.status(403).json({ error: 'La demo es para quienes dieron Hype.' });
      }
      const [ya] = await sb(`inc_accesos?select=tipo&proyecto=eq.${id}&usuario_id=eq.${u.id}&tipo=eq.${tipo}`);
      if (ya) return ok();
      const precio = r4(tipo === 'demo' ? p.precio_demo : p.precio_juego);
      let saldo = null;
      if (precio > 0) {
        const cobro = await cobrarMonedas(u, precio);
        if (!cobro.cobrada) return res.status(409).json({ error: `Necesitas ${Math.ceil(precio)} de plata.`, sinMonedas: true });
        saldo = cobro.saldo;
      }
      const nuevo = await sb('inc_accesos?on_conflict=proyecto,usuario_id,tipo', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify({ proyecto: id, usuario_id: u.id, tipo }) });
      if (!nuevo.length) { if (precio > 0) await sumarMonedas(u, { monedas: precio }); return ok(); }
      if (precio > 0) await repartir(p, precio, tipo === 'demo' ? 'Acceso a la demo' : 'Juego comprado');
      return ok({ saldo });
    }

    // Participaciones: se venden y se compran en demo, QA y lanzamiento.
    if (b.accion === 'vender') {
      if (!CON_MERCADO.includes(p.etapa)) return res.status(400).json({ error: 'Las participaciones se venden desde la demo.' });
      const pct = numero(b.pct, 100); const precio = numero(b.precio, 1000000);
      if (!pct || pct < 0.0001) return res.status(400).json({ error: 'Indica qué porcentaje vendes.' });
      if (!precio || precio <= 0) return res.status(400).json({ error: 'Indica el precio por cada 1 %.' });
      const mias = await sb(`inc_participaciones?select=pct&proyecto=eq.${id}&usuario_id=eq.${u.id}`);
      const enVenta = await sb(`inc_ordenes?select=restante&proyecto=eq.${id}&vendedor=eq.${u.id}&activa=eq.true`);
      const libre = r4(sumaPct(mias) - enVenta.reduce((t, o) => t + Number(o.restante), 0));
      if (pct > libre) return res.status(400).json({ error: `Puedes vender hasta ${libre} %.` });
      await sb('inc_ordenes', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ proyecto: id, vendedor: u.id, pct, restante: pct, precio }) });
      return ok();
    }
    if (b.accion === 'cancelar-orden') {
      await sb(`inc_ordenes?id=eq.${Number(b.orden) || 0}&vendedor=eq.${u.id}&proyecto=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ activa: false }) });
      return ok();
    }
    if (b.accion === 'comprar') {
      if (!CON_MERCADO.includes(p.etapa)) return res.status(400).json({ error: 'El mercado abre en la demo.' });
      const [o] = await sb(`inc_ordenes?select=id,vendedor,restante,precio,activa&id=eq.${Number(b.orden) || 0}&proyecto=eq.${id}`);
      if (!o || !o.activa) return res.status(400).json({ error: 'Esa venta ya no está disponible.' });
      if (o.vendedor === u.id) return res.status(400).json({ error: 'Es tu propia venta.' });
      const pct = numero(b.pct, Number(o.restante));
      if (!pct || pct <= 0) return res.status(400).json({ error: `Puedes comprar hasta ${Number(o.restante)} %.` });
      const total = r4(pct * Number(o.precio));
      const cobro = await cobrarMonedas(u, total);
      if (!cobro.cobrada) return res.status(409).json({ error: `Necesitas ${Math.ceil(total)} de plata.`, sinMonedas: true });
      try { await llamar('inc_comprar', { p_orden: o.id, p_comprador: u.id, p_pct: pct }); }
      catch { await sumarMonedas(u, { monedas: total }); return res.status(400).json({ error: 'No se pudo comprar. Te devolvimos tu plata.' }); }
      // Rol de Mecenas: cuenta compras y ventas (aquí y, cuando abra, en el Bazar). Inversionista: participaciones compradas.
      try { await cambiarProgresoDe(u.id, (x) => { x.cont.compras = (x.cont.compras || 0) + 1; x.cont.participaciones = (x.cont.participaciones || 0) + 1; }); await cambiarProgresoDe(o.vendedor, (x) => { x.cont.ventas = (x.cont.ventas || 0) + 1; }); } catch (_) {}
      return ok({ saldo: cobro.saldo, total });
    }

    // Reclamo de autoría: mientras esté abierto, la parte de los creadores queda retenida.
    if (b.accion === 'reclamar') {
      if (esCreador) return res.status(400).json({ error: 'Es tu propio proyecto.' });
      const t = texto(b.texto, 800); if (t.length < 10) return res.status(400).json({ error: 'Explica por qué la idea es tuya.' });
      const [abierto] = await sb(`inc_reclamos?select=id&proyecto=eq.${id}&usuario_id=eq.${u.id}&estado=eq.abierto`);
      if (abierto) return res.status(400).json({ error: 'Ya tienes un reclamo abierto en este proyecto.' });
      await sb('inc_reclamos', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ proyecto: id, usuario_id: u.id, texto: t }) });
      return ok();
    }
    if (b.accion === 'resolver-reclamo') {
      if (!yo.fundador) return res.status(403).json({ error: 'Un fundador resuelve los reclamos.' });
      const estado = b.aceptar ? 'aceptado' : 'rechazado';
      await sb(`inc_reclamos?id=eq.${Number(b.reclamo) || 0}&proyecto=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado, resuelto_por: u.id }) });
      return ok();
    }
    if (b.accion === 'liberar') {
      if (!yo.fundador) return res.status(403).json({ error: 'Un fundador libera lo retenido.' });
      try { const r = await llamar('inc_liberar', { p_proyecto: id }); return ok(r || {}); }
      catch { return res.status(400).json({ error: 'Aún hay reclamos abiertos.' }); }
    }
    return res.status(400).json({ error: 'Acción desconocida.' });
  } catch (err) {
    return res.status(200).json({ activo: false, error: 'La Incubadora no está disponible ahora.' });
  }
}
