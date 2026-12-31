// Servidor sin base de datos: semillas firmadas, validación repitiendo la partida, reto del día y trampas.
process.env.RETO_SECRETO = 'x'.repeat(40);
const { default: iniciar } = await import('../api/partida/iniciar.js');
const { default: enviar } = await import('../api/partida/enviar.js');
const { default: tabla } = await import('../api/tabla.js');
const { default: repeticion } = await import('../api/repeticion.js');
const { JUEGOS } = await import('../juegos/catalogo.js');
const { hoy } = await import('../api/_lib/firma.js');
const { simular } = await import('../juegos/motor.js');
const res = () => { const r = { code: 0, body: null, headers: {} }; r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.setHeader = (k, v) => { r.headers[k] = v; }; return r; };
const llamar = async (fn, req) => { const r = res(); await fn({ headers: {}, query: {}, ...req }, r); return r; };

for (const j of JUEGOS) {
  const sim = await import(`../juegos/${j.id}/sim.js`);
  const a = await llamar(iniciar, { method: 'POST', body: { juego: j.id, modo: 'libre', version: j.version || 1 } });
  if (a.code !== 200 || a.body.juego !== j.id || a.body.version !== (j.version || 1)) throw new Error(`${j.id} iniciar ${a.code}`);
  const entradas = [[30, sim.ACCIONES[0]], [70, sim.ACCIONES.at(-1)], [120, sim.ACCIONES[0]], [200, sim.ACCIONES.at(-1)]];
  const puntos = simular(sim, a.body.semilla, entradas).puntos;
  const b = await llamar(enviar, { method: 'POST', body: { token: a.body.token, entradas, puntos } });
  if (!b.body.valido || b.body.juego !== j.id || b.body.version !== (j.version || 1) || b.body.aviso !== 'sin_base') throw new Error(`${j.id} debió validar ` + JSON.stringify(b.body));
  const c = await llamar(enviar, { method: 'POST', body: { token: a.body.token, entradas, puntos: puntos + 50 } });
  if (c.body.valido) throw new Error(`${j.id} aceptó puntaje inflado`);
  const d = await llamar(enviar, { method: 'POST', body: { token: a.body.token.slice(0, -2) + 'xx', entradas, puntos } });
  if (d.code !== 400) throw new Error(`${j.id} aceptó token alterado`);
  const f = await llamar(enviar, { method: 'POST', body: { token: a.body.token, entradas: [[10, 99]], puntos: 0 } });
  if (f.code !== 400) throw new Error(`${j.id} aceptó acción inventada`);
}
// La moneda dorada se usa en la máquina que elija el jugador (cualquiera rankeable).
for (const j of JUEGOS.filter((x) => x.rankeable)) {
  const r = await llamar(iniciar, { method: 'POST', body: { juego: j.id, modo: 'reto' } });
  if (r.code !== 200 || r.body.juego !== j.id || r.body.modo !== 'reto') throw new Error(`moneda dorada no se pudo usar en ${j.id}`);
}
// Con qué reglas se valida: en la Gran Tabla, siempre las actuales; sin tabla, las que el teléfono ya tenía cargadas (sin decirlo, las primeras).
{
  const version = async (juego, v, modo = 'libre') => (await llamar(iniciar, { method: 'POST', body: { juego, modo, ...(v === undefined ? {} : { version: v }) } })).body.version;
  const carrera = JUEGOS.find((x) => x.id === 'carrera').version, ruta = JUEGOS.find((x) => x.id === 'ruta-neon').version;
  for (const [juego, v, espera] of [['carrera', 1, carrera], ['carrera', undefined, carrera], ['ruta-neon', ruta, ruta], ['ruta-neon', 1, 1], ['ruta-neon', undefined, 1], ['ruta-neon', 99, ruta], ['ruta-neon', 'x', 1]]) {
    const da = await version(juego, v); if (da !== espera) throw new Error(`${juego} con versión ${v}: dio ${da} y debía dar ${espera}`);
  }
}
// Fichas ahora es Carrera: el nombre viejo sigue sirviendo.
const viejo = await llamar(iniciar, { method: 'POST', body: { juego: 'fichas', modo: 'reto' } });
if (viejo.body.juego !== 'carrera') throw new Error('fichas no lleva a carrera');
// Una partida de la versión vieja (token sin versión) se valida con las reglas viejas.
{
  const { createHmac } = await import('node:crypto');
  const v1 = await import('../juegos/carrera/v1/sim.js');
  const cuerpo = Buffer.from(JSON.stringify({ j: 'fichas', m: 'libre', s: 4242, f: hoy(), exp: Date.now() + 60000 })).toString('base64url');
  const token = `${cuerpo}.${createHmac('sha256', process.env.RETO_SECRETO).update(cuerpo).digest('base64url')}`;
  const ent = [[30, -1], [90, 1]];
  const pts = simular(v1, 4242, ent).puntos;
  const r = await llamar(enviar, { method: 'POST', body: { token, entradas: ent, puntos: pts } });
  if (!r.body.valido || r.body.juego !== 'carrera' || r.body.version !== 1) throw new Error('partida vieja no validó con sus reglas ' + JSON.stringify(r.body));
}
const raro = await llamar(iniciar, { method: 'POST', body: { juego: 'nada', modo: 'libre' } });
if (raro.code !== 400) throw new Error('aceptó máquina desconocida');
// Sin base: la tabla responde apagada y la repetición pide la base.
const t = await llamar(tabla, { method: 'GET', query: { juego: 'salto' } });
if (t.body.activa !== false || t.body.juego !== 'salto' || t.body.tipo !== 'semana') throw new Error('tabla semana ' + JSON.stringify(t.body));
const t2 = await llamar(tabla, { method: 'GET', query: { juego: 'ritmo', tipo: 'reto' } });
if (t2.body.juego !== 'ritmo' || t2.body.tipo !== 'reto') throw new Error('tabla reto');
for (const tipo of ['competitivo', 'libre', 'semana', 'mes']) {
  const x = await llamar(tabla, { method: 'GET', query: { juego: 'meteoros', tipo } });
  if (x.body.tipo !== tipo || x.body.juego !== 'meteoros' || x.body.activa !== false) throw new Error('tabla ' + tipo);
}
const t5 = await llamar(tabla, { method: 'GET', query: { tipo: 'personal' } });
if (t5.body.tipo !== 'personal' || t5.body.activa !== false) throw new Error('tabla personal');
const { LIMITES, unaPorCuenta } = await import('../api/tabla.js');
if (unaPorCuenta([{ usuario_id: 'a', puntos: 9 }, { usuario_id: 'a', puntos: 8 }, { usuario_id: 'b', puntos: 7 }], 40).map((f) => f.puntos).join() !== '9,7') throw new Error('un puntaje por cuenta');
if (LIMITES.competitivo !== 100 || LIMITES.libre !== 50 || LIMITES.semana !== 50) throw new Error('límites de la Gran Tabla');
const t3 = await llamar(tabla, { method: 'GET', query: { tipo: 'hoy' } });
if (t3.body.tipo !== 'hoy' || t3.body.activa !== false) throw new Error('tabla de hoy');
const rp = await llamar(repeticion, { method: 'GET', query: { de: 'retos', id: '1 or 1=1' } });
if (rp.code !== 400) throw new Error('repetición aceptó id raro');
console.log('api ok · moneda dorada en cualquier máquina, versiones y tablas');
