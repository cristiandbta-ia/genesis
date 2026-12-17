// Niveles, experiencia e insignias (módulo puro que usan el teléfono y el servidor).
import { xpTotal, nivelDe, etapaDe, COLECCIONABLES, porId, estadoVacio, registrarPartida, registrarEnLinea, registrarVisita, registrarActividad, unir, otorgar, corregirHistoricas, premioDeTemporada, premioDeLugar, registrarPremioTemporada, XP, anotarUltimo, MAX_ULTIMOS, rolDe, personajeDe, sumarProyecto, registrarCompraBazar, puntosDeRoles, ROLES, PERSONAJES, TITULOS, etiquetaDe, PASES, puedeComprarPase, comprarPase, vistaPase, guiaDeRoles } from '../comun/progreso.js';
const ok = (c, m) => { if (!c) throw new Error(m); };
// Curva: 1–7 fácil, 8–20 explorador, 21–42 coleccionista; cada nivel cuesta más que el anterior.
ok(xpTotal(8) < 300 && xpTotal(21) < 2000 && xpTotal(42) > 10000, `curva fuera de rango ${xpTotal(8)} ${xpTotal(21)} ${xpTotal(42)}`);
for (let n = 2; n < 60; n += 1) ok(xpTotal(n + 1) - xpTotal(n) >= xpTotal(n) - xpTotal(n - 1), `nivel ${n} más barato que el anterior`);
ok(nivelDe(0).nivel === 1 && nivelDe(xpTotal(8)).nivel === 8 && nivelDe(xpTotal(8) - 1).nivel === 7, 'nivelDe no respeta los cortes');
ok(etapaDe(1) === 'Novato' && etapaDe(8) === 'Explorador' && etapaDe(21) === 'Coleccionista' && etapaDe(43) === 'Leyenda', 'etapas');
// Coleccionables: ids únicos, sin fechas del año, 60/30/10 aproximado.
ok(new Set(COLECCIONABLES.map((b) => b.id)).size === COLECCIONABLES.length, 'ids repetidos');
ok(!COLECCIONABLES.some((b) => /navidad|año nuevo|anio/i.test(`${b.id} ${b.nombre}`)), 'quedan insignias de fechas del año');
ok(COLECCIONABLES.length === 187, `hay ${COLECCIONABLES.length} insignias`);
// Una partida: moneda, primera partida, primera vez en el juego.
const s = estadoVacio();
let r = registrarPartida(s, { juego: 'salto', e: { puntos: 70 }, modo: 'libre', fecha: '2026-12-15', hora: 12 });
const ids = r.insignias.map((b) => b.id);
ok(['primera', 'jugar-salto', 'primera-moneda', 'salto-bronce', 'salto-plata'].every((id) => ids.includes(id)) && !ids.includes('salto-oro'), 'insignias de la primera partida: ' + ids);
ok(r.xp === XP.moneda + r.insignias.reduce((t, b) => t + b.xp, 0), 'la XP no suma lo ganado');
r = registrarPartida(s, { juego: 'salto', e: { puntos: 5 }, modo: 'libre', fecha: '2026-12-15', hora: 12 });
ok(!r.insignias.some((b) => b.id === 'primera'), 'repitió una insignia');
// Moneda dorada vale 30 XP; 5 seguidas del mismo juego dan bono.
r = registrarPartida(s, { juego: 'salto', e: { puntos: 5 }, modo: 'reto', fecha: '2026-12-15', hora: 12 });
ok(r.detalle.some(([t, x]) => /dorada/i.test(t) && x === 30), 'moneda dorada sin sus 30 XP');
registrarPartida(s, { juego: 'salto', e: { puntos: 5 }, modo: 'libre', fecha: '2026-12-15', hora: 12 });
r = registrarPartida(s, { juego: 'salto', e: { puntos: 5 }, modo: 'libre', fecha: '2026-12-15', hora: 12 });
ok(r.detalle.some(([t]) => /5 partidas seguidas/.test(t)), 'sin bono de 5 seguidas');
// Visita: una por día, multiplicada por la racha con tope.
ok(registrarVisita(s, '2026-12-15').xp === 1 && registrarVisita(s, '2026-12-15').xp === 0 && registrarVisita(s, '2026-12-16').xp === 2, 'visita y racha');
for (let d = 17; d <= 30; d += 1) registrarVisita(s, `2026-12-${d}`);
ok(registrarVisita(s, '2026-12-31').xp === XP.rachaTope, 'la racha de visitas no tiene tope');
// En línea: el bono de partida en línea solo con 2 o más personas; solo contra la máquina da el de práctica.
{ const d = registrarEnLinea(estadoVacio(), { juego: 'banda', personas: 1, fecha: '2026-12-15', hora: 12 }).detalle;
  ok(!d.some(([t]) => /Partida en línea/.test(t)) && d.some(([t, x]) => /Práctica/.test(t) && x === XP.practica), 'en línea solo dio bono o no dio práctica'); }
