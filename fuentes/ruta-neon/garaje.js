// Persever Z · garaje: neones (el dinero del juego), autos comprados, adornos, cajas, misiones y trofeos. Funciones puras: las usan igual
// el teléfono y el servidor, que vuelve a jugar cada partida y paga el premio en la cuenta. Nada se compra con dinero real.
// Tiempos medidos con el piloto (unos 13 campeonatos por hora): OCELOTE a los 20 min, JABALÍ a los 40, MAMUT a la hora y cuarto
// y QUETZAL entre las 4 y las 5 h (con su descuento y corriendo la Copa Leyenda con el MAMUT). Medido el 26-dic-2026, abriendo todas las cajas.
import { azar } from '../motor.js';
import { AUTOS, MAPAS } from './datos.js';

// Temporada del garaje. Al subirla, todos empiezan de cero: cuenta y teléfono usan un lugar nuevo para guardar. Lo de antes no se borra (sirve de respaldo).
// 1: estreno (23-dic-2026) · 2: puntos de 30 a 1, solo COLIBRÍ gratis (24-dic-2026).
export const TEMPORADA = 2, LUGAR = `garaje${TEMPORADA}`;
export const RAREZAS = ['COMÚN', 'POCO COMÚN', 'RARA', 'ESPECIAL', 'ÚNICA', 'MAGNÍFICA'];
export const REPETIDA = [20, 40, 80, 150, 300, 600]; // neones que da una pieza que ya tenías
// Adornos por ranura, en el orden en que viajan en la partida. [nombre, rareza]; rareza -1 = de todos desde el principio. El número de cada uno es su lugar en la lista: solo se agregan al final.
export const RANURAS = [
  { id: 'pintura', nombre: 'PINTURA', cosas: [['CIAN', -1], ['AMARILLO', -1], ['MAGENTA', -1], ['ROJO', -1], ['VIOLETA', -1], ['BLANCO', -1], ['NARANJA', 0], ['VERDE', 0], ['AZUL', 0], ['ROSA', 0], ['GRAFITO', 0], ['MENTA', 1], ['LIMÓN', 1], ['VINO', 1],
    ['COBRE', 1], ['ATARDECER', 2], ['AURORA', 2], ['JADE', 2], ['OBSIDIANA', 3], ['CROMO', 3], ['CAMALEÓN', 4], ['ORO PURO', 4], ['GALAXIA', 5], ['ARCOÍRIS', 5]] },
  { id: 'vinil', nombre: 'VINIL', cosas: [['LISO', -1], ['DOBLE FRANJA', 0], ['LATERAL', 0], ['CUADROS', 0], ['RAYO', 1], ['ESTRELLAS', 1], ['FLAMAS', 2], ['GRECA', 2], ['OCELOTE', 2], ['SARAPE', 3], ['PAPEL PICADO', 3], ['PLUMAS', 4], ['CIRCUITO', 4]] },
  { id: 'rines', nombre: 'RINES', cosas: [['PLATA', -1], ['NEGROS', 0], ['BLANCOS', 0], ['ROJOS', 0], ['LIMA NEÓN', 1], ['CIAN NEÓN', 2], ['MAGENTA NEÓN', 2], ['DORADOS', 2], ['ARCOÍRIS', 4]] },
  { id: 'aleron', nombre: 'ALERÓN', cosas: [['DE SERIE', -1], ['SIN ALERÓN', 0], ['COLA DE PATO', 0], ['GT', 1], ['DOBLE', 2], ['ALETA', 2], ['ALAS', 3], ['TURBINA', 4]] },
  { id: 'techo', nombre: 'TECHO', cosas: [['NADA', -1], ['ANTENA', 0], ['TAXI', 0], ['TABLAS', 0], ['SOMBRERO', 1], ['CACTUS', 1], ['CRESTA', 2], ['PATITO', 2], ['PIÑATA', 2], ['CUERNOS', 3], ['CALAVERA', 3], ['CORONA', 4], ['AJOLOTE', 5]] },
  { id: 'neon', nombre: 'LUZ DE PISO', cosas: [['APAGADA', -1], ['CIAN', 0], ['MAGENTA', 0], ['LIMA', 0], ['ÁMBAR', 0], ['VIOLETA', 1], ['ROJA', 1], ['HIELO', 1], ['DORADA', 2], ['LATIDO', 3], ['ARCOÍRIS', 4]] },
  { id: 'flama', nombre: 'FLAMA', cosas: [['AZUL', -1], ['NARANJA', 0], ['VERDE', 1], ['ROSA', 1], ['VIOLETA', 2], ['DORADA', 3], ['ARCOÍRIS', 5]] },
  { id: 'humo', nombre: 'HUMO', cosas: [['BLANCO', -1], ['ROSA', 0], ['CIAN', 0], ['AMARILLO', 0], ['VIOLETA', 1], ['VERDE', 1], ['ATARDECER', 2], ['ARCOÍRIS', 3]] },
  { id: 'calca', nombre: 'CALCOMANÍA', cosas: [['NINGUNA', -1], ['HOT ROD', 0], ['TRIBAL', 0], ['GARRAS', 0], ['NÚMERO 10', 0], ['FUEGO AZUL', 1], ['FUEGO VERDE', 1], ['FUEGO ROSA', 1], ['CORAZÓN', 1], ['FUEGO NEGRO', 2], ['SERPIENTE', 2], ['HUESOS', 2], ['FUEGO FANTASMA', 3], ['TORMENTA', 3], ['ÁNIMAS', 4],
    ['FUEGO VIVO', 4], ['FÉNIX', 5]] }, // de la 12 en adelante se mueven solas
];
export const N_ADORNOS = RANURAS.reduce((s, r) => s + r.cosas.filter((c) => c[1] >= 0).length, 0);

