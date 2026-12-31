// Génesis en computadora: quién anda por el sitio (servidor), y que el teléfono no cargue nada de comun/pc/.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
process.env.SUPABASE_URL = 'https://sb.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'k'; process.env.SUPABASE_ANON_KEY = 'p';
const id = (n) => `${String(n).repeat(8)}-1111-1111-1111-111111111111`; const [ANA, BETO, NINO] = [1, 2, 3].map(id);
const ahora = Date.now(); const hace = (min) => new Date(ahora - min * 60e3).toISOString();
let presencia = [{ usuario_id: NINO, visto: hace(0) }, { usuario_id: ANA, visto: hace(1), juego: 'salto' }, { usuario_id: BETO, visto: hace(300) }];
const T = {
  perfiles: [[ANA, 'Ana', 'adulto'], [BETO, 'Beto', 'adulto'], [NINO, 'Leo', 'nino']].map(([i, nombre_visible, tipo]) => ({ id: i, nombre_visible, tipo })),
  progreso: [{ usuario_id: ANA, xp: 500, avatar: { cara: 3 }, actualizado: hace(1) }],
};
globalThis.fetch = async (url) => {
  const tabla = new URL(url).pathname.split('/').pop(); const f = tabla === 'presencia' ? presencia : T[tabla]; assert.ok(f, `tabla ${tabla}`);
  return { ok: true, status: 200, text: async () => JSON.stringify(f), json: async () => f };
};
const { quienAnda } = await import('../api/_lib/vivo.js');
const v = await quienAnda(ahora);
assert.equal(v.enLinea, 1, 'un niño no se cuenta en línea'); assert.deepEqual(v.personas.map((p) => p.nombre), ['Ana', 'Beto']);
assert.ok(v.personas[0].linea.enLinea && !v.personas[1].linea.enLinea); assert.ok(v.personas[0].nivel > 1 && v.personas[1].nivel === 1);
assert.deepEqual(Object.keys(v.personas[0]).sort(), ['avatar', 'linea', 'nivel', 'nombre', 'u'], 'no sale nada más de la cuenta');
presencia = []; assert.deepEqual(await quienAnda(ahora), { enLinea: 0, personas: [] });

// La misma medida en el <link> y en el cargador; el teléfono no aplica la hoja ni pide el código.
const lee = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const { ANCHA } = await import('../comun/escritorio.js'); const html = lee('index.html');
assert.ok(html.includes(`href="/comun/pc/pc.css" media="${ANCHA}"`), 'la hoja de computadora va con su medida');
assert.equal((html.match(/comun\/pc\//g) || []).length, 1, 'index.html solo nombra la hoja de comun/pc/');
// Cada juego del catálogo con clip tiene su video y su imagen, y lo que anuncian los pendones existe.
const { JUEGOS } = await import('../juegos/catalogo.js'); globalThis.window = { matchMedia: () => ({ matches: true }) };
const { MUNDOS } = await import('../comun/pc/mundos.js'); assert.equal(MUNDOS[0].id, JUEGOS[0].id, 'la Plaza abre con el primer juego del Salón');
const esta = (r) => assert.ok(existsSync(new URL(`..${r}`, import.meta.url)), `falta ${r}`);
for (const m of MUNDOS) if (m.clip) for (const x of ['mp4', 'webp']) esta(`/comun/pc/clips/${m.id}.${x}`);
const c = JSON.parse(lee('config/pendones.json')); for (const x of [...c.pendones, ...c.cartelera]) for (const r of [x.imagen, x.video]) if (r) esta(r);
console.log(`computadora ok · ${MUNDOS.length} portales, en línea sin niños, teléfono sin cambios`);
