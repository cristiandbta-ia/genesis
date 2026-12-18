// Bazar de Genesis: objetos de los juegos que se crean con el crafteo y que cualquier cuenta (no de niño)
// pone a la venta o compra. Se paga en monedas comunes, doradas, diamantes o BitQuest (BQ).
// La compra la hace la función baz_comprar en la base: todo o nada, el 2 % va a la bolsa interna.
// Las obras de arte y audio son coleccionables: cada copia es un ejemplar numerado (7/100) con un código
// (GEN-P12-7) que la liga a su obra y a su autor; en cada reventa el autor recibe el 5 %.
// BQ queda listo en el código pero cerrado: solo los fundadores lo usan hasta que se abra (BQ_ABIERTO).
//   GET ?bazar=1                                   → ventas abiertas, tu bolsa de objetos, tus saldos y la bolsa interna
//   GET ?bazar=pieza&id=                           → historial de una pieza: dueños, precios y regalías
// Venta de monedas: diamantes y BQ a precio libre, cobrando en plata o doradas (lo que vendes queda apartado).
//   POST { accion: 'bazar-monedas-vender', moneda, cantidad, cobra, precio } · 'bazar-monedas-quitar' { oferta } · 'bazar-monedas-comprar' { oferta }
//   POST { accion: 'bazar-vender', objeto, moneda, precio } → pones a la venta un objeto de tu bolsa
//   POST { accion: 'bazar-quitar', venta }         → quitas tu venta
//   POST { accion: 'bazar-comprar', venta }        → compras
import { sb } from './supabase.js';
import { leerMonedas, visibles } from './monedas.js';
import { cambiarProgresoDe, ahoraMexico } from './progreso.js';
import { registrarCompraBazar } from '../../comun/progreso.js';
import { permisosDe } from './permisos.js';
import { descripcionCalabaza } from '../../multi/querencia/calabaza-svg.js';

export const MONEDAS_BAZAR = ['comun', 'dorada', 'diamante', 'bq'];
export const COMISION = 0.02;
export const REGALIA = 0.05;
// BitQuest: todo está listo para pagar en BQ, pero no se abre a los jugadores hasta que el fundador lo diga.
export const BQ_ABIERTO = false;
export const monedasPara = (fundador) => (BQ_ABIERTO || fundador ? MONEDAS_BAZAR : MONEDAS_BAZAR.filter((m) => m !== 'bq'));
const decimales = () => 4; // BQ en unidades desde 0.0001; doradas y diamantes también con 4 decimales
const redondear = (x, moneda) => { const f = 10 ** decimales(moneda); return Math.round(Number(x) * f) / f; };

