// Monedas de la semana de una cuenta: 70 cada lunes (hora de Ciudad de México), una por partida libre.
// Viven en la tabla «monedas» y solo el servidor las cambia, así son las mismas en el teléfono y en la PC.
import { sb } from './supabase.js';
import { semanaDe } from './juegos.js';
import { hoy } from './firma.js';

export const MONEDAS_SEMANA = 70;

// Lee el saldo (y lo recarga si empezó otra semana). Crea la fila si la cuenta no tiene.
export async function leerMonedas(u) {
  const semana = semanaDe(hoy());
  let [m] = await sb(`monedas?select=saldo,semana_recarga,ultima_dorada&usuario_id=eq.${u.id}`);
  if (!m) {
    [m] = await sb('monedas?on_conflict=usuario_id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify({ usuario_id: u.id, saldo: MONEDAS_SEMANA, semana_recarga: semana }) });
    if (!m) [m] = await sb(`monedas?select=saldo,semana_recarga,ultima_dorada&usuario_id=eq.${u.id}`);
  } else if (m.semana_recarga < semana) {
    const [n] = await sb(`monedas?usuario_id=eq.${u.id}&semana_recarga=lt.${semana}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ saldo: MONEDAS_SEMANA, semana_recarga: semana }) });
    if (n) m = n; else [m] = await sb(`monedas?select=saldo,semana_recarga,ultima_dorada&usuario_id=eq.${u.id}`);
  }
  return { saldo: m.saldo, dorada: m.ultima_dorada !== hoy() };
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

// Marca la moneda dorada de hoy como usada. Devuelve false si ya estaba usada.
export async function usarDorada(u) {
  await leerMonedas(u);
  const r = await sb(`monedas?usuario_id=eq.${u.id}&or=(ultima_dorada.is.null,ultima_dorada.neq.${hoy()})`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ ultima_dorada: hoy() }) });
  return r.length > 0;
}
