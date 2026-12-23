// Progreso de una cuenta en la base de datos: lo lee, lo cambia con las reglas de comun/progreso.js y lo guarda.
import { sb, filtroJuego } from './supabase.js';
import { semanaDe, juegoPorId } from './juegos.js';
import { estadoVacio, nivelDe, otorgar, porId, corregirHistoricas, JUEGOS_ARCADE, premioDeLugar, registrarPremioSemana } from '../../comun/progreso.js';
import { sumarMonedas } from './monedas.js';
import { subirElite } from './permisos.js';
const TOP_HISTORICO = 50; // el top de siempre que se ve en la Gran Tabla (Libre)

export function ahoraMexico() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { fecha: `${p.year}-${p.month}-${p.day}`, hora: Number(p.hour) };
}

export async function cargar(u) {
  const [fila] = await sb(`progreso?select=estado&usuario_id=eq.${u.id}`);
  const s = { ...estadoVacio(), ...(fila ? fila.estado : {}) };
  if (!fila) {
    // Cuenta nueva en el progreso: ya tiene cuenta y nombre.
    const { fecha } = ahoraMexico(); otorgar(s, ['cuenta', 'nombre'], fecha);
    s.cont.historicasCorregidas = true;
  } else if (corregirHistoricas(s)) await guardar(u, s);
  return s;
}

export async function guardar(u, s) {
  await sb('progreso?on_conflict=usuario_id', {
    method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ usuario_id: u.id, xp: s.xp, nivel: nivelDe(s.xp).nivel, estado: s, actualizado: new Date().toISOString() }),
  });
}

// Lo que el teléfono necesita para mostrar el premio de una acción.
export function respuesta(s, r, xpAntes) {
  return {
    xp: r.xp, detalle: r.detalle, insignias: r.insignias.map(({ id, nombre, como, grupo, dificultad, xp }) => ({ id, nombre, como, grupo, dificultad, xp })),
    antes: nivelDe(xpAntes), ahora: nivelDe(s.xp), total: s.xp,
  };
}

