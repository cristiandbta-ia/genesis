// Comprime un juego: toma el código legible de fuentes/<id>/ y escribe la versión ligera en juegos/<id>/.
//   node herramientas/comprimir.mjs ruta-neon             → comprime (la primera vez npx baja esbuild)
//   node herramientas/comprimir.mjs ruta-neon --revisar   → solo dice si lo publicado corresponde a las fuentes
import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
// Lo que se pide desde fuera del juego: el motor, el servidor, el hilo aparte y las pruebas. Todo lo demás viaja junto en unos pocos archivos (trozo-…js): menos descargas y se comprime mejor.
const ENTRADAS = { 'ruta-neon': ['sim', 'dibujo', 'garaje', 'datos', 'piloto', 'banco', 'musica', 'sintes', 'obrero', 'v1/sim', 'v1/dibujo', 'v2/sim', 'v2/dibujo', 'v3/sim', 'v3/dibujo', 'arte/almacen', 'arte/marco', 'arte/autos', 'arte/ajustes'] };
const RAIZ = fileURLToPath(new URL('../', import.meta.url)), ESBUILD = 'esbuild@0.25.0';
const lista = (dir, base = '') => readdirSync(join(dir, base)).sort().flatMap((x) => { const p = base ? `${base}/${x}` : x; return statSync(join(dir, p)).isDirectory() ? lista(dir, p) : p.endsWith('.js') ? [p] : []; });
const huella = (dir) => { const h = createHash('sha256'); for (const f of lista(dir)) h.update(f).update('\0').update(readFileSync(join(dir, f), 'utf8').replace(/\r\n/g, '\n')); return h.digest('hex'); };
export function revisar(id) { // '' si está al día; si no, qué pasa
  const de = join(RAIZ, 'fuentes', id), a = join(RAIZ, 'juegos', id), f = join(de, 'huella.json'); if (!existsSync(f)) return 'falta la huella';
  const h = JSON.parse(readFileSync(f, 'utf8')); if (h.fuentes !== huella(de)) return 'las fuentes cambiaron y falta comprimir'; if (h.publicado !== huella(a)) return 'alguien editó los .js comprimidos: el cambio va en fuentes/'; return '';
}
export function comprimir(id) {
  const de = join(RAIZ, 'fuentes', id), a = join(RAIZ, 'juegos', id), fs = lista(de), en = ENTRADAS[id];
  if (en) { for (const f of lista(a)) rmSync(join(a, f)); execFileSync('npx', ['--yes', ESBUILD, ...en.map((f) => join(de, `${f}.js`)), '--bundle', '--splitting', '--minify', '--format=esm', '--target=es2022', '--charset=utf8', '--external:*/motor.js', '--chunk-names=trozo-[hash]', `--outdir=${a}`, `--outbase=${de}`, '--log-level=warning'], { stdio: 'inherit', cwd: RAIZ }); }
  else execFileSync('npx', ['--yes', ESBUILD, ...fs.map((f) => join(de, f)), '--minify', '--format=esm', '--charset=utf8', `--outdir=${a}`, `--outbase=${de}`, '--allow-overwrite', '--log-level=warning'], { stdio: 'inherit' });
  if (!en) for (const f of lista(a)) if (!fs.includes(f)) rmSync(join(a, f));
  writeFileSync(join(de, 'huella.json'), `${JSON.stringify({ fuentes: huella(de), publicado: huella(a) }, null, 2)}\n`);
  const kb = (d) => Math.round(lista(d).reduce((n, f) => n + statSync(join(d, f)).size, 0) / 1024); console.log(`${id}: ${kb(de)} KB → ${kb(a)} KB de código`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const [id, op] = process.argv.slice(2); if (!id) { console.log('Uso: node herramientas/comprimir.mjs <id> [--revisar]'); process.exit(1); } if (op === '--revisar') { const q = revisar(id); console.log(q || 'al día'); process.exit(q ? 1 : 0); } comprimir(id); }
