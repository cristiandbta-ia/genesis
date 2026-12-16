// Creadores de Genesis: alta, obras postuladas (libros, juegos, arte) y revisión del equipo.
//   GET                                  → tu perfil de creador, tus obras y (si eres del equipo) lo que falta revisar
//   POST { accion: 'alta', ... }         → te das de alta o cambias tu perfil de creador
//   POST { accion: 'postular', ... }     → mandas una obra; si lleva archivo, responde un enlace para subirlo
//   POST { accion: 'listo', id }         → el archivo ya subió: la obra pasa a revisión
//   POST { accion: 'revisar', id, decision, precio, nota } → solo el equipo: aprobar o rechazar
// Solo se piden datos públicos de creador: nada de nombre legal, dirección, identificación ni datos bancarios.
import { hayBaseDeDatos, sb, usuarioDe, enlaceSubida, enlaceLectura } from './_lib/supabase.js';
import { ahoraMexico, cambiarProgresoDe } from './_lib/progreso.js';
import { sumarMonedas } from './_lib/monedas.js';
import { otorgar, PUBLICAR, registrarPremioTemporada, premioDeTemporada, JUEGOS_ARCADE } from '../comun/progreso.js';
import { unaPorCuenta } from './tabla.js';
import { filtroJuego } from './_lib/supabase.js';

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
const esEquipo = async (u) => (await sb(`equipo?select=usuario_id&usuario_id=eq.${u.id}`)).length > 0;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!hayBaseDeDatos()) return res.status(200).json({ activo: false });
  const u = await usuarioDe(req);
  if (!u) return res.status(200).json({ activo: true, sinCuenta: true });
  try {
    const [creador] = await sb(`creadores?select=nombre,tipos,descripcion,pais,portafolio,regalias,fama,diamantes,creado&usuario_id=eq.${u.id}`);
    if (req.method === 'GET') {
      const obras = creador ? await sb(`postulaciones?select=id,tipo,titulo,estado,nota,precio_sugerido,creado&creador_id=eq.${u.id}&order=creado.desc&limit=50`) : [];
      const libros = creador ? await sb(`libros?select=id,titulo,precio,lectores,postulacion_id&autor_id=eq.${u.id}`) : [];
      const equipo = await esEquipo(u);
      let porRevisar = [];
      if (equipo) {
        porRevisar = await sb('postulaciones?select=id,creador_id,tipo,titulo,descripcion,edad,precio_sugerido,con_ia,archivo,enlace,creado&estado=eq.revision&order=creado.asc&limit=30');
        const nombres = porRevisar.length ? await sb(`creadores?select=usuario_id,nombre&usuario_id=in.(${[...new Set(porRevisar.map((p) => p.creador_id))].join(',')})`) : [];
        porRevisar = await Promise.all(porRevisar.map(async (p) => ({ ...p, creador: (nombres.find((n) => n.usuario_id === p.creador_id) || {}).nombre, archivo: undefined, ver: p.archivo ? await enlaceLectura('obras', p.archivo).catch(() => null) : null })));
      }
      const temporada = equipo ? (await sb('temporadas?select=id,nombre,inicio&cerrada=eq.false&order=id.desc&limit=1'))[0] || null : null;
      const codigos = equipo ? await sb('codigos?select=codigo,tipo,descripcion,monedas,xp,doradas,diamantes,usos_max,usos,vence,activo&order=creado.desc&limit=50') : [];
      return res.status(200).json({ activo: true, creador: creador ? { ...creador, regalias: Number(creador.regalias) } : null, obras, libros, equipo, porRevisar, codigos, temporada });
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
    // Códigos promocionales: solo el equipo los crea o los pausa.
    if (b.accion === 'codigo-crear' || b.accion === 'codigo-activo') {
      if (!(await esEquipo(u))) return res.status(403).json({ error: 'Solo el equipo de Genesis maneja los códigos.' });
      const codigo = String(b.codigo || '').toUpperCase().replace(/\s+/g, '');
      if (!/^[A-Z0-9-]{4,24}$/.test(codigo)) return res.status(400).json({ error: 'El código va de 4 a 24 letras, números o guiones.' });
      if (b.accion === 'codigo-activo') {
        await sb(`codigos?codigo=eq.${encodeURIComponent(codigo)}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ activo: Boolean(b.activo) }) });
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
    // Cerrar la temporada de la moneda dorada: solo el equipo. Entrega los premios del top 100 de cada máquina
    // y abre la temporada siguiente. Si se corta a la mitad, se puede volver a tocar: nadie cobra dos veces.
    if (b.accion === 'temporada-cerrar') {
      if (!(await esEquipo(u))) return res.status(403).json({ error: 'Solo el equipo de Genesis cierra temporadas.' });
      const [t] = await sb('temporadas?select=id,nombre,inicio&cerrada=eq.false&order=id.desc&limit=1');
      if (!t) return res.status(400).json({ error: 'No hay una temporada abierta.' });
      const { fecha } = ahoraMexico(); let entregados = 0;
      for (const juego of JUEGOS_ARCADE) {
        const filas = unaPorCuenta((await sb(`retos?select=usuario_id,puntos&${filtroJuego(juego)}&valido=eq.true&usuario_id=not.is.null&fecha=gte.${t.inicio}&fecha=lte.${fecha}&order=puntos.desc,creado.asc&limit=5000`)).map((f) => ({ ...f, quien: f.usuario_id })), 100);
        for (const [i, f] of filas.entries()) {
          const lugar = i + 1; const p = premioDeTemporada(lugar);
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
      await sb(`temporadas?id=eq.${t.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ cerrada: true, fin: fecha }) });
      const d = new Date(`${fecha}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1);
      const siguiente = texto(b.nombre, 40) || `Temporada ${t.id + 1}`;
      await sb('temporadas', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ nombre: siguiente, inicio: d.toISOString().slice(0, 10) }) });
      return res.status(200).json({ activo: true, cerrada: t.nombre, entregados, siguiente });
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
      if (!(await esEquipo(u))) return res.status(403).json({ error: 'Solo el equipo de Genesis revisa las obras.' });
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
        await cambiarProgresoDe(p.creador_id, (s) => { s.xp += bono.xp; otorgar(s, [p.tipo === 'libro' ? 'rol-escritor' : 'rol-desarrollador'], fecha); });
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
