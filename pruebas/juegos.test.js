// Cada máquina (y cada versión vieja de sus reglas): determinista, repetición idéntica cuadro a cuadro
// (desde el inicio y desde los últimos 30 s), enlace y guardado no cambian la partida, y las entradas tramposas se rechazan.
// También los juegos en línea: misma semilla y mismos toques = misma partida.
import { JUEGOS } from '../juegos/catalogo.js';
import { simular, entradasValidas, foto } from '../juegos/motor.js';

let r = 99;
const azar = () => { r = (r * 1103515245 + 12345) % 2147483648; return r / 2147483648; };
const codificar = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
const decodificar = (t) => JSON.parse(Buffer.from(t, 'base64url').toString());

const casos = [];
for (const j of JUEGOS) {
  casos.push({ j, ruta: `../juegos/${j.id}/sim.js`, nombre: j.id, actual: true });
  for (let v = 1; v < (j.version || 1); v += 1) casos.push({ j, ruta: `../juegos/${j.id}/v${v}/sim.js`, nombre: `${j.id} v${v}`, actual: false });
}
for (const { j, ruta, nombre, actual } of casos) {
  const sim = await import(ruta);
  if (actual && sim.ID !== j.id) throw new Error(`${j.id}: ID distinto`);
  if (actual) for (const c of j.controles) if (!sim.ACCIONES.includes(c.accion)) throw new Error(`${j.id}: control sin acción`);
  let duracion = 0; let conPuntos = 0;
  for (let k = 0; k < 40; k += 1) {
    const semilla = 1 + k * 7919;
    const e = sim.crear(semilla); const ent = []; const fotos = [];
    while (!e.fin) {
      let a = 0;
      if (azar() < 0.06) a = sim.ACCIONES[Math.floor(azar() * sim.ACCIONES.length)];
      if (a) ent.push([e.paso, a]);
      sim.avanzar(e, a); fotos.push(foto(e));
    }
    duracion = Math.max(duracion, e.paso); if (e.puntos > 0) conPuntos += 1;
    if (!entradasValidas(ent, sim)) throw new Error(`${nombre}: rechaza sus propias entradas`);
    // Enlace de repetición y guardado en el teléfono: ida y vuelta sin cambios.
    const viaje = decodificar(codificar({ s: semilla, e: ent }));
    const guardada = JSON.parse(JSON.stringify(viaje));
    for (const inicio of [0, Math.max(0, e.paso - 30 * sim.PASOS_POR_SEGUNDO)]) {
      const x = simular(sim, guardada.s, guardada.e, inicio);
      let i = guardada.e.findIndex((y) => y[0] >= inicio); if (i < 0) i = guardada.e.length;
      while (!x.fin) {
        let a = 0; if (i < guardada.e.length && guardada.e[i][0] === x.paso) { a = guardada.e[i][1]; i += 1; }
        sim.avanzar(x, a);
        if (fotos[x.paso - 1] !== foto(x)) throw new Error(`${nombre}: repetición distinta, semilla ${semilla}, paso ${x.paso}`);
      }
      if (x.puntos !== e.puntos) throw new Error(`${nombre}: puntos distintos`);
    }
  }
  if (duracion > sim.PASOS_MAX) throw new Error(`${nombre}: partida más larga que el máximo`);
  if (actual && !j.sinLimite && sim.PASOS_MAX > 90 * 60) throw new Error(`${nombre}: no es corta`);
  if (actual && j.sinLimite && sim.PASOS_MAX < 10 * 60 * 60) throw new Error(`${nombre}: debería seguir mientras aguantes`);
  if (conPuntos < 10) throw new Error(`${nombre}: casi nunca da puntos`);
  // Trampas
  if (entradasValidas([[5, sim.ACCIONES[0]], [5, sim.ACCIONES[0]]], sim)) throw new Error(`${nombre}: acepta pasos repetidos`);
  if (entradasValidas([[5, 99]], sim)) throw new Error(`${nombre}: acepta acción inventada`);
  if (entradasValidas([[sim.PASOS_MAX, sim.ACCIONES[0]]], sim)) throw new Error(`${nombre}: acepta pasos fuera de la partida`);
  if (entradasValidas('x', sim)) throw new Error(`${nombre}: acepta basura`);
  console.log(`${nombre} ok · ${Math.round(sim.PASOS_MAX / 60)} s máximo`);
}