r = registrarEnLinea(s, { juego: 'banda', personas: 4, anfitrion: true, logros: ['banda-primero', 'inventada'], fecha: '2026-12-15', hora: 12 });
ok(r.detalle.some(([, x]) => x === XP.enLinea) && r.insignias.some((b) => b.id === 'cuarteto') && r.insignias.some((b) => b.id === 'banda-primero'), 'partida en línea de 4');
// Actividad y unir: unir solo pasa insignias fáciles de jugar.
ok(registrarActividad(s, 'ver-repeticion', '2026-12-15').insignias[0].id === 'ver-repeticion', 'ver repetición');
const cuenta = estadoVacio(); const u = unir(cuenta, { insignias: { primera: 'x', 'salto-oro': 'x', 'historico-1': 'x' } }, '2026-12-15');
ok(cuenta.insignias.primera && !cuenta.insignias['salto-oro'] && !cuenta.insignias['historico-1'] && u.xp > 0, 'unir pasó insignias que no debía');
ok(porId.primera.grupo === 'jugar', 'grupo');
// Temporada: el 3º vale unas 50 veces el 3º semanal, y el 1º se lleva las 5 insignias de temporada.
// Semana: el último lugar recibe 210 monedas, 20 XP y 1 dorada, y cada escalón sube suave.
for (let l = 1; l <= 30; l += 1) { const p = premioDeLugar(l); ok(p && p.monedas >= 210 && p.doradas >= 1 && p.xp >= 20, `premio semanal del lugar ${l}`); }
ok(!premioDeLugar(31), 'premio semanal fuera del top 30');
for (let l = 2; l <= 30; l += 1) { const a = premioDeLugar(l - 1); const b = premioDeLugar(l); ok(b.monedas <= a.monedas && (b.monedas === a.monedas || b.monedas >= 0.75 * a.monedas) && (b.xp === a.xp || b.xp >= 0.75 * a.xp), `la escalera semanal baja de golpe en el lugar ${l}`); }
// Temporada: monedas al menos 70 veces la primera tabla, 10 doradas o más para todo el top 100, XP que baja suave.
{ const antes = (l) => (l === 1 ? 3500 : l === 2 ? 2500 : l === 3 ? 1750 : l <= 10 ? 1000 : l <= 25 ? 500 : l <= 50 ? 250 : 100);
  for (let l = 1; l <= 100; l += 1) { const p = premioDeTemporada(l); ok(p && p.monedas >= 70 * antes(l) && p.doradas >= 10, `premio del lugar ${l}`); }
  ok(!premioDeTemporada(101), 'premio fuera del top 100');
  for (let l = 2; l <= 100; l += 1) { const a = premioDeTemporada(l - 1).xp; const b = premioDeTemporada(l).xp; ok(b <= a && (b === a || b >= 0.8 * a), `la XP baja de golpe en el lugar ${l}`); } }
{ const x = estadoVacio(); const r = registrarPremioTemporada(x, { juego: 'torre', lugar: 1, nombreTemporada: 'Temporada 1', fecha: '2026-12-15' });
  ok(['temporada-100', 'temporada-10', 'temporada-5', 'temporada-3', 'temporada-1'].every((id) => x.insignias[id]) && r.xp >= 7500, 'premio de temporada del 1º'); }
