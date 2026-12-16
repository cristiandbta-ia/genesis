// BitQuest (BQ): la cadena de bloques simulada de Genesis. Moneda interna del juego, sin valor en dinero.
// Las reglas, la prueba de trabajo, el enlace entre bloques y el suministro se validan en la base (funciones bq_*).
//   GET  ?bq=1                                   → reglas, tu wallet, tu historial, la red y los últimos bloques
//   GET  ?bq=admin                               → monitoreo (fundadores; todo BitQuest es solo para fundadores)
//   POST { accion: 'bq-boleto', nivel }          → boleto para minar en esa dificultad (D1 a D5)
//   POST { accion: 'bq-bloque', boleto, nonce }  → entrega la prueba de trabajo; si vale, se agrega el bloque
//   POST { accion: 'bq-enviar', para, monto, comision } → transacción a la mempool (para: nombre o dirección)
//   POST { accion: 'bq-cancelar', tx }           → cancela una transacción pendiente
//   POST { accion: 'bq-validar' }                → valida la cadena completa (monitoreo)
//   POST { accion: 'bq-pausa', pausar }          → pausa o reanuda el minado (monitoreo)
import { sb } from './supabase.js';
import { permisosDe } from './permisos.js';

const ERRORES = {
  nivel: 'Elige una dificultad de D1 a D5.',
  pausada: 'La red de BitQuest está en pausa. Vuelve en un rato.',
  boleto: 'Ese boleto ya no sirve. Pide uno nuevo.',
  vencido: 'El boleto venció. Pide uno nuevo.',
  espera: 'Tu equipo se está enfriando: espera unos segundos entre bloques.',
  prueba: 'La prueba de trabajo no cumple la dificultad.',
  nonce: 'Nonce inválido.',
  mismo: 'No puedes enviarte BQ a ti mismo.',
  monto: 'Pon un monto mayor que cero.',
  comision: 'La comisión mínima es de 0.01 BQ.',
  fondos: 'No te alcanzan los BQ (monto más comisión).',
  tx: 'Esa transacción ya no está pendiente.',
};
function errorDe(e) {
  const msj = JSON.stringify((e && e.detalle) || e && e.message || '');
  const m = msj.match(/espera:(\d+)/); if (m) return { error: `Tu equipo se está enfriando: espera ${m[1]} s.`, espera: Number(m[1]) };
  for (const k of Object.keys(ERRORES)) if (msj.includes(`"${k}"`) || msj.includes(`: ${k}`) || msj.includes(`"message":"${k}`)) return { error: ERRORES[k] };
  return null;
}
const rpc = (fn, args) => sb(`rpc/${fn}`, { method: 'POST', body: JSON.stringify(args) });
const num = (x) => Number(x || 0);

async function nombresDe(ids) {
  const unicos = [...new Set(ids.filter(Boolean))]; if (!unicos.length) return {};
  const filas = await sb(`perfiles?select=id,nombre_visible&id=in.(${unicos.join(',')})`);
  return Object.fromEntries(filas.map((p) => [p.id, p.nombre_visible || 'Jugador']));
}
async function reglas() {
  const filas = await sb('bq_reglas?select=clave,valor,descripcion');
  const r = Object.fromEntries(filas.map((x) => [x.clave, num(x.valor)]));
  const niveles = [1, 2, 3, 4, 5].map((d) => ({ nivel: d, ceros: r[`ceros_d${d}`], pago: r[`pago_d${d}`], intentos: 16 ** r[`ceros_d${d}`] }));
  return { valores: r, niveles, lista: filas.map((x) => ({ clave: x.clave, valor: num(x.valor), descripcion: x.descripcion })) };
}
const pagoEn = (rg, altura, nivel, emitido) => Math.max(0, Math.min(Math.round((rg.valores[`pago_d${nivel}`] / 2 ** Math.floor(altura / rg.valores.halving)) * 1e8) / 1e8, rg.valores.suministro_max - emitido));
const bloquePublico = (b, nombres) => ({ altura: b.altura, hash: b.hash, previo: b.hash_previo, minero: b.minero ? (nombres[b.minero] || 'Jugador') : 'Génesis', direccion: b.direccion, nivel: b.nivel, ceros: b.ceros, nonce: b.nonce, prueba: b.prueba, recompensa: num(b.recompensa), comisiones: num(b.comisiones), txs: b.n_txs, creado: b.creado });

async function red() {
  const [r] = await sb('bq_red?select=altura,ultimo_hash,emitido,pausada,actualizado&id=eq.1');
  const pend = await sb('bq_tx?select=id&estado=eq.pendiente&limit=1000');
  return { altura: r.altura, ultimoHash: r.ultimo_hash, emitido: num(r.emitido), pausada: r.pausada, mempool: pend.length };
}

