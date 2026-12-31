// Progreso de una cuenta en la base de datos: lo lee, lo cambia con las reglas de comun/progreso.js y lo guarda.
import { sb, filtroJuego } from './supabase.js';
import { semanaDe, juegoPorId, inicioDeMes, claveDeMes } from './juegos.js';
import { estadoVacio, nivelDe, otorgar, porId, corregirHistoricas, JUEGOS_ARCADE, premioDeLugar, registrarPremioSemana, registrarPremioMes, SEMANAS_SIN_PREMIO, MESES_CON_PREMIO, semanaConPremio, mesConPremio, sumarMes } from '../../comun/progreso.js';
import { sumarMonedas } from './monedas.js';
import { subirElite } from './permisos.js';
const TOP_HISTORICO = 50; // el top de siempre que se ve en la Gran Tabla (Libre)

export function ahoraMexico() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { fecha: `${p.year}-${p.month}-${p.day}`, hora: Number(p.hour) };
}

// Dos guardados de la misma cuenta pueden llegar a la vez (dos teléfonos, dos pestañas, una venta mientras juegas). Para que
// ninguno borre al otro, cada escritura lleva la marca «actualizado» de lo que leyó y solo entra si nadie escribió después.
// Si alguien se adelantó, se vuelve a leer y el cambio se aplica sobre lo más reciente.
export const SIN_CAMBIO = Symbol('sin cambio'); // lo devuelve un cambio que al final no tiene nada que guardar
const VUELTAS = 12;
const espera = (ms) => new Promise((listo) => { setTimeout(listo, ms); });

// El estado de la cuenta y la marca con la que se leyó (sin marca: la cuenta aún no tiene fila). «falta»: hay algo que guardar desde que se lee.
async function leer(id) {
  const [fila] = await sb(`progreso?select=estado,actualizado&usuario_id=eq.${id}`);
  const s = { ...estadoVacio(), ...(fila ? fila.estado : {}) };
  if (fila) return { s, marca: fila.actualizado || 'null', falta: corregirHistoricas(s) };
  // Cuenta nueva en el progreso: ya tiene cuenta y nombre.
  const { fecha } = ahoraMexico(); otorgar(s, ['cuenta', 'nombre'], fecha);
  s.cont.historicasCorregidas = true;
  return { s, marca: null, falta: true };
}
// Guarda solo si nadie escribió después de leer. Devuelve si se pudo.
async function escribir(id, s, marca) {
  // La marca siempre avanza, aunque dos escrituras caigan en el mismo milisegundo o el reloj de otro servidor vaya adelantado.
  const actualizado = new Date(Math.max(Date.now(), marca ? (Date.parse(marca) || 0) + 1 : 0)).toISOString();
  const fila = { xp: s.xp, nivel: nivelDe(s.xp).nivel, estado: s, actualizado };
  const r = marca
    ? await sb(`progreso?usuario_id=eq.${id}&actualizado=${marca === 'null' ? 'is.null' : `eq.${encodeURIComponent(marca)}`}&select=usuario_id`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(fila) })
    : await sb('progreso?on_conflict=usuario_id&select=usuario_id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify({ usuario_id: id, ...fila }) });
  return r.length > 0;
}

// Cambia el progreso de una cuenta. «cambio(s)» recibe el estado más reciente, lo modifica y devuelve su resultado; puede correr más
// de una vez, así que no debe cobrar, avisar ni escribir en otra tabla: eso va antes o después. Devuelve { s, r, xp0 }.
export async function cambiar(u, cambio) {
  for (let k = 0; k < VUELTAS; k += 1) {
    if (k) await espera(Math.random() * Math.min(200, 15 * 2 ** k));
    const { s, marca } = await leer(u.id); const xp0 = s.xp;
    const r = await cambio(s);
    if (r === SIN_CAMBIO || await escribir(u.id, s, marca)) return { s, r, xp0 };
  }
  throw new Error('El progreso está ocupado.');
}

