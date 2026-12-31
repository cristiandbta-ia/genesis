// Lo que rinde lo que publicaste (Perfil › Creadores). Solo lee, y siempre de la cuenta de la sesión.
//   GET /api/creadores?rendimientos=1 → { juegos, casa, libros, ventas, totales }
//   juegos  : tus proyectos de la Incubadora desde la demo (los que creaste o en cuyo equipo estás)
//   casa    : los juegos del catálogo de Génesis; no tienen dueño en la base, así que solo los recibe un fundador (null para los demás)
//   libros  : tus libros publicados
//   ventas  : tus ventas en plata, la más nueva primero (hasta VENTAS_MAX); «totales» las suma todas, por tipo
// Nunca se lee ni se responde quién compró.
import { sb, enlaceLectura } from './supabase.js';
import { r4 } from './monedas.js';
import { permisosDe } from './permisos.js';
import { calificacionesSiHay } from './estrellas.js';
import { cifrasDeJuegos } from './cifras.js';
import { leerVistas } from './vistas.js';
import { LIBROS } from '../../comun/progreso.js';
import { JUEGOS, idActual } from '../../juegos/catalogo.js';
import { MULTI } from '../../multi/catalogo.js';

export const VENTAS_MAX = 300;
const PUBLICADOS = ['demo', 'qa', 'lanzamiento'];
// La compra de un libro guarda su precio, no la parte del autor. Hasta esta hora la comisión fue de 20 %; después, la de LIBROS.
export const COMISION_ANTES = { hasta: '2026-12-30T04:19:44Z', regalia: 0.8 };
export const parteDelAutor = (precio, creado) => Math.round(precio * (Date.parse(creado) < Date.parse(COMISION_ANTES.hasta) ? COMISION_ANTES.regalia : LIBROS.regalia) * 100) / 100;

const PAGINA = 1000; const TOPE = 50;
async function todo(ruta, orden) {
  const filas = [];
  for (let i = 0; i < TOPE; i += 1) { const f = await sb(`${ruta}&order=${orden}&limit=${PAGINA}&offset=${i * PAGINA}`); filas.push(...f); if (f.length < PAGINA) break; }
  return filas;
}
// Listas largas de números o códigos, en tandas para que la dirección no crezca de más.
async function porTandas(lista, leer) { const r = []; const l = [...new Set(lista)]; for (let i = 0; i < l.length; i += 100) r.push(...await leer(l.slice(i, i + 100).map(encodeURIComponent).join(','))); return r; }
const contar = (filas, k) => { const n = {}; for (const f of filas) n[f[k]] = (n[f[k]] || 0) + 1; return n; };

async function deLibros(id) {
  const libros = await sb(`libros?select=id,titulo,precio,lectores,publicado,creado&autor_id=eq.${id}&order=creado.asc&limit=200`);
  if (!libros.length) return { libros: [], ventas: [] };
  const [compras, estrellas] = await Promise.all([
    porTandas(libros.map((l) => l.id), (l) => todo(`compras_libros?select=libro_id,precio,creado,terminado&libro_id=in.(${l})`, 'creado.asc,usuario_id.asc,libro_id.asc')),
    calificacionesSiHay(),
  ]);
  const ventas = compras.filter((c) => Number(c.precio) > 0).map((c) => {
    const neto = parteDelAutor(Number(c.precio), c.creado);
    return { tipo: 'libros', nombre: (libros.find((l) => l.id === c.libro_id) || {}).titulo, libro: c.libro_id, fecha: c.creado, precio: Number(c.precio), comision: r4(c.precio - neto), neto };
  });
  return {
    ventas,
    libros: libros.filter((l) => l.publicado).map((l) => ({
      id: l.id, titulo: l.titulo, precio: Number(l.precio), lectores: l.lectores, terminaron: compras.filter((c) => c.libro_id === l.id && c.terminado).length,
      promedio: (estrellas.libros[l.id] || {}).promedio || 0, calificaciones: (estrellas.libros[l.id] || {}).total || 0,
      ganado: r4(ventas.filter((v) => v.libro === l.id).reduce((t, v) => t + v.neto, 0)),
    })),
  };
}