// Carrera: no se corta a los 90 s; sube de nivel y trae poderes que sirven.
{
  const sim = await import('../juegos/carrera/sim.js');
  const e = sim.crear(5); e.vidas = 99;
  while (e.paso <= 6 * sim.NIVEL_PASOS) sim.avanzar(e, 0);
  if (e.fin || e.nivel !== 7) throw new Error(`carrera: no subió de nivel (${e.nivel})`);
  const p = sim.crear(9); p.escudo = 1; p.objs.push({ c: p.carril, y: sim.LINEA_Y - 10, tipo: 'cono' }); sim.avanzar(p, 0);
  if (p.vidas !== 3 || p.escudo !== 0) throw new Error('carrera: el escudo no protegió');
  const q = sim.crear(9); q.iman = 100; q.objs.push({ c: q.carril + 1, y: sim.LINEA_Y - 10, tipo: 'ficha' }); sim.avanzar(q, 0);
  if (q.puntos !== 1) throw new Error('carrera: el imán no atrajo la ficha del carril de al lado');
  const d = sim.crear(9); d.doble = 100; d.objs.push({ c: d.carril, y: sim.LINEA_Y - 10, tipo: 'ficha' }); sim.avanzar(d, 0);
  if (d.puntos !== 2) throw new Error('carrera: el ×2 no duplicó');
  console.log('carrera: niveles sin corte por tiempo; escudo, imán y ×2 funcionan');
}
// Meteoros: la bomba se guarda y se usa cuando quieres; la lluvia trae triple disparo.
{
  const sim = await import('../juegos/meteoros/sim.js');
  const e = sim.crear(3); e.escudos = 99;
  for (let k = 0; k < 200; k += 1) sim.avanzar(e, 0);
  const antes = e.rocas.length; const bombas = e.bombas;
  if (!antes || bombas < 1) throw new Error('meteoros: sin rocas o sin bomba guardada');
  sim.avanzar(e, 2);
  if (e.bombas !== bombas - 1 || e.rocas.some((r) => r.y > -20)) throw new Error('meteoros: la bomba no limpió la pantalla');
  const f = sim.crear(3); f.escudos = 99;
  while (!f.lluvia) sim.avanzar(f, 0);
  if (!f.bonos.some((b) => b.tipo === 'triple')) throw new Error('meteoros: la lluvia no trajo triple disparo');
  console.log('meteoros: bomba guardable, lluvia con triple disparo');
}
// Ritmo: tocar una nota directo en el tablero la gana; el aviso queda en su carril.
{
  const sim = await import('../juegos/ritmo/sim.js');
  const e = sim.crear(11);
  const n = e.notas[3];
  while (sim.yNota(n, e.paso) < 300) sim.avanzar(e, 0);
  sim.avanzar(e, sim.accion(n.c + 1, Math.floor(sim.yNota(n, e.paso) / sim.FRANJA)));
  if (n.j !== 4 || e.avisoC !== n.c) throw new Error('ritmo: tocar la nota en el tablero no la ganó');
  const m = e.notas.find((x) => x.j === 0 && x.p > e.paso + 20);
  while (m.p - e.paso > 2) sim.avanzar(e, 0);
  const combo = e.combo; sim.avanzar(e, sim.accion(((m.c + 1) % 3) + 1, 2));
  if (e.combo !== combo) throw new Error('ritmo: tocar donde no hay nota rompió la racha');
  console.log('ritmo: se toca en el tablero, el aviso sale en su carril y tocar al aire no rompe la racha');
}

// Juegos en línea: con la misma semilla y los mismos toques, todos los teléfonos ven lo mismo.
const { MULTI } = await import('../multi/catalogo.js');
for (const m of MULTI) {
  const sim = await import(`../multi/${m.id}/sim.js`);
  for (const n of m.tipo === 'duelo' ? [2] : [1, 2, 3, 4]) {
    for (let j = 0; j < n; j += 1) for (const c of sim.controles(j, n)) if (!sim.ACCIONES.includes(c.accion)) throw new Error(`${m.id}: control sin acción`);
    const a = sim.crear(77, n); const b = sim.crear(77, n); const toques = [];
    while (!a.fin) {
      const acc = Array.from({ length: n }, (_, j) => { if (sim.bot && azar() < 0.5) return sim.bot(a, j); const lista = sim.controles(j, n); return azar() < 0.08 ? lista[Math.floor(azar() * lista.length)].accion : 0; });
      toques.push(acc); sim.avanzar(a, acc);
    }
    for (const acc of toques) sim.avanzar(b, acc);
    if (foto(a) !== foto(b)) throw new Error(`${m.id}: dos teléfonos no ven lo mismo`);
    if (a.paso > sim.PASOS_MAX) throw new Error(`${m.id}: pasó el máximo`);
    if (m.tipo === 'equipo' && typeof a.puntos !== 'number') throw new Error(`${m.id}: sin puntos de equipo`);
    if (m.tipo === 'duelo' && a.ganador === undefined) throw new Error(`${m.id}: sin ganador`);
    if (n === 2) console.log(`${m.id} (${n}): ${m.tipo === 'duelo' ? `${a.marcador.join(' a ')}` : `${a.puntos} puntos`} en ${Math.round(a.paso / 60)} s`);
  }
}

// Banda: igual que Ritmo, se toca la nota en el tablero y tocar al aire no rompe la racha.
{
  const sim = await import('../multi/banda/sim.js');
  const e = sim.crear(21, 2);
  const n = e.notas.find((x) => x.c % 2 === 0 && x.p > 400);
  while (sim.yNota(n, e.paso) < 300) sim.avanzar(e, [0, 0]);
  sim.avanzar(e, [sim.accion(n.c + 1, Math.floor(sim.yNota(n, e.paso) / sim.FRANJA)), 0]);
  if (n.j !== 4 || e.avisoC !== n.c) throw new Error('banda: tocar la nota en el tablero no la ganó');
  const combo = e.combo; sim.avanzar(e, [0, sim.accion(2, 1)]);
  if (e.combo !== combo) throw new Error('banda: tocar al aire rompió la racha');
  const ajeno = sim.crear(21, 2); const m = ajeno.notas.find((x) => x.c === 1 && x.p > 400);
  while (sim.yNota(m, ajeno.paso) < 300) sim.avanzar(ajeno, [0, 0]);
  sim.avanzar(ajeno, [sim.accion(2, Math.floor(sim.yNota(m, ajeno.paso) / sim.FRANJA)), 0]);
  if (m.j !== 0) throw new Error('banda: un jugador tocó una nota de otro carril');
  console.log('banda: se toca en el tablero, el aviso sale en su carril y cada quien toca solo sus carriles');
}
