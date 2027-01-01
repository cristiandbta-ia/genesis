// Creadores de Génesis: alta, obras postuladas (libros, juegos, arte) y revisión del equipo.
//   GET                                  → tu perfil de creador, tus obras y (si eres del equipo) lo que falta revisar
//   GET  ?rendimientos=1                 → cómo rinden tus juegos y libros, y tus ventas (api/_lib/rendimientos.js)
//   POST { accion: 'alta', ... }         → te das de alta o cambias tu perfil de creador
//   POST { accion: 'postular', ... }     → mandas una obra; si lleva archivo, responde un enlace para subirlo
//   POST { accion: 'listo', id }         → el archivo ya subió: la obra pasa a revisión
//   POST { accion: 'revisar', id, decision, precio, nota } → solo el equipo: aprobar o rechazar
// Solo se piden datos públicos de creador: nada de nombre legal, dirección, identificación ni datos bancarios.
import { hayBaseDeDatos, sb, usuarioDe, enlaceSubida, enlaceLectura } from './_lib/supabase.js';
import { calificacionesSiHay } from './_lib/estrellas.js';
import { ahoraMexico, cambiarProgresoDe } from './_lib/progreso.js';
import { sumarMonedas } from './_lib/monedas.js';
import { permisosDe, TITULOS, subirElite } from './_lib/permisos.js';
import { otorgar, PUBLICAR, registrarPremioTemporada, premioDeTemporada, JUEGOS_ARCADE, nivelDe, rolDe, personajeDe } from '../comun/progreso.js';
import { unaPorCuenta } from './tabla.js';
import { filtroJuego } from './_lib/supabase.js';
import { literal } from './_lib/altas.js';
import { arte } from './_lib/arte.js';
import { rendimientos } from './_lib/rendimientos.js';
import { testers } from './_lib/testers.js';
import { videos } from './_lib/videos.js';
import { cartas, cartasNuevas, limpiarCartas } from './_lib/cartas.js';

