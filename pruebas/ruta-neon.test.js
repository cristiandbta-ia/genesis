// Persever Z (ruta-neon): reglas (puntos, empates, eliminados, rivales, arranque, freno, rebufo, gasolina y su ahorro, nitro en recta, pits) y las de la versión 1, garaje (compras,
// cajas, misiones, trofeos, temporada), garaje en la cuenta con el servidor de verdad (api/progreso.js y api/partida/enviar.js) y una base de datos falsa, y un recorrido por todas las
// pantallas y sonidos.
import assert from 'node:assert/strict';
import * as sim from '../juegos/ruta-neon/sim.js';
import * as sim1 from '../juegos/ruta-neon/v1/sim.js';
import * as sim2 from '../juegos/ruta-neon/v2/sim.js';
import { revisar } from '../herramientas/comprimir.mjs';
import { crearPiloto } from '../juegos/ruta-neon/piloto.js';
import * as G from '../juegos/ruta-neon/garaje.js';
import { banco } from '../juegos/ruta-neon/banco.js';
import { AUTOS, MAPAS, PILOTOS, LEYENDAS, largoMapa, curvaEn } from '../juegos/ruta-neon/datos.js';
import { simular, entradasValidas, foto } from '../juegos/motor.js';

// Juega una partida entera con el piloto y la devuelve con sus entradas, como las guarda el salón.
function jugar(semilla, op = {}, alPaso = null) {
  const e = sim.crear(semilla), p = op.quieto ? null : crearPiloto(op), prep = sim.preparacion({ modo: 0, copa: 0, auto: 0, mapa: 0, ...op, mapa: op.pista || 0 }), ent = [];
  while (!e.fin) { const a = p ? p(e) : prep[e.cifras.length] && e.fase === 'listo' ? prep[e.cifras.length] : 0; if (a) ent.push([e.paso, a]); sim.avanzar(e, a); if (alPaso) alPaso(e, a); }
  return { e, ent };
}