// Corrección: las del top histórico que se dieron al entrar a la tabla se quitan con su XP (una sola vez).
{
  const x = estadoVacio(); otorgar(x, ['primera', 'cuenta', 'nombre'], '2026-12-15'); const base = x.xp;
  x.insignias['historico-1'] = 'x'; x.insignias['historico-3'] = 'x'; x.xp += porId['historico-1'].xp + porId['historico-3'].xp;
  ok(corregirHistoricas(x) && x.xp === base && !x.insignias['historico-1'] && x.insignias.primera, 'no quitó bien las históricas');
  ok(!corregirHistoricas(x), 'la corrección corrió dos veces');
}
// Rol: lo que más hace cada cuenta.
{ const u = estadoVacio(); for (const j of ['torre', 'salto', 'torre', 'ritmo', 'a', 'b', 'c', 'd']) anotarUltimo(u, j);
  ok(u.ultimos.length === MAX_ULTIMOS && u.ultimos[0] === 'd' && u.ultimos.filter((x) => x === 'torre').length === 1, 'últimos juegos: el más reciente primero y sin repetir: ' + u.ultimos);
  const v = estadoVacio(); registrarPartida(v, { juego: 'salto', e: { puntos: 1 }, modo: 'libre', fecha: '2026-12-16' }); registrarEnLinea(v, { juego: 'galactica', personas: 1, fecha: '2026-12-16' });
  ok(v.ultimos.join() === 'galactica,salto', 'jugar anota el juego en los últimos: ' + v.ultimos); }
{ ok(rolDe(estadoVacio()) === 'jugador', 'rol de una cuenta nueva');
  // Jugador ya no sube por jugar mucho: 300 partidas sueltas no le ganan a 2 libros terminados.
  ok(rolDe({ ...estadoVacio(), partidas: 300, cont: { libros: { terminados: 2 } } }) === 'lector', 'jugar muchas partidas no debe sumar al rol de Jugador');
  ok(rolDe({ ...estadoVacio(), cont: { ventas: 3, compras: 2, libros: { comprados: 2 } } }) === 'mecenas', 'vender y comprar debe dar Mecenas');
  ok(rolDe({ ...estadoVacio(), cont: { libros: { comprados: 4 } } }) === 'lector', 'comprar libros ya es de Lector');
  ok(rolDe({ ...estadoVacio(), cont: { hypes: 2, participaciones: 1, compras: 1 } }) === 'inversionista', 'dar Hype y comprar participaciones debe dar Inversionista');
  ok(rolDe({ ...estadoVacio(), cont: { qa: 3, hypes: 1 } }) === 'qa', 'QA: 5 por error confirmado');
  ok(rolDe({ ...estadoVacio(), partidas: 60, mejorRachaJuego: 7, cont: { seguidas5: 6, diasRacha: 6, libros: { terminados: 2 } } }) === 'jugador', 'las rachas sí suman al rol de Jugador');
  { const s = estadoVacio(); for (let k = 0; k < 10; k += 1) registrarPartida(s, { juego: 'torre', e: { puntos: 1 }, modo: 'libre', fecha: '2026-12-14' });
    registrarPartida(s, { juego: 'salto', e: { puntos: 1 }, modo: 'libre', fecha: '2026-12-15' }); registrarPartida(s, { juego: 'salto', e: { puntos: 1 }, modo: 'libre', fecha: '2026-12-16' });
    ok(s.cont.seguidas5 === 2 && s.cont.diasRacha === 2 && s.mejorRachaJuego === 3, `rachas para el rol: ${s.cont.seguidas5} bloques de 5, ${s.cont.diasRacha} días en racha`); }
  ok(rolDe({ ...estadoVacio(), partidas: 10, cont: { libros: { terminados: 3, comprados: 3 } } }) === 'lector', 'rol de quien lee');
  ok(rolDe({ ...estadoVacio(), partidas: 40, cont: { publicadas: 1 } }) === 'escritor', 'una obra publicada de antes cuenta como libro');
  ok(rolDe({ ...estadoVacio(), cont: { artePublicado: 1, posts: 3 } }) === 'creador' && personajeDe('creador') === 'Elfo bardo', 'arte y publicaciones: Creador de contenido (Elfo bardo)');
  ok(rolDe({ ...estadoVacio(), doradas: 10, cont: { premiosSemana: 1 } }) === 'competitivo' && personajeDe('competitivo') === 'Caza demonios', 'doradas y premios: Competitivo (Caza demonios)');
  { const lider = { ...estadoVacio(), cont: { proyectosLider: 1, etapasLider: 2 } }; const miembro = { ...estadoVacio(), cont: { equipos: 3 } };
    ok(rolDe(lider) === 'desarrollador' && personajeDe('desarrollador', lider) === 'Mago', 'quien dirige un proyecto es Mago');
    ok(rolDe(miembro) === 'desarrollador' && personajeDe('desarrollador', miembro) === 'Constructor del reino', 'quien está en el equipo de otro es Constructor del reino'); }
  { const s2 = estadoVacio(); for (let k = 0; k < 3; k += 1) sumarProyecto(s2, 'wishProy', 7); sumarProyecto(s2, 'comentProy', 7); sumarProyecto(s2, 'wishProy', 8);
    ok(s2.cont.wishProy.length === 2 && rolDe(s2) === 'interesado' && personajeDe('interesado') === 'Visionario', 'Interesado: cada proyecto cuenta una vez'); }
  ok(rolDe({ ...estadoVacio(), insignias: { 'rol-streamer': '2026-12-16' } }) === 'streamer' && personajeDe('streamer') === 'Señor de los Dragones', 'Streamer');
  ok(personajeDe('jugador') === 'Ninja' && personajeDe('qa') === 'Juez' && personajeDe('lector') === 'Alma elemental' && personajeDe('escritor') === 'Árbol sabio' && personajeDe('inversionista') === 'Criador de bestias' && personajeDe('mecenas') === 'Mercader del desierto' && personajeDe('coleccionista') === 'Paladín' && personajeDe('espectador') === 'Vidente', 'personajes de los roles');
  ok(Object.keys(ROLES).every((k) => PERSONAJES[k]), 'cada rol tiene personaje');
  { const ins = (k) => Object.fromEntries(Array.from({ length: k }, (_, i) => [`x${i}`, '2026-12-01']));
    ok(puntosDeRoles({ ...estadoVacio(), insignias: ins(29) }).coleccionista === 0 && puntosDeRoles({ ...estadoVacio(), insignias: ins(30) }).coleccionista === 30, 'Coleccionista: 1 por insignia desde las 30');
    const b = estadoVacio(); registrarCompraBazar(b, 'comun'); registrarCompraBazar(b, 'poco-comun'); registrarCompraBazar(b, 'rara'); registrarCompraBazar(b, 'especial');
    ok(puntosDeRoles(b).coleccionista === 20 + 5 + 10 + 100 && b.cont.compras === 4 && rolDe(b) === 'coleccionista', `Coleccionista: compras del Bazar con rareza (${puntosDeRoles(b).coleccionista})`);
    const m = estadoVacio(); registrarCompraBazar(m, 'magnifica'); registrarCompraBazar(m, 'legendaria');
    ok(puntosDeRoles(m).coleccionista === 10 + 120000 + 1200, 'Coleccionista: única y magnífica'); }
  ok(rolDe({ ...estadoVacio(), cont: { 'ver-repeticion': 5 } }) === 'espectador', 'Espectador: repeticiones vistas');
  ok(Object.keys(TITULOS).length === 6 && TITULOS.pro === 'PRO' && !TITULOS.elite, 'títulos');
  ok(etiquetaDe('fundador', 'C') === 'Fundador · Élite C' && etiquetaDe(null, 'S') === 'Élite S' && etiquetaDe(null, null) === '', 'etiqueta de título y élite'); }