async function deIncubadora(id) {
  const equipo = await sb(`inc_equipo?select=proyecto&usuario_id=eq.${id}&limit=500`);
  const operaciones = await todo(`inc_operaciones?select=id,proyecto,pct,total,creado&vendedor=eq.${id}`, 'id.asc');
  const ids = [...equipo, ...operaciones].map((x) => x.proyecto); if (!ids.length) return { juegos: [], ventas: [] };
  const proyectos = await porTandas(ids, (l) => sb(`inc_proyectos?select=id,titulo,etapa,creador_id,portada,generado&id=in.(${l})&order=id.asc`));
  const titulo = (p) => (proyectos.find((x) => x.id === p) || {}).titulo;
  const mios = proyectos.filter((p) => PUBLICADOS.includes(p.etapa) && equipo.some((e) => e.proyecto === p.id));
  const lista = mios.map((p) => p.id);
  const [accesos, hype, wish, ganancias] = await Promise.all([
    porTandas(lista, (l) => todo(`inc_accesos?select=proyecto,tipo&proyecto=in.(${l})`, 'proyecto.asc,usuario_id.asc,tipo.asc')),
    porTandas(lista, (l) => todo(`inc_hype?select=proyecto&proyecto=in.(${l})`, 'proyecto.asc,usuario_id.asc')),
    porTandas(lista, (l) => todo(`inc_wishlist?select=proyecto&proyecto=in.(${l})`, 'proyecto.asc,usuario_id.asc')),
    sb(`inc_ganancias?select=proyecto,monto&usuario_id=eq.${id}&limit=1000`),
  ]);
  const nAccesos = contar(accesos, 'proyecto'); const nHype = contar(hype, 'proyecto'); const nWish = contar(wish, 'proyecto');
  const ganado = (p) => r4((ganancias.find((g) => g.proyecto === p) || {}).monto || 0);
  return {
    juegos: await Promise.all(mios.map(async (p) => ({ id: p.id, titulo: p.titulo, etapa: p.etapa, imagen: p.portada ? await enlaceLectura('obras', p.portada).catch(() => null) : null, accesos: nAccesos[p.id] || 0, hype: nHype[p.id] || 0, wishlist: nWish[p.id] || 0, ganado: ganado(p.id) }))),
    ventas: [
      // Un renglón por juego que creaste: la base guarda lo que generó (Hype, demo y juego), no el precio de cada compra.
      ...mios.filter((p) => p.creador_id === id && Number(p.generado) > 0).map((p) => ({ tipo: 'juegos', nombre: p.titulo, fecha: null, cuantas: (nAccesos[p.id] || 0) + (nHype[p.id] || 0), precio: r4(p.generado), comision: 0, reparto: r4(p.generado - ganado(p.id)), neto: ganado(p.id) })),
      ...operaciones.map((o) => ({ tipo: 'participaciones', nombre: titulo(o.proyecto) || 'Proyecto', pct: Number(o.pct), fecha: o.creado, precio: r4(o.total), comision: 0, neto: r4(o.total) })),
    ],
  };
}