// ---------- 1. Reglas
{
  const salidas = [], vistos = new Set(); const { e, ent } = jugar(4, { destreza: 1, auto: 1, look: [7, 0, 3, 0, 0, 0, 0, 0, 15] }, (q) => { if (q.ultimo === 'largada' || (q.fase === 'cuenta' && q.faseT === 1)) vistos.add(`${q.ronda}:${sim.autosEnPista(q)}`); if (q.fase === 'cuenta' && q.faseT === 2) salidas.push([sim.autosEnPista(q), q.pos]); });
  assert.deepEqual(salidas.map((x) => x[0]), [30, 25, 20].slice(0, salidas.length), 'corren 30, 25 y 20 autos'); for (const [n, pos] of salidas) assert.equal(pos, n, 'siempre sales al final de la parrilla');
  assert.equal(new Set(e.mapas).size, 3, 'el campeonato son 3 pistas distintas'); assert.deepEqual([e.look[0], e.look[8], e.cifras.length], [7, 15, 22], 'el auto corre con su pintura y su calcomanía'); assert.ok(e.paso < 60 * 330, `un campeonato dura menos de 5 minutos y medio (${Math.round(e.paso / 60)} s)`);
  assert.ok(entradasValidas(ent, sim)); const otra = simular(sim, 4, ent); assert.equal(foto(otra), foto(e), 'el servidor repite el campeonato idéntico'); assert.equal(e.inicios.length, e.lugares.length, 'cada carrera sabe en qué paso empezó (para los videos)');
}
{ // puntos: 30 al primero y uno menos por cada lugar, igual con 30, 25 y 20 autos. Salen los 5 con menos; en los empates va antes quien llegó mejor en la última carrera
  assert.deepEqual([1, 2, 3, 20, 25, 30].map((n) => sim.puntosDe({}, n)), [30, 29, 28, 11, 6, 1]); let empates = 0, tablas = 0; const J = sim.JUGADOR;
  for (const s of [4, 6, 11]) { let suma = new Map(), f = ''; const { e } = jugar(s, { destreza: 0.8, auto: 3 }, (q) => {
    if (q.fase !== f) { f = q.fase; if (f === 'resultado') { q.orden.forEach((k, i) => suma.set(k, (suma.get(k) || 0) + 30 - i)); tablas += 1; for (const k of q.orden) assert.equal(q.gral[k], suma.get(k), 'cada lugar vale un punto menos'); const g = q.ordenG; assert.equal(g.length, [30, 25, 20][q.ronda]);
      for (let i = 1; i < g.length; i += 1) { assert.ok(q.gral[g[i - 1]] >= q.gral[g[i]], 'la general va por puntos'); if (q.gral[g[i - 1]] === q.gral[g[i]]) { empates += 1; assert.ok(q.orden.indexOf(g[i - 1]) < q.orden.indexOf(g[i]), 'empate: va antes quien llegó mejor en la última'); } }
      if (q.ronda < 2) { assert.deepEqual(q.salen, g.slice(-5), 'salen los últimos 5 de la general'); const corte = Math.min(...g.slice(0, -5).map((k) => q.gral[k])); assert.ok(q.salen.every((k) => q.gral[k] <= corte), 'y son los que tienen menos puntos'); } else assert.equal(q.salen.length, 0); } } }); assert.equal(e.puntos, e.gral[J]); }
  assert.ok(tablas >= 7 && empates > 10, `hubo empates que revisar: ${empates} en ${tablas} tablas`);
}
{ const { e } = jugar(9, { quieto: true }); assert.ok(e.eliminado && e.lugares.length === 1, 'quedar entre los últimos 5 te saca del campeonato'); assert.ok(sim.lugarFinal(e) > 25 && sim.lugarFinal(e) <= 30, `eliminado queda del 26 al 30: ${sim.lugarFinal(e)}`); }
{ // el sorteo reparte las seis pistas
  const n = new Array(MAPAS.length).fill(0); for (let s = 1; s <= 240; s += 1) { const e = sim.crear(s * 7919); for (const a of [...sim.preparacion({}), 0]) sim.avanzar(e, a); for (const k of e.mapas) n[k] += 1; } assert.ok(n.every((x) => x > 80 && x < 160), `el sorteo está cargado: ${n}`);
}
{ // el freno iguala la velocidad del de adelante y no lo choca; mantenerlo no frena más
  let choques = 0, juntos = 0, minimo = 99; const e = sim.crear(21), prep = sim.preparacion({ modo: 1, auto: 1, mapa: 0 }); for (const a of prep) sim.avanzar(e, a); while (e.fase !== 'carrera') sim.avanzar(e, e.fase === 'previa' ? sim.SEGUIR : 0); while (e.carreraT < 240) sim.avanzar(e, 0);
  const q = e.rivales.reduce((m, r) => (r.z > e.dist + 250 && (!m || r.z < m.z) ? r : m), null); if (q) { sim.avanzar(e, sim.FRENO); for (let k = 0; k < 220 && e.fase === 'carrera'; k += 1) { e.x = q.x; e.lat = 0; const antes = e.vidas; sim.avanzar(e, 0); if (e.vidas < antes) choques += 1; if (e.sigue) { juntos += 1; minimo = Math.min(minimo, e.vel - q.vel); } } }
  assert.equal(choques, 0, 'con el freno puesto no te estrellas con el de adelante'); assert.ok(juntos > 40, `el freno sigue al de adelante (${juntos} pasos)`); assert.ok(minimo > -9, 'no se detiene: solo iguala'); assert.ok(e.pts > 0 || e.carga > 0, 'pegado atrás junta rebufo');
}
{ // sin nadie adelante, el freno solo baja un poco y se estabiliza
  const e = sim.crear(3); for (const a of sim.preparacion({ modo: 1, auto: 1, mapa: 0 })) sim.avanzar(e, a); while (e.fase !== 'carrera') sim.avanzar(e, e.fase === 'previa' ? sim.SEGUIR : 0); while (e.carreraT < 200) { for (const r of e.rivales) { r.z = e.dist + 9000; r.x = 560; } sim.avanzar(e, 0); }
  const v0 = e.vel; sim.avanzar(e, sim.FRENO); const v = []; for (let k = 0; k < 160; k += 1) { for (const r of e.rivales) r.z = e.dist + 9000; e.x = 0; e.lat = 0; sim.avanzar(e, 0); v.push(e.vel); } assert.ok(v[60] < v0 && v[60] > v0 * 0.6, `freno ligero: de ${v0.toFixed(1)} a ${v[60].toFixed(1)}`); assert.ok(Math.abs(v[150] - v[60]) < 0.6, 'mantenerlo no frena más');
}
{ // pits: arreglo inmediato y sales cuando quieras
  let entro = 0, repara = 0, sale = 0, gas = 0; jugar(12, { modo: 1, destreza: 1, pista: 2 }, (q) => { if ((q.ultimo === 'pits' || q.ultimo === 'reparado') && !entro) { entro = q.paso; } if (entro && !repara && q.vidas === 3) repara = q.paso; if (q.ultimo === 'listo' && !sale) { sale = q.paso; gas = q.gas; } });
  assert.ok(entro && sale, 'el piloto paró en pits'); assert.ok(repara - entro <= 60, 'el arreglo tarda menos de un segundo'); assert.ok(sale - entro < 60 * 5, `la parada es corta: ${((sale - entro) / 60).toFixed(1)} s`); assert.ok(gas > 20);
}
{ // tres ases que salen siempre 5.º, 10.º y 19.º: favoritos, pero con carreras malas. Los promedio a la alta y los inconstantes a veces hacen podio
  assert.deepEqual(['as', 'inconstante', 'alto', 'bajo', 'malo'].map((c) => PILOTOS.filter((p) => p.es === c).length), [3, 6, 7, 7, 6]); assert.deepEqual(PILOTOS.filter((p) => p.sale).map((p) => p.sale), [5, 10, 19]);
  const v = PILOTOS.map(() => []); for (let s = 1; s <= 400; s += 1) { const e = sim.crear(s * 7919); for (const a of sim.preparacion({ modo: 1 })) sim.avanzar(e, a); assert.equal(e.rivales.length, 29); for (const q of e.rivales) { v[q.k].push(q.v); if (PILOTOS[q.k].sale) assert.equal(q.salio, PILOTOS[q.k].sale, `${PILOTOS[q.k].nombre} sale siempre del mismo lugar`); } assert.ok(e.rivales.every((q, i) => q.salio === i + 1)); }
  const de = (c) => v.filter((_, k) => PILOTOS[k].es === c).flat(), min = (l) => Math.min(...l), max = (l) => Math.max(...l), media = (l) => l.reduce((a, b) => a + b, 0) / l.length, parte = (l, f) => l.filter(f).length / l.length;
  assert.ok(max(de('malo')) < min(de('bajo')), 'los malos nunca dejan de serlo'); assert.ok(media(de('as')) > media(de('alto')) + 1 && media(de('as')) > media(de('inconstante')) + 1, 'los ases son los favoritos'); const buena = sim.RITMO[0] + (sim.RITMO[1] - sim.RITMO[0]) * 0.94; // ritmo de pelear el podio
  for (let k = 0; k < 3; k += 1) { const mala = parte(v[k], (x) => x < media(de('alto')) + 1); assert.ok(mala > 0.1 && mala < 0.45, `${PILOTOS[k].nombre} a veces corre mal: ${mala}`); } const suben = parte(de('alto'), (x) => x > buena); assert.ok(suben > 0.08 && suben < 0.25, `un promedio a la alta a veces pelea el podio: ${suben}`);
  const gana = {}, copas = {}; let trio = 0, n = 0; for (let s = 1; s <= 60; s += 1) { const { e } = jugar(s * 104729, { destreza: 0.5 }, (q) => { if (q.fase === 'llegada' && q.faseT === 0) { const o = q.orden.filter((k) => k !== sim.JUGADOR), c = PILOTOS[o[0]].es; gana[c] = (gana[c] || 0) + 1; n += 1; if (o.slice(0, 3).every((k) => k < 3)) trio += 1; } }); if (e.lugares.length === 3) { const c = PILOTOS[e.ordenG.find((k) => k !== sim.JUGADOR)].es; copas[c] = (copas[c] || 0) + 1; } }
  const c = Object.values(copas).reduce((a, b) => a + b, 0); assert.ok(gana.as / n > 0.3 && gana.as / n < 0.65 && gana.alto > 5 && gana.inconstante > 25, `carreras que gana cada quien: ${JSON.stringify(gana)}`); assert.ok(copas.as / c > 0.6 && copas.as / c < 0.93, `la copa suele ser de un as, no siempre: ${JSON.stringify(copas)}`); assert.ok(trio / n < 0.1, `los tres ases casi nunca copan el podio: ${trio} de ${n}`);
}
{ // la Copa Leyenda tiene otros 29 pilotos, sin repetir nombre ni bandera con la normal, sobre todo de América
  const N = (l, x) => new Set(l.map((p) => p[x])), am = 'USA CAN JAM HTI BHS TTO GUY BRB SUR LCA ATG GRD DMA VCT KNA BLZ'.split(' '); assert.equal(LEYENDAS.length, PILOTOS.length); assert.deepEqual(LEYENDAS.map((p) => p.es), PILOTOS.map((p) => p.es)); assert.equal(N(LEYENDAS, 'nombre').size, 29); assert.equal(N(LEYENDAS, 'pais').size, 29, 'cada uno con su bandera');
  for (const x of ['nombre', 'pais']) for (const q of N(PILOTOS, x)) assert.ok(!N(LEYENDAS, x).has(q), `${q} se repite en las dos copas`); assert.ok(LEYENDAS.filter((p) => am.includes(p.pais)).length > 14, 'más de la mitad son de América'); const { pilotosDe } = await import('../juegos/ruta-neon/datos.js'); assert.equal(pilotosDe({ v: 3, copa: 1 }), LEYENDAS); for (const e of [{ v: 3, copa: 0 }, { v: 2, copa: 1 }, { v: 1, copa: 1 }]) assert.equal(pilotosDe(e), PILOTOS, 'las partidas de antes se ven con los suyos');
  const { readFileSync } = await import('node:fs'), ui = readFileSync(new URL('../fuentes/ruta-neon/arte/ui.js', import.meta.url), 'utf8'); for (const p of [...PILOTOS, ...LEYENDAS]) assert.ok(new RegExp(`\\b${p.pais}: `).test(ui), `falta dibujar la bandera ${p.pais}`);
}
// Un auto solo en la pista, siempre al centro. cada(e) dice qué acción manda; termina cuando acaba la carrera.
function solo(cada, { auto = 1, mapa = 2, alPaso = () => {} } = {}) {
  const e = sim.crear(77); for (const a of sim.preparacion({ modo: 1, auto, mapa })) sim.avanzar(e, a); while (e.fase !== 'carrera') sim.avanzar(e, e.fase === 'previa' ? sim.SEGUIR : 0);
  while (e.fase === 'carrera') { for (const q of e.rivales) Object.assign(q, { z: e.dist - 9000, vel: 0, pit: 0, estado: 0 }); if (!e.pit) { e.x = e.x > 1100 ? e.x : 0; e.lat = 0; } const a = cada(e); sim.avanzar(e, a); alPaso(e); } return e;
}
{ // arranque: tocar en el verde te lanza y no toca el nitro; antes de tiempo o sin tocar, sales normal
  const sale = (toca) => { const e = sim.crear(5); for (const a of sim.preparacion({ modo: 1 })) sim.avanzar(e, a); while (e.fase === 'previa') sim.avanzar(e, sim.SEGUIR); const v = []; while (e.carreraT < 60) { for (const q of e.rivales) q.z = e.dist + 9000; sim.avanzar(e, toca(e) ? sim.NITRO : 0); if (e.ultimo === 'largada') v.push(e.vel); } return { e, v }; }, V = sim.VERDE, vmax = AUTOS[0].vmax;
  const nada = sale(() => 0), bien = sale((e) => e.fase === 'cuenta' && e.cuentaT === V[0]), tarde = sale((e) => e.carreraT === V[1] - 1), pronto = sale((e) => e.fase === 'cuenta' && e.cuentaT === V[0] + 2), fuera = sale((e) => e.carreraT === V[1] + 1), doble = sale((e) => e.fase === 'cuenta' && (e.cuentaT === 100 || e.cuentaT === 5));
  assert.deepEqual([nada, bien, tarde, pronto, fuera, doble].map((x) => x.e.largada), [0, 3, 3, 2, 0, 2]); assert.ok(bien.v[0] >= vmax * sim.ARRANQUE_VEL && bien.e.dist > nada.e.dist + 250, `arrancas ${Math.round(bien.e.dist - nada.e.dist)} más adelante en un segundo`); assert.ok(tarde.e.dist > nada.e.dist); for (const x of [pronto, fuera, doble]) assert.equal(x.e.dist, nada.e.dist, 'fuera del verde sales normal, sin castigo'); assert.ok([nada, bien].every((x) => x.e.turboT === 0 && x.e.turbo < 4), 'el arranque no da ni gasta nitro (lo poco que hay es de ir en recta)');
}
{ // en recta y sin girar, el nitro se carga un poco (yendo derecho en todas las rectas, un cuarto por vuelta); en la curva o moviendo la palanca, no
  for (const mapa of [0, 4]) { const M = MAPAS[mapa]; let antes = 0, sube = 0, mal = 0; const al = []; solo((e) => { if (e.carreraT < 3 || e.turbo > 60) e.turbo = 0; antes = e.turbo; return 0; }, { auto: 0, mapa, alPaso: (e) => { if (e.carreraT > 3 && e.turbo > antes) { sube += e.turbo - antes; if (curvaEn(M, e.dist) !== 0 || !e.recta) mal += 1; } if (e.ultimo === 'vuelta') { al.push(sube); sube = 0; } if (e.gas < 30) e.gas = 60; } }); assert.equal(mal, 0, 'solo en recta'); assert.ok(al.length >= 3 && al.every((x) => x > 15 && x < 30), `carga por vuelta en recta: ${al.map((x) => x.toFixed(1))}`); }
  let gira = 0; solo((e) => { if (e.carreraT < 3) e.turbo = 0; return e.vol === 3 ? 0 : sim.VOLANTE + 3; }, { auto: 0, alPaso: (e) => { if (e.carreraT > 3) gira += e.turbo; if (e.gas < 30) e.gas = 60; } }); assert.equal(gira, 0, 'girando no carga');
}
{ // ahorro: pegado atrás de otro, la vuelta gasta 10 % menos; ni así alcanza para las 5
  const L = largoMapa(MAPAS[2]), sigue = (freno, ahorra = true) => { const e = sim.crear(77); for (const a of sim.preparacion({ modo: 1, auto: 0, mapa: 2 })) sim.avanzar(e, a); while (e.fase !== 'carrera') sim.avanzar(e, e.fase === 'previa' ? sim.SEGUIR : 0); let seco = 0, n = 0, si = 0; if (freno) sim.avanzar(e, sim.FRENO);
    while (e.fase === 'carrera') { e.rivales.forEach((q, k) => Object.assign(q, k ? { z: e.dist - 9000, vel: 0, pit: 0, estado: 0 } : { z: e.dist + (ahorra ? 320 : 2400), x: 0, c: 1, vel: e.vel, v: 30, pit: 0, estado: 0, plan: 9 })); e.x = 0; e.lat = 0; sim.avanzar(e, 0); n += 1; if (e.ahorra) si += 1; if (e.gas <= 0 && !seco) seco = e.dist / L; } return { e, seco, parte: si / n }; };
  const con = sigue(true), sin = sigue(false, false), llena = sigue(false); assert.ok(con.parte > 0.8, 'frenar para seguir pegado cuenta como ahorro'); assert.ok(sin.parte < 0.02 && llena.parte < 0.2, 'con los puntos llenos y sin frenar ya no ahorra'); assert.ok(Math.abs(con.seco / sin.seco - 1 / 0.9) < 0.03, `el tanque rinde 10 % más: ${sin.seco.toFixed(2)} → ${con.seco.toFixed(2)} vueltas`); assert.ok(con.e.motivo === 'gasolina' && con.seco < 4.85, 'ni ahorrando todo el camino se llega sin parar');
}
{ // gasolina: un cuadro es una vuelta con un nitro, desde la primera hasta la última
  for (const auto of [0, 1, 3, 4]) { let v = 0, dado = 0; const al = []; solo((e) => { if (e.vuelta !== v) { v = e.vuelta; dado = 0; if (v > 1) al.push(sim.cuadros(e)); } if (e.dist > 0 && !dado) { dado = 1; e.turbo = 100; return sim.NITRO; } return 0; }, { auto }); assert.deepEqual(al.map((x) => Math.round(x * 100) / 100 + 0), [3, 2, 1, 0], `${AUTOS[auto].id}: cada vuelta con un nitro gasta un cuadro (${al})`); }
  const L = largoMapa(MAPAS[2]); let secoEn = 0, lento = 0, ecos = 0; const e = solo(() => 0, { alPaso: (q) => { if (q.ultimo === 'seco') { secoEn = q.dist; ecos += 1; } if (q.gas <= 0 && q.fase === 'carrera' && q.vel < AUTOS[1].vmax * 0.36) lento += 1; } });
  assert.equal(e.motivo, 'gasolina', 'ni sin usar nitro se terminan las 5 vueltas sin cargar'); assert.ok(secoEn > L * 4 && secoEn < L * 4.8, `sin nitro el tanque llega a la vuelta ${(secoEn / L).toFixed(2)}`); assert.equal(ecos, 1, 'se avisa una vez');
  const avance = (e.dist - secoEn) / L; assert.ok(avance > 0.09 && avance < 0.11, `ya seco avanza cerca de un 10 % de vuelta: ${(avance * 100).toFixed(1)} %`); assert.ok(lento > 120, `y lo hace despacio (${(lento / 60).toFixed(1)} s)`); assert.equal(e.posFinal, 30, 'quedarse sin gasolina es el último lugar');
}
{ // ya seco se puede llegar a unos pits o a la meta que estén cerca, y seguir
  const L = largoMapa(MAPAS[2]), p = MAPAS[2].pits[0]; let cargo = 0; const e = solo((q) => { if (q.vuelta === 3 && !cargo && q.gas > 0 && q.dist > L * 2 + p[0] - 900) q.gas = 0.001; if (q.gas <= 0 && !q.pit) { q.x = 1300; q.vol = 0; } if (q.pit === 2) { cargo = 1; return q.gas >= 60 && q.pitT % 4 === 0 ? sim.NITRO : 0; } if (cargo && !q.pit) q.x = 0; return 0; });
  assert.ok(cargo, 'entró a pits ya sin gasolina'); assert.equal(e.motivo, 'meta', 'y terminó la carrera');
  const m = solo((q) => { if (q.vuelta < 5) q.gas = 100; else if (q.gas > 0 && q.dist > L * 5 - 1200) q.gas = 0.001; return 0; }); assert.ok(m.motivo === 'meta' && m.gas === 0, 'cruza la meta despacio si estaba cerca');
}
{ // los pits se avisan cuando la gasolina no llega a la meta; si ya cargaste lo que falta, no molestan más
  let antes = 0, despues = 0, primera = 0, cargo = false; jugar(12, { modo: 1, destreza: 1, pista: 2 }, (q) => { if (q.pit === 3) cargo = true; if (q.vidas === 3 && sim.pidePits(q)) { if (q.vuelta === 1) primera += 1; else if (cargo) despues += 1; else antes += 1; } }); assert.ok(antes > 60 && !primera && !despues, `avisos de pits: ${primera} en la primera vuelta, ${antes} antes de cargar, ${despues} después`);
}
{ // dos rivales que llegan juntos: antes quien salió más atrás; si salieron del mismo lugar, al azar
  const e = solo((q) => { q.gas = 100; for (const r of q.rivales) Object.assign(r, { estado: 2, t: 99, lado: 1 }); return 0; }, { auto: 0 }), sale = e.orden.filter((k) => k !== sim.JUGADOR).map((k) => e.rivales.find((q) => q.k === k)); assert.ok(sale.every((q) => q.z === sale[0].z), 'todos quedaron parados en el mismo punto'); assert.ok(sale.every((q, i) => !i || sale[i - 1].salio > q.salio), 'gana el desempate quien empezó más atrás');
}
{ // la versión 1 (las reglas del estreno) da siempre lo mismo: así se ven y se cobran las partidas que se jugaron con ella. Los resultados salieron del juego publicado el 23-dic-2026.
  const chofer = (semilla, { S = sim1, modo = 1, copa = 0, auto = 1, mapa = 0, para = true, carril = 280 } = {}) => {
    const e = S.crear(semilla), prep = S.preparacion({ modo, copa, auto, mapa }), ent = []; let ult = 0;
    while (!e.fin) {
      let a = 0; const f = e.fase;
      if (f === 'listo') a = prep[e.cifras.length] || 0; else if (f !== 'carrera' && f !== 'cuenta') a = e.faseT % 25 === 24 && f !== 'llegada' ? S.SEGUIR : 0; else if (f === 'carrera' && e.pit === 2) a = e.gas >= 72 && e.pitT % 5 === 0 ? S.NITRO : 0;
      else if (f === 'carrera' && !e.pit) {
        const M = MAPAS[e.mapa], L = largoMapa(M), d = ((e.dist % L) + L) % L, p = M.pits[0], quiere = para && e.gas < 45 && d > p[0] - 1500 && d < p[0] + 1700, meta = quiere ? 1300 : carril, A = AUTOS[e.auto];
        const vol = Math.round(Math.max(-8, Math.min(8, (meta - e.x) / 45 - e.lat / 3 + ((curvaEn(M, e.dist + e.vel * 3) * e.vel) / 140 / A.giro) * 8))); if (e.turbo >= 100 && e.paso % 40 === 0 && !quiere) a = S.NITRO; else if (vol !== ult && e.paso % 3 === 0) { ult = vol; a = S.VOLANTE + vol; }
      } else ult = 0;
      if (a) ent.push([e.paso, a]); S.avanzar(e, a);
    }
    return { e, ent };
  };
  for (const [s, op, espera] of [[101, { auto: 1, mapa: 0 }, [4929, 24, 22, 'meta', [13], [4450]]], [202, { auto: 0, mapa: 1 }, [5259, 14, 16, 'meta', [18], [4780]]], [303, { auto: 5, mapa: 2 }, [1213, 2, 18, 'vidas', [30], [0]]], [404, { auto: 4, mapa: 3, carril: -280 }, [2111, 2, 17, 'vidas', [30], [0]]], [505, { auto: 3, mapa: 4, para: false }, [3892, 2, 20, 'gasolina', [30], [0]]],
    [606, { auto: 2, mapa: 5, copa: 1 }, [5148, 5, 10, 'meta', [27], [4669]]], [808, { modo: 0, auto: 1, para: false }, [4579, 2, 12, 'gasolina', [30], [0]]], [1, { modo: 0, auto: 3 }, [15164, 91, 58, 'meta', [12, 8, 12], [4445, 4262, 4485]]], [4, { modo: 0, auto: 4 }, [9195, 62, 47, 'vidas', [7, 25, 20], [4245, 0, 0]]]]) {
    const { e, ent } = chofer(s, op); assert.deepEqual([e.paso, e.puntos, e.rebases, e.motivo, e.lugares, e.tiempos], espera, `la versión 1 cambió (semilla ${s}): las partidas del estreno ya no se repetirían igual`); assert.equal(foto(simular(sim1, s, ent)), foto(e));
  }
  // la versión 2 (del 24 al 25-dic-2026) también se repite igual, aunque los rivales de ahora sean otros
  for (const [s, op, espera] of [[101, { auto: 1, mapa: 0 }, [2, 5587, 7, 12, [24], [1, 0, 5, 2, 8]]], [202, { auto: 0, mapa: 4, copa: 1 }, [2, 5050, 6, 10, [25], [2, 1, 7, 3, 0]]], [1, { modo: 0, auto: 3 }, [2, 15198, 59, 56, [12, 12, 10], [1, 4, 0, 2, 6]]], [7, { modo: 0, auto: 2 }, [2, 15408, 55, 57, [16, 13, 9], [1, 0, 2, 8, 13]]], [12, { modo: 0, auto: 5, copa: 1 }, [2, 9993, 46, 60, [14, 25, 8], [1, 0, 3, 2, 12]]]]) {
    const { e, ent } = chofer(s, { S: sim2, ...op }); assert.deepEqual([e.v, e.paso, e.puntos, e.rebases, e.lugares, e.ordenG.slice(0, 5)], espera, `la versión 2 cambió (semilla ${s})`); assert.equal(foto(simular(sim2, s, ent)), foto(e));
  }
}
assert.deepEqual(AUTOS.map((a) => a.puntos), [100, 100, 102, 105, 115, 130], 'velocidades que pidió Cristian'); assert.deepEqual(AUTOS.filter((a) => a.rebufo === 3).map((a) => a.id), ['quetzal'], 'solo el más caro junta 3 puntos de rebufo'); assert.deepEqual(AUTOS.filter((a) => a.embiste).map((a) => a.id), ['mamut'], 'solo el monster embiste');

