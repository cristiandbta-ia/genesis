// Monedas de una cuenta. Hay dos bolsas:
//   saldo: las monedas básicas del día: cada día que entras (hora de Ciudad de México) se suman 50 y se acumulan.
//          El día que no entras no recibes nada (no se recuperan días). La columna semana_recarga guarda el último día que recibiste.
//   banco: las que ganas (premios, códigos, temporada); se guardan.
// Se gasta primero el saldo y luego el banco. Solo el servidor las cambia.
// Las monedas tienen decimales (la Incubadora reparte fracciones), pero se muestran sin ellos.
import { sb } from './supabase.js';
import { hoy } from './firma.js';

export const MONEDAS_DIA = 50;
const CAMPOS = 'saldo,banco,semana_recarga,ultima_dorada,doradas_extra';
export const r4 = (x) => Math.round(Number(x || 0) * 1e4) / 1e4;
export const visibles = (x) => Math.floor(r4(x) + 1e-9);

async function fila(u) {
  const dia = hoy();
  let [m] = await sb(`monedas?select=${CAMPOS}&usuario_id=eq.${u.id}`);
  if (!m) {
    [m] = await sb('monedas?on_conflict=usuario_id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify({ usuario_id: u.id, saldo: MONEDAS_DIA, semana_recarga: dia }) });
    if (!m) [m] = await sb(`monedas?select=${CAMPOS}&usuario_id=eq.${u.id}`);
  }
  // Primer ingreso del día: +50 que se suman a lo que ya tenías. Solo cambia si nadie la cambió entre la lectura y la escritura.
  for (let intento = 0; m && m.semana_recarga < dia && intento < 5; intento += 1) {
    const [n] = await sb(`monedas?usuario_id=eq.${u.id}&semana_recarga=lt.${dia}&saldo=eq.${m.saldo}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ saldo: r4(Number(m.saldo) + MONEDAS_DIA), semana_recarga: dia }) });
    [m] = n ? [n] : await sb(`monedas?select=${CAMPOS}&usuario_id=eq.${u.id}`);
  }
  return { ...m, saldo: r4(m.saldo), banco: r4(m.banco), doradas_extra: r4(m.doradas_extra) };
}

// Lee las monedas (y recarga la semana si empezó otra). total = semana + guardadas.
export async function leerMonedas(u) {
  const m = await fila(u);
  const delDia = m.ultima_dorada !== hoy() ? 1 : 0;
  return { saldo: visibles(m.saldo + m.banco), exacto: r4(m.saldo + m.banco), semana: visibles(m.saldo), banco: visibles(m.banco), dorada: delDia + m.doradas_extra >= 1, doradas: delDia + visibles(m.doradas_extra), extra: visibles(m.doradas_extra) };
}

// Gasta n monedas: primero de la semana y luego del banco. Cambia la fila solo si nadie la cambió entre
// la lectura y la escritura (dos aparatos a la vez no gastan la misma moneda).
export async function cobrarMonedas(u, cantidad) {
  const n = r4(cantidad);
  for (let intento = 0; intento < 5; intento += 1) {
    const m = await fila(u);
    if (r4(m.saldo + m.banco) < n) return { cobrada: false, saldo: visibles(m.saldo + m.banco) };
    const deSemana = r4(Math.min(m.saldo, n)); const deBanco = r4(n - deSemana);
    const [x] = await sb(`monedas?usuario_id=eq.${u.id}&saldo=eq.${m.saldo}&banco=eq.${m.banco}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ saldo: r4(m.saldo - deSemana), banco: r4(m.banco - deBanco) }) });
    if (x) return { cobrada: true, saldo: visibles(Number(x.saldo) + Number(x.banco || 0)) };
  }
  const m = await fila(u); return { cobrada: false, saldo: visibles(m.saldo + m.banco) };
}
export const cobrarMoneda = (u) => cobrarMonedas(u, 1);

// Usa una moneda dorada: primero la del día; si ya la usaste, una extra. Devuelve false si no queda ninguna.
export async function usarDorada(u) {
  const m = await fila(u);
  const r = await sb(`monedas?usuario_id=eq.${u.id}&or=(ultima_dorada.is.null,ultima_dorada.neq.${hoy()})`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ ultima_dorada: hoy() }) });
  if (r.length) return true;
  if (m.doradas_extra < 1) return false;
  const x = await sb(`monedas?usuario_id=eq.${u.id}&doradas_extra=eq.${m.doradas_extra}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ doradas_extra: r4(m.doradas_extra - 1) }) });
  return x.length > 0;
}

// Paga con una moneda dorada en la Tienda: primero una guardada (extra), para no quitarte la del día;
// si no tienes guardadas, la del día. Devuelve 'extra', 'dia' o null si no queda ninguna.
export async function pagarConDorada(u) {
  for (let intento = 0; intento < 5; intento += 1) {
    const m = await fila(u);
    if (m.doradas_extra >= 1) {
      const x = await sb(`monedas?usuario_id=eq.${u.id}&doradas_extra=eq.${m.doradas_extra}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ doradas_extra: r4(m.doradas_extra - 1) }) });
      if (x.length) return 'extra'; continue;
    }
    const r = await sb(`monedas?usuario_id=eq.${u.id}&or=(ultima_dorada.is.null,ultima_dorada.neq.${hoy()})`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ ultima_dorada: hoy() }) });
    return r.length ? 'dia' : null;
  }
  return null;
}

// Bolsa interna de Génesis: suma comisiones y monedas gastadas en sus máquinas. Si falla, no detiene nada.
export async function aLaBolsa(moneda, cantidad, motivo) {
  try { await sb('rpc/bolsa_sumar', { method: 'POST', body: JSON.stringify({ p_moneda: moneda, p_cantidad: r4(cantidad), p_motivo: motivo }) }); } catch (_) { /* sin bolsa */ }
}

// Premios: las monedas van al banco (no se borran el lunes) y las doradas a las extra. Dice si quedaron guardadas.
export async function sumarMonedas(u, { monedas = 0, doradas = 0 }) {
  if (!monedas && !doradas) return true;
  for (let intento = 0; intento < 5; intento += 1) {
    const m = await fila(u);
    const r = await sb(`monedas?usuario_id=eq.${u.id}&banco=eq.${m.banco}&doradas_extra=eq.${m.doradas_extra}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ banco: r4(m.banco + Number(monedas)), doradas_extra: r4(m.doradas_extra + Number(doradas)) }) });
    if (r.length) return true;
  }
  return false;
}
