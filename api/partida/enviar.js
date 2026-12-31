import { leerPartida, esSuya } from '../_lib/firma.js';
import { hayBaseDeDatos, sb, sbConVersion, filtroJuego, usuarioDe } from '../_lib/supabase.js';
import { simDe, idActual, semanaDe, cruceDeMes, mesDeMomento } from '../_lib/juegos.js';
import { simular, entradasValidas } from '../../juegos/motor.js';
import { cambiar, SIN_CAMBIO, respuesta, insigniasDeTabla, ahoraMexico } from '../_lib/progreso.js';
import { sumarMonedas } from '../_lib/monedas.js';
import { pagarRuta } from '../_lib/rutaneon.js';
import { armasDe } from '../../comun/armas.js';
import { registrarPartida, otorgar } from '../../comun/progreso.js';
import { anotarSi } from '../_lib/testers.js';

// Progreso de la cuenta con esta partida: XP de la moneda, insignias del juego y de la Gran Tabla.
async function progresoDe(u, t, e, sinMonedas, entradas) {
  try {
    const { hora } = ahoraMexico(); const deTabla = await insigniasDeTabla(u, t.j, e.puntos, t.f);
    const { s, r, xp0 } = await cambiar(u, (x) => {
      // Cada partida cuenta una sola vez aunque el teléfono la envíe de nuevo.
      const usadas = x.cont.semillas || []; if (usadas.includes(t.s)) return SIN_CAMBIO;
      x.cont.semillas = [...usadas.slice(-199), t.s];
      const antes = armasDe(x).map((a) => a.id);
      const g = registrarPartida(x, { juego: t.j, e, modo: t.m === 'libre' ? 'libre' : 'reto', fecha: t.f, hora, sinMonedas, entradas });
      const tabla = otorgar(x, deTabla, t.f);
      g.xp += tabla.xp; g.insignias.push(...tabla.insignias);
      for (const a of armasDe(x)) if (!antes.includes(a.id)) g.detalle.push([`Nueva arma: ${a.nombre}. Está en tu Perfil`, 0]);
      return g;
    });
    if (r === SIN_CAMBIO) return null;
    await anotarSi(u, s, 'partida', t.j);
    if (r.monedas) { try { await sumarMonedas(u, { monedas: r.monedas }); } catch {} } // misiones del pase
    return respuesta(s, r, xp0);
  } catch { return null; }
}

// Cuándo se jugó: ahora, o el último segundo del día en que empezó si terminó después de la medianoche (hora de Ciudad de México).
// Así la semana y el mes de una marca siempre son los del día en que se jugó.
const cuandoSeJugo = (fecha) => new Date(Math.min(Date.now(), Date.parse(`${fecha}T23:59:59-06:00`))).toISOString();

// Una semana que cruza de un mes a otro guarda hasta dos marcas: la mejor de la semana (en su lunes) y la mejor del otro mes
// (en el día 1), para que la de un mes no tape la del otro en la tabla mensual. «antes»: la mejor de la semana hasta ahora.
async function guardarDelOtroMes(u, dia1, antes, nueva) {
  const mes = mesDeMomento(nueva.creado); if (!antes || mesDeMomento(antes.creado) === mes) return;
  let otra = nueva;
  if (nueva.puntos > antes.puntos) { [otra] = await sb(`marcas?select=*&id=eq.${antes.id}`); if (!otra) return; const { id: _id, ...x } = otra; otra = { ...x, juego: nueva.juego }; }
  else {
    const [hay] = await sb(`marcas?select=puntos,creado&usuario_id=eq.${u.id}&${filtroJuego(nueva.juego)}&semana=eq.${dia1}`);
    if (hay && mesDeMomento(hay.creado) === mes && hay.puntos >= nueva.puntos) return;
  }
  await sbConVersion('marcas?on_conflict=usuario_id,juego,semana', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ ...otra, semana: dia1 }) });
}