// Pase de batalla común: 5 misiones, cada una paga poco; las 5 dan la insignia del pase.
{
  const s = estadoVacio(); const f = '2026-12-16';
  ok(registrarPartida(s, { juego: 'salto', e: { puntos: 40 }, modo: 'libre', fecha: f }).monedas === 0 && !vistaPase(s), 'sin pase no hay misiones');
  ok(!puedeComprarPase(s, 'comun') && puedeComprarPase(s, 'raro'), 'comprar el pase común sí, uno que no existe no');
  const compra = comprarPase(s, 'comun', f); ok(compra.insignias.some((b) => b.id === 'tienda'), 'la primera compra en la Tienda da su insignia');
  ok(puedeComprarPase(s, 'comun'), 'un pase a la vez');
  let monedas = 0; const juega = (juego, e) => { monedas += registrarPartida(s, { juego, e, modo: 'libre', fecha: f }).monedas; };
  juega('salto', { puntos: 29 }); ok(vistaPase(s).misiones.find((m) => m.id === 'arcade-3').avance === 1 && !vistaPase(s).misiones.find((m) => m.id === 'salto-30').hecha, 'avance de partidas y meta de Salto');
  juega('salto', { puntos: 31 }); juega('meteoros', { puntos: 10, oleada: 3 });
  ok(monedas === 2 * PASES.comun.misiones.length - 4, `tres misiones pagan monedas: ${monedas}`);
  juega('ritmo', { puntos: 5, seccion: 3 }); ok(vistaPase(s).misiones.find((m) => m.id === 'ritmo-4').hecha, 'sección 4 de Ritmo');
  const r = registrarEnLinea(s, { juego: 'galactica', personas: 1, fecha: f }); monedas += r.monedas;
  ok(vistaPase(s).completo === f && s.insignias['pase-comun'] && r.insignias.some((b) => b.id === 'pase-comun') && monedas === 10, 'completar el pase da la insignia');
  ok(!puedeComprarPase(s, 'comun'), 'con el pase completo puedes comprar otro');
  {
    const g = estadoVacio(); g.cont.posts = 60; // 2 por publicación = 120 puntos de Creador de contenido
    const r = otorgar(g, [], f);
    ok(g.insignias['senda-creador'] && r.insignias.some((b) => b.id === 'senda-creador'), 'llegar a Adepto en un rol da su insignia de senda');
    const guia = guiaDeRoles(g).find((x) => x.rol === 'creador');
    ok(guia.rango === 'Adepto' && guia.siguiente === 'Maestro' && guia.misiones.length === 4 && guia.misiones[1].llevas === 60, 'la guía muestra rango, siguiente y misiones');
  }
  {
    const a = estadoVacio(); const antes = puntosDeRoles(a);
    comprarPase(a, 'comun', f); const d = puntosDeRoles(a);
    ok(d.coleccionista - antes.coleccionista === 5 && d.mecenas - antes.mecenas === 6, 'comprar un pase común suma 5 a Coleccionista y 6 a Mecenas');
    const b = estadoVacio(); const r0 = puntosDeRoles(b); comprarPase(b, 'rara', f); const r2 = puntosDeRoles(b);
    ok(r2.coleccionista - r0.coleccionista === 15 && r2.mecenas - r0.mecenas === 16, 'un pase raro suma además su rareza (10) a los dos roles');
  }
  ok(['poco-comun', 'rara', 'epica', 'legendaria', 'mitica', 'magnifica'].every((x) => porId[`pase-${x}`] && porId[`pase-${x}`].pronto), 'insignias de pase por rareza');
  { const s = estadoVacio(); registrarVisita(s, '2026-12-10'); registrarVisita(s, '2026-12-11'); s.protectores = 2; registrarVisita(s, '2026-12-14');
    ok(s.rachaVisita === 3 && s.protectores === 0, `2 protectores cubren 2 días sin entrar: racha ${s.rachaVisita}, quedan ${s.protectores}`);
    const v = estadoVacio(); registrarVisita(v, '2026-12-10'); v.protectores = 1; registrarVisita(v, '2026-12-13');
    ok(v.rachaVisita === 1 && v.protectores === 1, 'con 1 protector y 2 días sin entrar la racha se corta y el protector se guarda'); }
  { const s = estadoVacio(); s.insignias = {}; const r = registrarCompraBazar(s, 'mitica', '2026-12-16');
    ok(r.insignias.some((b) => b.id === 'obj-mitica') && s.insignias['obj-mitica'] && !s.insignias['obj-mitica-5'], 'un objeto mítico no dio su logro');
    for (let i = 0; i < 4; i += 1) registrarCompraBazar(s, 'mitica', '2026-12-16');
    ok(s.insignias['obj-mitica-5'] && puntosDeRoles(s).coleccionista >= 5 * 12000 && puntosDeRoles(s).mecenas >= 5 * 120, 'cinco míticos: logro y puntos de rol');
    const v = estadoVacio(); v.cont.rarezas = { especial: 1, unica: 1 }; const p = puntosDeRoles(v).coleccionista;
    ok(p === 100 + 1200, `rarezas viejas (especial, única) cuentan como épica y legendaria: ${p}`); }
}
console.log(`progreso ok · nivel 8 = ${xpTotal(8)} XP, 21 = ${xpTotal(21)}, 42 = ${xpTotal(42)} · ${COLECCIONABLES.length} insignias`);
