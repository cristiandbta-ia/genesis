// Querencia: las texturas pintadas por código y las tres opciones de gráficos están completas.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAPAS, LADO, pintarCapas, tipoDe, coordenadas } from '../multi/querencia/superficies.js';

const D = pintarCapas(); assert.equal(D.length, LADO * LADO * 4 * CAPAS.length);
CAPAS.forEach((c, n) => {
  const en = (x, y, k) => D[(n * LADO * LADO + y * LADO + x) * 4 + k]; let min = 255, max = 0;
  for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) { min = Math.min(min, en(x, y, 2)); max = Math.max(max, en(x, y, 2)); }
  // el salto en la orilla no puede ser mayor que el peor salto de adentro
  const salto = (a, b) => { let t = 0; for (let y = 0; y < LADO; y++) t += Math.abs(en(a, y, 2) - en(b, y, 2)); return t; }; let peor = 0; for (let x = 1; x < LADO; x++) peor = Math.max(peor, salto(x - 1, x));
  assert.ok(max - min > 20, `${c}: la textura salió lisa`); assert.ok(salto(LADO - 1, 0) <= peor * 1.15, `${c}: se nota el corte al repetirse`);
});
assert.equal(tipoDe('#a8743f', false, false), 'madera'); assert.equal(tipoDe('#4f86c6', true, true), 'teja'); assert.equal(tipoDe('#d9534a', false, false), 'liso', 'la camisa de Beto no es una pared');
const s = []; coordenadas([0, 0, 0, 1, 0, 0, 0, 0, 1], [0, 0, 0, 1, 0, 0, 0, 0, 1], 'madera', [.5, 0, .1], s); assert.equal(s.length, 9); assert.ok(s.every(Number.isFinite));

const leer = f => readFileSync(new URL(`../multi/querencia/${f}`, import.meta.url), 'utf8'), ef = leer('efectos.js'), html = leer('index.html');
assert.match(ef, /APAGADAS = \['rayos', 'brillo'\]/, 'luz volumétrica y rugosidad no van en Alta resolución');
assert.match(leer('juego.js'), /view\.az \+= da/, 'el suelo gira hacia donde giran los dedos'); assert.match(leer('juego.js'), /azGoal \+= Math\.PI \/ 2/, 'el botón gira como su flecha');
// Tres opciones y ningún interruptor suelto; Alta resolución viene puesta
const panel = leer('arte.js'); assert.deepEqual([...panel.matchAll(/^  \['(\w+)', '([^']+)'/gm)].map(m => m[2]), ['Bajo rendimiento', 'Clásico', 'Alta resolución']);
assert.match(ef, /nivel: 'alta'/, 'Alta resolución es la de inicio'); assert.doesNotMatch(panel, /role="switch"|URLSearchParams|medir/, 'el jugador no cambia nada por separado'); assert.doesNotMatch(leer('juego.js'), /midiendo/);
assert.match(html, /id="ar"/); assert.match(html, /id="arte"/);
for (const f of ['efectos.js', 'superficies.js', 'arte.js']) assert.doesNotMatch(leer(f), /Math\.random/, `${f}: el arte no debe mover el azar del juego`);
assert.doesNotMatch(leer('arte.js'), /genesis\.querencia/, 'el panel no toca la granja guardada');
// La pausa deja seguir o salir al Salón, y al salir se guarda antes de irse
assert.match(html, /id="pSeguir"/); assert.match(html, /id="pSalir"[^>]*>Salir al Salón</); assert.match(leer('juego.js'), /pSalir'\)\.onclick = [^\n]*save\(\);[^\n]*location\.href = '\/#salon'/);
console.log('querencia-arte ok · 11 texturas sin cortes, tres opciones de gráficos');
