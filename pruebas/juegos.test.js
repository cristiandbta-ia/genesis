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
  const n = e.notas.filter((x) => x.tipo === 'nota')[3];
  while (sim.yNota(n, e.paso) < 300) sim.avanzar(e, 0);
  sim.avanzar(e, sim.accion(n.c + 1, Math.floor(sim.yNota(n, e.paso) / sim.FRANJA)));
  if (n.j !== 4 || e.avisoC !== n.c) throw new Error('ritmo: tocar la nota en el tablero no la ganó');
  const m = e.notas.find((x) => x.j === 0 && x.p > e.paso + 20);
  while (m.p - e.paso > 2) sim.avanzar(e, 0);
  const combo = e.combo; sim.avanzar(e, sim.accion(((m.c + 1) % 3) + 1, 2));
  if (e.combo !== combo) throw new Error('ritmo: tocar donde no hay nota rompió la racha');
  console.log('ritmo: se toca en el tablero, el aviso sale en su carril y tocar al aire no rompe la racha');
}
// Ritmo v3: notas largas que se mantienen, monedas, estrella ×2 y energía que termina la partida.
{
  const sim = await import('../juegos/ritmo/sim.js');
  const linea = (c) => sim.accion(c + 1, sim.FRANJA_LINEA);
  // Bot que toca todo exacto en la línea y suelta las largas al final.
  const jugarBien = (semilla, hasta) => {
    const e = sim.crear(semilla);
    while (!e.fin && e.paso < hasta) {
      let a = 0;
      const n = e.notas.find((x) => x.j === 0 && Math.abs(x.p - e.paso) <= 3 && x.tipo !== 'moneda');
      const s = e.sosten.findIndex((x) => x && e.paso >= x.p + x.dur - 2);
      if (s >= 0) a = sim.soltar(s + 1); else if (n) a = linea(n.c);
      sim.avanzar(e, a);
    }
    return e;
  };
  const e = jugarBien(21, 6000);
  if (e.fin || e.largas < 1 || e.seccion < 2) throw new Error(`ritmo: el bot perfecto no avanzó (sección ${e.seccion}, largas ${e.largas})`);
  // Soltar una larga antes de tiempo la corta y rompe la racha.
  const f = sim.crear(21);
  const larga = () => f.notas.find((x) => x.tipo === 'larga' && x.j === 0);
  while (!larga() || larga().p !== f.paso) { f.energia = 100; sim.avanzar(f, 0); }
  const l = larga(); f.combo = 7; sim.avanzar(f, linea(l.c));
  if (l.j !== 5 || f.sosten[l.c] !== l) throw new Error('ritmo: la cabeza de la larga no se tomó');
  sim.avanzar(f, sim.soltar(l.c + 1));
  if (l.j !== 7 || f.combo !== 0) throw new Error('ritmo: soltar antes no cortó la larga');
  // La estrella da ×2 y la moneda suma 5 (×2 si está activo).
  const g = sim.crear(21);
  const est = g.notas.find((x) => x.tipo === 'estrella');
  while (g.paso < est.p) { g.energia = 100; sim.avanzar(g, 0); }
  sim.avanzar(g, linea(est.c));
  if (g.doble <= 0) throw new Error('ritmo: la estrella no activó ×2');
  const mon = sim.crear(33); let moneda = null;
  while (!(moneda = mon.notas.find((x) => x.tipo === 'moneda' && x.j === 0 && sim.yNota(x, mon.paso) < 150))) { mon.energia = 100; sim.avanzar(mon, 0); }
  while (sim.yNota(moneda, mon.paso) < 200) { mon.energia = 100; sim.avanzar(mon, 0); }
  const antes = mon.puntos; mon.energia = 100;
  sim.avanzar(mon, sim.accion(moneda.c + 1, Math.floor(sim.yNota(moneda, mon.paso) / sim.FRANJA)));
  if (moneda.j !== 1 || mon.puntos - antes !== 5 * (mon.doble > 0 ? 2 : 1)) throw new Error('ritmo: la moneda no sumó');
  // Sin tocar nada, la energía se acaba y la partida termina sola.
  const h = sim.crear(5); while (!h.fin) sim.avanzar(h, 0);
  if (h.energia !== 0 || h.paso > 60 * 60) throw new Error('ritmo: sin tocar no se acabó la energía');
  console.log(`ritmo v3: el bot perfecto llega a la sección ${e.seccion + 1} con ${e.puntos} puntos; largas, monedas, ×2 y energía funcionan`);
}

