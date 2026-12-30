// Progreso de la cuenta: insignias, experiencia y nivel.
//   GET                                 → tu progreso
//   GET ?social=<id>                    → amigos, fans, seguidos y (solo los tuyos) recientes
//   GET ?avisos=1                       → tus seguidores nuevos y anteriores
//   POST { accion: 'aqui', desde }      → «sigo aquí»: conexión y cuántos avisos nuevos hay
//   POST { accion: 'visita' }           → XP del día (se multiplica por la racha)
//   POST { accion: 'actividad', que }   → insignias de actividad del salón (ver repeticiones, clips…)
//   POST { accion: 'enlinea', datos }   → partida en línea terminada
//   POST { accion: 'hype', juego, dar } → Hype gratis a un juego del Salón: 5 XP una vez por juego y entra a tu wishlist
//                                         ({ cerrar: true } solo cierra el aviso de «ya salió completo»)
//   GET ?wishlist=1                     → tu wishlist (solo la tuya)
//   POST { accion: 'wishlist-quitar', juego } → sale de tu wishlist; tu Hype se queda
//   POST { accion: 'gusto-visto', juego }     → ya viste «¿Te gustó?» de ese juego: no vuelve a salir
//   POST { accion: 'jugo', juego, equipo }    → alguien empezó una partida, con o sin cuenta (api/_lib/cifras.js)
//   POST { accion: 'unir', invitado }   → lo que ganaste sin cuenta en este teléfono pasa a tu cuenta
import { hayBaseDeDatos, usuarioDe, sb } from './_lib/supabase.js';
import { semanaDe } from './_lib/juegos.js';
import { cargar, cambiar, SIN_CAMBIO, respuesta, ahoraMexico, insigniasDeCierreDeMes, cobrarSemana, anotarSemana, cambiarProgresoDe } from './_lib/progreso.js';
import { sumarMonedas, pagarConDorada, aLaBolsa, cobrarMonedas, leerMonedas } from './_lib/monedas.js';
import { permisosDe } from './_lib/permisos.js';
import { perfilPublico, esId } from './_lib/publico.js';
import { socialDe, anotarPartida } from './_lib/amigos.js';
import { cobrarVistas } from './_lib/vistas.js';
import { aqui, avisosDe } from './_lib/avisos.js';
import { grupos } from './_lib/grupos.js';
import { exportarCalabaza, conColeccion } from './_lib/querencia.js';
import { coleccionDe } from './_lib/coleccion.js';
import { anotarJugador, esJuego } from './_lib/cifras.js';
import { darHype, quitarHype, cerrarAviso, misHypes, wishlistDe } from './_lib/hype.js';
import { nube } from './_lib/nube.js';
import { rutaNeon } from './_lib/rutaneon.js';
import { JUEGOS } from '../juegos/catalogo.js';
import { MULTI } from '../multi/catalogo.js';
const LUGARES_REPORTE = [...JUEGOS.map((j) => j.id), ...MULTI.map((m) => m.id), 'salon', 'tabla', 'tv', 'mercado', 'perfil', 'otro'];
import { normalizar as normalizarAvatar } from '../comun/avatar.js';
import { vitrinaDe, inventarioDe, normalizarVitrina } from '../comun/vitrina.js';
import { armaSiguiente } from '../comun/armas.js';
import { normalizarRedes } from '../comun/redes.js';
import { rolDe, personajeDe, nivelDe, etapaDe, otorgar, registrarVisita, registrarActividad, registrarEnLinea, unir, ACTIVIDADES, JUEGOS_EN_LINEA, JUEGOS_CON_XP_EN_LINEA, INTERESES, PASES, puedeComprarPase, comprarPase, vistaPase, guiaDeRoles, PROTECTOR, comprarProtector, VISTAS } from '../comun/progreso.js';

