// Progreso de la cuenta: insignias, experiencia y nivel.
//   GET                                 → tu progreso
//   POST { accion: 'visita' }           → XP del día (se multiplica por la racha)
//   POST { accion: 'actividad', que }   → insignias de actividad del salón (ver repeticiones, clips…)
//   POST { accion: 'enlinea', datos }   → partida en línea terminada
//   POST { accion: 'unir', invitado }   → lo que ganaste sin cuenta en este teléfono pasa a tu cuenta
import { hayBaseDeDatos, usuarioDe, sb } from './_lib/supabase.js';
import { semanaDe } from './_lib/juegos.js';
import { cargar, guardar, respuesta, ahoraMexico, insigniasDeCierreDeMes, premiosDeSemana } from './_lib/progreso.js';
import { sumarMonedas } from './_lib/monedas.js';
import { permisosDe } from './_lib/permisos.js';
import { JUEGOS } from '../juegos/catalogo.js';
import { MULTI } from '../multi/catalogo.js';
const LUGARES_REPORTE = [...JUEGOS.map((j) => j.id), ...MULTI.map((m) => m.id), 'salon', 'tabla', 'tv', 'mercado', 'perfil', 'otro'];
import { rolDe, nivelDe, etapaDe, otorgar, registrarVisita, registrarActividad, registrarEnLinea, unir, ACTIVIDADES, JUEGOS_EN_LINEA } from '../comun/progreso.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!hayBaseDeDatos()) return res.status(200).json({ activo: false });
  const u = await usuarioDe(req);
  if (!u) return res.status(200).json({ activo: true, sinCuenta: true });
  try {
    const s = await cargar(u);
    if (req.method === 'GET') {
      const n = nivelDe(s.xp);
      // Título: el que dio el equipo. Élite: el nivel que ganó jugando (C, B, A o S).
      const permisos = await permisosDe(u);
      return res.status(200).json({ activo: true, xp: s.xp, ...n, etapa: etapaDe(n.nivel), insignias: s.insignias, racha: s.rachaVisita, rachaJuego: s.rachaJuego, porJuego: s.porJuego, rol: rolDe(s), titulo: permisos.titulo, elite: permisos.elite, admin: permisos.admin, fundador: permisos.fundador });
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
    else if (b.accion === 'enlinea' && b.datos && JUEGOS_EN_LINEA.includes(b.datos.juego)) {
      const d = b.datos;
      // Tope diario para que no se pueda inflar: hasta 40 partidas en línea con XP por día.
      s.cont.enLineaDia = s.cont.enLineaFecha === fecha ? (s.cont.enLineaDia || 0) + 1 : 1; s.cont.enLineaFecha = fecha;
      if (s.cont.enLineaDia > 40) return res.status(200).json({ activo: true, ...respuesta(s, { xp: 0, insignias: [], detalle: [] }, xp0) });
      r = registrarEnLinea(s, { juego: d.juego, personas: Math.max(1, Math.min(4, Number(d.personas) || 1)), anfitrion: Boolean(d.anfitrion), invitado: Boolean(d.invitado), revancha: Boolean(d.revancha), gane: d.gane === undefined ? undefined : Boolean(d.gane), perfecto: Boolean(d.perfecto), logros: Array.isArray(d.logros) ? d.logros.slice(0, 8) : [], fecha, hora });
    } else if (b.accion === 'unir' && b.invitado && typeof b.invitado === 'object') {
      if (s.cont.unido) return res.status(200).json({ activo: true, ...respuesta(s, { xp: 0, insignias: [], detalle: [] }, xp0) });
      s.cont.unido = fecha; r = unir(s, b.invitado, fecha);
    } else if (b.accion === 'reportar') {
      // Reporte de error de un jugador: dónde pasó y qué pasó. Hasta 5 al día por cuenta.
      const donde = String(b.juego || ''); const texto = String(b.texto || '').replace(/\s+/g, ' ').trim().slice(0, 600);
      if (!LUGARES_REPORTE.includes(donde)) return res.status(400).json({ error: 'Elige dónde pasó.' });
      if (texto.length < 10) return res.status(400).json({ error: 'Cuéntanos un poco más.' });
      const hoyN = s.cont.reporteFecha === fecha ? s.cont.reportes || 0 : 0;
      if (hoyN >= 5) return res.status(429).json({ error: 'Ya enviaste 5 reportes hoy. Gracias.' });
      await sb('reportes', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ usuario_id: u.id, juego: donde, texto, version: String(b.version || '').slice(0, 20) || null }) });
      s.cont.reporteFecha = fecha; s.cont.reportes = hoyN + 1;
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
      if (c.diamantes) await sb(`creadores?usuario_id=eq.${u.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ diamantes: (creador.diamantes || 0) + c.diamantes }) });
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
