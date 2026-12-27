// Querencia: la partida guardada en el teléfono se vuelve a leer al entrar de nuevo
// (antes solo se leían las versiones 1 y 2, y como la partida es la 4, al salir a Genesis y volver empezaba de cero).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../multi/querencia/logica.js';
import * as R from '../multi/querencia/ranuras.js';

// Una partida nueva lleva la versión actual, y leerla de vuelta la conserva.
const S = L.newGame(0);
assert.equal(S.v, L.VERSION);
for (let k = 0; k < 120; k += 1) L.tick(S, 1); // dos minutos de juego
S.coins = 777; S.xp = 123; S.level = 6;
const leida = L.leerPartida(JSON.stringify({ S, dayT: .4, at: 1 }));
assert.ok(leida, 'la partida actual debe poder leerse');
assert.equal(leida.S.coins, 777); assert.equal(leida.S.xp, 123); assert.equal(leida.S.level, 6);
assert.equal(leida.dayT, .4); assert.equal(leida.S.v, L.VERSION);

// Salir y volver varias veces (guardar y leer en cadena) no pierde nada.
let texto = JSON.stringify({ S, dayT: .4, at: 1 });
for (let k = 0; k < 5; k += 1) { const d = L.leerPartida(texto); texto = JSON.stringify({ S: d.S, dayT: d.dayT, at: 1 }); }
assert.equal(L.leerPartida(texto).S.coins, 777);

// Toda versión desde la 1 hasta la actual se acepta; lo que no es una partida da null.
const S3 = L.newGame(0); S3.v = 3; S3.coins = 555; for (const k of ['cals', 'alacena', 'medallas', 'concurso']) delete S3[k];
const v3 = L.leerPartida(JSON.stringify({ S: S3, dayT: .2, at: 1 }));
assert.ok(v3, 'una partida de la versión 3 también se lee'); assert.equal(v3.S.v, L.VERSION); assert.equal(v3.S.coins, 555); assert.ok(Array.isArray(v3.S.alacena));
assert.equal(L.leerPartida(null), null);
assert.equal(L.leerPartida(''), null);
assert.equal(L.leerPartida('{roto'), null);
assert.equal(L.leerPartida(JSON.stringify({ S: { v: L.VERSION + 1 } })), null);
assert.equal(L.leerPartida(JSON.stringify({ nada: 1 })), null);

// juego.js carga con leerPartida, guarda copia de lo que no puede leer y guarda al salir por cualquier camino.
const juego = readFileSync(new URL('../multi/querencia/juego.js', import.meta.url), 'utf8');
assert.match(juego, /L\.leerPartida\(/, 'la carga debe usar leerPartida');
assert.doesNotMatch(juego, /S\.v === 1 \|\| d\.S\.v === 2\)/, 'no debe volver la condición vieja de versiones');
assert.match(juego, /\.respaldo/, 'una partida ilegible se copia antes de empezar otra');
assert.match(juego, /addEventListener\('pagehide'[^\n]*save\(\)/, 'guarda al salir de la página');
assert.match(juego, /addEventListener\('visibilitychange'[^\n]*save\(\)/, 'guarda al cambiar de app');
assert.match(juego, /setInterval\(save, *\d+\)/, 'guarda cada pocos segundos');

console.log('querencia: guardado y lectura de la partida OK');

// ===== Mis granjas: espacios con nombre =====
const mem = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }; };
const B = 'genesis.querencia', DIA = 86400000;
assert.equal(R.MIN_SEG, 90); assert.equal(R.MAX, 5); assert.equal(R.DIAS, 30);
// Una partida nueva aún no tiene nombre ni tiempo jugado; las partidas viejas reciben su tiempo al leerse.
{ const n = L.newGame(0); assert.equal(n.granja, null); assert.equal(n.jugado, 0);
  const vieja = L.newGame(0); delete vieja.jugado; delete vieja.granja; vieja.now = 300;
  const r = L.leerPartida(JSON.stringify({ S: vieja })); assert.equal(r.S.jugado, 300); assert.equal(r.S.granja, null); }