async function saldos(u, fundador) {
  const m = await leerMonedas(u);
  const [c] = await sb(`creadores?select=diamantes&usuario_id=eq.${u.id}`);
  return { comun: m.saldo, dorada: m.extra, diamante: c ? visibles(c.diamantes) : null, bq: BQ_ABIERTO || fundador ? Number(m.bq || 0) : null };
}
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
    // La Bolsa de Genesis solo la ven los fundadores.
    const fundador = (await permisosDe(u)).fundador;
    const permitidas = monedasPara(fundador);
    // Historial de una pieza: quién la tuvo y a qué precio (la primera venta es la del autor).
    if (req.query.bazar === 'pieza') {
      const id = Number(req.query.id); if (!Number.isInteger(id)) return res.status(400).json({ error: 'Pieza desconocida.' });
      const [x] = await sb(`inventario?select=id,objeto,dueno,ejemplar,codigo&id=eq.${id}`);
      if (!x) return res.status(404).json({ error: 'Pieza desconocida.' });
      const ops = await sb(`baz_operaciones?select=vendedor,comprador,moneda,precio,regalia,venta,creado&inventario=eq.${id}&order=creado.asc&limit=200`);
      const n = await nombresDe([x.dueno, ...ops.flatMap((o) => [o.vendedor, o.comprador])]);
      const [o] = await sb(`objetos?select=id,juego,nombre,rareza&id=eq.${encodeURIComponent(x.objeto)}`);
      const col = (await coleccionables([x]))(x);
      // Calabazas de Querencia: el historial empieza cuando su granjero la llevó del juego a Genesis.
      const [ex] = col && col.tipo === 'calabaza' ? await sb(`exportes_juego?select=usuario_id,oro_pagado,datos,creado&inventario=eq.${id}`) : [];
      const origen = ex ? { fecha: ex.creado, tipo: 'cultivo', granjero: ex.usuario_id, granjeroNombre: col.autorNombre, oro: ex.oro_pagado, lugar: ex.datos && ex.datos.lugar, concurso: ex.datos && ex.datos.concurso, granja: ex.datos && ex.datos.granja } : null;
      return res.status(200).json({ activo: true, pieza: { id: x.id, objeto: o || { id: x.objeto, nombre: x.objeto }, coleccionable: col, dueno: x.dueno, duenoNombre: n[x.dueno] || 'Jugador' }, origen,
        historial: ops.map((p) => ({ fecha: p.creado, tipo: ex ? 'venta' : p.venta ? 'reventa' : 'primera', vendedor: p.vendedor, vendedorNombre: n[p.vendedor] || 'Jugador', comprador: p.comprador, compradorNombre: n[p.comprador] || 'Jugador', moneda: p.moneda, precio: Number(p.precio), regalia: Number(p.regalia || 0) })) });
    }
    const [ventas0, bolsa] = await Promise.all([
      sb('baz_ventas?select=id,inventario,vendedor,moneda,precio,creado&activa=eq.true&order=creado.desc&limit=300'),
      fundador ? sb('bolsa_interna?select=moneda,cantidad') : Promise.resolve(null),
    ]);
    const ventas = ventas0.filter((v) => permitidas.includes(v.moneda));
    const ofertas0 = (await sb('baz_monedas?select=id,vendedor,moneda,cantidad,cobra,precio,creado&activa=eq.true&order=creado.desc&limit=200')).filter((o) => permitidas.includes(o.moneda) && permitidas.includes(o.cobra));
    const nOfertas = await nombresDe(ofertas0.map((o) => o.vendedor));
    const ofertas = ofertas0.map((o) => ({ id: o.id, moneda: o.moneda, cantidad: Number(o.cantidad), cobra: o.cobra, precio: Number(o.precio), creado: o.creado, vendedor: nOfertas[o.vendedor] || 'Jugador', vendedorId: o.vendedor, mia: Boolean(u && o.vendedor === u.id) }));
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
      saldos: u && !nino ? await saldos(u, fundador) : null,
      bolsaInterna: bolsa ? Object.fromEntries(bolsa.map((b) => [b.moneda, Number(b.cantidad)])) : null,
      ofertas: nino ? [] : ofertas, venderMonedas: permitidas.filter((m) => m === 'diamante' || m === 'bq'),
      comision: COMISION, regalia: REGALIA, monedas: permitidas, bqAbierto: BQ_ABIERTO,
    });
  }
  if (!u) return res.status(401).json({ error: 'Entra a tu cuenta para comprar y vender en el Bazar.' });
  if (nino) return res.status(403).json({ error: 'Las cuentas de niño no compran ni venden en el Bazar.' });
  const b = req.body || {};
  const permitidas = monedasPara((await permisosDe(u)).fundador);
  if (b.accion === 'bazar-vender') {
    const id = Number(b.objeto); const moneda = String(b.moneda || '');
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Objeto desconocido.' });
    if (!permitidas.includes(moneda)) return res.status(400).json({ error: moneda === 'bq' ? 'BitQuest aún no está abierto.' : 'Elige la moneda.' });
    const precio = redondear(b.precio, moneda);
    if (!(precio > 0) || precio > 1e9) return res.status(400).json({ error: 'Pon un precio mayor que cero.' });
    const [x] = await sb(`inventario?select=id&id=eq.${id}&dueno=eq.${u.id}`);
    if (!x) return res.status(400).json({ error: 'Ese objeto no está en tu bolsa.' });
    if (moneda === 'diamante') { const [c] = await sb(`creadores?select=usuario_id&usuario_id=eq.${u.id}`); if (!c) return res.status(400).json({ error: 'Para cobrar en diamantes date de alta en Perfil › Creadores.' }); }
    const nueva = await sb('baz_ventas', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ inventario: id, vendedor: u.id, moneda, precio }) }).catch(() => null);
    if (!nueva || !nueva.length) return res.status(400).json({ error: 'Ese objeto ya está a la venta.' });
    return res.status(200).json({ activo: true, ok: true, venta: nueva[0].id });
  }
  if (b.accion === 'bazar-monedas-vender') {
    const moneda = String(b.moneda || ''); const cobra = String(b.cobra || '');
    if (!['diamante', 'bq'].includes(moneda) || !permitidas.includes(moneda)) return res.status(400).json({ error: moneda === 'bq' ? 'BitQuest aún no está abierto.' : 'Elige qué vendes: diamantes o BQ.' });
    if (!['comun', 'dorada'].includes(cobra)) return res.status(400).json({ error: 'Elige si cobras en plata o en doradas.' });
    const cantidad = moneda === 'diamante' ? Math.floor(Number(b.cantidad)) : Math.floor(Number(b.cantidad) * 1e4) / 1e4;
    if (!(cantidad >= (moneda === 'bq' ? 0.0001 : 1)) || cantidad > 1e9) return res.status(400).json({ error: moneda === 'bq' ? 'Vende desde 0.0001 BQ.' : 'Vende al menos 1 diamante.' });
    const precio = cobra === 'comun' ? Math.round(Number(b.precio)) : Math.round(Number(b.precio) * 1e4) / 1e4;
    if (!(precio > 0) || precio > 1e9) return res.status(400).json({ error: 'Pon un precio mayor que cero.' });
    try { const id = await sb('rpc/baz_monedas_publicar', { method: 'POST', body: JSON.stringify({ p_vendedor: u.id, p_moneda: moneda, p_cantidad: cantidad, p_cobra: cobra, p_precio: precio }) }); return res.status(200).json({ activo: true, ok: true, oferta: id }); }
    catch (_) { return res.status(409).json({ error: moneda === 'bq' ? 'No tienes esos BQ.' : 'No tienes esos diamantes.' }); }
  }
  if (b.accion === 'bazar-monedas-quitar') {
    const id = Number(b.oferta); if (!Number.isInteger(id)) return res.status(400).json({ error: 'Oferta desconocida.' });
    try { await sb('rpc/baz_monedas_quitar', { method: 'POST', body: JSON.stringify({ p_id: id, p_vendedor: u.id }) }); return res.status(200).json({ activo: true, ok: true }); }
    catch (_) { return res.status(400).json({ error: 'Esa oferta ya no está.' }); }
  }
  if (b.accion === 'bazar-monedas-comprar') {
    const id = Number(b.oferta); if (!Number.isInteger(id)) return res.status(400).json({ error: 'Oferta desconocida.' });
    const [o] = await sb(`baz_monedas?select=moneda,cobra,activa&id=eq.${id}`);
    if (!o || !o.activa) return res.status(400).json({ error: 'Esa oferta ya no está.' });
    if (!permitidas.includes(o.moneda)) return res.status(400).json({ error: 'BitQuest aún no está abierto.' });
    await leerMonedas(u);
    try { const r = await sb('rpc/baz_monedas_comprar', { method: 'POST', body: JSON.stringify({ p_id: id, p_comprador: u.id }) }); return res.status(200).json({ activo: true, ok: true, ...r, saldos: await saldos(u, permitidas.includes('bq')) }); }
    catch (err) {
      const msg = JSON.stringify((err && err.detalle) || '');
      if (msg.includes('creador')) return res.status(400).json({ error: 'Para recibir diamantes date de alta en Perfil › Creadores.' });
      if (msg.includes('propia')) return res.status(400).json({ error: 'Es tu propia oferta.' });
      if (msg.includes('fondos')) return res.status(409).json({ error: 'No te alcanza para esta compra.', sinMonedas: true });
      return res.status(400).json({ error: 'Esa oferta ya no está.' });
    }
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
    if (!permitidas.includes(v.moneda)) return res.status(400).json({ error: 'BitQuest aún no está abierto.' });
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
    return res.status(200).json({ activo: true, ok: true, ...r, saldos: await saldos(u, permitidas.includes('bq')) });
  }
  return res.status(400).json({ error: 'Acción desconocida.' });
}