// Insignias de la Gran Tabla al guardar una partida: podio semanal y récord de la semana pasada.
// (Las del top histórico se dan al cerrar el mes; ver insigniasDeCierreDeMes.)
export async function insigniasDeTabla(u, juego, puntos, fecha) {
  if (!(juegoPorId(juego) || {}).rankeable) return []; // un juego sin tabla (Ruta Neón, con autos comprados) no da podios
  const ids = [];
  const semana = semanaDe(fecha);
  try {
    const top = await sb(`marcas?select=usuario_id,puntos&${filtroJuego(juego)}&semana=eq.${semana}&order=puntos.desc,creado.asc&limit=3`);
    if (top.some((f) => f.usuario_id === u.id)) ids.push('podio');
    const d = new Date(`${semana}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 7);
    const [pasada] = await sb(`marcas?select=puntos&${filtroJuego(juego)}&semana=eq.${d.toISOString().slice(0, 10)}&order=puntos.desc&limit=1`);
    if (pasada && puntos > pasada.puntos) ids.push('record-semana');
  } catch { /* sin tabla, sin insignias de tabla */ }
  return ids.filter((id) => porId[id]);
}

// Cierre de mes: tu lugar en el top de siempre (modo Libre) de cada máquina con las partidas hechas hasta el último día
// del mes pasado (hora de Ciudad de México). Se revisa una vez por mes, la primera vez que entras en el mes nuevo.
export async function insigniasDeCierreDeMes(u, s, fecha) {
  const mes = fecha.slice(0, 7);
  if (!s.cont.mesRevisado) { s.cont.mesRevisado = mes; return []; } // el primer mes de la cuenta no tiene cierre anterior
  if (s.cont.mesRevisado >= mes) return [];
  s.cont.mesRevisado = mes;
  const corte = `${mes}-01T06:00:00Z`; // 00:00 del día 1 en Ciudad de México
  const ids = []; let enTop = false;
  try {
    for (const juego of JUEGOS_ARCADE) {
      const todas = await sb(`marcas?select=usuario_id&${filtroJuego(juego)}&creado=lt.${corte}&order=puntos.desc,creado.asc&limit=2000`);
      const vistos = []; for (const f of todas) if (!vistos.includes(f.usuario_id)) vistos.push(f.usuario_id);
      const lugar = vistos.indexOf(u.id) + 1;
      if (lugar > 0) for (const n of [10, 5, 3, 1]) if (lugar <= n) ids.push(`historico-${n}`);
      if (lugar > 0 && lugar <= TOP_HISTORICO) enTop = true;
    }
  } catch { /* sin tabla */ }
  if (enTop) await subirElite(u.id, 'B');
  return [...new Set(ids)].filter((id) => porId[id]);
}

// Cambia el progreso de otra cuenta (por ejemplo, el autor de un libro que alguien compró).
export async function cambiarProgresoDe(usuarioId, cambiar) {
  const u = { id: usuarioId }; const s = await cargar(u); const xp0 = s.xp;
  const r = cambiar(s) || { xp: s.xp - xp0, insignias: [], detalle: [] };
  await guardar(u, s); return r;
}

// Cierre de semana: tu lugar en el top semanal de cada máquina arcade de la semana pasada da monedas, XP y,
// al 1er lugar, una moneda dorada extra. Se revisa una vez por semana, la primera vez que entras en la semana nueva.
// Cada premio queda en «premios_semana» (uno por semana, máquina y cuenta), así nunca se paga dos veces.
export async function premiosDeSemana(u, s, fecha) {
  const semana = semanaDe(fecha);
  const r = { xp: 0, insignias: [], detalle: [] };
  if (!s.cont.semanaRevisada) { s.cont.semanaRevisada = semana; return r; } // empieza a contar desde la semana en que llegaste
  if (s.cont.semanaRevisada >= semana) return r;
  s.cont.semanaRevisada = semana;
  const d = new Date(`${semana}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 7); const pasada = d.toISOString().slice(0, 10);
  let monedas = 0; let doradas = 0; let enTopSemanal = 0; let enTop10 = 0;
  for (const juego of JUEGOS_ARCADE) {
    try {
      const top = await sb(`marcas?select=usuario_id&${filtroJuego(juego)}&semana=eq.${pasada}&order=puntos.desc,creado.asc&limit=200`);
      const vistos = []; for (const f of top) if (!vistos.includes(f.usuario_id)) vistos.push(f.usuario_id);
      const lugar = vistos.indexOf(u.id) + 1; const p = lugar > 0 ? premioDeLugar(lugar) : null;
      if (!p) continue;
      enTopSemanal += 1; if (lugar <= 10) enTop10 += 1;
      const nuevo = await sb('premios_semana?on_conflict=semana,juego,usuario_id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify({ semana: pasada, juego, usuario_id: u.id, lugar, xp: p.xp }) });
      if (!nuevo.length) continue;
      const x = registrarPremioSemana(s, { juego, lugar, fecha });
      r.xp += x.xp; r.insignias.push(...x.insignias); r.detalle.push(...x.detalle);
      monedas += p.monedas; doradas += p.doradas;
    } catch { /* sin tabla de esta máquina */ }
  }
  // Élite C: quedaste en el top semanal de alguna máquina. Élite A: top 10 de todas la misma semana.
  if (enTop10 === JUEGOS_ARCADE.length) await subirElite(u.id, 'A');
  else if (enTopSemanal) await subirElite(u.id, 'C');
  if (monedas || doradas) {
    try { await sumarMonedas(u, { monedas, doradas }); } catch { /* las monedas no se pudieron sumar */ }
    if (monedas) r.detalle.push([`+${monedas} de plata de premio`, 0]);
    if (doradas) r.detalle.push([`+${doradas} moneda dorada extra`, 0]);
  }
  return r;
}