const esVistaPrevia = (req) => (process.env.VERCEL_ENV ? process.env.VERCEL_ENV === 'preview' : /-git-/.test(String((req.headers && req.headers.host) || '')));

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
  // Jugadores de cada juego: cuenta a quien empieza una partida, también sin cuenta. Solo desde las páginas de Génesis.
  if (req.method === 'POST' && req.body && req.body.accion === 'jugo') {
    const sitio = (req.headers && req.headers['sec-fetch-site']) || 'same-origin';
    return res.status(200).json({ activo: true, ok: sitio === 'same-origin' && await anotarJugador(u, req.body.juego, req.body.equipo) });
  }
  if (!u) return res.status(200).json({ activo: true, sinCuenta: true });
  // Conexión y avisos de seguidores.
  if ((req.method === 'GET' && req.query && req.query.avisos) || (req.method === 'POST' && req.body && req.body.accion === 'aqui')) {
    const b = req.body || {};
    try {
      const r = req.method === 'GET' ? await avisosDe(u, req.query.desde) : await aqui(u, b.desde, b.juego);
      return res.status(200).json({ activo: true, ...r });
    } catch (_) { return res.status(200).json({ activo: false, error: b.accion === 'aqui' ? undefined : 'No se pudo. Inténtalo de nuevo.' }); }
  }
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
    if (req.method === 'GET' && req.query && req.query.wishlist) return res.status(200).json({ activo: true, wishlist: await wishlistDe(u, await cargar(u)) });
    if (req.method === 'GET') {
      const s = await cargar(u); const n = nivelDe(s.xp);
      // Título: el que dio el equipo. Élite: el nivel que ganó jugando (C, B, A o S).
      const permisos = await permisosDe(u);
      const sv = conColeccion(s, await coleccionDe(u.id)); // tus coleccionables también van en la repisa
      return res.status(200).json({ activo: true, xp: s.xp, ...n, etapa: etapaDe(n.nivel), insignias: s.insignias, racha: s.rachaVisita, rachaJuego: s.rachaJuego, porJuego: s.porJuego, ultimos: s.ultimos || [], rol: rolDe(s), personaje: personajeDe(rolDe(s), s), titulo: permisos.titulo, elite: permisos.elite, admin: permisos.admin, fundador: permisos.fundador, pase: vistaPase(s), protectores: s.protectores || 0, vitrina: vitrinaDe(sv), inventario: inventarioDe(sv), ...misHypes(s), armaSiguiente: armaSiguiente(s), guia: guiaDeRoles(s) });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Usa GET o POST' });
    // Lo que cobra, avisa o escribe en otra tabla va fuera de «cambiar»: ese paso puede repetirse si dos guardados llegan a la vez.
    const b = req.body || {}; const { fecha, hora } = ahoraMexico(); let hecho; // hecho: { s, r, xp0 }
    const nada = { xp: 0, insignias: [], detalle: [] };
    if (b.accion === 'visita') {
      const antes = await cargar(u);
      // Mes nuevo: insignias del top histórico según cómo cerró el mes pasado.
      const delMes = await insigniasDeCierreDeMes(u, antes, fecha);
      // Semana nueva: premios por tu lugar en el top semanal de la semana pasada.
      const cobro = await cobrarSemana(u, antes, fecha);
      // Las vistas de tus partidas de semanas pasadas se pagan ahora (VISTAS). La vista previa usa la misma base que la oficial: ahí no se paga nada.
      const { vistas, plata } = esVistaPrevia(req) ? { vistas: 0, plata: 0 } : await cobrarVistas(u, semanaDe(fecha));
      hecho = await cambiar(u, (s) => {
        const r = registrarVisita(s, fecha);
        s.cont.mesRevisado = fecha.slice(0, 7);
        const cierre = otorgar(s, delMes, fecha);
        if (cierre.insignias.length) { r.xp += cierre.xp; r.insignias.push(...cierre.insignias); }
        // Avisos guardados para ti (por ejemplo, premios de temporada entregados mientras no estabas).
        if ((s.cont.pendientes || []).length) { r.detalle.push(...s.cont.pendientes); s.cont.pendientes = []; }
        const premios = anotarSemana(s, cobro, fecha);
        r.xp += premios.xp; r.insignias.push(...premios.insignias); r.detalle.push(...premios.detalle);
        if (vistas) {
          const xp = vistas * VISTAS.xp; s.xp += xp; r.xp += xp; r.detalle.push([`${vistas} ${vistas === 1 ? 'vista' : 'vistas'} de tus partidas`, xp]);
          if (plata) { s.cont.monedasVistas = (s.cont.monedasVistas || 0) + plata; r.detalle.push([`+${plata} de plata por tus vistas`, 0]); } // el acumulado se ve en TV
        }
        return r;
      });
    }
    else if (b.accion === 'actividad' && ACTIVIDADES.includes(b.que)) hecho = await cambiar(u, (s) => registrarActividad(s, b.que, fecha));
    else if (b.accion === 'enlinea' && b.datos && JUEGOS_CON_XP_EN_LINEA.includes(b.datos.juego)) {
      const d = b.datos;
      if (Number(d.personas) >= 2) await anotarPartida(u, d.juego, d.partida); // con quién jugaste (Perfil › Recientes)
      hecho = await cambiar(u, (s) => {
        // Tope diario para que no se pueda inflar: hasta 40 partidas en línea con XP por día.
        s.cont.enLineaDia = s.cont.enLineaFecha === fecha ? (s.cont.enLineaDia || 0) + 1 : 1; s.cont.enLineaFecha = fecha;
        if (s.cont.enLineaDia > 40) return SIN_CAMBIO;
        // Minutos activos que manda el teléfono: hasta 60 min por partida (el ajedrez puede ser largo) y nunca más que el tiempo real desde la anterior.
        const ahoraMs = Date.now(); const desde = Math.floor((ahoraMs - (Number(s.cont.enLineaHora) || 0)) / 1000); s.cont.enLineaHora = ahoraMs;
        const segundos = Math.max(0, Math.min(Math.floor(Number(d.segundos) || 0), 60 * 60, desde));
        return registrarEnLinea(s, { segundos, juego: d.juego, personas: Math.max(1, Math.min(4, Number(d.personas) || 1)), anfitrion: Boolean(d.anfitrion), invitado: Boolean(d.invitado), revancha: Boolean(d.revancha), gane: d.gane === undefined ? undefined : Boolean(d.gane), perfecto: Boolean(d.perfecto), logros: Array.isArray(d.logros) ? d.logros.slice(0, 8) : [], fecha, hora });
      });
      if (hecho.r.monedas) await sumarMonedas(u, { monedas: hecho.r.monedas });
    } else if (b.accion === 'hype') {
      // Hype del Salón: gratis, para cualquier juego. No es el Hype de la Incubadora, que cuesta 1 de plata y reparte.
      const juego = String(b.juego || ''); const dar = b.dar !== false;
      if (dar && !esJuego(juego)) return res.status(400).json({ error: 'Ese juego no existe.' });
      const { s, r, xp0 } = await cambiar(u, (x) => {
        const xp = b.cerrar ? cerrarAviso(x, juego) : dar ? darHype(x, juego, fecha) : quitarHype(x, juego);
        return xp === null ? SIN_CAMBIO : { xp, insignias: [], detalle: xp ? [['Hype', xp]] : [] };
      });
      return res.status(200).json({ activo: true, ok: true, ...misHypes(s), ...respuesta(s, r === SIN_CAMBIO ? nada : r, xp0) });
    } else if (b.accion === 'wishlist-quitar' || b.accion === 'gusto-visto') {
      const juego = String(b.juego || ''); if (!esJuego(juego)) return res.status(400).json({ error: 'Ese juego no existe.' });
      const donde = b.accion === 'gusto-visto' ? 'gusto' : 'sinDeseo';
      await cambiar(u, (x) => { const t = x.cont[donde] || {}; if (Object.hasOwn(t, juego)) return SIN_CAMBIO; t[juego] = fecha; x.cont[donde] = t; return nada; });
      return res.status(200).json({ activo: true, ok: true });
    } else if (b.accion === 'avatar') {
      // Tu avatar: solo números de las listas de estilos y paletas (se revisan aquí).
      if (!b.avatar || typeof b.avatar !== 'object') return res.status(400).json({ error: 'Avatar no válido.' });
      const avatar = normalizarAvatar(b.avatar, u.id);
      await cambiar(u, (s) => { s.avatar = avatar; });
      return res.status(200).json({ activo: true, ok: true, avatar });
    } else if (b.accion === 'vitrina') {
      // Repisa y arma del perfil: solo objetos que tienes.
      const extra = b.parte === 'arma' ? [] : await coleccionDe(u.id);
      // La vista previa usa la misma base que la oficial: ahí un arma se prueba, pero no se guarda en la cuenta de nadie.
      if (b.parte === 'arma' && esVistaPrevia(req)) { const x = await cargar(u); x.vitrina = normalizarVitrina(b, x); return res.status(200).json({ activo: true, ok: true, prueba: true, vitrina: vitrinaDe(x) }); }
      const { s } = await cambiar(u, (x) => { x.vitrina = normalizarVitrina(b, conColeccion(x, extra)); });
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
      const no = comprarProtector(await cargar(u)); if (no) return res.status(400).json({ error: no }); // este estado es solo para revisar: no se guarda
      const cobro = await cobrarMonedas(u, PROTECTOR.precio);
      if (!cobro.cobrada) return res.status(409).json({ error: `Necesitas ${PROTECTOR.precio} de plata.`, sinMonedas: true });
      const compra = await cambiar(u, (s) => (comprarProtector(s) ? SIN_CAMBIO : null));
      if (compra.r === SIN_CAMBIO) { await sumarMonedas(u, { monedas: PROTECTOR.precio }); return res.status(400).json({ error: comprarProtector(compra.s) }); } // otra compra llegó primero al tope: se devuelve la plata
      const { s } = compra; await aLaBolsa('comun', PROTECTOR.precio, 'protector de racha');
      return res.status(200).json({ activo: true, ok: true, protectores: s.protectores, monedas: await leerMonedas(u) });
    } else if (b.accion === 'pase-comprar') {
      // Pase de batalla en la Tienda: 1 moneda dorada (primero una guardada, si no la del día). Niños no compran.
      const tipo = String(b.tipo || 'comun');
      const [yo] = await sb(`perfiles?select=tipo&id=eq.${u.id}`);
      if (yo && yo.tipo === 'nino') return res.status(403).json({ error: 'Las cuentas de niño no compran en la Tienda.' });
      const no = puedeComprarPase(await cargar(u), tipo); if (no) return res.status(400).json({ error: no });
      const pago = await pagarConDorada(u);
      if (!pago) return res.status(400).json({ error: `Necesitas ${PASES[tipo].precio} moneda dorada. La de hoy ya la usaste y no tienes guardadas.` });
      hecho = await cambiar(u, (x) => (puedeComprarPase(x, tipo) ? SIN_CAMBIO : comprarPase(x, tipo, fecha)));
      const { s, r, xp0 } = hecho;
      if (r === SIN_CAMBIO) { await sumarMonedas(u, { doradas: PASES[tipo].precio }); return res.status(400).json({ error: puedeComprarPase(s, tipo) }); } // otra compra llegó primero: se devuelve la dorada
      await aLaBolsa('dorada', PASES[tipo].precio, 'pase de batalla');
      r.detalle.push([`${PASES[tipo].nombre}: 5 misiones listas`, 0]);
      return res.status(200).json({ activo: true, pagoCon: pago, pase: vistaPase(s), ...respuesta(s, r, xp0) });
    } else if (b.accion === 'unir' && b.invitado && typeof b.invitado === 'object') {
      hecho = await cambiar(u, (s) => { if (s.cont.unido) return SIN_CAMBIO; s.cont.unido = fecha; return unir(s, b.invitado, fecha); });
    } else if (b.accion === 'reportar') {
      // Reporte de error de un jugador: dónde pasó y qué pasó. Hasta 5 al día por cuenta.
      const donde = String(b.juego || ''); const texto = String(b.texto || '').replace(/\s+/g, ' ').trim().slice(0, 600);
      // Conducta: se reporta a un jugador desde su perfil público. No da XP (para que no se use de más).
      const conducta = donde === 'conducta';
      if (conducta && (!esId(b.sobre) || b.sobre === u.id)) return res.status(400).json({ error: 'Jugador desconocido.' });
      if (!conducta && !LUGARES_REPORTE.includes(donde)) return res.status(400).json({ error: 'Elige dónde pasó.' });
      if (texto.length < 10) return res.status(400).json({ error: 'Cuéntanos un poco más.' });
      const deHoy = (s) => (s.cont.reporteFecha === fecha ? s.cont.reportes || 0 : 0);
      if (deHoy(await cargar(u)) >= 5) return res.status(429).json({ error: 'Ya enviaste 5 reportes hoy. Gracias.' });
      await sb('reportes', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ usuario_id: u.id, juego: donde, texto, version: String(b.version || '').slice(0, 20) || null, ...(conducta ? { sobre: b.sobre } : {}) }) });
      hecho = await cambiar(u, (s) => {
        s.cont.reportes = deHoy(s) + 1; s.cont.reporteFecha = fecha;
        if (conducta) return nada;
        // Reportar da 1 XP. Si el equipo lo confirma, suma 1 punto al rol de QA.
        s.xp += 1; return { xp: 1, insignias: [], detalle: [['Reporte de error', 1]] };
      });
      if (conducta) return res.status(200).json({ activo: true, ok: true });
    } else if (b.accion === 'canjear') {
      // Códigos promocionales: uno por cuenta, con límite de intentos fallidos al día.
      const codigo = String(b.codigo || '').toUpperCase().replace(/\s+/g, '');
      const intentos = (s) => (s.cont.codigoFecha === fecha ? s.cont.codigoFallos || 0 : 0);
      if (intentos(await cargar(u)) >= 15) return res.status(429).json({ error: 'Demasiados intentos hoy. Vuelve a intentar mañana.' });
      const fallo = async (msg) => { await cambiar(u, (s) => { s.cont.codigoFallos = intentos(s) + 1; s.cont.codigoFecha = fecha; }); return res.status(400).json({ error: msg }); };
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
      hecho = await cambiar(u, (s) => { s.xp += c.xp; const r = otorgar(s, ['codigo'], fecha); r.xp += c.xp; return r; });
      hecho.r.detalle = [[`Código ${codigo}`, c.xp], ...(c.monedas ? [[`+${c.monedas} monedas`, 0]] : []), ...(c.doradas ? [[`+${c.doradas} ${c.doradas === 1 ? 'moneda dorada extra' : 'monedas doradas extra'}`, 0]] : []), ...(c.diamantes ? [[`+${c.diamantes} ${c.diamantes === 1 ? 'diamante' : 'diamantes'} en Creadores`, 0]] : [])];
    } else return res.status(400).json({ error: 'Acción desconocida.' });
    return res.status(200).json({ activo: true, ...respuesta(hecho.s, hecho.r === SIN_CAMBIO ? nada : hecho.r, hecho.xp0) });
  } catch (err) {
    return res.status(200).json({ activo: false, error: 'No se pudo leer tu progreso.' });
  }
}