// Precio de cada auto. El primero es tuyo desde el principio. Misiones: qué contadores pide cada una (todos) y cuánto baja el precio.
export const PRECIOS = { colibri: 0, neon: 900, ocelote: 2000, jabali: 5000, mamut: 15000, quetzal: 130000 };
export const MISIONES = [
  { id: 'primeros', auto: 'neon', nombre: 'PRIMEROS PASOS', pide: { rebases: 100, rebufos: 40 }, baja: 10 }, // unos 2 campeonatos, lo mismo que juntar sus 900 neones
  { id: 'rebases', auto: 'mamut', nombre: 'REBASA', pide: { rebases: 1200 }, baja: 20 }, // cerca de 1 h de juego
  { id: 'rebufos', auto: 'quetzal', nombre: 'DOMINA LA RUTA', pide: { rebases: 1500, rebufos: 500 }, baja: 25 }, // 25-dic-2026: antes, 1300 rebufos
];
// Lo que paga cada copa. PREMIOS: neones por lugar en el campeonato (con 30, 25 y 20 autos: del 21.º al 30.º son los eliminados). EXTRA_PODIO: por cada podio en una carrera.
// PUESTOS: qué caja toca, [hasta qué lugar, número de caja]. La primera lista es la Copa Neón y la segunda, la Leyenda: cada lugar paga más del doble que el mismo en la Neón, y más mientras más arriba.
export const PREMIOS = [[1000, 750, 600, 500, 440, 390, 350, 320, 290, 270, 250, 235, 220, 205, 190, 175, 160, 150, 140, 130, 90, 85, 80, 75, 70, 55, 50, 45, 40, 35],
  [3500, 2500, 1900, 1550, 1320, 1150, 1000, 900, 800, 730, 670, 620, 570, 530, 490, 450, 410, 380, 350, 325, 225, 210, 200, 185, 175, 135, 125, 110, 100, 85]];