// ---------- 2. Garaje
{
  const p = G.nuevo(); assert.deepEqual([p.autos, p.auto], [['colibri'], 'colibri'], 'solo el primero es gratis'); p.neones = 899; assert.equal(G.comprar(p, 'neon').falta, 1, 'el amarillo cuesta 900'); p.cont.rebases = 100; assert.equal(G.precio(p, 'neon').cuesta, 900, 'faltan los rebufos'); p.cont.rebufos = 39; assert.equal(G.precio(p, 'neon').cuesta, 900); p.cont.rebufos = 40; assert.equal(G.precio(p, 'neon').cuesta, 810, '100 rebases y 40 rebufos: 10 % menos'); assert.equal(G.comprar(p, 'neon').cuesta, 810); assert.equal(p.auto, 'neon');
  { const m = G.mision({ ...p, cont: { ...p.cont, rebufos: 10.7 } }, G.MISIONES[0]); assert.deepEqual([m.partes, m.va, m.lista], [[['rebases', 100, 100], ['rebufos', 10, 40]], 0.625, false]); } p.neones = 0; assert.ok(G.comprar(p, 'ocelote').error, 'sin neones no se compra'); p.neones = 2000; assert.equal(G.comprar(p, 'ocelote').cuesta, 2000); assert.equal(p.neones, 0); assert.ok(G.comprar(p, 'ocelote').error, 'no se compra dos veces');
  p.cont.rebases = 1199; assert.equal(G.precio(p, 'mamut').cuesta, 15000); p.cont.rebases = 1200; assert.equal(G.precio(p, 'mamut').cuesta, 12000, 'la misión de rebases baja 20 % el monster'); p.cont.rebases = 1800; assert.equal(G.precio(p, 'quetzal').cuesta, 130000); p.cont.rebufos = 499; assert.equal(G.precio(p, 'quetzal').cuesta, 130000); p.cont.rebufos = 500; p.cont.rebases = 1499; assert.equal(G.precio(p, 'quetzal').cuesta, 130000); p.cont.rebases = 1800; assert.equal(G.precio(p, 'quetzal').cuesta, 97500, '1500 rebases y 500 rebufos bajan 25 % el más veloz');
  p.neones = 1e6; for (const id of ['jabali', 'mamut']) G.comprar(p, id); assert.equal(p.copa, 0); assert.ok(G.comprar(p, 'quetzal', 77).copa); assert.equal(p.copa, 77, 'comprar todos los autos da la copa especial');
  assert.ok(G.poner(p, 'neon', 4, 12).error, 'no te pones lo que no tienes'); assert.deepEqual(G.lookDe(G.normalizar({ ...p, look: { neon: [22, 0, 0, 0, 12, 0, 0, 0, 16] } }), 'neon'), [1, 0, 0, 0, 0, 0, 0, 0, 0], 'un garaje alterado pierde lo que no es suyo'); assert.equal(G.RANURAS[8].cosas.length, 17, 'calcomanías: ninguna y 16 más'); assert.equal(G.RANURAS.length, sim.ADORNOS, 'cada ranura viaja en la partida');
}
{ // cajas: mejores mientras más arriba; nunca repite mientras falte algo; con todo, da neones
  assert.deepEqual([1, 2, 3, 4, 10, 11, 20, 21, 30].map((n) => G.cajaDe(n)), [3, 2, 2, 1, 1, 0, 0, -1, -1]); assert.equal(G.cajaDe(1, 1), 4);
  const p = G.nuevo(); for (let k = 0; k < 400 && G.cuantasCosas(p) < G.N_ADORNOS; k += 1) { p.cajas = [[k % 5, 1 + k * 7919]]; const n = G.cuantasCosas(p), r = G.abrir(p); assert.ok(r.repetida ? r.neones > 0 : G.cuantasCosas(p) === n + 1, 'cada caja da algo'); } { // ORO y LEYENDA traen monedas siempre; sin nada nuevo, cualquier caja paga la repetida y un bono
    const lleno = G.nuevo(); lleno.cosas = G.RANURAS.map((q) => q.cosas.map((c, k) => (c[1] >= 0 ? k : -1)).filter((k) => k >= 0));
    for (let tipo = 0; tipo < 5; tipo += 1) for (let k = 1; k < 60; k += 1) { const M = G.CAJAS[tipo].monedas; for (const base of [G.nuevo(), G.normalizar(lleno)]) { base.cajas = [[tipo, k * 7919]]; const a = G.abrir(base); assert.equal(base.neones, a.neones); assert.equal(base.cont.ganados, a.neones); assert.equal(a.neones, a.monedas + a.paga + a.bono); assert.ok(M ? a.monedas >= M[0] && a.monedas <= M[1] : a.monedas === 0); assert.deepEqual([a.paga, a.bono], a.repetida ? [G.REPETIDA[a.rareza], G.CAJAS[tipo].bono] : [0, 0]); } assert.ok(G.abrir({ ...G.normalizar(lleno), cajas: [[tipo, k]] }).neones > 0, 'nunca te vas sin nada'); }
  }
  assert.ok(G.cuantasCosas(p) > 88, `las cajas llegan a dar casi todo: ${G.cuantasCosas(p)}/${G.N_ADORNOS}`); assert.ok(G.abrir(p).error);
}
{ // premio, casco y una partida se cobra una sola vez
  const p = G.nuevo(), x = { modo: 0, copa: 0, auto: 'colibri', lugar: 1, lugares: [1, 2, 1], pistas: ['costa', 'noche', 'feria'], tiempos: [4000, 4100, 4200], vuelta: 700, campeon: true, eliminado: false, rebases: 80, rebufos: 5, embestidas: 0 }, r = G.cobrar(p, x, 55, 9); assert.equal(r.neones, 1000 + 150 + 100 + 150); assert.ok(r.casco && p.casco === 9, 'el primer campeonato da el casco dorado'); assert.equal(p.cajas.length, 1); assert.ok(G.cobrar(p, x, 55).repetida); assert.ok(!G.cobrar(p, x, 56).casco, 'el casco se gana una vez'); assert.ok(G.cobrar(p, { ...x, auto: 'quetzal' }, 57).error, 'no cobras con un auto que no tienes'); assert.ok(G.cuadra(p) && !G.cuadra({ ...p, neones: 99999 }), 'cuadra detecta neones inventados');
}

