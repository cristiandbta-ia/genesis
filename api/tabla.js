import { premioDeLugar, premioDeTemporada, semanaConPremio, mesConPremio, sumarMes } from '../comun/progreso.js';
import { hayBaseDeDatos, sb, sbConVersion, filtroJuego, usuarioDe } from './_lib/supabase.js';
import { titulosDe } from './_lib/permisos.js';
import { marcasDelMes } from './_lib/progreso.js';
import { hoy } from './_lib/firma.js';
import { JUEGOS, RANKEABLES, juegoPorId, semanaDe } from './_lib/juegos.js';
import { cifrasDeJuegos } from './_lib/cifras.js';
import { conVistas } from './_lib/vistas.js';
import { videosTV, miniatura } from './_lib/videos.js';

// Gran Tabla. Las marcas y las monedas doradas se guardan para siempre en la base de datos.
//   Un puntaje por cuenta en cada lista: el mejor de cada quien.
//   ?juego=carrera&tipo=competitivo → las 100 mejores partidas con moneda dorada (con repetición)
//   ?juego=carrera&tipo=libre       → las 50 mejores en modo libre (sin repetición)
//   ?juego=carrera&tipo=semana      → las 50 mejores de esta semana (sin repetición)
//   ?juego=carrera&tipo=mes         → las 50 mejores del mes (&cual=pasado, las del mes pasado)
//   «premio» sale hasta el 30, solo si esa semana o ese mes lo dan (comun/progreso.js).
//   En esas, «cambio» dice cuántos lugares subió (+) o bajó (−) cada quien, o «nuevo»; «desde», contra qué se compara.
//   Las partidas con moneda dorada llevan «vistas»: cuántos jugadores vieron su repetición.
//   ?tipo=personal                  → tu mejor puntaje en cada máquina (con repetición; pide sesión)
//   ?juego=carrera&tipo=reto        → moneda dorada de hoy en esa máquina
//   ?tipo=juegos                    → de cada juego, cuántas personas lo jugaron en 12 meses y cuántas le dieron Hype (solo totales)
//   ?tipo=hoy                       → la mejor partida de moneda dorada de hoy en cada máquina
//   ?tipo=tv                        → las mejores partidas arcade de los últimos DIAS_TV días, doradas y libres (con repetición)
//   ?tipo=tv&de=siguiendo           → las de las cuentas que sigues en esos días (pide sesión)
//   ?tipo=videos y ?tipo=miniatura  → los videos de YouTube que eligió el equipo y su imagen (_lib/videos.js)
export const LIMITES = { competitivo: 100, libre: 50, semana: 50, reto: 10, tv: 100 };
export const DIAS_TV = 10; // en pantalla se dice «última semana»
export const DIAS_CAMBIO = 7;
const POR_JUEGO_TV = 20;
const TOPE_FILAS = 1000; // lo más que entrega la base en una consulta
const sinRepeticion = (filas) => filas.map(({ id, ...f }) => f);
// Cuentas cuyo nombre abre su perfil: todas menos las de niño. Si no se puede saber, ninguna.
async function conPerfil(ids) {
  const unicos = [...new Set(ids.filter(Boolean))]; if (!unicos.length) return new Set();
  try { return new Set((await sb(`perfiles?select=id,tipo&id=in.(${unicos.join(',')})`)).filter((p) => p.tipo && p.tipo !== 'nino').map((p) => p.id)); }
  catch { return new Set(); }
}
// Cambia la cuenta de cada fila por su título y su Élite, y deja «u» (su perfil público) si se puede abrir.
async function conTitulos(filas) {
  const ids = filas.map((f) => f._u || f.usuario_id);
  const [t, abre] = await Promise.all([titulosDe(ids), conPerfil(ids)]);
  return filas.map(({ _u, usuario_id: x, ...f }) => ({ ...f, ...(t[_u || x] || {}), ...(abre.has(_u || x) ? { u: _u || x } : {}) }));
}
// Un puntaje por cuenta: el mejor de cada quien (las filas ya vienen de mayor a menor).
export function unaPorCuenta(filas, limite) {
  const vistos = new Set(); const fuera = [];
  for (const { usuario_id: u, ...f } of filas) { if (vistos.has(u)) continue; vistos.add(u); fuera.push({ ...f, _u: u }); if (fuera.length === limite) break; }
  return fuera;
}

