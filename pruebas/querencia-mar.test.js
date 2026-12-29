// Querencia: la playa baja sin escalones y las olas suben y regresan sin saltos.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../multi/querencia/mar.js';

// La playa: plana junto a la carretera, siempre bajando hacia el mar y sin escalones
for (let x = -34; x <= 34; x += .5) {
  assert.ok(M.zDe(x, -3.25) > 3.05, `la arena que baja no toca la carretera (x ${x})`);
  let y = 0; for (let z = 3.1; z < 16; z += .1) { const h = M.alturaPlaya(x, z); assert.ok(h <= y + 1e-9 && y - h < .12, `escalón en x ${x}, z ${z.toFixed(1)}`); y = h; }
  for (let s = -3.5; s < 100; s += .5) assert.ok(M.zDe(x, s + .5) > M.zDe(x, s), 'las filas de la malla no se cruzan');
}
// Las olas: el borde sube y baja, nunca llega a la carretera y no pega saltos en el tiempo ni a lo largo de la playa
for (let x = -33; x < 34; x += 3.3) {
  let min = 9, max = -9, L0 = M.borde(x, 0).L, h0 = M.alturaMar(x, 2, 0);
  for (let t = .02; t < 120; t += .02) {
    const { L } = M.borde(x, t), h = M.alturaMar(x, 2, t); assert.ok(Math.abs(L - L0) < .16, 'el borde del agua salta'); assert.ok(Math.abs(h - h0) < .06, 'el mar salta'); assert.ok(Number.isFinite(h));
    assert.ok(Math.abs(M.borde(x + .05, t).L - L) < .35, 'el borde se corta a lo largo de la playa'); min = Math.min(min, L); max = Math.max(max, L); L0 = L; h0 = h;
  }
  assert.ok(max - min > 1.8, 'se nota que sube y baja'); assert.ok(min > -3, 'el agua se queda en la playa');
}
const v = Array.from({ length: 800 }, (_, k) => M.sonidoOla(0, 8, k * .1)); assert.ok(v.every(o => o.rompe >= 0 && o.rompe <= 1 && o.resaca >= 0 && o.resaca <= 1)); assert.ok(M.sonidoOla(0, -18, 8).rompe <= M.sonidoOla(0, 8, 8).rompe, 'en la granja se oye más lejos');
// Las mallas: mismos cortes para arena y agua
const a = M.mallaMar([[0, 9, .5]]), b = M.mallaPlaya(() => [1, 1, 1]); for (const m of [a, b]) { assert.ok(m.P.every(Number.isFinite)); assert.ok(Math.max(...m.I) < m.P.length / 3); }
assert.ok(a.I.length / 3 < 24000, 'el mar no pesa de más'); assert.equal(b.A.length, b.P.length / 3);
const E = M.pintarEspuma(); assert.equal(E.length, M.LADO_E ** 2 * 4);
const leer = f => readFileSync(new URL(`../multi/querencia/${f}`, import.meta.url), 'utf8'); assert.doesNotMatch(leer('mar.js'), /Math\.random/, 'el mar no mueve el azar del juego');
assert.match(leer('juego.js'), /if \(!A\.ctx \|\| !A\.on\) return;[^]{0,200}sonidoOla/, 'el sonido del mar respeta el botón de sonido');
console.log('querencia-mar ok · playa sin escalones, olas sin saltos,', a.I.length / 3, 'triángulos de mar y', b.I.length / 3, 'de playa');
