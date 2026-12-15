// Monedas de la semana de una cuenta: 70 cada lunes (hora de Ciudad de México), una por partida libre.
// Viven en la tabla «monedas» y solo el servidor las cambia, así son las mismas en el teléfono y en la PC.
import { sb } from './supabase.js';
import { semanaDe } from './juegos.js';
import { hoy } from './firma.js';

export const MONEDAS_SEMANA = 70;

// Lee el saldo (y lo recarga si empezó otra semana). Crea la fila si la cuenta no tiene.
export async function leerMonedas(u) {
  const semana = semanaDe(hoy());
  let [m] = await sb(`monedas?select=saldo,semana_recarga,ultima_dorada,doradas_extra&usuario_id=eq.${u.id}`);
  if (!m) {
    [m] = await sb('monedas?on_conflict=usuario_id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify({ usuario_id: u.id, saldo: MONEDAS_SEMANA, semana_recarga: semana }) });
    if (!m) [m] = await sb(`monedas?select=saldo,semana_recarga,ultima_dorada,doradas_extra&usuario_id=eq.${u.id}`);
  } else if (m.semana_recarga < semana) {
    const [n] = await sb(`monedas?usuario_id=eq.${u.id}&semana_recarga=lt.${semana}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ saldo: MONEDAS_SEMANA, semana_recarga: semana }) });
    if (n) m = n; else [m] = await sb(`monedas?select=saldo,semana_recarga,ultima_dorada,doradas_extra&usuario_id=eq.${u.id}`);
  }
  const extra = m.doradas_extra || 0; const delDia = m.ultima_dorada !== hoy() ? 1 : 0;
  return { saldo: m.saldo, dorada: delDia + extra > 0, doradas: delDia + extra, extra };
}

// Gasta una moneda. Cambia el saldo solo si nadie lo cambió entre la lectura y la escritura
// (dos aparatos a la vez no pueden gastar la misma moneda).
export async function cobrarMoneda(u) {
  let { saldo } = await leerMonedas(u);
  for (let intento = 0; intento < 4; intento += 1) {
    if (saldo < 1) return { cobrada: false, saldo: 0 };
    const [n] = await sb(`monedas?usuario_id=eq.${u.id}&saldo=eq.${saldo}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ saldo: saldo - 1 }) });
    if (n) return { cobrada: true, saldo: n.saldo };
    ({ saldo } = await leerMonedas(u));
  }
  return { cobrada: false, saldo };
}

// Usa una moneda dorada: primero la del día; si ya la usaste, una extra (premio del 1er lugar semanal).
// Devuelve false si no queda ninguna.
export async function usarDorada(u) {
  const m = await leerMonedas(u);
  const r = await sb(`monedas?usuario_id=eq.${u.id}&or=(ultima_dorada.is.null,ultima_dorada.neq.${hoy()})`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ ultima_dorada: hoy() }) });
  if (r.length) return true;
  if (m.extra < 1) return false;
  const x = await sb(`monedas?usuario_id=eq.${u.id}&doradas_extra=eq.${m.extra}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ doradas_extra: m.extra - 1 }) });
  return x.length > 0;
}

// Suma premios a la cuenta: monedas de esta semana y monedas doradas extra.
export async function sumarMonedas(u, { monedas = 0, doradas = 0 }) {
  if (!monedas && !doradas) return;
  for (let intento = 0; intento < 4; intento += 1) {
    const m = await leerMonedas(u);
    const r = await sb(`monedas?usuario_id=eq.${u.id}&saldo=eq.${m.saldo}&doradas_extra=eq.${m.extra}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ saldo: m.saldo + monedas, doradas_extra: m.extra + doradas }) });
    if (r.length) return;
  }
}

// Gasta varias monedas (por ejemplo, un libro). Igual que cobrarMoneda pero con un precio.
export async function cobrarMonedas(u, n) {
  let { saldo } = await leerMonedas(u);
  for (let intento = 0; intento < 4; intento += 1) {
    if (saldo < n) return { cobrada: false, saldo };
    const [x] = await sb(`monedas?usuario_id=eq.${u.id}&saldo=eq.${saldo}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ saldo: saldo - n }) });
    if (x) return { cobrada: true, saldo: x.saldo };
    ({ saldo } = await leerMonedas(u));
  }
  return { cobrada: false, saldo };
}