// Solo para leer: lo que se cambie en este estado no se guarda (para eso, «cambiar»).
export async function cargar(u) {
  const { s, falta } = await leer(u.id);
  return falta ? (await cambiar(u, () => {})).s : s;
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

// Cambia el progreso de cualquier cuenta (por ejemplo, el autor de un libro que alguien compró) y devuelve lo que ganó.
export async function cambiarProgresoDe(usuarioId, cambio) {
  return (await cambiar({ id: usuarioId }, (s) => { const xp0 = s.xp; return cambio(s) || { xp: s.xp - xp0, insignias: [], detalle: [] }; })).r;
}

// Tu lugar en una lista de marcas (de mayor a menor), con un solo puntaje por cuenta. 0: no estás.
function lugarEn(marcas, id) { const vistos = []; for (const f of marcas) if (!vistos.includes(f.usuario_id)) vistos.push(f.usuario_id); return vistos.indexOf(id) + 1; }
const semanaAntes = (semana) => { const d = new Date(`${semana}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 7); return d.toISOString().slice(0, 10); };

// Cierre de semana: tu lugar en el top semanal de cada máquina arcade cuenta para el rol Competitivo, el logro «Del top semanal» y Élite.
// Solo si esa semana tiene premio (semanaConPremio) da además plata, XP y doradas; la última con premio se paga aunque vuelvas después.
// Se revisa una vez por semana, la primera vez que entras en la semana nueva.
// Cada lugar queda en «premios_semana» (uno por semana, máquina y cuenta), así nunca se cuenta ni se paga dos veces.
// Va en dos pasos: «cobrarSemana» aparta los lugares y suma las monedas una sola vez, y «anotarSemana» los pone en el progreso.
export async function cobrarSemana(u, s, fecha) {
  const semana = semanaDe(fecha); const cobro = { semana, lugares: [], detalle: [] };
  const revisada = s.cont.semanaRevisada || ''; if (revisada >= semana) return cobro;
  const pasada = semanaAntes(semana); const ultimaConPremio = semanaAntes(SEMANAS_SIN_PREMIO.desde);
  const pendientes = [...new Set([ultimaConPremio, pasada])].filter((x) => x <= pasada && x >= revisada);
  let monedas = 0; let doradas = 0;
  for (const x of pendientes) {
    const premio = semanaConPremio(x); let enTopSemanal = 0; let enTop10 = 0;
    for (const juego of JUEGOS_ARCADE) {
      try {
        const lugar = lugarEn(await sb(`marcas?select=usuario_id&${filtroJuego(juego)}&semana=eq.${x}&order=puntos.desc,creado.asc&limit=200`), u.id);
        const p = lugar > 0 ? premioDeLugar(lugar) : null;
        if (!p) continue;
        enTopSemanal += 1; if (lugar <= 10) enTop10 += 1;
        if (!await apartar(u, x, juego, lugar, premio ? p.xp : 0)) continue;
        cobro.lugares.push({ juego, lugar, premio }); if (premio) { monedas += p.monedas; doradas += p.doradas; }
      } catch { /* sin tabla de esta máquina */ }
    }
    // Élite C: quedaste en el top semanal de alguna máquina. Élite A: top 10 de todas la misma semana.
    if (enTop10 === JUEGOS_ARCADE.length) await subirElite(u.id, 'A');
    else if (enTopSemanal) await subirElite(u.id, 'C');
  }
  if (monedas || doradas) {
    try { await sumarMonedas(u, { monedas, doradas }); } catch { /* las monedas no se pudieron sumar */ }
    cobro.detalle.push(...detalleDe(monedas, doradas));
  }
  return cobro;
}
// Aparta un premio: true solo la primera vez, aunque lleguen dos aparatos juntos.
const apartar = async (u, clave, juego, lugar, xp) => (await sb('premios_semana?on_conflict=semana,juego,usuario_id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify({ semana: clave, juego, usuario_id: u.id, lugar, xp }) })).length > 0;
const detalleDe = (monedas, doradas) => [monedas && [`+${monedas} de plata de premio`, 0], doradas && [`+${doradas} ${doradas === 1 ? 'moneda dorada extra' : 'monedas doradas extra'}`, 0]].filter(Boolean);
export function anotarSemana(s, cobro, fecha) {
  const r = { xp: 0, insignias: [], detalle: [] };
  if (!s.cont.semanaRevisada || s.cont.semanaRevisada < cobro.semana) s.cont.semanaRevisada = cobro.semana;
  for (const { juego, lugar, premio } of cobro.lugares) { const x = registrarPremioSemana(s, { juego, lugar, fecha, premio }); r.xp += x.xp; r.insignias.push(...x.insignias); r.detalle.push(...x.detalle); }
  r.detalle.push(...cobro.detalle);
  return r;
}

// Las marcas de un mes en una máquina, de mayor a menor (una cuenta puede salir varias veces: una por semana).
export const marcasDelMes = (juego, mes, campos = 'usuario_id', limite = 1000, leer = sb) => leer(`marcas?select=${campos}&${filtroJuego(juego)}&creado=gte.${inicioDeMes(mes)}&creado=lt.${inicioDeMes(sumarMes(mes, 1))}&order=puntos.desc,creado.asc&limit=${limite}`);

// Cierre de mes: el premio de tu lugar en el top del mes de cada máquina arcade. Se paga una vez por mes, la primera vez que entras
// en un mes nuevo; si faltaste más de un mes, se pagan todos los que ganaste. Cada premio queda en «premios_semana» con la clave del mes.
// Si algo falla, el mes no se da por revisado y se intenta en la siguiente entrada: lo ya apartado no se paga de nuevo.
export async function cobrarMes(u, s, fecha) {
  const actual = fecha.slice(0, 7); const cobro = { mes: actual, lugares: [], detalle: [] };
  const revisado = s.cont.premiosMes || '';
  for (let mes = revisado > MESES_CON_PREMIO.desde ? revisado : MESES_CON_PREMIO.desde; mes < actual && mesConPremio(mes); mes = sumarMes(mes, 1)) {
    const nuevos = []; let monedas = 0; let doradas = 0;
    for (const juego of JUEGOS_ARCADE) {
      try {
        const lugar = lugarEn(await marcasDelMes(juego, mes), u.id); const p = lugar > 0 ? premioDeLugar(lugar) : null;
        if (!p || !await apartar(u, claveDeMes(mes), juego, lugar, p.xp)) continue;
        nuevos.push({ juego, lugar, mes }); monedas += p.monedas; doradas += p.doradas;
      } catch { cobro.mes = null; }
    }
    if (!nuevos.length) continue;
    let pagado = true; try { pagado = await sumarMonedas(u, { monedas, doradas }); } catch { /* no se sabe si entraron: no se paga otra vez */ }
    if (!pagado) { // seguro que no entraron: se sueltan los premios para la próxima
      cobro.mes = null;
      try { await sb(`premios_semana?usuario_id=eq.${u.id}&semana=eq.${claveDeMes(mes)}&juego=in.(${nuevos.map((x) => x.juego).join(',')})`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }); } catch { /* quedan apartados */ }
      continue;
    }
    cobro.lugares.push(...nuevos); cobro.detalle.push(...detalleDe(monedas, doradas));
  }
  return cobro;
}
export function anotarMes(s, cobro) {
  const r = { xp: 0, insignias: [], detalle: [] };
  if (cobro.mes && (!s.cont.premiosMes || s.cont.premiosMes < cobro.mes)) s.cont.premiosMes = cobro.mes;
  for (const x of cobro.lugares) { const p = registrarPremioMes(s, x); r.xp += p.xp; r.detalle.push(...p.detalle); }
  r.detalle.push(...cobro.detalle);
  return r;
}
