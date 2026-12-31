// Pantalla completa: todo juego avanzado (de página propia) carga el módulo compartido y se puede abrir desde el ícono de Inicio del iPhone.
import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
const lee = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const AVANZADOS = ['juegos/ruta-neon', 'multi/querencia', 'multi/ajedrez', 'multi/descerebrados', 'multi/mazmorras'];
for (const j of AVANZADOS) assert.match(lee(`${j}/index.html`), /<script type="module" src="\/comun\/pantalla-completa\.js"><\/script>/, `${j} no carga la pantalla completa`);
for (const p of ['', 'mesa/', 'juegos/carrera/', 'multi/vitral/', ...AVANZADOS.map((j) => `${j}/`)]) {
  const h = lee(`${p}index.html`);
  for (const t of ['rel="manifest" href="/manifest.webmanifest"', 'name="apple-mobile-web-app-capable" content="yes"', 'viewport-fit=cover']) assert.ok(h.includes(t), `${p || 'salón'} sin ${t}`);
}
const m = JSON.parse(lee('manifest.webmanifest')); assert.equal(m.display, 'standalone'); assert.equal(m.scope, '/');
for (const i of m.icons) assert.ok(existsSync(new URL(`..${i.src}`, import.meta.url)), i.src);
// Descerebrados la pide por su cuenta: si el módulo también la pidiera, se gastaría dos veces el mismo toque.
assert.match(lee('multi/descerebrados/index.html'), /<body data-llena="propia">/);
console.log('pantalla completa: ok');
