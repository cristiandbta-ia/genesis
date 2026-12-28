// Perfil público de un jugador: lo básico de su juego, sus mejores logros, intereses, lo que vende,
// sus publicaciones y cuántos fans tiene (las listas van aparte, en amigos.js). Solo datos públicos. Las cuentas de niño muestran solo lo de juego.
import { vitrinaDe } from '../../comun/vitrina.js';
import { armasDe, armaSiguiente } from '../../comun/armas.js';
import { conColeccion } from './querencia.js';
import { coleccionDe } from './coleccion.js';
import { conexiones, diaDe, ultimaVez } from './avisos.js';
import { gruposPublicos, gruposDe } from './grupos.js';
import { normalizarRedes } from '../../comun/redes.js';
import { enlaceLectura, sb } from './supabase.js';
import { titulosDe } from './permisos.js';
import { COLECCIONABLES, INTERESES, nivelDe, rolDe, personajeDe } from '../../comun/progreso.js';
import { JUEGOS } from '../../juegos/catalogo.js';
import { MULTI } from '../../multi/catalogo.js';

export const esId = (x) => /^[0-9a-f-]{36}$/.test(String(x || ''));
const nombreJuego = (id) => ([...JUEGOS, ...MULTI].find((j) => j.id === id) || { nombre: id }).nombre;