// Bazar, arte y audio: lo que vendiste y la regalía que te toca cuando otra persona revende algo tuyo.
async function deBazar(id) {
  const campos = 'id,objeto,venta,precio,comision,regalia,creado';
  const [obras, exportes, propias] = await Promise.all([
    sb(`arte_obras?select=tipo,objeto&autor=eq.${id}&objeto=not.is.null&limit=1000`),
    todo(`exportes_juego?select=inventario&usuario_id=eq.${id}&inventario=not.is.null`, 'id.asc'),
    todo(`baz_operaciones?select=${campos}&vendedor=eq.${id}&moneda=eq.comun`, 'id.asc'),
  ]);
  const ajenas = `baz_operaciones?select=${campos}&vendedor=neq.${id}&moneda=eq.comun&regalia=gt.0`;
  const reventas = [
    ...await porTandas(obras.map((o) => o.objeto), (l) => todo(`${ajenas}&objeto=in.(${l})`, 'id.asc')),
    ...await porTandas(exportes.map((e) => e.inventario), (l) => todo(`${ajenas}&inventario=in.(${l})`, 'id.asc')),
  ];
  const objetos = await porTandas([...propias, ...reventas].map((o) => o.objeto), (l) => sb(`objetos?select=id,nombre&id=in.(${l})`));
  const nombre = (o) => (objetos.find((x) => x.id === o) || {}).nombre || 'Objeto';
  const tipo = (o) => (String(o).startsWith('arte-') ? 'arte' : 'objetos');
  return [
    ...propias.map((o) => ({ tipo: tipo(o.objeto), nombre: nombre(o.objeto), reventa: tipo(o.objeto) === 'arte' && Boolean(o.venta), fecha: o.creado, precio: r4(o.precio), comision: r4(o.comision), reparto: r4(o.regalia), neto: r4(o.precio - o.comision - (o.regalia || 0)) })),
    ...reventas.map((o) => ({ tipo: tipo(o.objeto), nombre: nombre(o.objeto), regalia: true, fecha: o.creado, precio: 0, comision: 0, neto: r4(o.regalia) })),
  ];
}

// Los juegos del catálogo: jugadores en 12 meses, Hype y vistas de sus partidas doradas. Las monedas gastadas no se guardan por juego.
async function deLaCasa() {
  const [cifras, vistas] = await Promise.all([cifrasDeJuegos(), leerVistas('partida_id', 'id=gt.0')]);
  const porPartida = contar(vistas, 'partida_id'); const n = {};
  for (const r of await porTandas(Object.keys(porPartida), (l) => sb(`retos?select=id,juego&id=in.(${l})`))) { const j = idActual(r.juego); n[j] = (n[j] || 0) + porPartida[r.id]; }
  return [...JUEGOS, ...MULTI.filter((m) => !m.prueba)].map((j) => ({ id: j.id, pronto: Boolean(j.pronto), jugadores: cifras.juegos[j.id].jugadores, hype: cifras.juegos[j.id].hype, vistas: n[j.id] || 0 }))
    .sort((a, b) => b.jugadores - a.jugadores || b.hype - a.hype || b.vistas - a.vistas);
}

export function sumar(ventas) {
  const t = {};
  for (const v of ventas) for (const k of ['todas', v.tipo]) {
    const x = t[k] || (t[k] = { ventas: 0, vendido: 0, comision: 0, reparto: 0, regalias: 0, neto: 0 });
    if (v.regalia) x.regalias = r4(x.regalias + v.neto); else { x.ventas += v.cuantas || 1; x.vendido = r4(x.vendido + v.precio); }
    x.comision = r4(x.comision + v.comision); x.reparto = r4(x.reparto + (v.reparto || 0)); x.neto = r4(x.neto + v.neto);
  }
  return t;
}

export async function rendimientos(req, res, u) {
  if (!u) return res.status(401).json({ error: 'Entra a tu cuenta.' });
  try {
    const { fundador } = await permisosDe(u);
    const [l, i, b, casa] = await Promise.all([deLibros(u.id), deIncubadora(u.id), deBazar(u.id), fundador ? deLaCasa() : null]);
    const ventas = [...l.ventas.map(({ libro, ...v }) => v), ...i.ventas, ...b].sort((x, y) => String(y.fecha || '9').localeCompare(String(x.fecha || '9')));
    return res.status(200).json({ activo: true, juegos: i.juegos, casa, libros: l.libros, ventas: ventas.slice(0, VENTAS_MAX), totales: sumar(ventas) });
  } catch { return res.status(200).json({ activo: false }); }
}
