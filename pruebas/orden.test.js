// Salto es la primera máquina en todo, y el orden de la lista no cambia lo que se gana.
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const { JUEGOS, RANKEABLES } = await import('../juegos/catalogo.js'); const P = await import('../comun/progreso.js');
assert.deepEqual(JUEGOS.map((j) => j.id), ['salto', 'ruta-neon', 'carrera', 'torre', 'meteoros', 'ritmo']);
assert.equal(RANKEABLES[0].id, 'salto'); assert.deepEqual(P.JUEGOS_ARCADE, RANKEABLES.map((j) => j.id), 'los Logros van en el mismo orden que las máquinas');
for (const p of ['jugar-', 'fan-']) assert.equal(P.COLECCIONABLES.find((x) => x.id.startsWith(p)).id, `${p}salto`);
assert.match(readFileSync(new URL('../index.html', import.meta.url), 'utf8'), /id="mapa-arcade">Salto, /);
console.log('orden ok · Salto primero en el catálogo, la Gran Tabla, los Logros y la portada');