const TIPOS = ['libros', 'juegos', 'arte'];
const EDADES = ['Todo público', '6 a 8 años', '9 a 12 años', '13 años o más'];
const ARCHIVOS = {
  libro: { 'application/epub+zip': 'epub' },
  arte: { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' },
  juego: { 'application/zip': 'zip' },
};
const MAX_ARCHIVO = 50 * 1024 * 1024;
const texto = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const enlaceValido = (v) => { try { const x = new URL(v); return x.protocol === 'https:' ? x.toString().slice(0, 200) : ''; } catch { return ''; } };
const esEquipo = async (u) => (await permisosDe(u)).admin;

export const DIAS_PARA_CERRAR = 7;
// Cierra de verdad las temporadas cuyo cierre programado ya se cumplió: entrega los premios del top 100 de cada
// máquina (partidas hasta el corte) y abre la siguiente. Si se corta a la mitad, se vuelve a correr: nadie cobra dos veces.
export async function cerrarVencidas() {
  let vencidas = [];
  try { vencidas = await sb(`temporadas?select=id,nombre,inicio,cierre_corte,cierre_nombre&cerrada=eq.false&cierre_oficial=lte.${new Date().toISOString()}&order=id.asc`); } catch { return []; }
  const hechas = [];
  for (const t of vencidas) {
    const fecha = t.cierre_corte; let entregados = 0;
    for (const juego of JUEGOS_ARCADE) {
      const filas = unaPorCuenta((await sb(`retos?select=usuario_id,puntos&${filtroJuego(juego)}&valido=eq.true&usuario_id=not.is.null&fecha=gte.${t.inicio}&fecha=lte.${fecha}&order=puntos.desc,creado.asc&limit=5000`)).map((f) => ({ ...f, quien: f.usuario_id })), 100);
      for (const [i, f] of filas.entries()) {
        const lugar = i + 1; const p = premioDeTemporada(lugar);
        if (lugar <= 10) await subirElite(f.quien, 'S'); // Élite S: top 10 de la moneda dorada al cerrar la temporada
        const nuevo = await sb('premios_temporada?on_conflict=temporada,juego,usuario_id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify({ temporada: t.id, juego, usuario_id: f.quien, lugar, monedas: p.monedas, xp: p.xp, doradas: p.doradas }) });
        if (!nuevo.length) continue;
        await sumarMonedas({ id: f.quien }, { monedas: p.monedas, doradas: p.doradas });
        await cambiarProgresoDe(f.quien, (s) => {
          const r = registrarPremioTemporada(s, { juego, lugar, nombreTemporada: t.nombre, fecha });
          // Se le avisa la próxima vez que entre.
          s.cont.pendientes = [...(s.cont.pendientes || []), ...r.detalle.map(([x, n]) => [`${x}: +${n} XP`, 0]), [`+${p.monedas} monedas guardadas${p.doradas ? ` y ${p.doradas} doradas extra` : ''}`, 0], ...r.insignias.map((x) => [`Insignia: ${x.nombre}`, 0])].slice(-30);
          return r;
        });
        entregados += 1;
      }
    }
    const cerro = await sb(`temporadas?id=eq.${t.id}&cerrada=eq.false`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ cerrada: true, fin: fecha }) });
    if (cerro.length) {
      const d = new Date(`${fecha}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1);
      await sb('temporadas', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ nombre: t.cierre_nombre || `Temporada ${t.id + 1}`, inicio: d.toISOString().slice(0, 10) }) });
    }
    hechas.push({ temporada: t.nombre, entregados });
  }
  return hechas;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!hayBaseDeDatos()) return res.status(200).json({ activo: false });
  // Cierre programado vencido: lo corre el cron diario de Vercel y también cualquier visita al panel.
  if (req.method === 'GET' && req.query && req.query.cron === 'temporadas') return res.status(200).json({ activo: true, cerradas: await cerrarVencidas(), cartas: await limpiarCartas() });
  const u = await usuarioDe(req);
  // Arte y audio a la venta (Pegaso y Nigromante): GET ?arte=… y POST { accion: 'arte-…' }. La muestra de audio se oye sin cuenta.
  if ((req.method === 'GET' && req.query && req.query.arte) || (req.method === 'POST' && req.body && String(req.body.accion || '').startsWith('arte-'))) return arte(req, res, u);
  // Buzón de cartas: escribir (con cuenta) y la bandeja del equipo.
  if ((req.method === 'GET' && req.query && req.query.carta) || (req.method === 'POST' && req.body && String(req.body.accion || '').startsWith('carta-'))) return cartas(req, res, u);
  if (!u) return res.status(200).json({ activo: true, sinCuenta: true });
  if (req.method === 'GET' && req.query && req.query.rendimientos) return rendimientos(req, res, u);
  // Testers: códigos y reporte de su semana. Solo fundadores.
  if (req.method === 'POST' && req.body && String(req.body.accion || '').startsWith('tester-')) return testers(req, res, u);
  // Videos de TV: solo fundadores.
  if (req.method === 'POST' && req.body && String(req.body.accion || '').startsWith('video-')) return videos(req, res, u);
  try {
    const [creador] = await sb(`creadores?select=nombre,tipos,descripcion,pais,portafolio,regalias,fama,diamantes,creado&usuario_id=eq.${u.id}`);
    if (req.method === 'GET') {
      const obras = creador ? await sb(`postulaciones?select=id,tipo,titulo,estado,nota,precio_sugerido,creado&creador_id=eq.${u.id}&order=creado.desc&limit=50`) : [];
      const misLibros = creador ? await sb(`libros?select=id,titulo,precio,lectores,postulacion_id&autor_id=eq.${u.id}`) : [];
      const estrellas = misLibros.length ? (await calificacionesSiHay()).libros : {};
      const libros = misLibros.map((l) => ({ ...l, promedio: (estrellas[l.id] || {}).promedio || 0, calificaciones: (estrellas[l.id] || {}).total || 0 }));
      const permisos = await permisosDe(u); const equipo = permisos.admin;
      let porRevisar = [];
      if (equipo) {
        porRevisar = await sb('postulaciones?select=id,creador_id,tipo,titulo,descripcion,edad,precio_sugerido,con_ia,archivo,enlace,creado&estado=eq.revision&order=creado.asc&limit=30');
        const nombres = porRevisar.length ? await sb(`creadores?select=usuario_id,nombre&usuario_id=in.(${[...new Set(porRevisar.map((p) => p.creador_id))].join(',')})`) : [];
        porRevisar = await Promise.all(porRevisar.map(async (p) => ({ ...p, creador: (nombres.find((n) => n.usuario_id === p.creador_id) || {}).nombre, archivo: undefined, ver: p.archivo ? await enlaceLectura('obras', p.archivo).catch(() => null) : null })));
      }
      // Arte y audio que espera revisión (con su imagen o su muestra).
      let arteRevision = [];
      if (equipo) {
        try {
          const lista = await sb('arte_obras?select=id,autor,tipo,nombre,descripcion,copias,moneda,precio,duracion,archivo,creado&estado=eq.revision&order=creado.asc&limit=30');
          const nom = lista.length ? await sb(`perfiles?select=id,nombre_visible&id=in.(${[...new Set(lista.map((x) => x.autor))].join(',')})`) : [];
          arteRevision = await Promise.all(lista.map(async (x) => ({ ...x, archivo: undefined, autorNombre: (nom.find((n) => n.id === x.autor) || {}).nombre_visible || 'Jugador', precio: Number(x.precio), ver: x.tipo === 'imagen' ? await enlaceLectura('obras', x.archivo, 900).catch(() => null) : `/api/creadores?arte=muestra&id=${x.id}` })));
        } catch (_) {}
      }
      if (permisos.fundador) await cerrarVencidas();
      const temporada = permisos.fundador ? (await sb('temporadas?select=id,nombre,inicio,cierre_pedido,cierre_oficial,cierre_corte,cierre_nombre&cerrada=eq.false&order=id.desc&limit=1'))[0] || null : null;
      const codigos = equipo ? await sb('codigos?select=codigo,tipo,descripcion,monedas,xp,doradas,diamantes,usos_max,usos,vence,activo&tipo=neq.tester&order=creado.desc&limit=50') : [];
      return res.status(200).json({ activo: true, creador: creador ? { ...creador, regalias: Number(creador.regalias) } : null, obras, libros, equipo, permisos, porRevisar, arteRevision, codigos, temporada, cartas: equipo ? await cartasNuevas() : 0 });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Usa GET o POST' });
    const b = req.body || {};

    if (b.accion === 'alta') {
      const nombre = texto(b.nombre, 24); const tipos = (Array.isArray(b.tipos) ? b.tipos : []).filter((t) => TIPOS.includes(t));
      if (nombre.length < 3) return res.status(400).json({ error: 'Tu nombre de creador necesita al menos 3 letras.' });
      if (!tipos.length) return res.status(400).json({ error: 'Elige qué vas a crear: libros, juegos o arte.' });
      if (!creador && b.acepto !== true) return res.status(400).json({ error: 'Para darte de alta acepta las reglas de creadores.' });
      const fila = { usuario_id: u.id, nombre, tipos, descripcion: texto(b.descripcion, 280) || null, pais: texto(b.pais, 40) || null, portafolio: enlaceValido(b.portafolio) || null, ...(creador ? {} : { acepto_reglas: new Date().toISOString() }) };
      await sb('creadores?on_conflict=usuario_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(fila) });
      return res.status(200).json({ activo: true, ok: true });
    }
    // Administración: lista de cuentas con información no sensible (sin correos), desempeño, premios y alertas.
    if (b.accion === 'usuarios') {
      const yo = await permisosDe(u); if (!yo.admin) return res.status(403).json({ error: 'Solo administradores ven la lista de cuentas.' });
      const buscar = texto(b.buscar, 24);
      const perfiles = await sb(`perfiles?select=id,nombre_visible,tipo,creado,intereses${buscar ? `&nombre_visible=ilike.*${literal(buscar)}*` : ''}&order=creado.desc&limit=1000`);
      const ids = perfiles.map((x) => x.id); const lista = ids.join(',');
      const vacio = [[], [], [], [], [], [], [], [], [], [], [], [], [], []];
      const [prog, mon, tit, sem, temp, can, conducta, libros, creadores, obras, equipoInc, proyectos, hype, ordenes] = ids.length ? await Promise.all([
        sb(`progreso?select=usuario_id,xp,estado&usuario_id=in.(${lista})`), sb(`monedas?select=usuario_id,saldo,banco,doradas_extra&usuario_id=in.(${lista})`),
        sb(`titulos?select=usuario_id,titulo,admin,elite&usuario_id=in.(${lista})`), sb(`premios_semana?select=usuario_id,xp&usuario_id=in.(${lista})`),
        sb(`premios_temporada?select=usuario_id,monedas,xp,doradas&usuario_id=in.(${lista})`), sb(`canjes?select=usuario_id,codigo&usuario_id=in.(${lista})`),
        sb(`reportes?select=sobre,estado,valido&juego=eq.conducta&sobre=in.(${lista})`), sb(`libros?select=autor_id&publicado=eq.true&autor_id=in.(${lista})`),
        sb(`creadores?select=usuario_id,tipos&usuario_id=in.(${lista})`), sb(`postulaciones?select=creador_id&estado=eq.revision&creador_id=in.(${lista})`),
        sb(`inc_equipo?select=usuario_id&usuario_id=in.(${lista})`), sb(`inc_proyectos?select=creador_id,etapa,precio_demo,precio_juego&creador_id=in.(${lista})`),
        sb(`inc_hype?select=usuario_id&usuario_id=in.(${lista})`), sb(`inc_ordenes?select=vendedor&activa=eq.true&restante=gt.0&vendedor=in.(${lista})`),
      ]) : vacio;
      const hoy = Date.now(); const dias = (f) => (f ? (hoy - new Date(`${f}T12:00:00-06:00`).getTime()) / 864e5 : Infinity);
      const tiene = (filas, campo, id) => filas.some((y) => y[campo] === id);
      const todos = perfiles.map((x) => {
        const p = prog.find((y) => y.usuario_id === x.id); const s = p ? p.estado || {} : {}; const m = mon.find((y) => y.usuario_id === x.id) || {};
        const t = tit.find((y) => y.usuario_id === x.id) || {};
        const premiosSemana = sem.filter((y) => y.usuario_id === x.id && y.xp > 0); const premiosTemp = temp.filter((y) => y.usuario_id === x.id); const canjes = can.filter((y) => y.usuario_id === x.id);
        const alertas = [];
        if (canjes.length >= 10) alertas.push(`${canjes.length} códigos canjeados`);
        if ((s.partidas || 0) < 5 && (p ? p.xp : 0) > 3000) alertas.push('mucha XP con pocas partidas');
        if ((m.banco || 0) > 50000 && !premiosTemp.length) alertas.push('muchas monedas guardadas sin premios de temporada');
        const rep = conducta.filter((y) => y.sobre === x.id); const repAbiertos = rep.filter((y) => y.estado === 'nuevo' || y.valido).length;
        if (repAbiertos) alertas.push(`${repAbiertos} ${repAbiertos === 1 ? 'reporte' : 'reportes'} de conducta`);
        const intereses = x.intereses || []; const cr = creadores.find((y) => y.usuario_id === x.id);
        const ultima = [s.ultimaVisita, s.ultimoDiaJuego].filter(Boolean).sort().pop() || '';
        const proys = proyectos.filter((y) => y.creador_id === x.id);
        const grupos = {
          conducta: repAbiertos > 0, alertas: alertas.length > 0,
          escritores: intereses.includes('escritura') || tiene(libros, 'autor_id', x.id) || Boolean(cr && (cr.tipos || []).includes('libros')),
          desarrolladores: intereses.includes('desarrollo') || tiene(equipoInc, 'usuario_id', x.id) || proys.length > 0 || Boolean(cr && (cr.tipos || []).includes('juegos')),
          streamers: intereses.includes('streaming'), artistas: intereses.includes('arte') || Boolean(cr && (cr.tipos || []).includes('arte')), musicos: intereses.includes('musica'),
          elite: Boolean(t.elite), qa: ((s.cont || {}).qa || 0) > 0, beta: tiene(hype, 'usuario_id', x.id), revision: tiene(obras, 'creador_id', x.id),
          nuevos: hoy - new Date(x.creado).getTime() < 7 * 864e5, inactivos: dias(ultima) > 30,
          venden: tiene(libros, 'autor_id', x.id) || tiene(ordenes, 'vendedor', x.id) || proys.some((y) => (y.etapa === 'demo' && Number(y.precio_demo) > 0) || (y.etapa === 'lanzamiento' && Number(y.precio_juego) > 0)),
          ninos: x.tipo === 'nino',
        };
        return {
          id: x.id, nombre: x.nombre_visible, tipo: x.tipo, desde: x.creado, titulo: t.titulo || null, elite: t.elite || null, admin: Boolean(t.admin),
          nivel: nivelDe(p ? p.xp : 0).nivel, xp: p ? p.xp : 0, rol: rolDe({ insignias: {}, cont: {}, ...s }), personaje: personajeDe(rolDe({ insignias: {}, cont: {}, ...s }), { insignias: {}, cont: {}, ...s }), partidas: s.partidas || 0, insignias: Object.keys(s.insignias || {}).length,
          monedas: Math.floor(Number(m.saldo || 0) + Number(m.banco || 0) + 1e-9), doradasExtra: Math.floor(Number(m.doradas_extra || 0) + 1e-9), ultima, qa: (s.cont || {}).qa || 0, intereses,
          premiosSemana: premiosSemana.length, premiosTemporada: premiosTemp.length, canjes: canjes.map((y) => y.codigo), alertas, reportesConducta: rep.length, grupos,
        };
      });
      // Cuántos hay en cada filtro (para mostrarlo en la lista) y la lista ya filtrada y ordenada.
      const cuentas = {}; for (const x of todos) for (const [k, v] of Object.entries(x.grupos)) if (v) cuentas[k] = (cuentas[k] || 0) + 1;
      const filtro = String(b.filtro || ''); const titulo = String(b.titulo || ''); const rol = String(b.rol || '');
      let usuarios = todos.filter((x) => (!filtro || x.grupos[filtro]) && (!titulo || (titulo === 'ninguno' ? !x.titulo : x.titulo === titulo)) && (!rol || x.rol === rol));
      const orden = String(b.orden || 'nivel');
      usuarios.sort(orden === 'recientes' ? (a, c) => String(c.desde).localeCompare(String(a.desde)) : orden === 'nombre' ? (a, c) => a.nombre.localeCompare(c.nombre, 'es') : orden === 'activos' ? (a, c) => String(c.ultima).localeCompare(String(a.ultima)) : (a, c) => c.xp - a.xp);
      const total = usuarios.length; usuarios = usuarios.slice(0, 100);
      return res.status(200).json({ activo: true, usuarios, total, cuentas, fundador: yo.fundador });
    }
    // Errores que reportan los jugadores: los ven los administradores.
    if (b.accion === 'reportes' || b.accion === 'reporte-revisado') {
      if (!(await esEquipo(u))) return res.status(403).json({ error: 'Solo administradores ven los reportes.' });
      if (b.accion === 'reporte-revisado') {
        const id = Number(b.id); if (!Number.isInteger(id)) return res.status(400).json({ error: 'Reporte desconocido.' });
        // Válido: el error era real y suma 1 punto al rol de QA de quien lo reportó (una sola vez por reporte).
        const valido = b.reabrir ? null : Boolean(b.valido);
        const [antes] = await sb(`reportes?select=usuario_id,valido,juego&id=eq.${id}`);
        if (!antes) return res.status(400).json({ error: 'Reporte desconocido.' });
        await sb(`reportes?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado: b.reabrir ? 'nuevo' : 'revisado', valido, revisado_por: u.id }) });
        const suma = antes.juego === 'conducta' ? 0 : (valido === true ? 1 : 0) - (antes.valido === true ? 1 : 0);
        if (suma && antes.usuario_id) await cambiarProgresoDe(antes.usuario_id, (x) => { x.cont.qa = Math.max(0, (x.cont.qa || 0) + suma); });
        return res.status(200).json({ activo: true, ok: true });
      }
      const estado = b.estado === 'revisado' ? 'revisado' : 'nuevo';
      const tipo = b.tipo === 'conducta' ? '&juego=eq.conducta' : '&juego=neq.conducta';
      const lista = await sb(`reportes?select=id,usuario_id,sobre,juego,texto,version,estado,valido,creado&estado=eq.${estado}${tipo}&order=creado.desc&limit=50`);
      const ids = [...new Set(lista.flatMap((x) => [x.usuario_id, x.sobre]).filter(Boolean))];
      const nombres = ids.length ? await sb(`perfiles?select=id,nombre_visible&id=in.(${ids.join(',')})`) : [];
      const nombre = (q) => (nombres.find((n) => n.id === q) || {}).nombre_visible || 'Jugador';
      return res.status(200).json({ activo: true, reportes: lista.map(({ usuario_id: q, sobre, ...x }) => ({ ...x, quien: nombre(q), ...(sobre ? { sobre, sobreNombre: nombre(sobre) } : {}) })) });
    }
    if (b.accion === 'titulo') {
      const yo = await permisosDe(u); if (!yo.fundador) return res.status(403).json({ error: 'Solo los fundadores asignan títulos.' });
      const id = String(b.id || ''); if (!/^[0-9a-f-]{36}$/.test(id)) return res.status(400).json({ error: 'Cuenta desconocida.' });
      const titulo = b.titulo ? String(b.titulo) : null;
      if (titulo && !TITULOS.includes(titulo)) return res.status(400).json({ error: 'Título desconocido.' });
      if (id === u.id && titulo !== 'fundador') return res.status(400).json({ error: 'No puedes quitarte tu propio título de fundador.' });
      // El acceso de administrador: siempre para fundador y administrador; para asociado, el que elija el fundador; para los demás, no.
      const admin = titulo === 'fundador' || titulo === 'administrador' || (titulo === 'asociado' && Boolean(b.admin));
      await sb('titulos?on_conflict=usuario_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ usuario_id: id, titulo, admin, asignado_por: u.id, actualizado: new Date().toISOString() }) });
      return res.status(200).json({ activo: true, ok: true });
    }
    // Códigos promocionales: solo el equipo los crea o los pausa.
    if (b.accion === 'codigo-crear' || b.accion === 'codigo-activo') {
      const yo = await permisosDe(u); if (!yo.admin) return res.status(403).json({ error: 'Solo el equipo de Génesis maneja los códigos.' });
      const codigo = String(b.codigo || '').toUpperCase().replace(/\s+/g, '');
      if (!/^[A-Z0-9-]{4,24}$/.test(codigo)) return res.status(400).json({ error: 'El código va de 4 a 24 letras, números o guiones.' });
      if (b.accion === 'codigo-activo') {
        await sb(`codigos?codigo=eq.${encodeURIComponent(codigo)}${yo.fundador ? '' : '&tipo=neq.tester'}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ activo: Boolean(b.activo) }) });
        return res.status(200).json({ activo: true, ok: true });
      }
      const tipo = ['bienvenida', 'editorial', 'comunidad', 'premio'].includes(b.tipo) ? b.tipo : null;
      if (!tipo) return res.status(400).json({ error: 'Elige el tipo de código.' });
      const entero = (v, max) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));
      const fila = { codigo, tipo, descripcion: texto(b.descripcion, 120) || null, monedas: entero(b.monedas, 500), xp: entero(b.xp, 2000), doradas: entero(b.doradas, 5), diamantes: entero(b.diamantes, 10), usos_max: Number(b.usosMax) > 0 ? entero(b.usosMax, 1000000) : null, vence: /^\d{4}-\d{2}-\d{2}$/.test(b.vence || '') ? `${b.vence}T23:59:59-06:00` : null, creado_por: u.id };
      if (!fila.monedas && !fila.xp && !fila.doradas && !fila.diamantes) return res.status(400).json({ error: 'El código tiene que dar algo: monedas, XP, moneda dorada o diamantes.' });
      try { await sb('codigos', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(fila) }); }
      catch (err) { if (err.estado === 409) return res.status(400).json({ error: 'Ese código ya existe.' }); throw err; }
      return res.status(200).json({ activo: true, ok: true });
    }
    // Cerrar la temporada de la moneda dorada en dos pasos, para evitar errores: un fundador la programa (con
    // confirmación) y se cierra sola una semana después; durante esa semana se puede revertir. Los premios del
    // top 100 cuentan las partidas hasta el día en que se programó y la siguiente empieza al día siguiente.
    if (b.accion === 'temporada-cerrar' || b.accion === 'temporada-revertir') {
      if (!(await permisosDe(u)).fundador) return res.status(403).json({ error: 'Solo los fundadores cierran temporadas.' });
      const [t] = await sb('temporadas?select=id,nombre,inicio,cierre_oficial&cerrada=eq.false&order=id.desc&limit=1');
      if (!t) return res.status(400).json({ error: 'No hay una temporada abierta.' });
      if (b.accion === 'temporada-revertir') {
        if (!t.cierre_oficial) return res.status(400).json({ error: 'Esa temporada no tiene un cierre programado.' });
        await sb(`temporadas?id=eq.${t.id}&cerrada=eq.false`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ cierre_pedido: null, cierre_oficial: null, cierre_corte: null, cierre_nombre: null, cierre_por: null }) });
        return res.status(200).json({ activo: true, revertida: t.nombre });
      }
      if (t.cierre_oficial) return res.status(400).json({ error: `El cierre de ${t.nombre} ya está programado.` });
      const { fecha } = ahoraMexico();
      const oficial = new Date(Date.now() + DIAS_PARA_CERRAR * 24 * 3600 * 1000).toISOString();
      await sb(`temporadas?id=eq.${t.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ cierre_pedido: new Date().toISOString(), cierre_oficial: oficial, cierre_corte: fecha, cierre_nombre: texto(b.nombre, 40) || null, cierre_por: u.id }) });
      return res.status(200).json({ activo: true, programada: t.nombre, oficial, corte: fecha });
    }
    if (!creador) return res.status(403).json({ error: 'Primero date de alta como creador.' });

    if (b.accion === 'postular') {
      const tipo = ['libro', 'juego', 'arte'].includes(b.tipo) ? b.tipo : null;
      const titulo = texto(b.titulo, 80);
      if (!tipo) return res.status(400).json({ error: 'Elige si es un libro, un juego o arte.' });
      if (titulo.length < 3) return res.status(400).json({ error: 'El título necesita al menos 3 letras.' });
      const a = b.archivo && typeof b.archivo === 'object' ? b.archivo : null;
      const ext = a ? ARCHIVOS[tipo][a.tipo] : null;
      if (a && !ext) return res.status(400).json({ error: { libro: 'El libro va en EPUB, el formato de Kindle: de diseño fijo si es ilustrado o de texto si es una novela.', arte: 'El arte va en PNG, JPG o WEBP.', juego: 'El juego va en un ZIP.' }[tipo] });
      if (a && !(a.tamano > 0 && a.tamano <= MAX_ARCHIVO)) return res.status(400).json({ error: 'El archivo puede pesar hasta 50 MB.' });
      const enlace = enlaceValido(b.enlace);
      if (!a && !(tipo === 'juego' && enlace)) return res.status(400).json({ error: tipo === 'juego' ? 'Sube el ZIP del juego o pon un enlace https.' : 'Sube el archivo de tu obra.' });
      const precio = Math.max(0, Math.min(50, Math.round(Number(b.precio) || 0)));
      const [p] = await sb('postulaciones', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ creador_id: u.id, tipo, titulo, descripcion: texto(b.descripcion, 600) || null, edad: EDADES.includes(b.edad) ? b.edad : 'Todo público', precio_sugerido: precio, con_ia: Boolean(b.conIa), enlace: enlace || null, estado: a ? 'subiendo' : 'revision' }) });
      if (!a) return res.status(200).json({ activo: true, id: p.id, estado: p.estado });
      const ruta = `postulaciones/${p.id}/obra.${ext}`;
      await sb(`postulaciones?id=eq.${p.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ archivo: ruta }) });
      return res.status(200).json({ activo: true, id: p.id, estado: 'subiendo', subida: await enlaceSubida('obras', ruta) });
    }
    if (b.accion === 'listo') {
      const r = await sb(`postulaciones?id=eq.${Number(b.id)}&creador_id=eq.${u.id}&estado=eq.subiendo`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ estado: 'revision' }) });
      return res.status(200).json({ activo: true, ok: r.length > 0 });
    }
    if (b.accion === 'revisar') {
      if (!(await esEquipo(u))) return res.status(403).json({ error: 'Solo el equipo de Génesis revisa las obras.' });
      const [p] = await sb(`postulaciones?select=*&id=eq.${Number(b.id)}&estado=eq.revision`);
      if (!p) return res.status(404).json({ error: 'Esa obra ya no está en revisión.' });
      const ahora = new Date().toISOString();
      if (b.decision !== 'aprobar') {
        await sb(`postulaciones?id=eq.${p.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado: 'rechazada', nota: texto(b.nota, 300) || null, revisado: ahora }) });
        return res.status(200).json({ activo: true, estado: 'rechazada' });
      }
      const precio = Math.max(0, Math.min(50, Math.round(Number(b.precio ?? p.precio_sugerido) || 0)));
      await sb(`postulaciones?id=eq.${p.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado: 'aprobada', nota: texto(b.nota, 300) || null, revisado: ahora }) });
      if (p.tipo === 'libro') await sb('libros', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ postulacion_id: p.id, autor_id: p.creador_id, titulo: p.titulo, descripcion: p.descripcion, edad: p.edad, precio, archivo: p.archivo }) });
      // Bono por publicar: XP, monedas, moneda dorada extra, fama e insignia de rol.
      const bono = PUBLICAR[p.tipo]; const { fecha } = ahoraMexico();
      try {
        await cambiarProgresoDe(p.creador_id, (s) => { s.xp += bono.xp; s.cont.publicadas = (s.cont.publicadas || 0) + 1; const k = { libro: 'librosPublicados', juego: 'juegosPublicados', arte: 'artePublicado' }[p.tipo]; s.cont[k] = (s.cont[k] || 0) + 1; otorgar(s, [p.tipo === 'libro' ? 'rol-escritor' : 'rol-desarrollador'], fecha); });
        await sumarMonedas({ id: p.creador_id }, { monedas: bono.monedas, doradas: bono.doradas });
        const [cr] = await sb(`creadores?select=fama&usuario_id=eq.${p.creador_id}`);
        if (cr) await sb(`creadores?usuario_id=eq.${p.creador_id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ fama: cr.fama + bono.fama }) });
      } catch { /* la obra ya quedó aprobada */ }
      return res.status(200).json({ activo: true, estado: 'aprobada', publicado: p.tipo === 'libro' });
    }
    return res.status(400).json({ error: 'Acción desconocida.' });
  } catch {
    return res.status(200).json({ activo: false, error: 'Creadores no está disponible ahora.' });
  }
}
