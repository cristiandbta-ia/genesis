// Querencia: la partida guardada en el teléfono se vuelve a leer al entrar de nuevo
// (antes solo se leían las versiones 1 y 2, y como la partida es la 4, al salir a Genesis y volver empezaba de cero).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../multi/querencia/logica.js';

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