// Guarda la mejor marca de la semana de una cuenta en una máquina, si la nueva es mayor.
export async function guardarMarca(u, nombre, t, e, entradas) {
  const semana = semanaDe(t.f);
  const [antes] = await sb(`marcas?select=id,puntos,juego,creado&usuario_id=eq.${u.id}&${filtroJuego(t.j)}&semana=eq.${semana}`);
  const nueva = { usuario_id: u.id, nombre_visible: nombre, juego: t.j, version: t.v, semana, semilla: t.s, puntos: e.puntos, pasos: e.paso, entradas, creado: cuandoSeJugo(t.f) };
  const dia1 = cruceDeMes(t.f); if (dia1) { try { await guardarDelOtroMes(u, dia1, antes, nueva); } catch { /* la marca de la semana se guarda igual */ } }
  if (antes && antes.puntos >= e.puntos) return { mejora: false, anterior: antes.puntos };
  if (antes && antes.juego !== t.j) await sb(`marcas?id=eq.${antes.id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
  await sbConVersion('marcas?on_conflict=usuario_id,juego,semana', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(nueva),
  });
  return { mejora: true, anterior: antes ? antes.puntos : null };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' });
  res.setHeader('Cache-Control', 'no-store');
  const { token, entradas, puntos, sinMonedas } = req.body || {};
  const t = leerPartida(token);
  if (t) { t.j = idActual(t.j); t.v = t.v || 1; }
  const sim = t && simDe(t.j, t.v);
  if (!sim) return res.status(400).json({ valido: false, motivo: 'Partida vencida o alterada.' });
  if (!entradasValidas(entradas, sim)) return res.status(400).json({ valido: false, motivo: 'No pudimos registrar esta partida.' });

  // El servidor vuelve a jugar la partida con la misma semilla: el puntaje es el suyo, no el que dice el teléfono.
  const e = simular(sim, t.s, entradas);
  if (!e.fin) return res.status(400).json({ valido: false, motivo: 'La partida no terminó.' });
  const coincide = e.puntos === puntos;
  const base = { valido: coincide, juego: t.j, version: t.v, modo: t.m || 'reto', puntos: e.puntos, pasos: e.paso, guardado: false, motivo: coincide ? null : 'No pudimos registrar esta partida.' };
  if (!coincide || !hayBaseDeDatos()) return res.status(200).json({ ...base, aviso: hayBaseDeDatos() ? null : 'sin_base' });

  // La Gran Tabla es para cuentas.
  const u = await usuarioDe(req);
  if (!u || !esSuya(t, u.id)) return res.status(200).json({ ...base, aviso: 'invitado' }); // cada partida cuenta para la cuenta que la empezó
  // Ruta Neón: el premio del campeonato (neones, caja, misiones y trofeos) va al garaje de la cuenta.
  if (t.j === 'ruta-neon') base.garaje = await pagarRuta(u, t.s, e);
  let nombre = null;
  try { const [p] = await sb(`perfiles?select=nombre_visible&id=eq.${u.id}`); nombre = p ? p.nombre_visible : null; } catch {}

  if (base.modo === 'libre') {
    try { const m = await guardarMarca(u, nombre, t, e, entradas); return res.status(200).json({ ...base, guardado: m.mejora, ...m, progreso: await progresoDe(u, t, e, Boolean(sinMonedas), entradas) }); }
    catch { return res.status(200).json({ ...base, aviso: 'error_guardar' }); }
  }
  // Reto: una moneda dorada por cuenta y día, en la máquina que eligió. También cuenta como marca de la semana.
  try {
    await sbConVersion('retos', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ usuario_id: u.id, nombre_visible: nombre, juego: t.j, version: t.v, fecha: t.f, semilla: t.s, puntos: e.puntos, pasos: e.paso, entradas, valido: true }),
    });
    await sb(`monedas?usuario_id=eq.${u.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ ultima_dorada: t.f }) });
  } catch (err) {
    if (err.estado === 409) return res.status(200).json({ ...base, aviso: 'ya_jugaste' });
    return res.status(200).json({ ...base, aviso: 'error_guardar' });
  }
  let m = {}; try { m = await guardarMarca(u, nombre, t, e, entradas); } catch {}
  return res.status(200).json({ ...base, guardado: true, mejora: Boolean(m.mejora), progreso: await progresoDe(u, t, e, false, entradas) });
}
