// Revista: cada página se arma en el servidor, sin errores, con lo escrito escapado y los formatos completos.
import assert from 'node:assert/strict';
import handler from '../api/biblioteca.js';
import { ARTICULOS } from '../api/_lib/revista/contenido.js';
import { SECCIONES } from '../api/_lib/revista/config.js';
import { bloques, enLinea } from '../api/_lib/revista/texto.js';
import { faltantes, faltaEnPromo } from '../api/_lib/revista/index.js';

function pedir(revista) {
  return new Promise((listo) => {
    const res = { h: {}, estado: 0, setHeader(k, v) { this.h[k.toLowerCase()] = v; }, status(e) { this.estado = e; return this; },
      send(c) { listo({ estado: this.estado, tipo: this.h['content-type'], cuerpo: c }); }, json(c) { listo({ estado: this.estado, json: c }); } };
    handler({ method: 'GET', query: { revista }, headers: { host: 'prueba.genesis', 'x-forwarded-proto': 'https' } }, res);
  });
}

// Texto seguro: nada de etiquetas ni enlaces que no sean https.
assert.equal(enLinea('<script>x</script>'), '&lt;script&gt;x&lt;/script&gt;');
assert.ok(!enLinea('[mal](javascript:alert(1))').includes('href'));
assert.ok(enLinea('[bien](https://ejemplo.com)').includes('href="https://ejemplo.com/"'));
assert.ok(enLinea('**negrita** y *cursiva*').includes('<strong>negrita</strong>') && enLinea('*cursiva*').includes('<em>cursiva</em>'));
const b = bloques('## T\n\nUno\n\n- a\n- b\n\n```prompt\n<hola>\n```\n\n> cita');
assert.deepEqual(b.map((x) => x.tipo), ['h2', 'p', 'lista', 'prompt', 'cita']);
assert.ok(b[3].html.includes('&lt;hola&gt;'));

// Las piezas del repositorio cumplen su formato fijo.
for (const a of ARTICULOS) {
  assert.deepEqual(faltantes(a), [], `${a.slug}: ${faltantes(a).join(', ')}`);
  assert.ok(SECCIONES.some((s) => s.id === a.seccion), a.slug);
  for (const f of a.fuentes) assert.ok(f.url.startsWith('https://') || /^\/[a-z0-9#/_-]*$/i.test(f.url), f.url);
}
assert.equal(new Set(ARTICULOS.map((a) => a.slug)).size, ARTICULOS.length, 'slugs repetidos');

const portada = await pedir('portada');
assert.equal(portada.estado, 200); assert.ok(portada.tipo.startsWith('text/html'));
for (const a of ARTICULOS) assert.ok(portada.cuerpo.includes(`/revista/${a.seccion}/${a.slug}`), `portada sin ${a.slug}`);
assert.ok(portada.cuerpo.includes('rv-anuncio') && (portada.cuerpo.match(/class="rv-banner[" ]/g) || []).length === 4, 'portada sin 4 banners o sin patrocinio');
for (const s of SECCIONES) {
  const p = await pedir(s.id); assert.equal(p.estado, 200, s.id);
}
for (const a of ARTICULOS) {
  const p = await pedir(`${a.seccion}/${a.slug}`);
  assert.equal(p.estado, 200, a.slug);
  assert.ok(p.cuerpo.includes('application/ld+json') && p.cuerpo.includes('rel="canonical"'), `${a.slug} sin datos para buscadores`);
  assert.ok(!/<script>(?!.*ld\+json)/.test(p.cuerpo.replace(/<script type="application\/ld\+json">.*?<\/script>/g, '')), `${a.slug} con script suelto`);
  if (a.seccion === 'resenas') assert.ok(p.cuerpo.includes('rv-veredicto') && (a.casa ? p.cuerpo.includes('Sin calificación') : p.cuerpo.includes('de 10')), 'reseña sin veredicto');
  assert.ok(!/Pieza de muestra|Propuesta:|MUESTRA/.test(p.cuerpo), `${a.slug} muestra notas internas`);
  if (a.fuentes.length) assert.ok(p.cuerpo.includes('rv-fuentes'), `${a.slug} sin fuentes`);
}
const promo = await pedir('promociona');
assert.equal(promo.estado, 200); assert.ok(promo.cuerpo.includes('id="f-promo"') && promo.cuerpo.includes('/comun/promocion.js'), 'promociona sin formulario');
assert.ok(portada.cuerpo.includes('/revista/promociona'), 'portada sin botón de Promociona tu juego');
assert.equal((await pedir('promocionados')).estado, 200);
assert.ok(promo.cuerpo.includes('name="donde"') && promo.cuerpo.includes('name="redes"') && promo.cuerpo.includes('name="enlaces"'), 'formulario sin dónde, enlaces o redes');
assert.deepEqual((await pedir('_promos')).json, { promos: [] });
assert.ok(faltaEnPromo({ juego: '', estudio: '', tienda: '', datos: { descripcion: '' } }).length >= 5);
assert.deepEqual(faltaEnPromo({ juego: 'Mi juego', estudio: 'Estudio', tienda: 'https://store.steampowered.com/app/1', datos: { donde: ['Steam'], trailer: 'https://www.youtube.com/watch?v=abc', etapa: 'Lanzado', descripcion: 'x'.repeat(40), edad: 'Todo público', copia: 'Por ahora no', derechos: true, material: true, honesta: true } }), []);
for (const r of ['sobre', 'anunciate']) assert.equal((await pedir(r)).estado, 200, r);
const mapa = await pedir('sitemap.xml'); assert.ok(mapa.cuerpo.includes('<urlset') && mapa.cuerpo.includes('https://prueba.genesis/revista/noticias/'));
const feed = await pedir('rss.xml'); assert.ok(feed.cuerpo.includes('<rss') && feed.cuerpo.includes('<item>'));
assert.equal((await pedir('noticias/no-existe')).estado, 404);
assert.equal((await pedir('nada/de/nada')).estado, 404);
const red = await pedir('_redaccion'); assert.equal(red.estado, 200); assert.equal(red.json.conCuenta, false); assert.ok(red.json.formatos.resenas.length);
console.log('Revista: ok', ARTICULOS.length, 'artículos,', SECCIONES.length, 'secciones');

// Juegos externos: solo enlaces a YouTube; «Jugar ahora» solo para juegos de Génesis.
{
  const { enlaceYouTube } = await import('../api/_lib/revista/texto.js');
  assert.equal(enlaceYouTube('https://store.steampowered.com/app/1'), '');
  assert.ok(enlaceYouTube('https://youtu.be/abc'));
  const { paginaArticulo } = await import('../api/_lib/revista/plantilla.js');
  const { ARTICULOS } = await import('../api/_lib/revista/contenido.js');
  const ritmo = ARTICULOS.find((a) => a.slug.startsWith('ritmo'));
  assert.ok(paginaArticulo(ritmo, [], 'https://x.test').includes('href="/juegos/ritmo/">Jugar ahora'));
  const lags = ARTICULOS.find((a) => a.slug.startsWith('lags'));
  const html = paginaArticulo(lags, [], 'https://x.test');
  assert.ok(html.includes('rv-videos') && !/steampowered|itch\.io/.test(html));
  const devlog = ARTICULOS.find((a) => a.seccion === 'devlog');
  assert.ok(!/repetici|tabla de puntajes|Gran Tabla/i.test(devlog.cuerpo));
}
console.log('Revista: enlaces ok');