// Juegos en línea: con la misma semilla y los mismos toques, todos los teléfonos ven lo mismo.
const { MULTI } = await import('../multi/catalogo.js');
for (const m of MULTI.filter((x) => !x.propia)) {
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

// Tripulación 2: la mira se mueve, el arma común rompe, los grandes se parten y los misiles revientan.
{
  const sim = await import('../multi/tripulacion2/frente.js');
  const e = sim.crear(3, 2); e.rocas = []; e.paso = 1;
  const cero = () => [0, 0];
  sim.avanzar(e, [sim.apuntar(0.5, 250 / 640), 0]);
  for (let k = 0; k < 20; k += 1) sim.avanzar(e, cero());
  if (Math.abs(e.jug[0].mx - 185) > 1 || Math.abs(e.jug[0].my - 255) > 1) throw new Error('tripulacion2: la mira no llegó a donde apuntó');
  // Un meteoro grande justo enfrente: el arma común lo rompe y deja 3 medianos.
  e.rocas.push({ id: 999, tam: 3, x: 0.0333, y: 0.0333, z: 0.6, dx: 0, dy: 0, dz: 0, rad: 0.07, hp: 6, max: 6, golpe: 0, forma: 1 });
  sim.avanzar(e, [sim.FUEGO, 0]);
  let k = 0; while (e.rocas.some((m) => m.id === 999) && k < 200) { sim.avanzar(e, cero()); k += 1; }
  if (e.rocas.some((m) => m.id === 999)) throw new Error('tripulacion2: el arma común no rompió el meteoro');
  const medianos = e.rocas.filter((m) => m.tam === 2);
  if (medianos.length !== 3 || e.jug[0].rotas < 1) throw new Error(`tripulacion2: el grande debía partirse en 3 (${medianos.length})`);
  sim.avanzar(e, [sim.ALTO_FUEGO, 0]);
  // Un misil del jugador 2 busca el meteoro más cercano a su mira y revienta lo de alrededor.
  e.rocas = []; e.rayos = [];
  e.rocas.push({ id: 1000, tam: 2, x: 0.1, y: -0.05, z: 0.5, dx: 0.0004, dy: 0, dz: 0, rad: 0.045, hp: 3, max: 3, golpe: 0, forma: 2 });
  e.rocas.push({ id: 1001, tam: 1, x: 0.11, y: -0.04, z: 0.5, dx: 0, dy: 0, dz: 0, rad: 0.028, hp: 1, max: 1, golpe: 0, forma: 3 });
  const p = sim.proyectar(e.rocas[0]); e.jug[1].mx = p.x; e.jug[1].my = p.y; e.jug[1].meta = [p.x, p.y];
  sim.avanzar(e, [0, sim.MISIL]);
  if (e.jug[1].misiles !== sim.MISILES - 1 || e.misiles.length !== 1) throw new Error('tripulacion2: no salió el misil');
  for (let t = 0; t < sim.VUELO + 2; t += 1) sim.avanzar(e, cero());
  if (e.rocas.some((m) => m.id === 1000 || m.id === 1001)) throw new Error('tripulacion2: el misil no reventó los meteoros');
  if (e.rocas.filter((m) => m.tam === 1 && m.z < 0.6).length !== 2) throw new Error('tripulacion2: el mediano debía partirse en 2 chicos');
  for (let t = 0; t < sim.RECARGA + 2; t += 1) sim.avanzar(e, cero());
  if (e.jug[1].misiles !== sim.MISILES) throw new Error('tripulacion2: el misil no se recargó');
  // Sin defenderse, la nave cae; con los bots aguanta mucho más.
  const a = sim.crear(5, 2); while (!a.fin) sim.avanzar(a, cero());
  const b = sim.crear(5, 2); while (!b.fin) sim.avanzar(b, [sim.bot(b, 0), sim.bot(b, 1)]);
  if (b.paso < a.paso * 3) throw new Error('tripulacion2: los bots no defienden la nave');
  console.log(`tripulacion2: mira, arma común, meteoros que se parten y misiles funcionan; sin defenderse ${Math.round(a.paso / 60)} s, con bots ${Math.round(b.paso / 60)} s`);
}

// Tripulación 2 completa: empieza en la nave, la alerta lleva a la artillería, USAR sube a los cañones y la oleada
// termina con todos de vuelta en la nave. Los golpes de la oleada le quitan casco a la nave.
{
  const sim = await import('../multi/tripulacion2/sim.js');
  const e = sim.crear(4, 2);
  if (e.vista.join() !== 'nave,nave' || e.fase !== 'calma') throw new Error('tripulacion2: no empieza dentro de la nave');
  if (sim.controles(0, 2, 'nave')[0].accion !== sim.USAR || !sim.controles(0, 2, 'frente').some((c) => c.accion === sim.MISIL)) throw new Error('tripulacion2: controles por vista');
  while (e.fase === 'calma') sim.avanzar(e, [0, 0]);
  if (e.fase !== 'alerta') throw new Error('tripulacion2: no sonó la alerta');
  // USAR fuera de la artillería no sube a los cañones; en la artillería sí.
  sim.avanzar(e, [sim.USAR, 0]); if (sim.vista(e, 0) !== 'nave') throw new Error('tripulacion2: subió a los cañones sin estar en la artillería');
  const [ax, ay] = [180 / 360, 422 / 640];
  sim.avanzar(e, [sim.SOLTAR, 0]); sim.avanzar(e, [sim.apuntar(ax, ay, 'nave'), 0]);
  let k = 0; while (e.jug[0].cuarto !== 'artilleria' && k < 600) { sim.avanzar(e, [0, 0]); k += 1; }
  sim.avanzar(e, [sim.USAR, 0]);
  if (sim.vista(e, 0) !== 'frente' || sim.vista(e, 1) !== 'nave') throw new Error('tripulacion2: USAR en la artillería no subió a los cañones');
  sim.avanzar(e, [sim.VOLVER, 0]); if (sim.vista(e, 0) !== 'nave') throw new Error('tripulacion2: NAVE no regresó a la nave');
  sim.avanzar(e, [sim.USAR, 0]); while (e.fase === 'alerta') sim.avanzar(e, [0, 0]);
  if (e.fase !== 'oleada') throw new Error('tripulacion2: no empezó la oleada');
  const casco = e.casco; while (e.fase === 'oleada' && !e.fin) sim.avanzar(e, [0, 0]);
  if (e.casco >= casco) throw new Error('tripulacion2: la oleada sin defensa no le quitó casco a la nave');
  if (!e.fin && e.vista.join() !== 'nave,nave') throw new Error('tripulacion2: al terminar la oleada no volvieron a la nave');
  // Con bots aguantan varias oleadas.
  const b = sim.crear(11, 2); while (!b.fin && b.paso < 60 * 60 * 10) sim.avanzar(b, [sim.bot(b, 0), sim.bot(b, 1)]);
  if (b.oleada < 2) throw new Error('tripulacion2: los bots no pasaron de la primera oleada');
  console.log(`tripulacion2 completa: nave → alerta → artillería → cañones → nave; con bots ${b.oleada} oleadas en ${Math.round(b.paso / 60)} s`);
}

// Banda: cada quien con su propia pantalla de Ritmo de 4 carriles, mismas reglas, top en vivo.
{
  const sim = await import('../multi/banda/sim.js');
  const e = sim.crear(21, 3);
  if (e.jug.length !== 3 || e.jug.some((p) => !p.notas.length)) throw new Error('banda: cada jugador debería tener su partitura');
  if (sim.controles(0, 3).length !== 4 || sim.controles(2, 3).some((c) => !c.soltar)) throw new Error('banda: cada quien debería tener 4 carriles que se mantienen');
  const p = e.jug[1]; const n = p.notas.find((x) => x.tipo === 'nota' && x.p > 300);
  const vacio = () => [0, 0, 0].map((_, j) => { e.jug[j].energia = 100; return 0; });
  while (sim.yNota(n, e.paso) < 300) sim.avanzar(e, vacio());
  const otra = e.jug[0].notas.find((x) => x.j === 0 && x.c === n.c && Math.abs(sim.yNota(x, e.paso) - sim.yNota(n, e.paso)) < 1);
  const acc = vacio(); acc[1] = sim.accion(n.c + 1, Math.floor(sim.yNota(n, e.paso) / sim.FRANJA)); sim.avanzar(e, acc);
  if (n.j !== 4 || p.avisoC !== n.c || p.puntos < 1) throw new Error('banda: tocar tu nota en el tablero no la ganó');
  if (otra && otra.j !== 0) throw new Error('banda: tu toque ganó la nota de otro jugador');
  // Sin tocar, cada quien se queda sin energía y sale; la partida termina cuando ya nadie toca.
  const f = sim.crear(5, 2); while (!f.fin) sim.avanzar(f, [0, 0]);
  if (!f.jug.every((x) => x.fuera) || f.paso > 60 * 60) throw new Error('banda: sin tocar no terminó');
  // El top ordena por puntos.
  const t = sim.crear(9, 4); t.jug[2].puntos = 50; t.jug[0].puntos = 20;
  if (sim.ranking(t).join() !== '2,0,1,3') throw new Error(`banda: top mal ordenado ${sim.ranking(t)}`);
  // La banda de bots aguanta varias secciones y sube su racha.
  const b = sim.crear(33, 4); while (!b.fin && b.paso < 6000) sim.avanzar(b, [0, 1, 2, 3].map((j) => sim.bot(b, j)));
  if (b.seccion < 3 || Math.max(...b.jug.map((x) => x.mejorCombo)) < 10) throw new Error('banda: los bots no avanzaron');
  console.log(`banda: pantalla propia de 4 carriles, top ordenado, energía por jugador; bots en sección ${b.seccion + 1}`);
}

// Reglas nuevas del 21 dic (tanda 3).
{
  // Torre v2: tocar cuando el bloque se ve alineado siempre queda exacto.
  const sim = await import('../juegos/torre/sim.js');
  let toques = 0, exactos = 0;
  for (let s = 1; s <= 10; s += 1) {
    const e = sim.crear(s * 104729);
    while (!e.fin && e.pisos.length <= 50) {
      const top = e.pisos[e.pisos.length - 1];
      if (Math.abs(e.mov.x - top.x) <= e.vel / 2) { sim.avanzar(e, 1); toques += 1; if (e.ultimo === 'exacto') exactos += 1; } else sim.avanzar(e, 0);
    }
  }
  if (toques < 100 || exactos !== toques) throw new Error(`torre: ${exactos} de ${toques} toques alineados quedaron exactos`);
  // Carrera v3: los escudos se acumulan hasta 3 y cada choque gasta uno.
  const car = await import('../juegos/carrera/sim.js');
  const c = car.crear(3); c.nivel = 2; c.paso = car.NIVEL_PASOS;
  for (let k = 0; k < 4; k += 1) { c.objs = [{ c: c.carril, y: car.LINEA_Y, tipo: 'escudo' }]; car.avanzar(c, 0); }
  if (c.escudo !== car.MAX_ESCUDOS) throw new Error(`carrera: los escudos no se acumularon (${c.escudo})`);
  c.objs = [{ c: c.carril, y: car.LINEA_Y, tipo: 'cono' }]; car.avanzar(c, 0);
  if (c.escudo !== 2 || c.vidas !== 3) throw new Error('carrera: el choque no gastó un escudo');
  // Salto v2: un escudo salva de un golpe; las filas guía marcan dónde saltar.
  const sal = await import('../juegos/salto/sim.js');
  const g = sal.crear(11); g.escudos = 1; g.obs = [{ tipo: 'caja', w: 26, h: 34, alto: 0, x: sal.JX, pasado: false }];
  sal.avanzar(g, 0);
  if (g.fin || g.escudos !== 0 || g.ultimo !== 'salvado') throw new Error('salto: el escudo no salvó del golpe');
  let guias = 0; const h = sal.crear(21); while (!h.fin && h.paso < 600) { sal.avanzar(h, 0); guias = Math.max(guias, h.monedas.filter((m) => m.guia === 'salta').length); }
  if (!guias) throw new Error('salto: no aparecieron monedas guía');
  // Ritmo v4: nunca tres dedos; la larga se toma tocándola arriba o con el dedo ya puesto; bono de racha.
  const rit = await import('../juegos/ritmo/sim.js');
  const { notasDe, revisar } = await import('../herramientas/revisar-ritmo.mjs');
  for (let s = 1; s <= 20; s += 1) { const r = revisar(notasDe(s * 7919, 12)); if (r.tresDedos || r.dosConLarga) throw new Error(`ritmo: la canción ${s} pide más de dos dedos`); }
  const e = rit.crear(5); let n = null;
  while (!n) { e.energia = 100; rit.avanzar(e, 0); n = e.notas.find((x) => x.tipo === 'larga' && x.j === 0 && rit.yNota(x, e.paso) > 150 && rit.yNota(x, e.paso) < 300); }
  rit.avanzar(e, rit.accion(n.c + 1, Math.floor(rit.yNota(n, e.paso) / rit.FRANJA)));
  if (e.sosten[n.c] !== n) throw new Error('ritmo: tocar la larga arriba no la tomó');
  const f = rit.crear(9); let m = null;
  while (!m) { f.energia = 100; rit.avanzar(f, 0); m = f.notas.find((x) => x.tipo === 'larga' && x.j === 0 && x.p - f.paso > 20 && x.p - f.paso < 40); }
  rit.avanzar(f, rit.accion(m.c + 1, 0)); // dedo puesto arriba del carril, antes de que llegue
  while (f.paso <= m.p) { f.energia = 100; rit.avanzar(f, 0); }
  if (f.sosten[m.c] !== m) throw new Error('ritmo: con el dedo ya puesto, la larga no contó');
  const z = rit.crear(2); z.combo = 24; const antes = z.puntos; const nota = { p: z.paso, c: 0, j: 0, tipo: 'nota' }; z.notas.unshift(nota);
  rit.avanzar(z, rit.accion(1, rit.FRANJA_LINEA));
  if (z.combo !== 25 || z.puntos - antes < 25 || !z.racha || z.racha.n !== 25) throw new Error('ritmo: no dio el bono de 25 seguidas');
  console.log('tanda 3: torre corta donde lo ves, escudos acumulables en carrera y salto, guía de saltos, ritmo con dos dedos, largas fáciles y bono de racha');
}