// ---------- 3. Garaje en la cuenta: servidor real, base falsa
process.env.RETO_SECRETO = 'x'.repeat(40); process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k'; process.env.SUPABASE_ANON_KEY = 'a';
const filas = [], U1 = '11111111-1111-1111-1111-111111111111', U2 = '22222222-2222-2222-2222-222222222222', U3 = '33333333-3333-3333-3333-333333333333'; let base = true, demora = 0; const progresos = new Map();
const filtrar = (q) => filas.filter((f) => [...q.entries()].every(([k, v]) => !['usuario_id', 'juego', 'ranura', 'version'].includes(k) || String(f[k]) === v.replace(/^eq\./, ''))), cols = (f, s) => (s ? Object.fromEntries(s.split(',').map((c) => [c, f[c]])) : f);
globalThis.fetch = async (url, op = {}) => {
  const resp = (s, x) => ({ ok: s < 400, status: s, json: async () => x, text: async () => JSON.stringify(x) }), u = new URL(url), q = u.searchParams, m = op.method || 'GET'; if (demora) await new Promise((r) => setTimeout(r, demora)); if (!base) return resp(500, { message: 'caída' });
  if (u.pathname === '/auth/v1/user') { const id = /^Bearer tok-(.+)$/.exec(op.headers.Authorization || ''); return id ? resp(200, { id: id[1] }) : resp(401, {}); }
  if (u.pathname === '/rest/v1/progreso') { if (m === 'GET') { const f = progresos.get(q.get('usuario_id').slice(3)); return resp(200, f ? [{ estado: f }] : []); } const n = JSON.parse(op.body); progresos.set(n.usuario_id, n.estado); return resp(201, []); }
  if (u.pathname === '/rest/v1/marcas' && m === 'GET') return resp(200, [{ id: 1, usuario_id: U1, juego: 'ruta-neon', puntos: 1 }]); if (u.pathname !== '/rest/v1/guardados') return resp(200, []); if (m === 'GET') return resp(200, filtrar(q).map((f) => cols(f, q.get('select')))); if (m === 'PATCH') { const r = filtrar(q); r.forEach((f) => Object.assign(f, JSON.parse(op.body))); return resp(200, r.map((f) => cols(f, q.get('select')))); }
  const n = JSON.parse(op.body); if (filas.some((f) => f.usuario_id === n.usuario_id && f.juego === n.juego && f.ranura === n.ranura)) return resp(201, []); filas.push(n); return resp(201, [cols(n, q.get('select'))]);
};
const { default: progreso } = await import('../api/progreso.js'), { default: enviar } = await import('../api/partida/enviar.js'), { emitirPartida } = await import('../api/_lib/firma.js'), { nube } = await import('../api/_lib/nube.js');
const llamar = async (fn, body, id) => { const r = { code: 0, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = JSON.parse(JSON.stringify(b)); return this; }, setHeader() {} }; await fn({ method: 'POST', headers: id ? { authorization: `Bearer tok-${id}` } : {}, query: {}, body }, r); return r.body; }, pedir = (id, accion, datos = {}) => llamar(progreso, { accion, temporada: G.TEMPORADA, ...datos }, id);
const telefono = (id, mem = {}) => { const ctx = { mem, senal: true, ninos: false, telefono: { leer: (k, d) => (k in mem && mem[k] !== null ? JSON.parse(JSON.stringify(mem[k])) : d), escribir: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)); } }, plata: () => 50, cuenta: () => (id ? { id, nombre: 'Ana' } : null), pedir: async (a, d) => (ctx.senal ? pedir(id, a, d) : null) }; return ctx; }, rato = (ms) => new Promise((r) => setTimeout(r, ms));
{
  const viejo = { ...G.nuevo(), v: 1, neones: 4321, autos: ['colibri', 'neon', 'ocelote'], auto: 'ocelote', cont: { ...G.nuevo().cont, campeonatos: 6, carreras: 18, ganados: 6321 } }; filas.push({ usuario_id: U1, juego: 'ruta-neon', ranura: 'garaje', datos: JSON.stringify(viejo), version: 7 }); const deAntes = JSON.stringify(filas[0]);
  const a = await pedir(U1, 'ruta-leer'); assert.ok(a.activo && a.nuevo && a.garaje.neones === 0, 'temporada nueva: todos empiezan de cero'); assert.deepEqual(a.garaje.autos, ['colibri']); const pg = await pedir(U1, 'ruta-leer', { temporada: undefined }); assert.ok(!pg.nuevo && pg.garaje.neones === 4321 && pg.garaje.auto === 'ocelote', 'una página de antes sigue viendo el suyo'); assert.ok((await pedir(U1, 'ruta-comprar', { auto: 'quetzal' })).error, 'sin neones no compra');
  const t = emitirPartida('ruta-neon', 'libre', 3, 20), { e, ent } = jugar(t.semilla, { destreza: 1, auto: 0 }), manda = (id, x = {}) => llamar(enviar, { token: t.token, entradas: ent, puntos: e.puntos, ...x }, id);
  assert.ok(!(await manda(U1, { puntos: e.puntos + 50 })).valido, 'un puntaje inflado no pasa'); assert.equal((await pedir(U1, 'ruta-leer')).garaje.neones, 0, 'y no cobra'); const v = await manda(U1), gana = v.garaje.r.neones; assert.ok(v.valido && gana > 0, `el servidor paga el campeonato: ${gana} neones`); assert.equal(v.garaje.garaje.cont.rebases, e.rebases); assert.ok(v.progreso.xp > 0 && !v.progreso.insignias.some((i) => i.id === 'podio' || i.id === 'record-semana'), 'sin tabla no hay insignias de podio');
  assert.ok((await manda(U1)).garaje.r.repetida, 'la misma partida no se cobra dos veces'); const g = (await pedir(U1, 'ruta-leer')).garaje; assert.equal(g.neones, gana); assert.equal((await pedir(U2, 'ruta-leer')).garaje.neones, 0, 'cada cuenta tiene su garaje');
  const tq = emitirPartida('ruta-neon', 'libre', 3, 20), q = jugar(tq.semilla, { destreza: 1, auto: 5 }), vq = await llamar(enviar, { token: tq.token, entradas: q.ent, puntos: q.e.puntos }, U1); assert.ok(vq.garaje.r.error, 'correr con un auto que no tienes no paga');
  { // una partida empezada con las reglas del estreno se valida con ellas aunque ya haya otras
    const t1 = emitirPartida('ruta-neon', 'libre', 1, 20), x = sim1.crear(t1.semilla), l = []; const prep = sim1.preparacion({ modo: 0, auto: 1 }); while (!x.fin) { const a = x.fase === 'listo' ? prep[x.cifras.length] || 0 : 0; if (a) l.push([x.paso, a]); sim1.avanzar(x, a); } const U4 = '44444444-4444-4444-4444-444444444444', r = await llamar(enviar, { token: t1.token, entradas: l, puntos: x.puntos }, U4); assert.ok(r.valido && r.version === 1 && r.garaje.r.neones > 0, 'la versión 1 también se cobra'); assert.equal((await pedir(U4, 'ruta-leer')).garaje.neones, 0, 'pero en su temporada: la nueva empieza de cero'); assert.equal((await pedir(U4, 'ruta-leer', { temporada: 1 })).garaje.neones, r.garaje.r.neones);
  }
  if (g.cajas.length) { const c = await pedir(U1, 'ruta-abrir', { caja: 0 }); assert.ok(c.r.nombre && c.garaje.cajas.length === g.cajas.length - 1); const look = [...G.lookDe(c.garaje, 'colibri')]; look[c.r.ranura] = c.r.n; assert.deepEqual((await pedir(U1, 'ruta-vestir', { auto: 'colibri', look })).garaje.look.colibri, look); } assert.ok((await pedir(U1, 'ruta-vestir', { auto: 'colibri', look: [23, 11, 8, 7, 12, 10, 6, 7, 16] })).error, 'no viste lo que no tiene');
  const f = filas.find((x) => x.usuario_id === U1 && x.ranura === G.LUGAR); f.datos = JSON.stringify({ ...JSON.parse(f.datos), neones: 9000 }); demora = 3; const dos = await Promise.all([pedir(U1, 'ruta-comprar', { auto: 'ocelote' }), pedir(U1, 'ruta-comprar', { auto: 'jabali' })]); demora = 0; assert.ok(dos.every((x) => !x.error)); const fin = (await pedir(U1, 'ruta-leer')).garaje; assert.equal(fin.neones, 2000, 'dos compras a la vez se cobran las dos'); assert.equal(fin.autos.length, 3); assert.equal(JSON.stringify(filas[0]), deAntes, 'lo de la temporada pasada no se toca ni se borra');
  { // el casco y la copa salen al perfil de Genesis: solo ganados, se ven en el perfil público y nadie los inventa
    const { coleccionDe } = await import('../api/_lib/coleccion.js'), { conColeccion } = await import('../api/_lib/querencia.js'), { vitrinaDe } = await import('../comun/vitrina.js'); const repisa = async (id) => vitrinaDe(conColeccion(progresos.get(id) || {}, await coleccionDe(id))).decoracion;
    assert.ok((await pedir(U1, 'ruta-perfil', { trofeo: 'copa' })).error, 'la copa sin ganar no sale'); assert.ok((await pedir(U1, 'ruta-perfil', { trofeo: 'constructor' })).error); assert.deepEqual(await coleccionDe(U1), []);
    const d = JSON.parse(f.datos); f.datos = JSON.stringify({ ...d, casco: 20446, copa: 20447 }); const antes = progresos.get(U1); if (antes) antes.vitrina = { decoracion: ['otro', null, null, null, null, null], arma: 'x' };
    const r1 = await pedir(U1, 'ruta-perfil', { trofeo: 'casco' }); assert.ok(r1.r.puesto && r1.garaje.perfil.casco > 0 && r1.garaje.casco === 20446, 'sale al perfil y se queda en el juego'); await pedir(U1, 'ruta-perfil', { trofeo: 'casco' }); await pedir(U1, 'ruta-perfil', { trofeo: 'copa' });
    const v = await repisa(U1); assert.deepEqual(v.filter(Boolean).map((o) => o.dibujo.tipo), ['ruta-casco', 'ruta-copa'], 'cada uno una vez, en el primer lugar vacío'); assert.ok(v[1].nombre === 'Casco dorado' && /Persever Z/.test(v[1].descripcion)); assert.equal(progresos.get(U1).vitrina.arma, 'x', 'no toca lo demás');
    progresos.get(U1).vitrina.decoracion = Array(6).fill('lleno'); f.datos = JSON.stringify({ ...JSON.parse(f.datos), perfil: {} }); const r2 = await pedir(U1, 'ruta-perfil', { trofeo: 'copa' }); assert.ok(!r2.error && r2.r.puesto === false && (await coleccionDe(U1)).length === 1, 'con la repisa llena queda entre tus objetos');
    assert.deepEqual(G.normalizar({ ...G.nuevo(), perfil: { casco: 5, otro: 1 } }).perfil, {}, 'sin trofeo no hay perfil'); assert.equal((await coleccionDe(U2)).length, 0);
    const libre = banco(telefono(null)); await libre.cargar(); libre.p.casco = 1; assert.ok(libre.llevar('casco').error && /CUENTA/.test(libre.avisa) && !libre.p.perfil.casco, 'sin cuenta lo dice');
    f.datos = JSON.stringify(d);
  }
  for (const ranura of ['garaje', G.LUGAR]) { let r = null; await nube({ body: { accion: 'nube-escribir', juego: 'ruta-neon', ranura, datos: '{}', base: 0 } }, { status(c) { r = c; return this; }, json() { return this; } }, { id: U1 }); assert.ok(r >= 400, 'el garaje no se puede escribir desde el teléfono'); }
}

