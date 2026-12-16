// Bazar de Genesis: objetos de los juegos que se crean con el crafteo y que cualquier cuenta (no de niño)
// pone a la venta o compra. Se paga en monedas comunes, doradas, diamantes o BitQuest (BQ).
// La compra la hace la función baz_comprar en la base: todo o nada, el 2 % va a la bolsa interna.
//   GET ?bazar=1                                   → ventas abiertas, tu bolsa de objetos, tus saldos y la bolsa interna
//   POST { accion: 'bazar-vender', objeto, moneda, precio } → pones a la venta un objeto de tu bolsa
//   POST { accion: 'bazar-quitar', venta }         → quitas tu venta
//   POST { accion: 'bazar-comprar', venta }        → compras
import { sb } from './supabase.js';
import { leerMonedas, visibles } from './monedas.js';
import { cambiarProgresoDe } from './progreso.js';
import { registrarCompraBazar } from '../../comun/progreso.js';
import { permisosDe } from './permisos.js';

export const MONEDAS_BAZAR = ['comun', 'dorada', 'diamante', 'bq'];
export const COMISION = 0.02;
const decimales = (moneda) => (moneda === 'bq' ? 8 : 4);
const redondear = (x, moneda) => { const f = 10 ** decimales(moneda); return Math.round(Number(x) * f) / f; };

async function saldos(u) {
  const m = await leerMonedas(u);
  const [c] = await sb(`creadores?select=diamantes&usuario_id=eq.${u.id}`);
  return { comun: m.saldo, dorada: m.extra, diamante: c ? visibles(c.diamantes) : null, bq: Number(m.bq || 0) };
}

export async function bazar(req, res, u) {
  const yo = u ? (await sb(`perfiles?select=tipo&id=eq.${u.id}`))[0] : null;
  const nino = Boolean(yo && yo.tipo === 'nino');
  if (req.method === 'GET') {
    // La Bolsa de Genesis solo la ven los fundadores.
    const fundador = (await permisosDe(u)).fundador;
    const [ventas, bolsa] = await Promise.all([
      sb('baz_ventas?select=id,inventario,vendedor,moneda,precio,creado&activa=eq.true&order=creado.desc&limit=300'),
      fundador ? sb('bolsa_interna?select=moneda,cantidad') : Promise.resolve(null),
    ]);
    const inv = ventas.length ? await sb(`inventario?select=id,objeto&id=in.(${ventas.map((v) => v.inventario).join(',')})`) : [];
    const mios = u && !nino ? await sb(`inventario?select=id,objeto,obtenido,origen&dueno=eq.${u.id}&order=obtenido.desc&limit=500`) : [];
    const idsObj = [...new Set([...inv.map((x) => x.objeto), ...mios.map((x) => x.objeto)])];
    const objetos = idsObj.length ? await sb(`objetos?select=id,juego,nombre,rareza,descripcion&id=in.(${idsObj.map(encodeURIComponent).join(',')})`) : [];
    const vendedores = [...new Set(ventas.map((v) => v.vendedor))];
    const nombres = vendedores.length ? await sb(`perfiles?select=id,nombre_visible&id=in.(${vendedores.join(',')})`) : [];
    const obj = (id) => objetos.find((o) => o.id === id) || { id, juego: 'otro', nombre: id, rareza: 'comun' };
    const deInv = (id) => obj((inv.find((x) => x.id === id) || {}).objeto);
    return res.status(200).json({
      activo: true, cuenta: Boolean(u), nino,
      ventas: ventas.map((v) => ({ id: v.id, moneda: v.moneda, precio: Number(v.precio), creado: v.creado, vendedor: (nombres.find((x) => x.id === v.vendedor) || {}).nombre_visible || 'Jugador', vendedorId: v.vendedor, mia: Boolean(u && v.vendedor === u.id), objeto: deInv(v.inventario) })),
      bolsaDeObjetos: mios.map((x) => ({ id: x.id, origen: x.origen, obtenido: x.obtenido, objeto: obj(x.objeto), venta: (ventas.find((v) => v.inventario === x.id) || {}).id || null })),
      saldos: u && !nino ? await saldos(u) : null,
      bolsaInterna: bolsa ? Object.fromEntries(bolsa.map((b) => [b.moneda, Number(b.cantidad)])) : null,
      comision: COMISION,
    });
  }
  if (!u) return res.status(401).json({ error: 'Entra a tu cuenta para comprar y vender en el Bazar.' });
  if (nino) return res.status(403).json({ error: 'Las cuentas de niño no compran ni venden en el Bazar.' });
  const b = req.body || {};
  if (b.accion === 'bazar-vender') {
    const id = Number(b.objeto); const moneda = String(b.moneda || '');
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'Objeto desconocido.' });
    if (!MONEDAS_BAZAR.includes(moneda)) return res.status(400).json({ error: 'Elige la moneda.' });
    const precio = redondear(b.precio, moneda);
    if (!(precio > 0) || precio > 1e9) return res.status(400).json({ error: 'Pon un precio mayor que cero.' });
    const [x] = await sb(`inventario?select=id&id=eq.${id}&dueno=eq.${u.id}`);
    if (!x) return res.status(400).json({ error: 'Ese objeto no está en tu bolsa.' });
    if (moneda === 'diamante') { const [c] = await sb(`creadores?select=usuario_id&usuario_id=eq.${u.id}`); if (!c) return res.status(400).json({ error: 'Para cobrar en diamantes date de alta en Perfil › Creadores.' }); }
    const nueva = await sb('baz_ventas', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ inventario: id, vendedor: u.id, moneda, precio }) }).catch(() => null);
    if (!nueva || !nueva.length) return res.status(400).json({ error: 'Ese objeto ya está a la venta.' });
    return res.status(200).json({ activo: true, ok: true, venta: nueva[0].id });
  }
  if (b.accion === 'bazar-quitar') {
    const id = Number(b.venta); if (!Number.isInteger(id)) return res.status(400).json({ error: 'Venta desconocida.' });
    const r = await sb(`baz_ventas?id=eq.${id}&vendedor=eq.${u.id}&activa=eq.true`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ activa: false }) });
    if (!r.length) return res.status(400).json({ error: 'Esa venta ya no está.' });
    return res.status(200).json({ activo: true, ok: true });
  }
  if (b.accion === 'bazar-comprar') {
    const id = Number(b.venta); if (!Number.isInteger(id)) return res.status(400).json({ error: 'Venta desconocida.' });
    await leerMonedas(u); // recarga las monedas de la semana antes de cobrar
    const [v] = await sb(`baz_ventas?select=id,vendedor,moneda,precio&id=eq.${id}&activa=eq.true`);
    if (!v) return res.status(400).json({ error: 'Esa venta ya no está.' });
    if (v.vendedor === u.id) return res.status(400).json({ error: 'Es tu propia venta.' });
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
      await cambiarProgresoDe(u.id, (s) => { registrarCompraBazar(s, o ? o.rareza : 'comun'); });
      await cambiarProgresoDe(v.vendedor, (s) => { s.cont.ventas = (s.cont.ventas || 0) + 1; });
    } catch (_) {}
    return res.status(200).json({ activo: true, ok: true, ...r, saldos: await saldos(u) });
  }
  return res.status(400).json({ error: 'Acción desconocida.' });
}