export async function bitquest(req, res, u) {
  const yo = u ? (await sb(`perfiles?select=tipo,nombre_visible&id=eq.${u.id}`))[0] : null;
  const nino = Boolean(yo && yo.tipo === 'nino');
  const permisos = await permisosDe(u);
  const q = req.query || {};
  // Todo BitQuest (minar, wallet, envíos, historial, red y monitoreo) es solo para fundadores.
  // Los jugadores minarán más adelante dentro de un juego.
  if (!u) return res.status(401).json({ error: 'BitQuest es solo para fundadores. Entra con tu cuenta.', soloFundadores: true });
  if (!permisos.fundador) return res.status(403).json({ error: 'BitQuest es solo para fundadores de Genesis.', soloFundadores: true });
  if (req.method === 'GET' && q.bq === 'admin') {
    const [rg, estado, wallets, txs, bloques, auditoria] = await Promise.all([
      reglas(), red(),
      sb('bq_wallets?select=usuario_id,direccion,hardware,bloques,ultimo_bloque,creado&order=bloques.desc&limit=500'),
      sb('bq_tx?select=id,de,para,de_dir,para_dir,monto,comision,estado,bloque,creado,confirmado&order=id.desc&limit=200'),
      sb('bq_bloques?select=altura,hash,hash_previo,minero,direccion,nivel,ceros,nonce,prueba,recompensa,comisiones,n_txs,creado&order=altura.desc&limit=100'),
      sb('bq_auditoria?select=id,evento,usuario_id,detalle,creado&order=id.desc&limit=200'),
    ]);
    const ids = [...wallets.map((w) => w.usuario_id), ...txs.flatMap((t) => [t.de, t.para]), ...bloques.map((b) => b.minero), ...auditoria.map((a) => a.usuario_id)];
    const nombres = await nombresDe(ids);
    const saldos = wallets.length ? await sb(`monedas?select=usuario_id,bq&usuario_id=in.(${wallets.map((w) => w.usuario_id).join(',')})`) : [];
    const desde = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    return res.status(200).json({
      activo: true, reglas: rg, red: estado,
      metricas: { wallets: wallets.length, bloques: estado.altura, txs: txs.length, emitido: estado.emitido, pendientes: estado.mempool, bloques24h: bloques.filter((b) => b.creado >= desde).length, mineros24h: new Set(bloques.filter((b) => b.creado >= desde && b.minero).map((b) => b.minero)).size },
      usuarios: wallets.map((w) => ({ id: w.usuario_id, nombre: nombres[w.usuario_id] || 'Jugador', direccion: w.direccion, hardware: w.hardware, bloques: w.bloques, ultimo: w.ultimo_bloque, saldo: num((saldos.find((s) => s.usuario_id === w.usuario_id) || {}).bq) })),
      txs: txs.map((t) => ({ id: t.id, de: nombres[t.de] || 'Jugador', para: nombres[t.para] || 'Jugador', deDir: t.de_dir, paraDir: t.para_dir, monto: num(t.monto), comision: num(t.comision), estado: t.estado, bloque: t.bloque, creado: t.creado })),
      bloques: bloques.map((b) => bloquePublico(b, nombres)),
      auditoria: auditoria.map((a) => ({ id: a.id, evento: a.evento, quien: a.usuario_id ? (nombres[a.usuario_id] || 'Jugador') : 'Sistema', detalle: a.detalle, creado: a.creado })),
    });
  }
  if (req.method === 'GET') {
    const [rg, estado, ultimos] = await Promise.all([reglas(), red(), sb('bq_bloques?select=altura,hash,hash_previo,minero,direccion,nivel,ceros,nonce,prueba,recompensa,comisiones,n_txs,creado&order=altura.desc&limit=12')]);
    let wallet = null; let mios = []; let misBloques = [];
    if (u && !nino) {
      const w = await rpc('bq_wallet', { p_usuario: u.id });
      const [m] = await sb(`monedas?select=bq&usuario_id=eq.${u.id}`);
      [mios, misBloques] = await Promise.all([
        sb(`bq_tx?select=id,de,para,de_dir,para_dir,monto,comision,estado,bloque,creado,confirmado&or=(de.eq.${u.id},para.eq.${u.id})&order=id.desc&limit=100`),
        sb(`bq_bloques?select=altura,hash,hash_previo,minero,direccion,nivel,ceros,nonce,prueba,recompensa,comisiones,n_txs,creado&minero=eq.${u.id}&order=altura.desc&limit=50`),
      ]);
      const pendiente = mios.filter((t) => t.de === u.id && t.estado === 'pendiente').reduce((s, t) => s + num(t.monto) + num(t.comision), 0);
      const espera = w.ultimo_bloque ? Math.max(0, Math.ceil(rg.valores.espera_segundos - (Date.now() - new Date(w.ultimo_bloque).getTime()) / 1000)) : 0;
      wallet = { direccion: w.direccion, saldo: num(m && m.bq), pendiente, hardware: w.hardware, nucleos: 1 + w.hardware, bloques: w.bloques, espera };
    }
    const nombres = await nombresDe([...ultimos.map((b) => b.minero), ...mios.flatMap((t) => [t.de, t.para])]);
    return res.status(200).json({
      activo: true, cuenta: Boolean(u), nino, admin: permisos.fundador, reglas: rg, red: estado, wallet,
      pagos: rg.niveles.map((n) => ({ nivel: n.nivel, pago: pagoEn(rg, estado.altura + 1, n.nivel, estado.emitido) })),
      ultimos: ultimos.map((b) => bloquePublico(b, nombres)),
      historial: mios.map((t) => ({ id: t.id, tipo: t.de === u.id ? 'salida' : 'entrada', con: t.de === u.id ? (nombres[t.para] || 'Jugador') : (nombres[t.de] || 'Jugador'), dir: t.de === u.id ? t.para_dir : t.de_dir, monto: num(t.monto), comision: t.de === u.id ? num(t.comision) : 0, estado: t.estado, bloque: t.bloque, creado: t.creado })),
      misBloques: misBloques.map((b) => bloquePublico(b, nombres)),
    });
  }
  if (!u) return res.status(401).json({ error: 'Entra a tu cuenta para usar BitQuest.' });
  if (nino) return res.status(403).json({ error: 'Las cuentas de niño no usan BitQuest.' });
  const b = req.body || {};
  try {
    if (b.accion === 'bq-boleto') {
      const nivel = Number(b.nivel);
      if (!Number.isInteger(nivel) || nivel < 1 || nivel > 5) return res.status(400).json({ error: ERRORES.nivel });
      return res.status(200).json({ ok: true, ...(await rpc('bq_boleto', { p_usuario: u.id, p_nivel: nivel })) });
    }
    if (b.accion === 'bq-bloque') {
      const boleto = Number(b.boleto); const nonce = String(b.nonce || '');
      if (!Number.isInteger(boleto) || !/^\d{1,20}$/.test(nonce)) return res.status(400).json({ error: ERRORES.nonce });
      return res.status(200).json({ ok: true, ...(await rpc('bq_minar', { p_usuario: u.id, p_boleto: boleto, p_nonce: nonce })) });
    }
    if (b.accion === 'bq-enviar') {
      const monto = Math.round(Number(b.monto) * 1e8) / 1e8; const comision = Math.round(Number(b.comision) * 1e8) / 1e8;
      if (!(monto > 0) || monto > 1e6) return res.status(400).json({ error: ERRORES.monto });
      const para = String(b.para || '').trim().slice(0, 40);
      let destino = null;
      if (/^BQ[0-9A-F]{24}$/i.test(para)) { [destino] = await sb(`bq_wallets?select=usuario_id&direccion=eq.${para.toUpperCase()}`); destino = destino && destino.usuario_id; }
      else if (para) {
        const filas = await sb(`perfiles?select=id,tipo&nombre_visible=ilike.${encodeURIComponent(para.replace(/[%_*,()]/g, ''))}&limit=3`);
        if (filas.length > 1) return res.status(400).json({ error: 'Hay más de una cuenta con ese nombre: usa su dirección BQ.' });
        if (filas[0] && filas[0].tipo === 'nino') return res.status(400).json({ error: 'Las cuentas de niño no usan BitQuest.' });
        destino = filas[0] && filas[0].id;
      }
      if (!destino) return res.status(400).json({ error: 'No encontré esa cuenta ni esa dirección.' });
      return res.status(200).json({ ok: true, ...(await rpc('bq_enviar', { p_de: u.id, p_para: destino, p_monto: monto, p_comision: comision })) });
    }
    if (b.accion === 'bq-cancelar') {
      const tx = Number(b.tx); if (!Number.isInteger(tx)) return res.status(400).json({ error: ERRORES.tx });
      return res.status(200).json({ ok: true, ...(await rpc('bq_cancelar', { p_de: u.id, p_tx: tx })) });
    }
    if (b.accion === 'bq-validar' || b.accion === 'bq-pausa') {
      if (!permisos.fundador) return res.status(403).json({ error: 'Solo fundadores.' });
      if (b.accion === 'bq-validar') return res.status(200).json({ ok: true, ...(await rpc('bq_validar', { p_usuario: u.id })) });
      return res.status(200).json({ ok: true, ...(await rpc('bq_pausar', { p_usuario: u.id, p_pausar: Boolean(b.pausar) })) });
    }
  } catch (e) {
    const conocido = errorDe(e);
    if (conocido) return res.status(400).json(conocido);
    throw e;
  }
  return res.status(400).json({ error: 'Acción desconocida.' });
}