export const EXTRA_PODIO = [[150, 100, 60], [450, 300, 180]], PUESTOS = [[[1, 3], [3, 2], [10, 1], [20, 0]], [[1, 5], [3, 4], [6, 3], [10, 2], [20, 1]]];
// Cajas: mejores mientras más arriba terminas (hasta el lugar 20). suerte: de cada 100, cuántas salen de cada rareza. monedas: las tres mejores traen además neones,
// de tantos a tantos. bono: lo que se suma a REPETIDA cuando la caja no trae nada nuevo.
export const CAJAS = [
  { id: 'madera', nombre: 'CAJA DE MADERA', suerte: [60, 28, 10, 2, 0, 0], bono: 40 },
  { id: 'bronce', nombre: 'CAJA DE BRONCE', suerte: [40, 34, 18, 6, 2, 0], bono: 80 },
  { id: 'plata', nombre: 'CAJA DE PLATA', suerte: [18, 34, 28, 14, 5, 1], bono: 150 },
  { id: 'oro', nombre: 'CAJA DE ORO', suerte: [0, 24, 36, 24, 12, 4], bono: 250, monedas: [150, 300] },
  { id: 'leyenda', nombre: 'CAJA DE LEYENDA', suerte: [0, 0, 36, 34, 20, 10], bono: 500, monedas: [400, 800] }, // solo en la Copa Leyenda, 2.º y 3.º
  { id: 'mitica', nombre: 'CAJA MÍTICA', suerte: [0, 0, 0, 40, 35, 25], bono: 1000, monedas: [1000, 1600] }, // solo para quien gana la Copa Leyenda
];
export const cajaDe = (lugar, copa = 0) => (PUESTOS[copa].find(([hasta]) => lugar <= hasta) || [0, -1])[1]; // -1: no te toca
export const material = (n) => CAJAS[n].nombre.replace(/^CAJA (DE )?/, ''); // «ORO», «MÍTICA»: para rótulos chicos
// Una caja ganada se guarda como [número, semilla]. La MÍTICA va como [4, semilla, 1]: una página o un servidor de antes, que no la conocen, la leen como de LEYENDA en vez de borrarla.
const MITICA = 5, guardada = (n, semilla) => (n === MITICA ? [4, semilla, 1] : [n, semilla]);
export const tipoCaja = ([n, , mejor]) => (n === 4 && mejor ? MITICA : n);