// Cuánto subió (+) o bajó (−) cada cuenta frente a la lista de antes; «nuevo» si no estaba. Las dos vienen de mayor a menor.
// Sin lista de antes no se dice nada, y si la consulta llegó cortada, quien falta se queda sin dato.
export function conCambio(filas, antes, leidas = antes) {
  if (!antes || !antes.length) return filas;
  const lugar = new Map(unaPorCuenta(antes, Infinity).map((f, i) => [f._u, i + 1]));
  const falta = leidas.length < TOPE_FILAS ? 'nuevo' : null;
  return filas.map((f, i) => ({ ...f, cambio: lugar.has(f._u) ? lugar.get(f._u) - (i + 1) : falta }));
}
const diasAntes = (fecha, n) => { const d = new Date(`${fecha}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };

const juegoDe = (f) => (juegoPorId(f.juego) || {}).id;
// El lugar de cada cuenta en Competitivo (temporada actual), por máquina: { salto: Map(cuenta → lugar) }.
async function lugaresDe(juegos) {
  let temporadas = []; try { temporadas = await sb('temporadas?select=id,inicio,cerrada&order=id.desc&limit=20'); } catch { /* sin temporadas: cuenta todo */ }
  const temporada = temporadas.find((x) => !x.cerrada) || temporadas[0];
  const rango = temporada ? `&fecha=gte.${temporada.inicio}` : '';
  const listas = await Promise.all(juegos.map((j) => sb(`retos?select=usuario_id&${filtroJuego(j)}&valido=eq.true&usuario_id=not.is.null${rango}&order=puntos.desc,creado.asc&limit=5000`)));
  return Object.fromEntries(juegos.map((j, i) => [j, new Map(unaPorCuenta(listas[i], LIMITES.competitivo).map((f, k) => [f._u, k + 1]))]));
}
// A quién sigues, lo más nuevo primero. Las cuentas de niño no siguen a nadie aquí ni salen entre las de otros.
const TOPE_SIGUIENDO = 150; // para que la consulta quepa en una dirección
async function siguiendoDe(id) {
  const [[yo], sigo] = await Promise.all([
    sb(`perfiles?select=tipo&id=eq.${id}`),
    sb(`seguidores?select=seguido&seguidor=eq.${id}&order=creado.desc&limit=${TOPE_SIGUIENDO}`),
  ]);
  if (!yo || yo.tipo === 'nino') return [];
  const abre = await conPerfil(sigo.map((x) => x.seguido)); return sigo.map((x) => x.seguido).filter((x) => abre.has(x));
}
// Día de la Ciudad de México de una hora de la base.
const diaDe = (hora) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(hora));
const porPuntos = (a, b) => b.puntos - a.puntos || (a.creado < b.creado ? -1 : a.creado > b.creado ? 1 : 0);
// Una partida dorada también se guarda como marca de la semana: aquí sale una sola vez, como dorada.
const sinDobles = (doradas, libres) => {
  const clave = (f) => `${f.usuario_id}|${f.juego}|${f.semilla}`; const ya = new Set(doradas.map(clave));
  return [...doradas, ...libres.filter((f) => !ya.has(clave(f)))];
};
// Los puntos de dos juegos no se comparan: primero la mejor de cada juego, luego la segunda de cada uno, y así.
// Quien ya salió dos veces deja pasar a los demás, salvo que sea la mejor de su juego.
export function repartir(porJuego) {
  const lista = []; const despues = []; const veces = new Map();
  for (let i = 0; porJuego.some((g) => i < g.length); i += 1) for (const g of porJuego) {
    const f = g[i]; if (!f) continue;
    const n = veces.get(f._u) || 0; if (i && n >= 2) { despues.push(f); continue; }
    veces.set(f._u, n + 1); lista.push(i ? f : { ...f, mejor: true });
  }
  return [...lista, ...despues];
}
// Génesis TV. sigues: las cuentas que sigues; sin eso, las mejores de todos.
// Las partidas libres de las cuentas de niño no salen; las doradas salen como en la Gran Tabla, sin enlace.
async function partidasTV(fecha, sigues) {
  if (sigues && !sigues.length) return [];
  const desde = diasAntes(fecha, DIAS_TV - 1); const campos = 'id,juego,puntos,nombre_visible,usuario_id,semilla,creado';
  const doradas = (mas) => sb(`retos?select=${campos},fecha&valido=eq.true&fecha=gte.${desde}${mas}`).then((l) => l.map((f) => ({ ...f, de: 'retos' })));
  const libres = (mas) => sb(`marcas?select=${campos},perfiles!inner(tipo)&perfiles.tipo=neq.nino&semana=gte.${semanaDe(desde)}&creado=gte.${desde}T00:00:00-06:00${mas}`)
    .then((l) => l.map(({ perfiles: _p, ...f }) => ({ ...f, fecha: diaDe(f.creado), de: 'marcas' })));
  const limpia = (l) => l.filter((f) => juegoDe(f)).map((f) => ({ ...f, juego: juegoDe(f) }));
  let filas;
  if (sigues) {
    const quien = `&usuario_id=in.(${sigues.join(',')})&order=creado.desc&limit=300`;
    const [d, l] = await Promise.all([doradas(quien), libres(quien)]);
    filas = sinDobles(limpia(d), limpia(l)).sort((a, b) => (a.creado < b.creado ? 1 : -1)).slice(0, LIMITES.tv);
  } else {
    // Cada juego se consulta aparte: así uno de puntajes altos no deja fuera a los demás.
    const porJuego = await Promise.all(JUEGOS.map(async (j) => {
      const mas = `&${filtroJuego(j.id)}&usuario_id=not.is.null&order=puntos.desc,creado.asc&limit=100`;
      const [d, l] = await Promise.all([j.rankeable ? doradas(mas) : [], libres(mas)]);
      return unaPorCuenta(sinDobles(limpia(d), limpia(l)).sort(porPuntos), POR_JUEGO_TV);
    }));
    filas = repartir(porJuego).slice(0, LIMITES.tv);
  }
  const lugares = await lugaresDe([...new Set(filas.filter((f) => f.de === 'retos').map((f) => f.juego))]);
  return conTitulos(filas.map(({ semilla: _s, creado: _c, ...f }) => ({ ...f, lugar: f.de === 'retos' ? lugares[f.juego].get(f._u || f.usuario_id) || null : null })));
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=20');
  const q = req.query || {};
  const fecha = hoy();
  if (q.tipo === 'miniatura') return miniatura(req, res);
  if (q.tipo === 'videos') {
    try { const v = await videosTV(); res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=600'); return res.status(200).json({ tipo: 'videos', ...v }); }
    catch { return res.status(200).json({ tipo: 'videos', activa: false, oficial: [], creadores: [] }); }
  }
  if (q.tipo === 'juegos') {
    if (!hayBaseDeDatos()) return res.status(200).json({ tipo: 'juegos', activa: false, juegos: {} });
    try { const c = await cifrasDeJuegos(); res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=30'); return res.status(200).json({ tipo: 'juegos', activa: true, ...c }); }
    catch { return res.status(200).json({ tipo: 'juegos', activa: false, juegos: {} }); }
  }
  if (q.tipo === 'hoy') {
    const base = { tipo: 'hoy', fecha };
    if (!hayBaseDeDatos()) return res.status(200).json({ ...base, activa: false, filas: [] });
    try {
      const todas = await sb(`retos?select=id,juego,puntos,nombre_visible&fecha=eq.${fecha}&valido=eq.true&usuario_id=not.is.null&order=puntos.desc,creado.asc&limit=200`);
      const filas = RANKEABLES.map((j) => todas.find((f) => f.juego === j.id || (j.id === 'carrera' && f.juego === 'fichas'))).filter(Boolean);
      return res.status(200).json({ ...base, activa: true, de: 'retos', filas: await conVistas(filas) });
    } catch { return res.status(200).json({ ...base, activa: false, filas: [] }); }
  }
  if (q.tipo === 'tv') {
    const deSiguiendo = q.de === 'siguiendo'; const base = { tipo: 'tv', fecha }; const esDorada = (f) => f.de === 'retos';
    if (deSiguiendo) res.setHeader('Cache-Control', 'no-store');
    if (!hayBaseDeDatos()) return res.status(200).json({ ...base, activa: false, filas: [] });
    try {
      if (!deSiguiendo) return res.status(200).json({ ...base, activa: true, filas: await conVistas(await partidasTV(fecha), esDorada) });
      const u = await usuarioDe(req);
      if (!u) return res.status(200).json({ ...base, activa: true, sinCuenta: true, filas: [] });
      const sigues = await siguiendoDe(u.id);
      return res.status(200).json({ ...base, activa: true, siguiendo: sigues.length, filas: await conVistas(await partidasTV(fecha, sigues), esDorada) });
    } catch { return res.status(200).json({ ...base, activa: false, filas: [] }); }
  }
  if (q.tipo === 'personal') {
    res.setHeader('Cache-Control', 'no-store');
    const base = { tipo: 'personal' };
    if (!hayBaseDeDatos()) return res.status(200).json({ ...base, activa: false, filas: [] });
    const u = await usuarioDe(req);
    if (!u) return res.status(200).json({ ...base, activa: true, sinCuenta: true, filas: [] });
    try {
      const [m, r] = await Promise.all([
        sbConVersion(`marcas?select=id,juego,puntos,version,creado&usuario_id=eq.${u.id}&order=puntos.desc&limit=500`),
        sbConVersion(`retos?select=id,juego,puntos,version,creado&usuario_id=eq.${u.id}&valido=eq.true&order=puntos.desc&limit=500`),
      ]);
      const todas = [...m.map((f) => ({ ...f, de: 'marcas' })), ...r.map((f) => ({ ...f, de: 'retos' }))];
      const filas = RANKEABLES.map((j) => todas.filter((f) => f.juego === j.id || (j.id === 'carrera' && f.juego === 'fichas'))
        .sort((a, b) => b.puntos - a.puntos)[0]).filter(Boolean).map((f) => ({ ...f, juego: juegoPorId(f.juego).id }));
      return res.status(200).json({ ...base, activa: true, filas: await conVistas(filas, (f) => f.de === 'retos') });
    } catch { return res.status(200).json({ ...base, activa: false, filas: [] }); }
  }
  const j = juegoPorId(q.juego || '');
  const juego = j && j.rankeable ? j.id : RANKEABLES[0].id;
  const tipo = ['competitivo', 'libre', 'mes', 'reto'].includes(q.tipo) ? q.tipo : 'semana';
  const semanaPedida = q.cual === 'pasada' ? diasAntes(semanaDe(fecha), 7) : semanaDe(fecha);
  const mesPedido = sumarMes(fecha.slice(0, 7), q.cual === 'pasado' ? -1 : 0);
  const base = tipo === 'mes' ? { tipo, juego, mes: mesPedido, cual: q.cual === 'pasado' ? 'pasado' : 'actual', premios: mesConPremio(mesPedido) } : tipo === 'semana' ? { tipo, juego, semana: semanaPedida, cual: q.cual === 'pasada' ? 'pasada' : 'actual', premios: semanaConPremio(semanaPedida) } : tipo === 'reto' ? { tipo, juego, fecha } : { tipo, juego };
  if (!hayBaseDeDatos()) return res.status(200).json({ ...base, activa: false, filas: [] });
  const campos = 'id,puntos,nombre_visible,version,creado';
  try {
    let filas; let desde = null;
    let temporadas = null; let temporada = null;
    if (tipo === 'competitivo') {
      // Competitivo: el top 100 de la temporada (la actual o una pasada), todas con repetición.
      try { temporadas = await sb('temporadas?select=id,nombre,inicio,fin,cerrada,cierre_corte,cierre_oficial&order=id.desc&limit=20'); }
      catch { try { temporadas = await sb('temporadas?select=id,nombre,inicio,fin,cerrada&order=id.desc&limit=20'); } catch { temporadas = []; } }
      temporada = temporadas.find((x) => String(x.id) === String(q.temporada)) || temporadas.find((x) => !x.cerrada) || temporadas[0] || null;
      // Con el cierre programado, la tabla cuenta hasta el día del corte (lo que se juega después va a la siguiente).
      const hasta = temporada && (temporada.fin || temporada.cierre_corte);
      const rango = temporada ? `&fecha=gte.${temporada.inicio}${hasta ? `&fecha=lte.${hasta}` : ''}` : '';
      const todas = await sbConVersion(`retos?select=${campos},fecha,usuario_id&${filtroJuego(juego)}&valido=eq.true&usuario_id=not.is.null${rango}&order=puntos.desc,creado.asc&limit=5000`);
      filas = unaPorCuenta(todas, LIMITES.competitivo);
      // Una temporada cerrada ya no se mueve.
      if (!temporada || !temporada.cerrada) { const corte = diasAntes(fecha, DIAS_CAMBIO); filas = conCambio(filas, todas.filter((f) => f.fecha <= corte), todas); desde = 'dias'; }
      filas = filas.map(({ fecha: _f, ...f }) => f).map((f, i) => ({ ...f, premio: premioDeTemporada(i + 1) }));
    }
    else if (tipo === 'reto') filas = await sbConVersion(`retos?select=${campos},usuario_id&${filtroJuego(juego)}&fecha=eq.${fecha}&valido=eq.true&usuario_id=not.is.null&order=puntos.desc,creado.asc&limit=${LIMITES.reto}`);
    else if (tipo === 'libre') {
      // Cada cuenta guarda una marca por semana: sin las de esta semana queda la tabla como estaba el lunes.
      const todas = await sbConVersion(`marcas?select=${campos},semana,usuario_id&${filtroJuego(juego)}&order=puntos.desc,creado.asc&limit=2000`);
      const lunes = semanaDe(fecha);
      filas = sinRepeticion(conCambio(unaPorCuenta(todas, LIMITES.libre), todas.filter((f) => f.semana < lunes), todas)).map(({ semana: _s, ...f }) => f); desde = 'lunes';
    }
    else if (tipo === 'mes') {
      // Las marcas hechas en el mes. El actual se compara contra el lunes; el pasado ya no se mueve.
      const todas = await marcasDelMes(juego, base.mes, `${campos},semana,usuario_id`, TOPE_FILAS, sbConVersion);
      filas = unaPorCuenta(todas, LIMITES.semana);
      if (base.cual === 'actual') { const lunes = semanaDe(fecha); filas = conCambio(filas, todas.filter((f) => f.semana < lunes), todas); desde = 'lunes'; }
      filas = sinRepeticion(filas).map(({ semana: _s, ...f }) => f);
    }
    else {
      const [estas, antes] = await Promise.all([
        sbConVersion(`marcas?select=${campos},usuario_id&${filtroJuego(juego)}&semana=eq.${base.semana}&order=puntos.desc,creado.asc&limit=${TOPE_FILAS}`),
        sb(`marcas?select=usuario_id&${filtroJuego(juego)}&semana=eq.${diasAntes(base.semana, 7)}&order=puntos.desc,creado.asc&limit=${TOPE_FILAS}`).catch(() => null),
      ]);
      filas = sinRepeticion(conCambio(unaPorCuenta(estas, LIMITES.semana), antes)); desde = 'semana';
    }
    if (base.premios) filas = filas.map((f, i) => ({ ...f, premio: premioDeLugar(i + 1) }));
    filas = await conTitulos(filas);
    const conRepeticion = tipo === 'competitivo' || tipo === 'reto';
    if (conRepeticion) filas = await conVistas(filas);
    return res.status(200).json({ ...base, activa: true, repeticion: conRepeticion, de: conRepeticion ? 'retos' : null, ...(desde ? { desde } : {}), filas, ...(temporadas ? { temporadas, temporada } : {}) });
  } catch {
    return res.status(200).json({ ...base, activa: false, filas: [] });
  }
}
