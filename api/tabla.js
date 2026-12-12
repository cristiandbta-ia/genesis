import { hayBaseDeDatos, sb, sbConVersion, filtroJuego } from './_lib/supabase.js';
import { hoy } from './_lib/firma.js';
import { RANKEABLES, juegoPorId, semanaDe } from './_lib/juegos.js';

// Gran Tabla de una máquina rankeable.
//   ?juego=carrera&tipo=reto   → moneda dorada de hoy en esa máquina
//   ?juego=carrera&tipo=semana → marcas de la semana en esa máquina
//   ?tipo=hoy                  → la mejor partida de moneda dorada de hoy en cada máquina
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
  const j = juegoPorId(q.juego || '');
  const juego = j && j.rankeable ? j.id : RANKEABLES[0].id;
  const tipo = q.tipo === 'reto' ? 'reto' : 'semana';
  const base = tipo === 'semana' ? { tipo, juego, semana: semanaDe(fecha) } : { tipo, juego, fecha };
  if (!hayBaseDeDatos()) return res.status(200).json({ ...base, activa: false, filas: [] });
  try {
    const filas = tipo === 'semana'
      ? await sbConVersion(`marcas?select=id,puntos,nombre_visible,version&${filtroJuego(juego)}&semana=eq.${base.semana}&order=puntos.desc,creado.asc&limit=10`)
      : await sbConVersion(`retos?select=id,puntos,nombre_visible,version&${filtroJuego(juego)}&fecha=eq.${fecha}&valido=eq.true&usuario_id=not.is.null&order=puntos.desc,creado.asc&limit=10`);
    return res.status(200).json({ ...base, activa: true, de: tipo === 'semana' ? 'marcas' : 'retos', filas });
  } catch {
    return res.status(200).json({ ...base, activa: false, filas: [] });
  }
}
