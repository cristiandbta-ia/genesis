// Biblioteca de Genesis: libros publicados por creadores, ligados a la cuenta de su autor.
//   GET                               → libros publicados (y los tuyos comprados, si tienes cuenta)
//   POST { accion: 'comprar', id }    → cobra el precio en monedas; el autor recibe el 80 % en regalías
//   POST { accion: 'leer', id }       → enlace temporal para leerlo (solo si lo compraste o es tuyo)
//   POST { accion: 'terminar', id }   → marca que lo terminaste de leer
//   POST { accion: 'pagina', id, pagina } → guarda dónde ibas
import { hayBaseDeDatos, sb, usuarioDe, enlaceLectura } from './_lib/supabase.js';
import { cargar, guardar, respuesta, ahoraMexico, cambiarProgresoDe } from './_lib/progreso.js';
import { cobrarMonedas, aLaBolsa } from './_lib/monedas.js';
import { bazar } from './_lib/bazar.js';
import { catalogo } from './_lib/catalogo.js';
import { bitquest } from './_lib/bitquest.js';
import { registrarLibro, LIBROS } from '../comun/progreso.js';
import { permisosDe } from './_lib/permisos.js';
import { revista, esDeRevista } from './_lib/revista/index.js';

const esEquipo = async (u) => (await permisosDe(u)).admin;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  // La revista también vive aquí: sus páginas (GET ?revista=…) no necesitan cuenta ni base de datos.
  if (esDeRevista(req)) {
    try { return await revista(req, res, req.method === 'GET' && req.query.revista !== '_redaccion' ? null : await usuarioDe(req)); }
    catch { return res.status(502).json({ error: 'La revista no respondió. Intenta otra vez.' }); }
  }
  if (!hayBaseDeDatos()) return res.status(200).json({ activo: false, libros: [] });
  const u = await usuarioDe(req);
  try {
    // El Bazar vive aquí (mismo Mercado): GET ?bazar=1 y POST { accion: 'bazar-…' }.
    // BitQuest también (cadena de BQ): GET ?bq=1|admin y POST { accion: 'bq-…' }.
    if ((req.method === 'GET' && req.query && req.query.bq) || (req.method === 'POST' && req.body && String(req.body.accion || '').startsWith('bq-'))) return await bitquest(req, res, u);
    // Catálogo de juegos de la Comunidad: GET ?catalogo=… y POST { accion: 'cat-…' }.
    if ((req.method === 'GET' && req.query && req.query.catalogo) || (req.method === 'POST' && req.body && String(req.body.accion || '').startsWith('cat-'))) return await catalogo(req, res, u);
    if ((req.method === 'GET' && req.query && req.query.bazar) || (req.method === 'POST' && req.body && String(req.body.accion || '').startsWith('bazar-'))) return await bazar(req, res, u);
    if (req.method === 'GET') {
      const libros = await sb('libros?select=id,titulo,descripcion,edad,precio,lectores,autor_id,creado&publicado=eq.true&order=creado.asc&limit=200');
      const autores = libros.length ? await sb(`creadores?select=usuario_id,nombre&usuario_id=in.(${[...new Set(libros.map((l) => l.autor_id))].join(',')})`) : [];
      const compras = u ? await sb(`compras_libros?select=libro_id,leido,terminado&usuario_id=eq.${u.id}`) : [];
      return res.status(200).json({
        activo: true, conCuenta: Boolean(u),
        libros: libros.map((l) => {
          const c = compras.find((x) => x.libro_id === l.id);
          return { id: l.id, titulo: l.titulo, descripcion: l.descripcion, edad: l.edad, precio: l.precio, lectores: l.lectores, autor: (autores.find((a) => a.usuario_id === l.autor_id) || {}).nombre || 'Creador de Genesis', mio: Boolean(u && u.id === l.autor_id), comprado: Boolean(c), leido: Boolean(c && c.leido), terminado: Boolean(c && c.terminado) };
        }),
      });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Usa GET o POST' });
    if (!u) return res.status(401).json({ error: 'Entra a tu cuenta en Perfil para comprar y leer libros.' });
    const b = req.body || {}; const id = Number(b.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Libro desconocido.' });
    const [libro] = await sb(`libros?select=id,titulo,precio,autor_id,archivo,lectores&id=eq.${id}&publicado=eq.true`);
    if (!libro) return res.status(404).json({ error: 'Ese libro no está en la Biblioteca.' });
    const { fecha } = ahoraMexico();
    const [compra] = await sb(`compras_libros?select=leido,terminado&usuario_id=eq.${u.id}&libro_id=eq.${id}`);
    const esAutor = libro.autor_id === u.id;

    if (b.accion === 'comprar') {
      if (compra || esAutor) return res.status(200).json({ activo: true, comprado: true });
      // Primero se aparta la compra (una por cuenta), luego se cobra; si no alcanza, se deshace.
      const nueva = await sb('compras_libros?on_conflict=usuario_id,libro_id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify({ usuario_id: u.id, libro_id: id, precio: libro.precio }) });
      if (!nueva.length) return res.status(200).json({ activo: true, comprado: true });
      const cobro = libro.precio > 0 ? await cobrarMonedas(u, libro.precio) : { cobrada: true };
      if (!cobro.cobrada) {
        await sb(`compras_libros?usuario_id=eq.${u.id}&libro_id=eq.${id}`, { method: 'DELETE' });
        return res.status(409).json({ error: `Necesitas ${libro.precio} de plata y tienes ${cobro.saldo}.`, sinMonedas: true });
      }
      // Autor: 80 % del precio en regalías, fama y un poco de XP por cada lector.
      try {
        const [cr] = await sb(`creadores?select=regalias,fama&usuario_id=eq.${libro.autor_id}`);
        if (cr) await sb(`creadores?usuario_id=eq.${libro.autor_id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ regalias: Number(cr.regalias) + libro.precio * LIBROS.regalia, fama: cr.fama + LIBROS.famaPorLector }) });
        await sb(`libros?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ lectores: libro.lectores + 1 }) });
        await cambiarProgresoDe(libro.autor_id, (s) => { s.xp += LIBROS.xpAutorPorLector; s.cont.lectores = (s.cont.lectores || 0) + 1; });
        await aLaBolsa('comun', libro.precio * (1 - LIBROS.regalia), 'comision libro'); // lo que no es del autor va a la bolsa interna
      } catch { /* la compra ya quedó; las regalías se pueden revisar después */ }
      const s = await cargar(u); const xp0 = s.xp; const r = registrarLibro(s, 'compra', fecha); await guardar(u, s);
      return res.status(200).json({ activo: true, comprado: true, saldo: cobro.saldo, progreso: respuesta(s, r, xp0) });
    }

    const puede = compra || esAutor || await esEquipo(u);
    if (!puede) return res.status(403).json({ error: 'Compra el libro en Mercado › Biblioteca para leerlo.' });

    if (b.accion === 'leer') {
      let progreso = null;
      if (compra && !compra.leido) {
        await sb(`compras_libros?usuario_id=eq.${u.id}&libro_id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ leido: new Date().toISOString() }) });
        const s = await cargar(u); const xp0 = s.xp; const r = registrarLibro(s, 'leer', fecha); await guardar(u, s); progreso = respuesta(s, r, xp0);
      }
      // Dónde ibas: se guarda en tu progreso para seguir en cualquier teléfono.
      let pagina = 0; try { pagina = ((await cargar(u)).cont.paginas || {})[id] || 0; } catch { pagina = 0; }
      return res.status(200).json({ activo: true, url: await enlaceLectura('obras', libro.archivo), formato: libro.archivo.endsWith('.epub') ? 'epub' : 'pdf', titulo: libro.titulo, pagina, progreso });
    }
    if (b.accion === 'pagina') {
      const pagina = Math.max(0, Math.min(1000000, Math.round(Number(b.pagina) || 0)));
      const s = await cargar(u); s.cont.paginas = { ...(s.cont.paginas || {}), [id]: pagina }; await guardar(u, s);
      return res.status(200).json({ activo: true });
    }
    if (b.accion === 'terminar') {
      if (!compra || compra.terminado) return res.status(200).json({ activo: true });
      await sb(`compras_libros?usuario_id=eq.${u.id}&libro_id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ terminado: new Date().toISOString() }) });
      const s = await cargar(u); const xp0 = s.xp; const r = registrarLibro(s, 'terminar', fecha); await guardar(u, s);
      return res.status(200).json({ activo: true, progreso: respuesta(s, r, xp0) });
    }
    return res.status(400).json({ error: 'Acción desconocida.' });
  } catch {
    return res.status(200).json({ activo: false, libros: [], error: 'La Biblioteca no está disponible ahora.' });
  }
}
