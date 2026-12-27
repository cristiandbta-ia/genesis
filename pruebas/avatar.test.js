// Avatares: el dibujo de cada pieza, las mezclas y que lo guardado en las cuentas siga valiendo.
import assert from 'node:assert/strict';
import { avatarSVG, normalizar, avatarInicial, alAzar, PIELES, COLORES_PELO, COLORES, CARAS, CABELLOS, SOMBREROS, CUELLOS, ROPAS } from '../comun/avatar.js';

// Las cuentas guardan el número de cada pieza: ni el orden ni la cantidad pueden cambiar sin migrar.
assert.deepEqual(CARAS, ['Alegre', 'Feliz', 'Guiño', 'Brillante', 'Decidido', 'Con lentes', 'Estrella', 'Gatuno', 'Tranquilo', 'Travieso']);
assert.deepEqual(CABELLOS, ['Corto', 'Largo', 'Coleta', 'Mohicano', 'Rizado', 'Rapado', 'Flequillo', 'Chongo']);
assert.deepEqual(SOMBREROS, ['Ninguno', 'Audífonos', 'Gorra', 'Gorra al revés', 'Gorro de lana', 'Sombrero de mago', 'Banda ninja', 'Corona', 'Orejas de gato']);
assert.deepEqual(CUELLOS, ['Ninguno', 'Bufanda', 'Collar', 'Moño', 'Pañoleta', 'Cadena']);
assert.deepEqual(ROPAS, ['Sudadera', 'Playera', 'Chamarra', 'Kimono', 'Armadura', 'Overol']);
assert.deepEqual([PIELES.length, COLORES_PELO.length, COLORES.length], [8, 10, 10]);
const guardado = { piel: 7, cara: 9, cabello: 7, cabelloColor: 9, sombrero: 8, sombreroColor: 9, cuello: 5, cuelloColor: 9, ropa: 5, ropaColor: 9, luz: 9 };
assert.deepEqual(normalizar(guardado, 'x'), guardado, 'lo guardado no cambia');
assert.deepEqual(normalizar(null, 'x'), avatarInicial('x'));

// Quita los identificadores, que cambian en cada dibujo.
const limpio = (s) => s.replace(/av\d+/g, 'u');
const revisar = (cfg) => {
  const s = avatarSVG(cfg, 'x'); const t = JSON.stringify(cfg);
  assert.ok(!/undefined|NaN|null|\[object/.test(s), `dibujo con huecos: ${t}`);
  assert.equal((s.match(/<g[ >]/g) || []).length, (s.match(/<\/g>/g) || []).length, `capas sin cerrar: ${t}`);
  const ids = [...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]); assert.equal(new Set(ids).size, ids.length, `identificadores repetidos: ${t}`);
  for (const [, id] of s.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(id), `falta ${id}: ${t}`);
  return s;
};
const base = { ...guardado, piel: 1, cara: 0, cabello: 0, sombrero: 0, cuello: 0, ropa: 0 };
for (const [k, n] of [['cara', 10], ['cabello', 8], ['sombrero', 9], ['cuello', 6], ['ropa', 6], ['piel', 8], ['cabelloColor', 10], ['ropaColor', 10], ['luz', 10]]) {
  const vistos = new Set(Array.from({ length: n }, (_, i) => limpio(revisar({ ...base, [k]: i })))); assert.equal(vistos.size, n, `${k}: cada opción se ve distinta`);
}
for (let h = 0; h < 8; h++) for (let s = 0; s < 9; s++) for (let c = 0; c < 10; c++) revisar({ ...base, cabello: h, sombrero: s, cara: c });
for (let r = 0; r < 6; r++) for (let q = 0; q < 6; q++) for (let h = 0; h < 8; h++) revisar({ ...base, ropa: r, cuello: q, cabello: h });
for (let i = 0; i < 500; i++) revisar(alAzar());
// Dos avatares en la misma página no comparten identificadores.
assert.notEqual(avatarSVG(base).match(/ id="([^"]+)"/)[1], avatarSVG(base).match(/ id="([^"]+)"/)[1]);
console.log('avatar: todo bien');