// ---------- 4. El teléfono: se ve al instante y luego lo confirma el servidor
{
  const A = telefono(U1), a = banco(A); await a.cargar(); assert.equal(a.p.autos.length, 3); assert.equal(a.elegir('ocelote').auto, 'ocelote'); assert.equal(a.p.auto, 'ocelote', 'se ve de una vez'); await rato(10); const B = telefono(U1), b = banco(B); await b.cargar(); assert.equal(b.p.auto, 'ocelote', 'otro teléfono con la misma cuenta ve el mismo garaje');
  A.senal = false; a.elegir('colibri'); await rato(10); assert.equal(a.p.auto, 'ocelote', 'sin señal vuelve a lo confirmado'); assert.ok(a.avisa); const C = telefono(U1, A.mem); C.senal = false; const c = banco(C); await c.cargar(); assert.equal(c.p.autos.length, 3, 'sin señal se ve el garaje guardado');
  const S = telefono(null), s = banco(S), { e } = jugar(77, { destreza: 1 }); await s.cargar(); const r = s.cobrar({ e, semilla: 77, conCuenta: false, envio: Promise.resolve(null) }); assert.ok(r.r.neones > 0 && s.p.neones === r.r.neones); const N = telefono(U3, S.mem), n = banco(N); await n.cargar(); assert.equal(n.p.neones, r.r.neones, 'lo jugado sin cuenta pasa a la cuenta nueva'); const otro = banco(telefono(U2, S.mem)); await otro.cargar(); assert.equal(otro.p.neones, 0, 'y pasa una sola vez');
  { const mem = { 'genesis.rutaneon.garaje': { ...G.nuevo(), neones: 5000, autos: ['colibri', 'neon', 'jabali'] } }, foto0 = JSON.stringify(mem), v = banco(telefono(null, mem)); await v.cargar(); assert.deepEqual([v.p.neones, v.p.autos], [0, ['colibri']], 'lo guardado en el teléfono también empieza de cero'); assert.equal(JSON.stringify({ 'genesis.rutaneon.garaje': mem['genesis.rutaneon.garaje'] }), foto0, 'sin borrar lo de antes'); }
}

