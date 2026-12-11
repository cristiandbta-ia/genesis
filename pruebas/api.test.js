// Servidor sin base de datos: semillas firmadas, validación repitiendo la partida, reto del día y trampas.
process.env.RETO_SECRETO = 'x'.repeat(40);
const { default: iniciar } = await import('../api/partida/iniciar.js');
const { default: enviar } = await import('../api/partida/enviar.js');
const { default: tabla } = await import('../api/tabla.js');
const { default: repeticion } = await import('../api/repeticion.js');
const { JUEGOS, juegoDelDia } = await import('../juegos/catalogo.js');
const { hoy } = await import('../api/_lib/firma.js');
const { simular } = await import('../juegos/motor.js');
const res = () => { const r = { code: 0, body: null, headers: {} }; r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.setHeader = (k, v) => { r.headers[k] = v; }; return r; };
const llamar = async (fn, req) => { const r = res(); await fn({ headers: {}, query: {}, ...req }, r); return r; };

for (const j of JUEGOS) {
  const sim = await import(`../juegos/${j.id}/sim.js`);
  const a = await llamar(iniciar, { method: 'POST', body: { juego: j.id, modo: 'libre' } });
  if (a.code !== 200 || a.body.juego !== j.id) throw new Error(`${j.id} iniciar ${a.code}`);
  const entradas = [[30, sim.ACCIONES[0]], [70, sim.ACCIONES.at(-1)], [120, sim.ACCIONES[0]], [200, sim.ACCIONES.at(-1)]];
  const puntos = simular(sim, a.body.semilla, entradas).puntos;
  const b = await llamar(enviar, { method: 'POST', body: { token: a.body.token, entradas, puntos } });
  if (!b.body.valido || b.body.juego !== j.id || b.body.aviso !== 'sin_base') throw new Error(`${j.id} debió validar ` + JSON.stringify(b.body));
  const c = await llamar(enviar, { method: 'POST', body: { token: a.body.token, entradas, puntos: puntos + 50 } });
  if (c.body.valido) throw new Error(`${j.id} aceptó puntaje inflado`);
  const d = await llamar(enviar, { method: 'POST', body: { token: a.body.token.slice(0, -2) + 'xx', entradas, puntos } });
  if (d.code !== 400) throw new Error(`${j.id} aceptó token alterado`);
  const f = await llamar(enviar, { method: 'POST', body: { token: a.body.token, entradas: [[10, 9]], puntos: 0 } });
  if (f.code !== 400) throw new Error(`${j.id} aceptó acción inventada`);
}
// El reto siempre es la máquina del día, pida lo que pida el teléfono.
const delDia = juegoDelDia(hoy());
const r1 = await llamar(iniciar, { method: 'POST', body: { juego: 'fichas', modo: 'reto' } });
if (r1.body.juego !== delDia || r1.body.modo !== 'reto') throw new Error('reto no es la máquina del día');
const raro = await llamar(iniciar, { method: 'POST', body: { juego: 'nada', modo: 'libre' } });
if (raro.code !== 400) throw new Error('aceptó máquina desconocida');
// Sin base: la tabla responde apagada y la repetición pide la base.
const t = await llamar(tabla, { method: 'GET', query: { juego: 'salto' } });
if (t.body.activa !== false || t.body.juego !== 'salto' || t.body.tipo !== 'semana') throw new Error('tabla semana ' + JSON.stringify(t.body));
const t2 = await llamar(tabla, { method: 'GET' });
if (t2.body.juego !== delDia || t2.body.tipo !== 'reto') throw new Error('tabla reto');
const rp = await llamar(repeticion, { method: 'GET', query: { de: 'retos', id: '1 or 1=1' } });
if (rp.code !== 400) throw new Error('repetición aceptó id raro');
console.log('api ok · reto de hoy:', delDia);
