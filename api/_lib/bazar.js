// Bazar de Génesis: objetos de los juegos que se crean con el crafteo y que cualquier cuenta (no de niño)
// pone a la venta o compra. Solo se compra y se vende en plata.
// La compra la hace la función baz_comprar en la base: todo o nada, el 2 % va a la bolsa interna.
// Las obras de arte y audio son coleccionables: cada copia es un ejemplar numerado (7/100) con un código
// (GEN-P12-7) que la liga a su obra y a su autor; en cada reventa el autor recibe el 5 %.
//   GET ?bazar=1                                   → ventas abiertas, tu bolsa de objetos, tus saldos y la bolsa interna
//   GET ?bazar=pieza&id=                           → la página de una pieza: sus datos, su venta si está a la venta y su historial de dueños, precios y regalías
// La venta de monedas está cerrada: quien tuviera una oferta de antes solo puede quitarla y recuperar lo apartado.
//   POST { accion: 'bazar-monedas-quitar', oferta }
//   POST { accion: 'bazar-vender', objeto, precio } → pones a la venta un objeto de tu bolsa
//   POST { accion: 'bazar-quitar', venta }         → quitas tu venta
//   POST { accion: 'bazar-comprar', venta }        → compras
import { sb, enlaceLectura } from './supabase.js';
import { leerMonedas } from './monedas.js';
import { cambiarProgresoDe, ahoraMexico } from './progreso.js';
import { registrarCompraBazar } from '../../comun/progreso.js';
import { permisosDe } from './permisos.js';
import { descripcionCalabaza } from '../../multi/querencia/calabaza-svg.js';

export const MONEDAS_BAZAR = ['comun']; // solo plata
export const SOLO_PLATA = 'En el Bazar solo se compra y se vende en plata.';
export const COMISION = 0.02;
export const REGALIA = 0.05;
const EN_BOLSA = ['comun', 'dorada', 'diamante']; // lo que se muestra de la Bolsa de Génesis
const redondear = (x) => Math.round(Number(x) * 1e4) / 1e4;

async function saldos(u) { return { comun: (await leerMonedas(u)).saldo }; }
async function nombresDe(ids) {
  const lista = [...new Set(ids.filter(Boolean))];
  if (!lista.length) return {};
  const f = await sb(`perfiles?select=id,nombre_visible&id=in.(${lista.join(',')})`);
  return Object.fromEntries(f.map((x) => [x.id, x.nombre_visible || 'Jugador']));
}
// Datos de coleccionable de cada ejemplar de arte: número, total de ejemplares, código y autor.
// Las calabazas de Querencia también: número, código y el granjero que la llevó (sin tope de copias).
async function coleccionables(filas) {
  const objs = [...new Set(filas.map((x) => x.objeto).filter((o) => String(o).startsWith('arte-')))];
  const cals = filas.filter((x) => x && String(x.objeto).startsWith('querencia-') && x.id).map((x) => x.id);
  if (!objs.length && !cals.length) return () => null;
  const obras = objs.length ? await sb(`arte_obras?select=id,autor,copias,tipo,objeto&objeto=in.(${objs.map(encodeURIComponent).join(',')})`) : [];
  const exps = cals.length ? await sb(`exportes_juego?select=inventario,usuario_id,datos&inventario=in.(${[...new Set(cals)].join(',')})`) : [];
  const n = await nombresDe([...obras.map((o) => o.autor), ...exps.map((e) => e.usuario_id)]);
  return (x) => {
    if (!x) return null;
    const e = exps.find((y) => y.inventario === x.id);
    if (e) {
      const d = e.datos || {}; const autorNombre = n[e.usuario_id] || 'Jugador';
      return { tipo: 'calabaza', ejemplar: x.ejemplar || null, copias: null, codigo: x.codigo || null, autor: e.usuario_id, autorNombre, altura: d.altura, concurso: d.concurso, lugar: d.lugar, clase: d.clase, granja: d.granja || null,
        descripcion: descripcionCalabaza({ ...d, granjero: autorNombre }) };
    }
    const o = obras.find((y) => y.objeto === x.objeto); if (!o) return null;
    return { obra: o.id, tipo: o.tipo, ejemplar: x.ejemplar || null, copias: o.copias, codigo: x.codigo || null, autor: o.autor, autorNombre: n[o.autor] || 'Jugador' };
  };
}