// Sin nombre no ocupa espacio.
{ const st = mem(), x = L.newGame(0); assert.equal(R.guardar(st, B, { S: x, dayT: .1, at: 1 }, 1000), false); assert.equal(R.lista(st, B, 1000).length, 0); }
// Con nombre se guarda, se lista y se vuelve a abrir con todo su progreso.
{ const st = mem(), x = L.newGame(0); x.coins = 4321; x.level = 7; x.jugado = 600; x.granja = { id: 'a1', nombre: 'Rancho Uno' };
  assert.ok(R.guardar(st, B, { S: x, dayT: .5, at: 5 }, 1000));
  const l = R.lista(st, B, 1000); assert.equal(l.length, 1); assert.equal(l[0].nombre, 'Rancho Uno'); assert.equal(l[0].nivel, 7); assert.equal(l[0].monedas, 4321);
  const p = L.leerPartida(R.cargar(st, B, 'a1', 1000)); assert.equal(p.S.coins, 4321); assert.equal(p.S.granja.nombre, 'Rancho Uno');
  // guardar otra vez la misma granja la actualiza, no la duplica
  x.coins = 5000; R.guardar(st, B, { S: x, dayT: .5, at: 6 }, 2000); assert.equal(R.lista(st, B, 2000).length, 1); assert.equal(R.lista(st, B, 2000)[0].monedas, 5000);
  // borrar
  R.borrar(st, B, 'a1'); assert.equal(R.lista(st, B, 2000).length, 0); assert.equal(st.getItem(B + '.granja.a1'), null); }
// Máximo 5: la sexta toma el lugar de la jugada hace más tiempo, y seQuitaria lo avisa antes.
{ const st = mem();
  for (let k = 1; k <= 5; k += 1) { const x = L.newGame(0); x.granja = { id: 'g' + k, nombre: 'Granja ' + k }; R.guardar(st, B, { S: x, at: k }, k * 1000); }
  assert.equal(R.lista(st, B, 6000).length, 5); assert.equal(R.seQuitaria(st, B, 6000).nombre, 'Granja 1');
  const x = L.newGame(0); x.granja = { id: 'g6', nombre: 'Granja 6' }; R.guardar(st, B, { S: x, at: 6 }, 6000);
  const l = R.lista(st, B, 6000); assert.equal(l.length, 5); assert.equal(l[0].nombre, 'Granja 6'); assert.ok(!l.some(g => g.id === 'g1')); assert.equal(st.getItem(B + '.granja.g1'), null); }
// Cada granja dura 30 días desde la última vez que se jugó; luego se borra sola.
{ const st = mem(), x = L.newGame(0); x.granja = { id: 'v', nombre: 'Vieja' }; R.guardar(st, B, { S: x, at: 1 }, 0);
  assert.equal(R.diasQuedan(R.lista(st, B, 0)[0], 0), 30);
  assert.equal(R.lista(st, B, 29 * DIA).length, 1);
  assert.deepEqual(R.limpiar(st, B, 31 * DIA), ['Vieja']); assert.equal(R.lista(st, B, 31 * DIA).length, 0); assert.equal(st.getItem(B + '.granja.v'), null);
  assert.equal(R.cargar(st, B, 'v', 31 * DIA), null); }
// Nombres: se limpian, se cortan a 24 letras y no se repiten.
assert.equal(R.limpiarNombre('  Rancho   <b>Sol</b>  '), 'Rancho bSol/b');
assert.equal(R.limpiarNombre('x'.repeat(40)).length, R.LARGO);
{ const st = mem(), x = L.newGame(0); x.granja = { id: 'r', nombre: 'Rancho' }; R.guardar(st, B, { S: x, at: 1 }, 1000);
  assert.equal(R.nombreLibre(st, B, 'rancho', 'otra', 1000), 'rancho 2'); assert.equal(R.nombreLibre(st, B, 'Rancho', 'r', 1000), 'Rancho'); assert.equal(R.nombreLibre(st, B, '   ', null, 1000), 'Mi granja'); }
assert.equal(R.hace(30e3), 'hace un momento'); assert.equal(R.hace(5 * 60e3), 'hace 5 min'); assert.equal(R.hace(3 * 3600e3), 'hace 3 h'); assert.equal(R.hace(2 * DIA), 'hace 2 días');
// El juego pide el nombre al minuto 1:30, guarda en el espacio y ofrece Mis granjas.
assert.match(juego, /S\.jugado >= R\.MIN_SEG/, 'pide el nombre al minuto 1:30');
assert.match(juego, /if \(S\.granja\) R\.guardar\(/, 'con nombre guarda en su espacio');
assert.match(juego, /openSheet\('Mis granjas'/, 'menú Mis granjas');
console.log('querencia: Mis granjas OK (5 espacios, 30 días, nombre al 1:30)');


// La fila de semillas se puede deslizar hasta la primera (trigo): centrar con justify-content deja
// las primeras fuera del alcance en iPad con un Safari que no entiende «safe center».
const pagina = readFileSync(new URL('../multi/querencia/index.html', import.meta.url), 'utf8');
for (const [, regla] of pagina.matchAll(/#tray\{([^}]*)\}/g)) assert.doesNotMatch(regla, /justify-content:[^;]*center/, 'la fila de semillas no se centra con justify-content');
assert.match(pagina, /#tray>:first-child\{margin-left:auto\}/, 'la fila de semillas se centra con márgenes');
console.log('querencia: la fila de semillas llega a la primera OK');
