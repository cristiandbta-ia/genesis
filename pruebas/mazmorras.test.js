// Mazmorras Maker: página propia de un solo archivo, con su salida al Salón y sin cobros ni registro.
import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
const { multiPorId } = await import('../multi/catalogo.js'); const { JUEGOS_CON_XP_EN_LINEA } = await import('../comun/progreso.js');
const j = multiPorId('mazmorras'); assert.ok(j.nombre === 'Mazmorras Maker' && j.tipo === 'solo' && j.propia && j.sinRegistro && !j.costo && !j.prueba && !JUEGOS_CON_XP_EN_LINEA.includes('mazmorras')); assert.ok(existsSync(new URL(`..${j.miniatura}`, import.meta.url)));
const html = readFileSync(new URL('../multi/mazmorras/index.html', import.meta.url), 'utf8'); assert.ok(html.includes("window.SALON='/#salon-propios'"), 'tiene cómo volver al Salón'); assert.ok(html.includes(`comun/img/juegos/mazmorras.jpg`));
for (const [, f] of html.matchAll(/<(?:link|script|img)[^>]*(?:src|href)="(\/[^"#]+\.\w+)"/g)) assert.ok(existsSync(new URL(`..${f}`, import.meta.url)), `falta ${f}`); assert.ok(!/<script[^>]+src="https?:/.test(html), 'no trae código de fuera');
console.log('mazmorras ok · un archivo, vuelve al Salón, no cobra ni guarda en la cuenta');