// Los dos trofeos, con lo que dice de ellos el perfil de Genesis. perfil: { casco: día, copa: día } = cuándo lo llevaste a tu perfil.
export const TROFEOS = { casco: ['Casco dorado', 'Casco dorado de Persever Z: ganó su primer campeonato.'], copa: ['Copa de la colección', 'Copa de la colección de Persever Z: tiene los 6 autos.'] };
const idAuto = (id) => AUTOS.some((a) => a.id === id), ent = (x, max = 1e9) => Math.max(0, Math.min(max, Math.floor(Number(x) || 0)));
export const CONTADORES = ['campeonatos', 'titulos', 'leyendas', 'podios', 'carreras', 'ganadas', 'rebases', 'rebufos', 'embestidas', 'ganados'];
const lookVacio = (id) => { const l = new Array(RANURAS.length).fill(0); l[0] = (AUTOS.find((a) => a.id === id) || AUTOS[0]).color; return l; };
export function nuevo() {
  return { v: TEMPORADA, neones: 0, auto: 'colibri', autos: ['colibri'], look: {}, cosas: RANURAS.map(() => []), cajas: [], casco: 0, copa: 0, cont: Object.fromEntries(CONTADORES.map((k) => [k, 0])), mejor: {}, semillas: [], perfil: {} };
}
// Deja un garaje guardado en forma: campos completos, solo cosas que existen y nada puesto que no sea tuyo.
export function normalizar(x) {
  const p = nuevo(); if (!x || typeof x !== 'object') return p;
  p.neones = ent(x.neones); p.casco = ent(x.casco); p.copa = ent(x.copa); for (const k of CONTADORES) p.cont[k] = ent(x.cont && x.cont[k]);
  for (const id of Array.isArray(x.autos) ? x.autos : []) if (idAuto(id) && !p.autos.includes(id)) p.autos.push(id);
  RANURAS.forEach((r, k) => { const l = x.cosas && Array.isArray(x.cosas[k]) ? x.cosas[k] : []; p.cosas[k] = [...new Set(l.map((n) => ent(n, 99)))].filter((n) => r.cosas[n] && r.cosas[n][1] >= 0).sort((a, b) => a - b); });
  for (const c of (Array.isArray(x.cajas) ? x.cajas : []).slice(0, 60)) if (Array.isArray(c) && CAJAS[ent(c[0])]) p.cajas.push(guardada(tipoCaja([ent(c[0]), 0, c[2]]), ent(c[1], 4294967295) || 1));
  for (const m of MAPAS) { const r = x.mejor && x.mejor[m.id]; if (Array.isArray(r)) p.mejor[m.id] = [ent(r[0], 30), ent(r[1], 99999), ent(r[2], 99999)]; } // [mejor lugar, mejor tiempo, mejor vuelta]
  for (const k of Object.keys(TROFEOS)) if (p[k] && x.perfil && ent(x.perfil[k])) p.perfil[k] = ent(x.perfil[k]);
  p.semillas = (Array.isArray(x.semillas) ? x.semillas : []).map((n) => ent(n, 4294967295)).slice(-80);
  for (const id of p.autos) if (x.look && Array.isArray(x.look[id])) { const l = lookVacio(id); x.look[id].slice(0, RANURAS.length).forEach((n, k) => { if (tiene(p, k, ent(n, 99))) l[k] = ent(n, 99); }); p.look[id] = l; }
  if (p.autos.includes(x.auto)) p.auto = x.auto; return p;
}

export const tieneAuto = (p, id) => p.autos.includes(id);
export const tiene = (p, ranura, n) => { const c = RANURAS[ranura] && RANURAS[ranura].cosas[n]; return Boolean(c) && (c[1] < 0 || p.cosas[ranura].includes(n)); };
export const lookDe = (p, id) => p.look[id] || lookVacio(id);
// Cómo va una misión: partes = [contador, lleva, meta] de cada cosa que pide; va = de 0 a 1.
export function mision(p, m, cont = p.cont) { const partes = Object.entries(m.pide).map(([k, meta]) => [k, Math.min(meta, Math.floor(cont[k])), meta]); return { ...m, partes, va: partes.reduce((s, q) => s + q[1] / q[2], 0) / partes.length, lista: partes.every((q) => q[1] >= q[2]) }; }
export function precio(p, id) { // lo que cuesta hoy, con su descuento si ya cumpliste la misión
  const base = PRECIOS[id] || 0, m = MISIONES.find((q) => q.auto === id), baja = m && mision(p, m).lista ? m.baja : 0; return { base, baja, cuesta: Math.round((base * (100 - baja)) / 100) };
}
export const cuantasCosas = (p) => p.cosas.reduce((s, l) => s + l.length, 0);