export async function bazar(req, res, u) {
  const yo = u ? (await sb(`perfiles?select=tipo&id=eq.${u.id}`))[0] : null;
  const nino = Boolean(yo && yo.tipo === 'nino');
  if (req.method === 'GET') {
    // La Bolsa de Génesis solo la ven los fundadores.
    const fundador = (await permisosDe(u)).fundador;
    // Historial de una pieza: quién la tuvo y a qué precio (la primera venta es la del autor).
    if (req.query.bazar === 'pieza') {
      if (nino) return res.status(200).json({ activo: true, cuenta: true, nino });
      const id = Number(req.query.id); if (!Number.isInteger(id)) return res.status(400).json({ error: 'Pieza desconocida.' });
      const [x] = await sb(`inventario?select=id,objeto,dueno,ejemplar,codigo&id=eq.${id}`);
      if (!x) return res.status(404).json({ error: 'Pieza desconocida.' });
      const [ops, [v]] = await Promise.all([
        sb(`baz_operaciones?select=vendedor,comprador,moneda,precio,regalia,venta,creado&inventario=eq.${id}&order=creado.asc&limit=200`),
        sb(`baz_ventas?select=id,vendedor,moneda,precio&inventario=eq.${id}&activa=eq.true&limit=1`),
      ]);
      const n = await nombresDe([x.dueno, ...ops.flatMap((o) => [o.vendedor, o.comprador])]);
      const [o] = await sb(`objetos?select=id,juego,nombre,rareza,descripcion&id=eq.${encodeURIComponent(x.objeto)}`);
      const col = (await coleccionables([x]))(x);
      // De una obra de arte se ve la imagen; de un audio, solo su muestra de 30 segundos.
      const [ob] = col && col.obra ? await sb(`arte_obras?select=tipo,archivo,duracion&id=eq.${col.obra}`) : [];
      if (ob && ob.tipo === 'imagen' && ob.archivo) col.imagen = await enlaceLectura('obras', ob.archivo, 900).catch(() => null);
      if (ob && ob.tipo === 'audio') { col.muestra = `/api/creadores?arte=muestra&id=${col.obra}`; col.duracion = ob.duracion; }
      // Calabazas de Querencia: el historial empieza cuando su granjero la llevó del juego a Génesis.
      const [ex] = col && col.tipo === 'calabaza' ? await sb(`exportes_juego?select=usuario_id,oro_pagado,datos,creado&inventario=eq.${id}`) : [];
      const origen = ex ? { fecha: ex.creado, tipo: 'cultivo', granjero: ex.usuario_id, granjeroNombre: col.autorNombre, oro: ex.oro_pagado, lugar: ex.datos && ex.datos.lugar, concurso: ex.datos && ex.datos.concurso, granja: ex.datos && ex.datos.granja } : null;
      return res.status(200).json({ activo: true, cuenta: Boolean(u), nino: false, mia: Boolean(u && x.dueno === u.id),
        venta: v && MONEDAS_BAZAR.includes(v.moneda) ? { id: v.id, precio: Number(v.precio), moneda: v.moneda } : null,
        pieza: { id: x.id, objeto: o || { id: x.objeto, nombre: x.objeto }, coleccionable: col, dueno: x.dueno, duenoNombre: n[x.dueno] || 'Jugador' }, origen,
        historial: ops.map((p) => ({ fecha: p.creado, tipo: ex ? 'venta' : p.venta ? 'reventa' : 'primera', vendedor: p.vendedor, vendedorNombre: n[p.vendedor] || 'Jugador', comprador: p.comprador, compradorNombre: n[p.comprador] || 'Jugador', moneda: p.moneda, precio: Number(p.precio), regalia: Number(p.regalia || 0) })) });
    }
    const [ventas0, bolsa] = await Promise.all([
      sb('baz_ventas?select=id,inventario,vendedor,moneda,precio,creado&activa=eq.true&order=creado.desc&limit=300'),
      fundador ? sb('bolsa_interna?select=moneda,cantidad') : Promise.resolve(null),
    ]);
    const ventas = ventas0.filter((v) => MONEDAS_BAZAR.includes(v.moneda));
    // Ofertas de monedas de antes: solo las ve su dueño, para quitarlas.
    const ofertas = u && !nino ? (await sb(`baz_monedas?select=id,moneda,cantidad&activa=eq.true&vendedor=eq.${u.id}&order=creado.desc&limit=200`)).filter((o) => EN_BOLSA.includes(o.moneda)).map((o) => ({ id: o.id, moneda: o.moneda, cantidad: Number(o.cantidad) })) : [];
    const inv = ventas.length ? await sb(`inventario?select=id,objeto,ejemplar,codigo&id=in.(${ventas.map((v) => v.inventario).join(',')})`) : [];
    const mios = u && !nino ? await sb(`inventario?select=id,objeto,obtenido,origen,ejemplar,codigo&dueno=eq.${u.id}&order=obtenido.desc&limit=500`) : [];
    const colDe = await coleccionables([...inv, ...mios]);
    const idsObj = [...new Set([...inv.map((x) => x.objeto), ...mios.map((x) => x.objeto)])];
    const objetos = idsObj.length ? await sb(`objetos?select=id,juego,nombre,rareza,descripcion&id=in.(${idsObj.map(encodeURIComponent).join(',')})`) : [];
    const vendedores = [...new Set(ventas.map((v) => v.vendedor))];
    const nombres = vendedores.length ? await sb(`perfiles?select=id,nombre_visible&id=in.(${vendedores.join(',')})`) : [];
    const obj = (id) => objetos.find((o) => o.id === id) || { id, juego: 'otro', nombre: id, rareza: 'comun' };
    const deInv = (id) => obj((inv.find((x) => x.id === id) || {}).objeto);
    const colInv = (id) => colDe(inv.find((x) => x.id === id));
    return res.status(200).json({
      activo: true, cuenta: Boolean(u), nino,
      ventas: ventas.map((v) => ({ id: v.id, moneda: v.moneda, precio: Number(v.precio), creado: v.creado, vendedor: (nombres.find((x) => x.id === v.vendedor) || {}).nombre_visible || 'Jugador', vendedorId: v.vendedor, mia: Boolean(u && v.vendedor === u.id), pieza: v.inventario, objeto: deInv(v.inventario), coleccionable: colInv(v.inventario) })),
      bolsaDeObjetos: mios.map((x) => ({ id: x.id, origen: x.origen, obtenido: x.obtenido, objeto: obj(x.objeto), coleccionable: colDe(x), venta: (ventas0.find((v) => v.inventario === x.id) || {}).id || null })),
      saldos: u && !nino ? await saldos(u) : null,
      bolsaInterna: bolsa ? Object.fromEntries(bolsa.filter((b) => EN_BOLSA.includes(b.moneda)).map((b) => [b.moneda, Number(b.cantidad)])) : null,
      ofertas, comision: COMISION, regalia: REGALIA, monedas: MONEDAS_BAZAR,
    });
  }
  if (!u) return res.status(401).json({ error: 'Entra a tu cuenta para comprar y vender en el Bazar.' });
  if (nino) return res.status(403).json({ error: 'Las cuentas de niño no compran ni venden en el Bazar.' });
  const b = req.body || {};
  if (b.accion === 'bazar-vender') {
    const id = Number(b.objeto); const moneda = b.moneda === undefined ? 'comun' : String(b.moneda);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Objeto desconocido.' });
    if (!MONEDAS_BAZAR.includes(moneda)) return res.status(400).json({ error: SOLO_PLATA });
    const precio = redondear(b.precio);
    if (!(precio > 0) || precio > 1e9) return res.status(400).json({ error: 'Pon un precio mayor que cero.' });
    const [x] = await sb(`inventario?select=id&id=eq.${id}&dueno=eq.${u.id}`);
    if (!x) return res.status(400).json({ error: 'Ese objeto no está en tu bolsa.' });
    const nueva = await sb('baz_ventas', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ inventario: id, vendedor: u.id, moneda, precio }) }).catch(() => null);
    if (!nueva || !nueva.length) return res.status(400).json({ error: 'Ese objeto ya está a la venta.' });
    return res.status(200).json({ activo: true, ok: true, venta: nueva[0].id });
  }
  if (b.accion === 'bazar-monedas-vender' || b.accion === 'bazar-monedas-comprar') return res.status(400).json({ error: SOLO_PLATA });
  if (b.accion === 'bazar-monedas-quitar') {
    const id = Number(b.oferta); if (!Number.isInteger(id)) return res.status(400).json({ error: 'Oferta desconocida.' });
    try { await sb('rpc/baz_monedas_quitar', { method: 'POST', body: JSON.stringify({ p_id: id, p_vendedor: u.id }) }); return res.status(200).json({ activo: true, ok: true }); }
    catch (_) { return res.status(400).json({ error: 'Esa oferta ya no está.' }); }
  }
  if (b.accion === 'bazar-quitar') {
    const id = Number(b.venta); if (!Number.isInteger(id)) return res.status(400).json({ error: 'Venta desconocida.' });
    const r = await sb(`baz_ventas?id=eq.${id}&vendedor=eq.${u.id}&activa=eq.true`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ activa: false }) });
    if (!r.length) return res.status(400).json({ error: 'Esa venta ya no está.' });
    return res.status(200).json({ activo: true, ok: true });
  }
  if (b.accion === 'bazar-comprar') {
    const id = Number(b.venta); if (!Number.isInteger(id)) return res.status(400).json({ error: 'Venta desconocida.' });
    await leerMonedas(u); // suma las monedas del día antes de cobrar
    const [v] = await sb(`baz_ventas?select=id,vendedor,moneda,precio&id=eq.${id}&activa=eq.true`);
    if (!v) return res.status(400).json({ error: 'Esa venta ya no está.' });
    if (v.vendedor === u.id) return res.status(400).json({ error: 'Es tu propia venta.' });
    if (!MONEDAS_BAZAR.includes(v.moneda)) return res.status(400).json({ error: SOLO_PLATA });
    let r;
    try { r = await sb('rpc/baz_comprar', { method: 'POST', body: JSON.stringify({ p_venta: id, p_comprador: u.id }) }); }
    catch (err) {
      const msg = JSON.stringify((err && err.detalle) || '');
      if (msg.includes('fondos')) return res.status(409).json({ error: 'No te alcanza para esta compra.', sinMonedas: true });
      return res.status(400).json({ error: 'Esa venta ya no está disponible.' });
    }
    // Roles: quien compra suma a Paladín (con la rareza) y a Mercader; quien vende, a Mercader.
    try {
      const [o] = await sb(`objetos?select=rareza&id=eq.${encodeURIComponent(r.objeto)}`);
      await cambiarProgresoDe(u.id, (s) => { registrarCompraBazar(s, o ? o.rareza : 'comun', ahoraMexico().fecha); });
      await cambiarProgresoDe(v.vendedor, (s) => { s.cont.ventas = (s.cont.ventas || 0) + 1; });
    } catch (_) {}
    return res.status(200).json({ activo: true, ok: true, ...r, saldos: await saldos(u) });
  }
  return res.status(400).json({ error: 'Acción desconocida.' });
}
