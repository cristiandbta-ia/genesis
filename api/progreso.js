// Progreso de la cuenta: insignias, experiencia y nivel.
//   GET                                 → tu progreso
//   GET ?social=<id>                    → amigos, fans, seguidos y (solo los tuyos) recientes
//   POST { accion: 'visita' }           → XP del día (se multiplica por la racha)
//   POST { accion: 'actividad', que }   → insignias de actividad del salón (ver repeticiones, clips…)
//   POST { accion: 'enlinea', datos }   → partida en línea terminada
//   POST { accion: 'unir', invitado }   → lo que ganaste sin cuenta en este teléfono pasa a tu cuenta
import { hayBaseDeDatos, usuarioDe, sb } from './_lib/supabase.js';
import { semanaDe } from './_lib/juegos.js';
import { cargar, guardar, respuesta, ahoraMexico, insigniasDeCierreDeMes, premiosDeSemana, cambiarProgresoDe } from './_lib/progreso.js';
import { sumarMonedas, pagarConDorada, aLaBolsa, cobrarMonedas, leerMonedas } from './_lib/monedas.js';
import { permisosDe } from './_lib/permisos.js';
import { perfilPublico, esId } from './_lib/publico.js';
import { socialDe, anotarPartida } from './_lib/amigos.js';
import { grupos } from './_lib/grupos.js';
import { exportarCalabaza, conColeccion } from './_lib/querencia.js';
import { coleccionDe } from './_lib/coleccion.js';
import { nube } from './_lib/nube.js';
import { rutaNeon } from './_lib/rutaneon.js';
import { JUEGOS } from '../juegos/catalogo.js';
import { MULTI } from '../multi/catalogo.js';
const LUGARES_REPORTE = [...JUEGOS.map((j) => j.id), ...MULTI.map((m) => m.id), 'salon', 'tabla', 'tv', 'mercado', 'perfil', 'otro'];
import { normalizar as normalizarAvatar } from '../comun/avatar.js';
import { vitrinaDe, inventarioDe, normalizarVitrina } from '../comun/vitrina.js';
import { normalizarRedes } from '../comun/redes.js';
import { rolDe, personajeDe, nivelDe, etapaDe, otorgar, registrarVisita, registrarActividad, registrarEnLinea, unir, ACTIVIDADES, JUEGOS_EN_LINEA, JUEGOS_CON_XP_EN_LINEA, INTERESES, PASES, puedeComprarPase, comprarPase, vistaPase, guiaDeRoles, PROTECTOR, comprarProtector } from '../comun/progreso.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!hayBaseDeDatos()) return res.status(200).json({ activo: false });
  const u = await usuarioDe(req);
  // Equipos (máximo 4) y clanes.
  if ((req.method === 'GET' && req.query && req.query.grupos) || (req.method === 'POST' && req.body && String(req.body.accion || '').startsWith('grupo-'))) return grupos(req, res, u);
  // Perfil público de cualquier jugador (no hace falta cuenta para verlo).
  if (req.method === 'GET' && req.query && req.query.publico) {
    if (!esId(req.query.publico)) return res.status(400).json({ error: 'Jugador desconocido.' });
    try {
      const admin = u ? (await permisosDe(u)).admin : false;
      const p = await perfilPublico(req.query.publico, u ? u.id : null, admin);
      return p ? res.status(200).json({ activo: true, perfil: p }) : res.status(404).json({ error: 'Ese jugador no existe.' });
    } catch (_) { return res.status(200).json({ activo: false, error: 'No se pudo leer el perfil.' }); }
  }
  // Sus amigos, fans, seguidos y, si es tu cuenta, con quién jugaste.
  if (req.method === 'GET' && req.query && req.query.social) {
    if (!esId(req.query.social)) return res.status(400).json({ error: 'Jugador desconocido.' });
    try {
      const social = await socialDe(req.query.social, u ? u.id : null);
      return social ? res.status(200).json({ activo: true, yo: u ? u.id : null, social }) : res.status(404).json({ error: 'Ese jugador no existe.' });
    } catch (_) { return res.status(200).json({ activo: false, error: 'No se pudieron leer las listas.' }); }
  }
  if (!u) return res.status(200).json({ activo: true, sinCuenta: true });
  // Querencia: la calabaza de una medalla del concurso pasa a tu perfil como coleccionable.
  if (req.method === 'POST' && req.body && req.body.accion === 'querencia-exportar') return exportarCalabaza(req, res, u);
  // Guardados por cuenta (granjas, repeticiones y ajustes): iguales en cualquier dispositivo.
  if (req.method === 'POST' && req.body && String(req.body.accion || '').startsWith('nube-')) return nube(req, res, u);
  // Ruta Neón: garaje, tienda, cajas y misiones de la cuenta.
  if (req.method === 'POST' && req.body && String(req.body.accion || '').startsWith('ruta-')) return rutaNeon(req, res, u);
  // Perfil público: intereses y frase, seguir, publicar y borrar. Las cuentas de niño solo eligen intereses.
  const social = ['perfil-editar', 'seguir', 'publicar', 'borrar-publicacion'];
  if (req.method === 'POST' && req.body && social.includes(req.body.accion)) {
    const b = req.body;
    try {
      const [yo] = await sb(`perfiles?select=id,tipo&id=eq.${u.id}`); if (!yo) return res.status(400).json({ error: 'Cuenta desconocida.' });
      const nino = yo.tipo === 'nino';
      if (b.accion === 'perfil-editar') {
        const intereses = [...new Set((Array.isArray(b.intereses) ? b.intereses : []).map(String))].filter((x) => INTERESES.some(([k]) => k === x)).slice(0, 6);
        const cambio = { intereses };
        if (!nino && b.bio !== undefined) { const bio = String(b.bio || '').replace(/\s+/g, ' ').trim().slice(0, 160); cambio.bio = bio || null; }
        await sb(`perfiles?id=eq.${u.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(cambio) });
        // Redes sociales: viven en su progreso (sin tabla nueva). Niños no.
        if (!nino && b.redes !== undefined) await cambiarProgresoDe(u.id, (x) => { x.redes = normalizarRedes(b.redes); });
        return res.status(200).json({ activo: true, ok: true });
      }
      if (nino) return res.status(403).json({ error: 'Las cuentas de niño no pueden hacer esto.' });
      if (b.accion === 'seguir') {
        if (!esId(b.id) || b.id === u.id) return res.status(400).json({ error: 'Jugador desconocido.' });
        const [otro] = await sb(`perfiles?select=tipo&id=eq.${b.id}`); if (!otro || otro.tipo === 'nino') return res.status(400).json({ error: 'No puedes seguir a esta cuenta.' });
        if (b.seguir === false) await sb(`seguidores?seguidor=eq.${u.id}&seguido=eq.${b.id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
        else await sb('seguidores?on_conflict=seguidor,seguido', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ seguidor: u.id, seguido: b.id }) });
        return res.status(200).json({ activo: true, ok: true });
      }
      if (b.accion === 'publicar') {
        const texto = String(b.texto || '').replace(/\s+/g, ' ').trim().slice(0, 280);
        if (texto.length < 2) return res.status(400).json({ error: 'Escribe algo.' });
        const hoy = new Date(Date.now() - 864e5).toISOString();
        const recientes = await sb(`publicaciones?select=id&usuario_id=eq.${u.id}&creado=gte.${hoy}`);
        if (recientes.length >= 5) return res.status(429).json({ error: 'Ya publicaste 5 veces hoy.' });
        await sb('publicaciones', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ usuario_id: u.id, texto }) });
        try { await cambiarProgresoDe(u.id, (x) => { x.cont.posts = (x.cont.posts || 0) + 1; }); } catch (_) {} // rol Creador de contenido (Elfo bardo)
        return res.status(200).json({ activo: true, ok: true });
      }
      if (b.accion === 'borrar-publicacion') {
        const id = Number(b.id); if (!Number.isInteger(id)) return res.status(400).json({ error: 'Publicación desconocida.' });
        const [x] = await sb(`publicaciones?select=usuario_id&id=eq.${id}`); if (!x) return res.status(400).json({ error: 'Publicación desconocida.' });
        if (x.usuario_id !== u.id && !(await permisosDe(u)).admin) return res.status(403).json({ error: 'Solo quien la publicó o un administrador puede borrarla.' });
        await sb(`publicaciones?id=eq.${id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
        return res.status(200).json({ activo: true, ok: true });
      }
    } catch (_) { return res.status(200).json({ activo: false, error: 'No se pudo guardar.' }); }
  }
  try {
    const s = await cargar(u);
    if (req.method === 'GET') {
      const n = nivelDe(s.xp);
      // Título: el que dio el equipo. Élite: el nivel que ganó jugando (C, B, A o S).
      const permisos = await permisosDe(u);
      const sv = conColeccion(s, await coleccionDe(u.id)); // tus coleccionables también van en la repisa
      return res.status(200).json({ activo: true, xp: s.xp, ...n, etapa: etapaDe(n.nivel), insignias: s.insignias, racha: s.rachaVisita, rachaJuego: s.rachaJuego, porJuego: s.porJuego, ultimos: s.ultimos || [], rol: rolDe(s), personaje: personajeDe(rolDe(s), s), titulo: permisos.titulo, elite: permisos.elite, admin: permisos.admin, fundador: permisos.fundador, pase: vistaPase(s), protectores: s.protectores || 0, vitrina: vitrinaDe(sv), inventario: inventarioDe(sv), guia: guiaDeRoles(s) });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Usa GET o POST' });
    const b = req.body || {}; const { fecha, hora } = ahoraMexico(); const xp0 = s.xp;
    let r;
    if (b.accion === 'visita') {
      r = registrarVisita(s, fecha);
      // Mes nuevo: insignias del top histórico según cómo cerró el mes pasado.
      const cierre = otorgar(s, await insigniasDeCierreDeMes(u, s, fecha), fecha);
      if (cierre.insignias.length) { r.xp += cierre.xp; r.insignias.push(...cierre.insignias); }
      // Avisos guardados para ti (por ejemplo, premios de temporada entregados mientras no estabas).
      if ((s.cont.pendientes || []).length) { r.detalle.push(...s.cont.pendientes); s.cont.pendientes = []; }
      // Semana nueva: premios por tu lugar en el top semanal de la semana pasada.
      const premios = await premiosDeSemana(u, s, fecha);
      r.xp += premios.xp; r.insignias.push(...premios.insignias); r.detalle.push(...premios.detalle);
      // Las vistas de tus partidas de semanas pasadas se pagan ahora: 1 XP cada una.
      try {
        const semana = semanaDe(fecha);
        const pendientes = await sb(`vistas?select=id&duenio=eq.${u.id}&pagada=eq.false&semana=lt.${semana}&limit=5000`);
        if (pendientes.length) {
          await sb(`vistas?duenio=eq.${u.id}&pagada=eq.false&semana=lt.${semana}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ pagada: true }) });
          s.xp += pendientes.length; r.xp += pendientes.length; r.detalle.push([`${pendientes.length} vistas de tus partidas`, pendientes.length]);
        }
      } catch { /* sin vistas */ }
    }
    else if (b.accion === 'actividad' && ACTIVIDADES.includes(b.que)) r = registrarActividad(s, b.que, fecha);
    else if (b.accion === 'enlinea' && b.datos && JUEGOS_CON_XP_EN_LINEA.includes(b.datos.juego)) {
      const d = b.datos;
      if (Number(d.personas) >= 2) await anotarPartida(u, d.juego, d.partida); // con quién jugaste (Perfil › Recientes)
      // Tope diario para que no se pueda inflar: hasta 40 partidas en línea con XP por día.
      s.cont.enLineaDia = s.cont.enLineaFecha === fecha ? (s.cont.enLineaDia || 0) + 1 : 1; s.cont.enLineaFecha = fecha;
      if (s.cont.enLineaDia > 40) return res.status(200).json({ activo: true, ...respuesta(s, { xp: 0, insignias: [], detalle: [] }, xp0) });
      // Minutos activos que manda el teléfono: hasta 60 min por partida (el ajedrez puede ser largo) y nunca más que el tiempo real desde la anterior.
      const ahoraMs = Date.now(); const desde = Math.floor((ahoraMs - (Number(s.cont.enLineaHora) || 0)) / 1000); s.cont.enLineaHora = ahoraMs;
      const segundos = Math.max(0, Math.min(Math.floor(Number(d.segundos) || 0), 60 * 60, desde));
      r = registrarEnLinea(s, { segundos, juego: d.juego, personas: Math.max(1, Math.min(4, Number(d.personas) || 1)), anfitrion: Boolean(d.anfitrion), invitado: Boolean(d.invitado), revancha: Boolean(d.revancha), gane: d.gane === undefined ? undefined : Boolean(d.gane), perfecto: Boolean(d.perfecto), logros: Array.isArray(d.logros) ? d.logros.slice(0, 8) : [], fecha, hora });
      if (r.monedas) await sumarMonedas(u, { monedas: r.monedas });
    } else if (b.accion === 'avatar') {
      // Tu avatar: solo números de las listas de estilos y paletas (se revisan aquí).
      if (!b.avatar || typeof b.avatar !== 'object') return res.status(400).json({ error: 'Avatar no válido.' });
      s.avatar = normalizarAvatar(b.avatar, u.id);
      await guardar(u, s);
      return res.status(200).json({ activo: true, ok: true, avatar: s.avatar });
    } else if (b.accion === 'vitrina') {
      // Repisa y arma del perfil: solo objetos que tienes.
      const extra = await coleccionDe(u.id);
      s.vitrina = normalizarVitrina(b, conColeccion(s, extra));
      await guardar(u, s);
      return res.status(200).json({ activo: true, ok: true, vitrina: vitrinaDe(conColeccion(s, extra)) });
    } else if (b.accion === 'tienda-dorada' || b.accion === 'tienda-protector') {
      // Tienda: monedas doradas a 20 de plata y protectores de racha a 5 de plata. Niños no compran.
      const [yo] = await sb(`perfiles?select=tipo&id=eq.${u.id}`);
      if (yo && yo.tipo === 'nino') return res.status(403).json({ error: 'Las cuentas de niño no compran en la Tienda.' });
      await leerMonedas(u); // suma la plata del día antes de cobrar
      if (b.accion === 'tienda-dorada') {
        const n = Math.round(Number(b.cantidad) || 1); if (!(n >= 1 && n <= 100)) return res.status(400).json({ error: 'Elige de 1 a 100 doradas.' });
        try { await sb('rpc/tienda_dorada', { method: 'POST', body: JSON.stringify({ p_usuario: u.id, p_cantidad: n }) }); }
        catch (err) { return res.status(409).json({ error: `Necesitas ${20 * n} de plata.`, sinMonedas: true }); }
        return res.status(200).json({ activo: true, ok: true, doradas: n, monedas: await leerMonedas(u) });
      }
      const no = comprarProtector({ ...s }); if (no) return res.status(400).json({ error: no });
      const cobro = await cobrarMonedas(u, PROTECTOR.precio);
      if (!cobro.cobrada) return res.status(409).json({ error: `Necesitas ${PROTECTOR.precio} de plata.`, sinMonedas: true });
      await aLaBolsa('comun', PROTECTOR.precio, 'protector de racha');
      comprarProtector(s); await guardar(u, s);
      return res.status(200).json({ activo: true, ok: true, protectores: s.protectores, monedas: await leerMonedas(u) });
    } else if (b.accion === 'pase-comprar') {
      // Pase de batalla en la Tienda: 1 moneda dorada (primero una guardada, si no la del día). Niños no compran.
      const tipo = String(b.tipo || 'comun');
      const [yo] = await sb(`perfiles?select=tipo&id=eq.${u.id}`);
      if (yo && yo.tipo === 'nino') return res.status(403).json({ error: 'Las cuentas de niño no compran en la Tienda.' });
      const no = puedeComprarPase(s, tipo); if (no) return res.status(400).json({ error: no });
      const pago = await pagarConDorada(u);
      if (!pago) return res.status(400).json({ error: `Necesitas ${PASES[tipo].precio} moneda dorada. La de hoy ya la usaste y no tienes guardadas.` });
      await aLaBolsa('dorada', PASES[tipo].precio, 'pase de batalla');
      r = comprarPase(s, tipo, fecha);
      r.detalle.push([`${PASES[tipo].nombre}: 5 misiones listas`, 0]);
      await guardar(u, s);
      return res.status(200).json({ activo: true, pagoCon: pago, pase: vistaPase(s), ...respuesta(s, r, xp0) });
    } else if (b.accion === 'unir' && b.invitado && typeof b.invitado === 'object') {
      if (s.cont.unido) return res.status(200).json({ activo: true, ...respuesta(s, { xp: 0, insignias: [], detalle: [] }, xp0) });
      s.cont.unido = fecha; r = unir(s, b.invitado, fecha);
    } else if (b.accion === 'reportar') {
      // Reporte de error de un jugador: dónde pasó y qué pasó. Hasta 5 al día por cuenta.
      const donde = String(b.juego || ''); const texto = String(b.texto || '').replace(/\s+/g, ' ').trim().slice(0, 600);
      // Conducta: se reporta a un jugador desde su perfil público. No da XP (para que no se use de más).
      const conducta = donde === 'conducta';
      if (conducta && (!esId(b.sobre) || b.sobre === u.id)) return res.status(400).json({ error: 'Jugador desconocido.' });
      if (!conducta && !LUGARES_REPORTE.includes(donde)) return res.status(400).json({ error: 'Elige dónde pasó.' });
      if (texto.length < 10) return res.status(400).json({ error: 'Cuéntanos un poco más.' });
      const hoyN = s.cont.reporteFecha === fecha ? s.cont.reportes || 0 : 0;
      if (hoyN >= 5) return res.status(429).json({ error: 'Ya enviaste 5 reportes hoy. Gracias.' });
      await sb('reportes', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ usuario_id: u.id, juego: donde, texto, version: String(b.version || '').slice(0, 20) || null, ...(conducta ? { sobre: b.sobre } : {}) }) });
      s.cont.reporteFecha = fecha; s.cont.reportes = hoyN + 1;
      if (conducta) { await guardar(u, s); return res.status(200).json({ activo: true, ok: true }); }
      // Reportar da 1 XP. Si el equipo lo confirma, suma 1 punto al rol de QA.
      s.xp += 1; r = { xp: 1, insignias: [], detalle: [['Reporte de error', 1]] };
    } else if (b.accion === 'canjear') {
      // Códigos promocionales: uno por cuenta, con límite de intentos fallidos al día.
      const codigo = String(b.codigo || '').toUpperCase().replace(/\s+/g, '');
      const intentos = s.cont.codigoFecha === fecha ? s.cont.codigoFallos || 0 : 0;
      if (intentos >= 15) return res.status(429).json({ error: 'Demasiados intentos hoy. Vuelve a intentar mañana.' });
      const fallo = async (msg) => { s.cont.codigoFecha = fecha; s.cont.codigoFallos = intentos + 1; await guardar(u, s); return res.status(400).json({ error: msg }); };
      if (!/^[A-Z0-9-]{4,24}$/.test(codigo)) return fallo('Ese código no existe.');
      const [c] = await sb(`codigos?select=*&codigo=eq.${encodeURIComponent(codigo)}`);
      if (!c || !c.activo) return fallo('Ese código no existe.');
      if (c.vence && new Date(c.vence) < new Date()) return res.status(400).json({ error: 'Ese código ya venció.' });
      if (c.usos_max != null && c.usos >= c.usos_max) return res.status(400).json({ error: 'Ese código ya se agotó.' });
      // Los diamantes son de creadores: hay que estar dado de alta para recibirlos.
      let creador = null;
      if (c.diamantes) { [creador] = await sb(`creadores?select=diamantes&usuario_id=eq.${u.id}`); if (!creador) return res.status(400).json({ error: 'Este código da diamantes, que son de creadores. Date de alta en Perfil › Creadores y canjéalo de nuevo.' }); }
      const nuevo = await sb('canjes?on_conflict=codigo,usuario_id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify({ codigo, usuario_id: u.id }) });
      if (!nuevo.length) return res.status(400).json({ error: 'Ya canjeaste este código.' });
      await sb(`codigos?codigo=eq.${encodeURIComponent(codigo)}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ usos: c.usos + 1 }) });
      if (c.monedas || c.doradas) await sumarMonedas(u, { monedas: c.monedas, doradas: c.doradas });
      if (c.diamantes) await sb(`creadores?usuario_id=eq.${u.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ diamantes: Number(creador.diamantes || 0) + c.diamantes }) });
      s.xp += c.xp;
      r = otorgar(s, ['codigo'], fecha); r.xp += c.xp;
      r.detalle = [[`Código ${codigo}`, c.xp], ...(c.monedas ? [[`+${c.monedas} monedas`, 0]] : []), ...(c.doradas ? [[`+${c.doradas} ${c.doradas === 1 ? 'moneda dorada extra' : 'monedas doradas extra'}`, 0]] : []), ...(c.diamantes ? [[`+${c.diamantes} ${c.diamantes === 1 ? 'diamante' : 'diamantes'} en Creadores`, 0]] : [])];
    } else return res.status(400).json({ error: 'Acción desconocida.' });
    await guardar(u, s);
    return res.status(200).json({ activo: true, ...respuesta(s, r, xp0) });
  } catch (err) {
    return res.status(200).json({ activo: false, error: 'No se pudo leer tu progreso.' });
  }
}