export async function perfilPublico(id, yo = null, admin = false) {
  const [p] = await sb(`perfiles?select=id,nombre_visible,tipo,creado,intereses,bio&id=eq.${id}`);
  if (!p) return null;
  const nino = p.tipo === 'nino';
  const [[prog], [cr]] = await Promise.all([sb(`progreso?select=xp,estado,actualizado&usuario_id=eq.${id}`), sb(`creadores?select=fama&usuario_id=eq.${id}`)]);
  const s = (prog && prog.estado) || {}; const xp = prog ? prog.xp : 0;
  const t = (await titulosDe([id]))[id] || {};
  const ins = s.insignias || {};
  // Logros destacados: los más difíciles primero; a igual dificultad, los más recientes.
  const logros = COLECCIONABLES.filter((x) => ins[x.id]).sort((a, b) => b.dificultad - a.dificultad || String(ins[b.id]).localeCompare(String(ins[a.id]))).slice(0, 6)
    .map((x) => ({ id: x.id, nombre: x.nombre, como: x.como, dificultad: x.dificultad }));
  const juegos = Object.entries(s.porJuego || {}).filter(([, v]) => v.partidas > 0).sort((a, b) => b[1].partidas - a[1].partidas).slice(0, 6)
    .map(([j, v]) => ({ id: j, juego: nombreJuego(j), partidas: v.partidas, mejor: v.mejor || 0, enLinea: MULTI.some((m) => m.id === j) }));
  // Conexión: «En línea» o hace cuánto. Las cuentas de niño no la muestran, y nadie ve la de quien la ocultó.
  const tabla = nino ? null : await conexiones([id]);
  const linea = nino ? null : (tabla && tabla[id]) || ultimaVez(diaDe(s), prog && prog.actualizado);
  // El juego que tiene abierto en este momento o, si no, el último que jugó.
  // Si su progreso es de antes de que se guardaran los últimos juegos, sale el que más juega.
  const ahorita = linea && linea.jugando;
  const ultimo = ahorita || (Array.isArray(s.ultimos) ? s.ultimos : []).find((x) => [...JUEGOS, ...MULTI].some((j) => j.id === x)) || (juegos[0] ? juegos[0].id : null);
  // Actividad reciente: sus últimas insignias, con fecha.
  const actividad = Object.entries(ins).filter(([k]) => COLECCIONABLES.some((x) => x.id === k)).sort((a, b) => String(b[1]).localeCompare(String(a[1]))).slice(0, 4)
    .map(([k, f]) => { const x = COLECCIONABLES.find((y) => y.id === k); return { tipo: 'insignia', texto: x.nombre, como: x.como, dificultad: x.dificultad, fecha: f }; });
  const base = {
    id, nombre: p.nombre_visible, nino, desde: p.creado, nivel: nivelDe(xp).nivel, rol: rolDe({ insignias: {}, cont: {}, ...s }), personaje: personajeDe(rolDe({ insignias: {}, cont: {}, ...s }), { insignias: {}, cont: {}, ...s }), titulo: t.titulo || null, elite: t.elite || null,
    partidas: s.partidas || 0, insignias: Object.keys(ins).length, mejorRacha: s.mejorRachaVisita || 0, logros, juegos, mio: yo === id, admin,
    avatar: s.avatar || null, ...vitrinaDe(conColeccion(s, await coleccionDe(id))), jugando: ultimo ? { id: ultimo, nombre: nombreJuego(ultimo), enLinea: MULTI.some((m) => m.id === ultimo), ahora: Boolean(ahorita) } : null, linea, actividad,
    ...(yo === id && tabla ? { puedeOcultar: true } : {}),
    ...(yo === id ? { armas: armasDe(s).length, armaSiguiente: armaSiguiente(s) } : {}), // cuántas tienes y cuál sigue: solo lo ves tú
  };
  if (nino) return { ...base, intereses: [], bio: null, redes: [], fama: 0, productos: [], proyectos: [], publicaciones: [], fans: 0, siguiendo: 0, sigo: false };
  const [libros, ordenes, proyectos, pubs, fans, siguiendo] = await Promise.all([
    sb(`libros?select=id,titulo,precio&autor_id=eq.${id}&publicado=eq.true&order=creado.desc&limit=12`),
    sb(`inc_ordenes?select=id,proyecto,restante,precio&vendedor=eq.${id}&activa=eq.true&restante=gt.0&limit=12`),
    sb(`inc_proyectos?select=id,titulo,etapa,precio_demo,precio_juego&creador_id=eq.${id}&order=actualizado.desc&limit=12`),
    sb(`publicaciones?select=id,texto,creado&usuario_id=eq.${id}&order=creado.desc&limit=10`),
    sb(`seguidores?select=seguidor,creado&seguido=eq.${id}&order=creado.desc&limit=1000`),
    sb(`seguidores?select=seguido&seguidor=eq.${id}&limit=1000`),
  ]);
  // Lo que vende: libros en la Biblioteca, demos o juegos de sus proyectos y participaciones en venta.
  const nombresProy = ordenes.length ? await sb(`inc_proyectos?select=id,titulo&id=in.(${[...new Set(ordenes.map((o) => o.proyecto))].join(',')})`) : [];
  const productos = [
    ...libros.map((l) => ({ tipo: 'libro', nombre: l.titulo, precio: l.precio, enlace: '/#mercado' })),
    ...proyectos.filter((x) => x.etapa === 'lanzamiento' && Number(x.precio_juego) > 0).map((x) => ({ tipo: 'juego', nombre: x.titulo, precio: Math.ceil(Number(x.precio_juego)), enlace: `/#incubadora-${x.id}` })),
    ...proyectos.filter((x) => x.etapa === 'demo' && Number(x.precio_demo) > 0).map((x) => ({ tipo: 'demo', nombre: x.titulo, precio: Math.ceil(Number(x.precio_demo)), enlace: `/#incubadora-${x.id}` })),
    ...ordenes.map((o) => ({ tipo: 'participacion', nombre: `${Number(o.restante)}% de ${(nombresProy.find((x) => x.id === o.proyecto) || { titulo: 'un proyecto' }).titulo}`, precio: Math.ceil(Number(o.precio)), enlace: `/#incubadora-${o.proyecto}` })),
  ];
  // Arte y audio que vende (Pegaso y Nigromante) y cuántas copias lleva vendidas.
  let arte = { obras: [], vendidas: 0 };
  try {
    const obras = await sb(`arte_obras?select=id,tipo,nombre,duracion,copias,vendidas,moneda,precio,archivo,estado&autor=eq.${id}&estado=in.(aprobada,retirada)&order=aprobado.desc&limit=24`);
    arte = {
      vendidas: obras.reduce((t, o) => t + o.vendidas, 0),
      obras: await Promise.all(obras.filter((o) => o.estado === 'aprobada').map(async (o) => ({ id: o.id, tipo: o.tipo, nombre: o.nombre, duracion: o.duracion, copias: o.copias, vendidas: o.vendidas, moneda: o.moneda, precio: Number(o.precio),
        imagen: o.tipo === 'imagen' ? await enlaceLectura('obras', o.archivo, 900).catch(() => null) : null, muestra: o.tipo === 'audio' ? `/api/creadores?arte=muestra&id=${o.id}` : null }))),
    };
  } catch (_) {}
  // Equipo y clan (si las tablas aún no existen, el perfil se ve igual sin ellos).
  let grupos = { equipo: null, clan: null }; let misGrupos = null;
  try {
    grupos = await gruposPublicos(id);
    if (yo && yo !== id) { const m = await gruposDe(yo); misGrupos = { equipo: m.equipo ? { id: m.equipo.id, lider: m.equipo.lider === yo } : null, clan: m.clan ? { id: m.clan.id, lider: m.clan.lider === yo } : null }; }
  } catch (_) {}
  return {
    ...base, bio: p.bio || null, redes: normalizarRedes(s.redes), fama: (cr && cr.fama) || 0, intereses: (p.intereses || []).filter((x) => INTERESES.some(([k]) => k === x)),
    productos, proyectos: proyectos.map((x) => ({ id: x.id, titulo: x.titulo, etapa: x.etapa })), publicaciones: pubs,
    fans: fans.length, siguiendo: siguiendo.length,
    sigo: Boolean(yo && fans.some((f) => f.seguidor === yo)), grupos, misGrupos, arte,
  };
}
