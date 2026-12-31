// Juegos de la comunidad: los que ya se lanzaron por la Incubadora. Los que solo se publican fuera de Génesis no salen aquí.
// Si el enlace es el de un juego del catálogo (comunidad: true), va con su id: así conserva jugadores, Hype y wishlist.
import { sb, enlaceLectura } from './supabase.js';
import { juegoDeEnlace } from '../../multi/catalogo.js';

const FILTRO = 'etapa=eq.lanzamiento&or=(plataforma.is.null,plataforma.neq.externo)';
export async function juegosDeLaComunidad() {
  const lista = await sb(`inc_proyectos?select=id,titulo,resumen,descripcion,genero,portada,creador_id,precio_juego,enlace_juego&${FILTRO}&order=id.asc&limit=100`);
  if (!lista.length) return [];
  const quien = await sb(`perfiles?select=id,nombre_visible&id=in.(${[...new Set(lista.map((x) => x.creador_id))].join(',')})`);
  const usados = new Set(); // un juego del catálogo es del primer proyecto que lo lanzó
  const juegos = await Promise.all(lista.map(async (p) => {
    const j = juegoDeEnlace(p.enlace_juego); const juego = j && !usados.has(j.id) ? j.id : null; if (juego) usados.add(juego);
    const precio = Number(p.precio_juego) || 0;
    return { id: p.id, juego, titulo: p.titulo, resumen: String(p.resumen || p.descripcion || '').slice(0, 160), genero: p.genero, creador: (quien.find((x) => x.id === p.creador_id) || {}).nombre_visible || 'Jugador',
      precio, enlace: precio > 0 ? null : p.enlace_juego, portada: p.portada ? await enlaceLectura('obras', p.portada).catch(() => null) : null };
  }));
  return juegos.reverse(); // lo más nuevo primero
}
// ¿Este juego de «Muy pronto» ya se lanzó por la Incubadora?
export async function yaSalio(id) {
  try { return (await sb(`inc_proyectos?select=enlace_juego&${FILTRO}&limit=100`)).some((p) => (juegoDeEnlace(p.enlace_juego) || {}).id === id); }
  catch { return false; }
}