// ---------- cambios. Cada uno modifica el garaje y devuelve lo que pasó, o { error }
export function comprar(p, id, dia = 1) {
  if (!idAuto(id)) return { error: 'Auto desconocido.' }; if (tieneAuto(p, id)) return { error: 'Ese auto ya es tuyo.' };
  const { cuesta } = precio(p, id); if (p.neones < cuesta) return { error: `Te faltan ${cuesta - p.neones} neones.`, falta: cuesta - p.neones };
  p.neones -= cuesta; p.autos.push(id); p.auto = id; const r = { auto: id, cuesta }, tinta = AUTOS.find((a) => a.id === id).color; if (!tiene(p, 0, tinta)) p.cosas[0] = [...p.cosas[0], tinta].sort((a, b) => a - b); // viene con su pintura de fábrica
  if (!p.copa && AUTOS.every((a) => tieneAuto(p, a.id))) { p.copa = dia; r.copa = true; } return r;
}
export function elegir(p, id) { if (!tieneAuto(p, id)) return { error: 'Ese auto no es tuyo.' }; p.auto = id; return { auto: id }; }
export function poner(p, id, ranura, n) { // viste un auto tuyo con algo que tienes
  if (!tieneAuto(p, id)) return { error: 'Ese auto no es tuyo.' }; if (!tiene(p, ranura, n)) return { error: 'Todavía no tienes eso.' };
  const l = [...lookDe(p, id)]; l[ranura] = n; p.look[id] = l; return { auto: id, ranura, n };
}
export function vestir(p, id, look) { if (!Array.isArray(look)) return { error: 'Falta el look.' }; for (let k = 0; k < RANURAS.length; k += 1) { const r = poner(p, id, k, ent(look[k], 99)); if (r.error) return r; } return { auto: id }; }

// Lleva un trofeo tuyo al perfil de Genesis; en la vitrina del juego se queda.
export function llevar(p, k, dia = 1) { if (!Object.hasOwn(TROFEOS, k) || !p[k]) return { error: 'Todavía no ganas ese trofeo.' }; if (!p.perfil[k]) p.perfil[k] = dia; return { trofeo: k }; }

// Abre la caja número i. Si aún te falta algo de la rareza que salió, siempre es algo nuevo; si ya lo tienes todo, da neones y un bono. ORO, LEYENDA y MÍTICA dan monedas siempre.
export function abrir(p, i = 0) {
  const caja = p.cajas[i]; if (!caja) return { error: 'No tienes cajas.' }; const tipo = tipoCaja(caja), r = azar(caja[1]); r(); r();
  let s = r() * 100, rareza = 0; const suerte = CAJAS[tipo].suerte; while (rareza < 5 && s >= suerte[rareza]) { s -= suerte[rareza]; rareza += 1; }
  const todas = []; RANURAS.forEach((q, k) => q.cosas.forEach((c, n) => { if (c[1] === rareza) todas.push([k, n]); })); const faltan = todas.filter(([k, n]) => !tiene(p, k, n)), de = faltan.length ? faltan : todas, [ranura, n] = de[Math.min(de.length - 1, Math.floor(r() * de.length))];
  p.cajas.splice(i, 1); const sale = { tipo, ranura, n, rareza, nombre: RANURAS[ranura].cosas[n][0], repetida: !faltan.length, monedas: 0, paga: 0, bono: 0, neones: 0 }, { monedas, bono } = CAJAS[tipo];
  if (faltan.length) p.cosas[ranura] = [...p.cosas[ranura], n].sort((a, b) => a - b); else { sale.paga = REPETIDA[rareza]; sale.bono = bono; }
  if (monedas) sale.monedas = Math.round((monedas[0] + r() * (monedas[1] - monedas[0])) / 10) * 10; sale.neones = sale.monedas + sale.paga + sale.bono; p.neones += sale.neones; p.cont.ganados += sale.neones; return sale;
}