// ---------- 5. Todas las pantallas se dibujan y todos los sonidos se programan bien (con un reloj que no empieza en cero)
class Nodo { constructor(c) { this.c = c; } connect(x) { assert.ok(x, 'conexión a nada'); return x; } disconnect() {} }
const par = () => { const v = (...l) => { for (const n of l) assert.ok(Number.isFinite(n), `parámetro de sonido inválido: ${l}`); }; return { value: 0, setValueAtTime: v, setTargetAtTime: v, linearRampToValueAtTime: v, exponentialRampToValueAtTime(a, t) { v(a, t); assert.ok(a > 0, 'rampa exponencial a cero'); } }; };
class Fuente extends Nodo { constructor(c) { super(c); this.frequency = par(); this.playbackRate = par(); this.detune = par(); this.ini = false; } start(t = 0) { assert.ok(!this.ini && Number.isFinite(t) && t >= 0); this.ini = true; this.c.notas += 1; } stop(t) { assert.ok(this.ini, 'se detuvo un sonido antes de empezarlo'); assert.ok(Number.isFinite(t)); } }
class Audio { constructor() { this.currentTime = 0; this.sampleRate = 22050; this.notas = 0; this.destination = new Nodo(this); } nodo(o) { return Object.assign(new Nodo(this), o); } createGain() { return this.nodo({ gain: par() }); } createBiquadFilter() { return this.nodo({ frequency: par(), Q: par(), gain: par() }); } createDynamicsCompressor() { return this.nodo({ threshold: par(), knee: par(), ratio: par(), attack: par(), release: par() }); } createStereoPanner() { return this.nodo({ pan: par() }); } createConvolver() { return this.nodo({}); } createDelay() { return this.nodo({ delayTime: par() }); } createOscillator() { return new Fuente(this); } createBufferSource() { return new Fuente(this); } createBuffer(n, l) { const d = Array.from({ length: n }, () => new Float32Array(l)); return { duration: l / 22050, getChannelData: (k) => d[k] }; } }
{
  const B = await import('../juegos/ruta-neon/arte/almacen.js'); B.enSincronia(true); const D = await import('../juegos/ruta-neon/dibujo.js'), M = await import('../juegos/ruta-neon/arte/marco.js'), { AJ } = await import('../juegos/ruta-neon/arte/ajustes.js'), g = { fillRect() {}, save() {}, restore() {}, fillText() {} }, au = new Audio(); M.configurar(1);
  const mem = { [`genesis.rutaneon.${G.LUGAR}`]: { ...G.nuevo(), neones: 2400, cajas: [[3, 99], [0, 5]], cont: { ...G.nuevo().cont, campeonatos: 9, titulos: 1, ganados: 9000 } } }, v = D.vestibulo(telefono(null, mem)); let sale = null, ms = 733000; v.abrir().then((x) => { sale = x; }); await rato(5); const cuadros = (n) => { for (let k = 0; k < n; k += 1) { ms += 33; au.currentTime += 0.033; v.dibujar(g, ms); v.sonar(au); } };
  const toca = (x, y, n = 6) => { v.puntero('baja', x, y, 1); cuadros(1); v.puntero('sube', x, y, 1); cuadros(n); };
  cuadros(3); toca(180, 512); assert.equal(v.V.pantalla, 'menu'); for (const p of ['ajustes', 'ayuda', 'misiones', 'rapida', 'campeonato', 'garaje']) { v.V.ir(p); cuadros(6); } toca(14 + 56 * 2 + 26, 460); toca(180, 526); toca(180, 526); assert.ok(v.V.banco.p.autos.includes('ocelote'), 'comprar en el garaje'); toca(180, 526); assert.equal(v.V.pantalla, 'taller'); cuadros(4); for (let r = 0; r < G.RANURAS.length; r += 1) { v.V.ranura = r; v.V.prueba = { r, n: G.RANURAS[r].cosas.length - 1 }; cuadros(3); } v.V.prueba = null;
  v.V.ir('cajas'); cuadros(4); toca(180, 526, 50); assert.ok(v.V.sale && v.V.sale.nombre, 'la caja se abre'); toca(180, 460); assert.ok(v.V.sale.puesta, 'lo que salió se puede poner'); toca(180, 520); assert.equal(v.V.sale, null); v.V.ir('campeonato'); cuadros(4); toca(180, 555); await rato(0); assert.equal(sale.length, 22, 'la parrilla recibe las 22 cifras'); v.pagando(); cuadros(2);
  for (const [sem, op, de] of [[3, { destreza: 1, auto: 1 }, 'fiesta o cierre'], [9, { quieto: true }, 'eliminado']]) {
    const nb = au.notas; let k = 0; const { e } = jugar(sem, op, (q) => { k += 1; au.currentTime += 1 / 60; D.sonar(q, au); if (k % 90 === 0 || (q.faseT < 90 && k % 30 === 0 && q.fase !== 'carrera')) { D.dibujar(g, q, {}, '', 0.5); assert.ok(D.rotulos(q) !== undefined); } }); assert.ok(au.notas > nb + 400, `la partida suena (${de})`);
    const c = D.clips(e); assert.equal(c.length, 1 + e.lugares.length); assert.equal(c[0].desde, e.inicios[0], 'el video del campeonato empieza en la primera carrera'); assert.ok(c.every((x) => x.hasta > x.desde && x.hasta <= e.paso)); assert.ok(D.resumen(e).length > 8); D.dibujar(g, e, {}, '', 0); D.sello(g, e);
    let visto = false; const cobra = v.terminar({ e, semilla: sem, conCuenta: false, envio: Promise.resolve(null) }).then(() => { visto = true; }); await rato(2); cuadros(60); toca(v.V.cobro.r.caja >= 0 ? 280 : 180, 590); await cobra; assert.ok(visto && v.V.pantalla === 'menu', 'al terminar vuelve al menú del juego'); cuadros(4); v.V.ir('recuerdo'); cuadros(4); v.volver(); assert.equal(v.V.pantalla, 'menu');
  }
  { // en la cuenta, el botón de la derecha es ARRANCA y no NITRO (en las repeticiones del estreno sigue siendo NITRO); se dibuja y suena la aguja, el toque a tiempo, el adelantado y el que no llega
    for (const [S, toca, larga] of [[sim, 14, 3], [sim, 90, 2], [sim, 0, 0], [sim1, 5, 3]]) { const e = S.crear(31), vistos = new Set(); for (const a of S.preparacion({ modo: 1, auto: 0, mapa: 0 })) S.avanzar(e, a); while (e.fase === 'previa') S.avanzar(e, S.SEGUIR); while (e.fase === 'cuenta' || e.carreraT < 70) { const r = D.rotulos(e); vistos.add(r ? r[S.NITRO] : 'NITRO'); S.avanzar(e, toca && e.fase === 'cuenta' && e.cuentaT === toca ? S.NITRO : 0); au.currentTime += 1 / 60; D.sonar(e, au); if (e.paso % 11 === 0) D.dibujar(g, e, {}, '', 0.5); }
      assert.equal(e.largada, larga); assert.deepEqual([...vistos], S === sim ? ['ARRANCA', 'NITRO'] : ['NITRO']); }
  }
  { // seco: se dibuja y suena el auto avanzando despacio, con las reglas actuales y con las del estreno
    for (const S of [sim, sim1]) { let k = 0, visto = 0; const e = S.crear(31); for (const a of S.preparacion({ modo: 1, auto: 1, mapa: 0 })) S.avanzar(e, a); while (e.fase !== 'llegada') { if (e.fase === 'carrera') { e.x = 0; e.lat = 0; if (e.vuelta === 2 && e.gas > 0) e.gas = Math.min(e.gas, 0.01); } S.avanzar(e, e.fase === 'previa' ? S.SEGUIR : 0); au.currentTime += 1 / 60; D.sonar(e, au); if (e.fase === 'carrera' && e.gas <= 0 && (k += 1) % 9 === 0) { D.dibujar(g, e, {}, '', 0.5); visto += 1; } } assert.equal(e.motivo, 'gasolina'); assert.ok(visto > 3); }
  }
  D.pausa.dibujar(g, sim.crear(1), 1000, 0); AJ.musica = 0; AJ.efectos = 0; D.sonar(jugar(5, { modo: 1, destreza: 0.5 }).e, au); D.sonar(sim.crear(1), null);
}
{ // música: compases completos y con instrumentos que existen
  const { TEMAS, compas, instrumentosDe } = await import('../juegos/ruta-neon/musica.js'), { SINTES } = await import('../juegos/ruta-neon/sintes.js'); assert.equal(MAPAS.filter((m) => TEMAS[m.id]).length, 6, 'cada pista tiene su tema');
  for (const [id, T] of Object.entries(TEMAS)) { for (const [i] of instrumentosDe(T)) assert.ok(SINTES[i], `${id}: falta ${i}`); for (let n = 0; n < 48; n += 1) for (const en of [1, 2]) for (const q of compas(T, n, en, n > 30 ? 1 : 0)) { assert.ok(q.p >= 0 && q.p < (T.pasos || 16), `${id}: nota fuera del compás`); assert.ok(SINTES[q.i] && q.v > 0 && (q.m === null || (q.m > 20 && q.m < 110)), `${id}: ${JSON.stringify(q)}`); } }
}
{ // código tragado por un comentario puesto a media línea: no da error, solo desaparece algo de la pantalla (24-dic-2026: el título del sorteo)
  const { readdirSync, readFileSync } = await import('node:fs'), raiz = new URL('../fuentes/ruta-neon/', import.meta.url), malas = [];
  for (const f of readdirSync(raiz, { recursive: true }).map(String).filter((x) => x.endsWith('.js'))) readFileSync(new URL(f.replaceAll('\\', '/'), raiz), 'utf8').split('\n').forEach((l, i) => { const k = l.search(/\s\/\/ /); if (k > 0 && l.slice(0, k).trim() && /(^|[\s;})])(const|let) \w+ = |\w\([^()]*\);|\)\s*=>\s*[{(]/.test(l.slice(k))) malas.push(`${f}:${i + 1}`); });
  assert.deepEqual(malas, [], 'hay código dentro de un comentario');
}
assert.equal(revisar('ruta-neon'), '', 'lo publicado corresponde a fuentes/ruta-neon');
console.log('ruta-neon ok · puntos y empates, ases, arranque, nitro en recta, ahorro, freno, gasolina por cuadros, reglas del estreno, pits, garaje, cajas, misiones, cuenta con dos teléfonos, trampas, pantallas, sonido y música'); process.exit(0);
