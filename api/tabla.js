import { premioDeLugar, premioDeTemporada } from '../comun/progreso.js';
import { hayBaseDeDatos, sb, sbConVersion, filtroJuego, usuarioDe } from './_lib/supabase.js';
import { titulosDe } from './_lib/permisos.js';
import { hoy } from './_lib/firma.js';
import { RANKEABLES, juegoPorId, semanaDe } from './_lib/juegos.js';

// Gran Tabla. Las marcas y las monedas doradas se guardan para siempre en la base de datos.
//   Un puntaje por cuenta en cada lista: el mejor de cada quien.
//   ?juego=carrera&tipo=competitivo → las 40 mejores partidas con moneda dorada (con repetición)
//   ?juego=carrera&tipo=libre       → las 50 mejores en modo libre (sin repetición)
//   ?juego=carrera&tipo=semana      → las 30 mejores de esta semana (sin repetición)
//   ?tipo=personal                  → tu mejor puntaje en cada máquina (con repetición; pide sesión)
//   ?juego=carrera&tipo=reto        → moneda dorada de hoy en esa máquina
//   ?tipo=hoy                       → la mejor partida de moneda dorada de hoy en cada máquina
export const LIMITES = { competitivo: 100, libre: 50, semana: 30, reto: 10 };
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

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=20');
  const q = req.query || {};
  const fecha = hoy();
  if (q.tipo === 'hoy') {
    const base = { tipo: 'hoy', fecha };
    if (!hayBaseDeDatos()) return res.status(200).json({ ...base, activa: false, filas: [] });
    try {
      const todas = await sb(`retos?select=id,juego,puntos,nombre_visible&fecha=eq.${fecha}&valido=eq.true&usuario_id=not.is.null&order=puntos.desc,creado.asc&limit=200`);
      const filas = RANKEABLES.map((j) => todas.find((f) => f.juego === j.id || (j.id === 'carrera' && f.juego === 'fichas'))).filter(Boolean);
      return res.status(200).json({ ...base, activa: true, de: 'retos', filas });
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
      return res.status(200).json({ ...base, activa: true, filas });
    } catch { return res.status(200).json({ ...base, activa: false, filas: [] }); }
  }
  const j = juegoPorId(q.juego || '');
  const juego = j && j.rankeable ? j.id : RANKEABLES[0].id;
  const tipo = ['competitivo', 'libre', 'reto'].includes(q.tipo) ? q.tipo : 'semana';
  const semanaPedida = (() => { const sm = semanaDe(fecha); if (q.cual !== 'pasada') return sm; const d = new Date(`${sm}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 7); return d.toISOString().slice(0, 10); })();
  const base = tipo === 'semana' ? { tipo, juego, semana: semanaPedida, cual: q.cual === 'pasada' ? 'pasada' : 'actual' } : tipo === 'reto' ? { tipo, juego, fecha } : { tipo, juego };
  if (!hayBaseDeDatos()) return res.status(200).json({ ...base, activa: false, filas: [] });
  const campos = 'id,puntos,nombre_visible,version,creado';
  try {
    let filas;
    let temporadas = null; let temporada = null;
    if (tipo === 'competitivo') {
      // Competitivo: el top 100 de la temporada (la actual o una pasada), todas con repetición.
      try { temporadas = await sb('temporadas?select=id,nombre,inicio,fin,cerrada,cierre_corte,cierre_oficial&order=id.desc&limit=20'); }
      catch { try { temporadas = await sb('temporadas?select=id,nombre,inicio,fin,cerrada&order=id.desc&limit=20'); } catch { temporadas = []; } }
      temporada = temporadas.find((x) => String(x.id) === String(q.temporada)) || temporadas.find((x) => !x.cerrada) || temporadas[0] || null;
      // Con el cierre programado, la tabla cuenta hasta el día del corte (lo que se juega después va a la siguiente).
      const hasta = temporada && (temporada.fin || temporada.cierre_corte);
      const rango = temporada ? `&fecha=gte.${temporada.inicio}${hasta ? `&fecha=lte.${hasta}` : ''}` : '';
      filas = unaPorCuenta(await sbConVersion(`retos?select=${campos},usuario_id&${filtroJuego(juego)}&valido=eq.true&usuario_id=not.is.null${rango}&order=puntos.desc,creado.asc&limit=5000`), LIMITES.competitivo)
        .map((f, i) => ({ ...f, premio: premioDeTemporada(i + 1) }));
    }
    else if (tipo === 'reto') filas = await sbConVersion(`retos?select=${campos},usuario_id&${filtroJuego(juego)}&fecha=eq.${fecha}&valido=eq.true&usuario_id=not.is.null&order=puntos.desc,creado.asc&limit=${LIMITES.reto}`);
    else if (tipo === 'libre') filas = sinRepeticion(unaPorCuenta(await sbConVersion(`marcas?select=${campos},usuario_id&${filtroJuego(juego)}&order=puntos.desc,creado.asc&limit=2000`), LIMITES.libre));
    else filas = sinRepeticion(await sbConVersion(`marcas?select=${campos},usuario_id&${filtroJuego(juego)}&semana=eq.${base.semana}&order=puntos.desc,creado.asc&limit=${LIMITES.semana}`));
    if (tipo === 'semana') filas = filas.map((f, i) => ({ ...f, premio: premioDeLugar(i + 1) }));
    filas = await conTitulos(filas);
    const conRepeticion = tipo === 'competitivo' || tipo === 'reto';
    return res.status(200).json({ ...base, activa: true, repeticion: conRepeticion, de: conRepeticion ? 'retos' : null, filas, ...(temporadas ? { temporadas, temporada } : {}) });
  } catch {
    return res.status(200).json({ ...base, activa: false, filas: [] });
  }
}