// Lo que importa de una partida terminada (e es el estado final de sim.js)
export function deLaPartida(e, lugar) {
  return { modo: e.modo, copa: e.copa, auto: AUTOS[e.auto].id, lugar, lugares: [...e.lugares], pistas: e.mapas.slice(0, e.lugares.length).map((k) => MAPAS[k].id), tiempos: [...e.tiempos], vuelta: e.mejorV || 0, campeon: Boolean(e.campeon), eliminado: Boolean(e.eliminado), rebases: e.rebases, rebufos: e.rebufos, embestidas: e.embestidas };
}
// Neones de un campeonato: por el lugar final y por cada podio en sus carreras.
export function premioDe(lugar, lugares, copa = 0) { let extra = 0; for (const n of lugares) if (n <= 3) extra += EXTRA_PODIO[copa][n - 1]; return { base: PREMIOS[copa][lugar - 1] || 0, extra }; }
// Cobra una partida: neones y caja (solo campeonatos), contadores, marcas, casco del primer título y misiones que se acaban de cumplir.
export function cobrar(p, x, semilla, dia = 1) {
  if (!tieneAuto(p, x.auto)) return { error: 'Ese auto no es tuyo.' }; if (p.semillas.includes(semilla)) return { error: 'Esa partida ya se cobró.', repetida: true };
  const antes = MISIONES.map((m) => mision(p, m).lista), r = { neones: 0, desglose: [], caja: -1, casco: false, misiones: [], marcas: [] }, c = p.cont; p.semillas = [...p.semillas, semilla].slice(-80);
  c.carreras += x.lugares.length; c.ganadas += x.lugares.filter((n) => n === 1).length; c.podios += x.lugares.filter((n) => n <= 3).length; c.rebases += x.rebases; c.rebufos += x.rebufos; c.embestidas += x.embestidas;
  x.lugares.forEach((n, k) => { const id = x.pistas[k], m = p.mejor[id] || [30, 0, 0], t = x.tiempos[k] || 0, v = k === x.lugares.length - 1 ? x.vuelta : 0, nv = [Math.min(m[0], n), t && (!m[1] || t < m[1]) ? t : m[1], v && (!m[2] || v < m[2]) ? v : m[2]]; if (p.mejor[id] && (nv[0] < m[0] || nv[1] < m[1])) r.marcas.push(id); p.mejor[id] = nv; });
  if (x.modo === 0) {
    const { base, extra } = premioDe(x.lugar, x.lugares, x.copa); c.campeonatos += 1; r.desglose.push(['LUGAR', x.lugar, base]); if (extra) r.desglose.push(['PODIOS', x.lugares.filter((n) => n <= 3).length, extra]);
    r.neones = base + extra; p.neones += r.neones; c.ganados += r.neones; r.caja = cajaDe(x.lugar, x.copa); if (r.caja >= 0) p.cajas = [...p.cajas, guardada(r.caja, ((semilla ^ (c.campeonatos * 2654435761)) >>> 0) || 1)].slice(-60);
    if (x.campeon) { c.titulos += 1; if (x.copa) c.leyendas += 1; if (!p.casco) { p.casco = dia; r.casco = true; } }
  }
  MISIONES.forEach((m, k) => { if (!antes[k] && mision(p, m).lista) r.misiones.push(m.id); }); return r;
}
// La Copa Leyenda se abre al ganar tu primer campeonato.
export const abreLeyenda = (p) => p.cont.titulos > 0;

const CAJA_TOPE = Math.max(...CAJAS.map((c) => (c.monedas ? c.monedas[1] : 0) + c.bono)) + REPETIDA[5]; // lo más que puede dar una caja
const COPA_TOPE = Math.max(...PREMIOS.map((l, k) => l[0] + 3 * EXTRA_PODIO[k][0])); // y un campeonato
// Un garaje jugado sin cuenta pasa a una cuenta nueva solo si cuadra: nadie pudo gastar más de lo que dan sus campeonatos.
export function cuadra(p) {
  const c = p.cont, gastado = p.autos.reduce((s, id) => s + Math.round((PRECIOS[id] || 0) * 0.75), 0), tope = c.campeonatos * (COPA_TOPE + CAJA_TOPE);
  return c.ganados <= tope && p.neones + gastado <= c.ganados && cuantasCosas(p) + p.cajas.length <= c.campeonatos + p.autos.length - 1 && c.titulos <= c.campeonatos && c.carreras <= c.campeonatos * 3 + 4000 && c.rebases <= c.carreras * 60 && c.rebufos <= c.carreras * 40 && (!p.casco || c.titulos > 0);
}
