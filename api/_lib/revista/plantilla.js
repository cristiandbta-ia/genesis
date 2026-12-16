// Revista · páginas armadas en el servidor (HTML completo, legible para buscadores y sin depender de JavaScript).
import { NOMBRE, LEMA, BASE, SECCIONES, seccionPorId, selloDe, CRITERIOS, ESCALA, FORMATOS, ESPACIOS } from './config.js';
import { esc, bloques, enLinea, enlaceSeguro, textoPlano, minutosDeLectura, fechaLarga } from './texto.js';

export const urlDe = (a) => `${BASE}/${a.seccion}/${a.slug}`;
const descripcionDe = (t) => textoPlano(t).slice(0, 158);

function anuncio(espacio) {
  const e = ESPACIOS[espacio] || { nombre: 'Publicidad' };
  return `<aside class="rv-anuncio" data-espacio="${esc(espacio)}" aria-label="Publicidad"><span class="rv-anuncio-etq">Publicidad</span><div class="rv-anuncio-cuerpo"><span>Espacio publicitario · ${esc(e.nombre)}</span></div></aside>`;
}

function navegacion(activa) {
  const enlaces = [['', 'Portada'], ...SECCIONES.map((s) => [s.id, s.corto])]
    .map(([id, n]) => `<a href="${BASE}${id ? `/${id}` : ''}"${activa === id ? ' aria-current="page" class="activo"' : ''}>${esc(n)}</a>`).join('');
  return `<nav class="rv-nav" aria-label="Secciones de la revista">${enlaces}</nav>`;
}

export function pagina({ titulo, descripcion, ruta, origen, cuerpo, jsonld, activa = null, tipoOg = 'website' }) {
  const canonica = `${origen}${ruta}`;
  const tituloCompleto = titulo ? `${titulo} · ${NOMBRE}` : `${NOMBRE} · ${LEMA}`;
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(tituloCompleto)}</title>
<meta name="description" content="${esc(descripcion || LEMA)}">
<link rel="canonical" href="${esc(canonica)}">
<link rel="alternate" type="application/rss+xml" title="${esc(NOMBRE)}" href="${BASE}/rss.xml">
<meta property="og:type" content="${tipoOg}">
<meta property="og:title" content="${esc(titulo || NOMBRE)}">
<meta property="og:description" content="${esc(descripcion || LEMA)}">
<meta property="og:url" content="${esc(canonica)}">
<meta property="og:site_name" content="${esc(NOMBRE)}">
<meta property="og:locale" content="es_MX">
<meta name="twitter:card" content="summary">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Silkscreen&family=Rubik:wght@400;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/comun/estilo.css">
<link rel="stylesheet" href="/comun/revista.css">
</head>
<body class="rv">
<header class="barra">
<a class="marca-g" href="/#genesis" aria-label="Genesis: ver todo lo que hay">G</a>
<div class="hud">
<span class="hud-item" title="Monedas de la semana"><span class="ico-moneda" aria-hidden="true"></span><b id="hud-monedas">70</b><span class="oculto"> monedas</span></span>
<span class="hud-item" id="hud-dorada-item"><span class="dorada" id="hud-dorada" aria-hidden="true"></span><b id="hud-doradas">1</b><span class="oculto"> moneda dorada</span></span>
<span class="hud-nivel" id="hud-nivel">Nv 1</span>
<a class="hud-nombre" id="hud-nombre" href="/#perfil" aria-label="Tu perfil">Invitado</a>
</div>
</header>
<div class="rv-cabeza"><a class="rv-marca" href="${BASE}">${esc(NOMBRE)}</a><span class="rv-lema">${esc(LEMA)}</span></div>
${navegacion(activa)}
<main class="rv-main">
${cuerpo}
</main>
<footer class="rv-pie">
<p><a href="${BASE}/sobre">Sobre la revista</a> · <a href="${BASE}/anunciate">Anúnciate</a> · <a href="/mesa/">Tienda de juegos de mesa</a> · <a href="${BASE}/rss.xml">RSS</a></p>
<p class="sub">${esc(NOMBRE)} es parte de Genesis. Las reseñas no se venden: ningún anunciante ve ni cambia una calificación.</p>
</footer>
<script type="module" src="/comun/revista.js"></script>
<script type="module" src="/comun/barra.js"></script>
</body>
</html>`;
}

function arte(seccion, grande = false) {
  const s = seccionPorId(seccion) || SECCIONES[0];
  return `<div class="rv-arte rv-arte-${esc(s.id)}${grande ? ' grande' : ''}" aria-hidden="true"><span>${esc(s.corto)}</span></div>`;
}
function avisos(a) {
  const x = [];
  if (a.muestra) x.push('Pieza de muestra');
  if (a.casa) x.push('Habla de un juego de Genesis');
  if (a.patrocinado) x.push('Contenido patrocinado');
  if (a.conIA) x.push('Escrito con ayuda de IA');
  return x.length ? `<p class="rv-avisos">${x.map((t) => `<span>${esc(t)}</span>`).join('')}</p>` : '';
}

export function tarjeta(a, destacada = false) {
  const s = seccionPorId(a.seccion);
  const nota = a.seccion === 'resenas' && a.ficha && a.ficha.nota != null ? `<span class="rv-mini-nota">${esc(String(a.ficha.nota))}</span>` : '';
  return `<article class="rv-tarjeta${destacada ? ' destacada' : ''}">
<a href="${urlDe(a)}">${arte(a.seccion, destacada)}${nota}</a>
<div class="rv-tarjeta-texto">
<p class="rv-seccion" style="color:var(${s ? s.color : '--a2'})">${esc(s ? s.nombre : a.seccion)}</p>
<h${destacada ? 2 : 3} class="rv-titular"><a href="${urlDe(a)}">${esc(a.titulo)}</a></h${destacada ? 2 : 3}>
${destacada ? `<p class="rv-entrada">${esc(a.entrada)}</p>` : ''}
<p class="rv-meta">${esc(fechaLarga(a.fecha))} · ${minutosDeLectura(a.cuerpo)} min${a.muestra ? ' · Muestra' : ''}</p>
</div>
</article>`;
}

export function portada(articulos, origen) {
  const [primero, ...resto] = articulos;
  const porSeccion = SECCIONES.map((s) => {
    const lista = articulos.filter((a) => a.seccion === s.id).slice(0, 3);
    return `<section class="rv-bloque" aria-labelledby="b-${s.id}">
<div class="rv-bloque-cabeza"><h2 id="b-${s.id}" style="color:var(${s.color})">${esc(s.nombre)}</h2><a href="${BASE}/${s.id}">Ver todo</a></div>
${lista.length ? `<div class="rv-lista">${lista.map((a) => tarjeta(a)).join('')}</div>` : `<p class="sub">${esc(s.descripcion)} Primera pieza en preparación.</p>`}
</section>`;
  });
  porSeccion.splice(2, 0, anuncio('portada-medio'));
  const cuerpo = `${anuncio('portada-arriba')}
${primero ? `<section aria-label="Lo más nuevo">${tarjeta(primero, true)}</section>` : '<p class="sub">Muy pronto, las primeras piezas.</p>'}
${resto.length ? `<section class="rv-bloque" aria-labelledby="b-ultimo"><div class="rv-bloque-cabeza"><h2 id="b-ultimo">Lo último</h2></div><div class="rv-lista">${resto.slice(0, 4).map((a) => tarjeta(a)).join('')}</div></section>` : ''}
${porSeccion.join('\n')}`;
  return pagina({
    titulo: '', descripcion: `${NOMBRE}: noticias, reseñas, entrevistas, eventos, devlog y juegos de mesa. ${LEMA}.`, ruta: BASE, origen, cuerpo, activa: '',
    jsonld: { '@context': 'https://schema.org', '@type': 'WebSite', name: NOMBRE, url: `${origen}${BASE}`, inLanguage: 'es' },
  });
}

export function paginaSeccion(sec, articulos, origen) {
  const lista = articulos.filter((a) => a.seccion === sec.id);
  const cuerpo = `<section class="rv-intro"><h1 style="color:var(${sec.color})">${esc(sec.nombre)}</h1><p>${esc(sec.descripcion)}</p></section>
${anuncio('seccion-patrocinio')}
${lista.length ? `<div class="rv-lista">${lista.map((a, i) => tarjeta(a, i === 0)).join('')}</div>` : '<p class="sub">Primera pieza en preparación.</p>'}
${formatoExplicado(sec.id)}`;
  return pagina({ titulo: sec.nombre, descripcion: sec.descripcion, ruta: `${BASE}/${sec.id}`, origen, cuerpo, activa: sec.id,
    jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${sec.nombre} · ${NOMBRE}`, url: `${origen}${BASE}/${sec.id}`, inLanguage: 'es' } });
}

function formatoExplicado(id) {
  const campos = (FORMATOS[id] || []).filter((c) => !c.id.startsWith('c_'));
  const extra = {
    noticias: 'Titular, entrada con qué pasó y quién, cuerpo corto, «Por qué importa» y fuentes con enlace. Nada de rumores sin fuente.',
    resenas: 'Ficha, calificación del 0 al 10 con cuatro criterios, veredicto en una frase, lo mejor, lo que falla y para quién es. Siempre decimos cómo conseguimos el juego y cuántas horas lo jugamos.',
    entrevistas: 'Presentación corta, preguntas sobre su juego y su camino, y «Las cinco de siempre» al final. La persona entrevistada aprueba el texto antes de publicarlo.',
    eventos: 'Qué, cuándo y dónde, lo más destacado, lo que viene y fuentes. Si no estuvimos en persona, lo decimos.',
    devlog: 'Herramienta, nivel, tiempo y resultado; pasos numerados y prompts en español listos para copiar.',
    mesa: 'El juego de mesa, el videojuego, cómo se relacionan y qué mecánica viajó del tablero a la pantalla.',
  }[id];
  return `<details class="rv-formato"><summary>Cómo es una pieza de esta sección</summary><p>${esc(extra || '')}</p>${campos.length ? `<p class="sub">Ficha: ${campos.map((c) => esc(c.nombre)).join(' · ')}.</p>` : ''}</details>`;
}

function fichaHTML(a) {
  const f = a.ficha || {}; const campos = FORMATOS[a.seccion] || [];
  const fila = (n, v) => (v === undefined || v === null || v === '' ? '' : `<div><dt>${esc(n)}</dt><dd>${v}</dd></div>`);
  if (a.seccion === 'resenas') {
    const nota = Number(f.nota); const sello = selloDe(nota);
    const datos = campos.filter((c) => ['juego', 'estudio', 'pais', 'plataformas', 'lanzamiento', 'precio', 'jugado_en', 'horas', 'copia', 'edad'].includes(c.id)).map((c) => fila(c.nombre, esc(f[c.id]))).join('');
    const criterios = CRITERIOS.filter((c) => f[`c_${c.id}`] != null).map((c) => { const v = Number(f[`c_${c.id}`]); return `<li><span>${esc(c.nombre)}</span><span class="rv-barra" role="img" aria-label="${v} de 10"><i style="width:${Math.max(0, Math.min(10, v)) * 10}%"></i></span><b>${v}</b></li>`; }).join('');
    const lista = (v) => (Array.isArray(v) ? v : String(v || '').split('\n')).filter(Boolean).map((x) => `<li>${esc(x)}</li>`).join('');
    return {
      antes: `<dl class="rv-ficha">${datos}</dl>`,
      despues: `<section class="rv-veredicto" aria-label="Veredicto">
<div class="rv-nota${a.casa ? ' de-muestra' : ''}"><b>${Number.isFinite(nota) ? nota : '–'}</b><span>de 10</span></div>
<div><p class="rv-sello">${esc(sello.sello)}</p><p class="rv-veredicto-frase">${esc(f.veredicto)}</p>${a.casa ? '<p class="sub">Calificación de muestra: juego de la casa.</p>' : ''}</div>
${criterios ? `<ul class="rv-criterios">${criterios}</ul>` : ''}
<div class="rv-pros"><h3>Lo mejor</h3><ul>${lista(f.lo_mejor)}</ul></div>
<div class="rv-contras"><h3>Lo que falla</h3><ul>${lista(f.lo_que_falla)}</ul></div>
${f.si_te_gusto ? `<p class="rv-sugerencia"><b>Si te gustó…</b> ${esc(f.si_te_gusto)}</p>` : ''}
</section>`,
    };
  }
  if (a.seccion === 'noticias') return { antes: '', despues: f.por_que_importa ? `<section class="rv-importa"><h2>Por qué importa</h2><p>${esc(f.por_que_importa)}</p></section>` : '' };
  const visibles = campos.filter((c) => c.tipo !== 'casilla').map((c) => {
    let v = f[c.id];
    if (c.tipo === 'lineas') { const l = (Array.isArray(v) ? v : String(v || '').split('\n')).filter(Boolean); v = l.length ? `<ul>${l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''; }
    else if (c.tipo === 'enlace') { const u = enlaceSeguro(v); v = u ? `<a href="${esc(u)}" rel="noopener nofollow" target="_blank">${esc(new URL(u).hostname)}</a>` : ''; }
    else v = v == null ? '' : esc(v);
    return fila(c.nombre, v);
  }).join('');
  return { antes: visibles ? `<dl class="rv-ficha">${visibles}</dl>` : '', despues: '' };
}

export function paginaArticulo(a, todos, origen) {
  const s = seccionPorId(a.seccion);
  const partes = bloques(a.cuerpo);
  let parrafos = 0; const cuerpo = [];
  for (const b of partes) { cuerpo.push(b.html); if (b.tipo === 'p') { parrafos += 1; if (parrafos === 3) cuerpo.push(anuncio('articulo-medio')); } }
  const ficha = fichaHTML(a);
  const fuentes = (a.fuentes || []).map((x) => ({ nombre: x.nombre, url: enlaceSeguro(x.url) })).filter((x) => x.url);
  const relacionados = todos.filter((x) => x.slug !== a.slug).sort((x, y) => (x.seccion === a.seccion ? -1 : 0) - (y.seccion === a.seccion ? -1 : 0)).slice(0, 3);
  const ruta = urlDe(a);
  const esResena = a.seccion === 'resenas' && a.ficha;
  const ld = {
    '@context': 'https://schema.org',
    '@type': esResena ? 'Review' : (a.seccion === 'noticias' || a.seccion === 'eventos') ? 'NewsArticle' : 'Article',
    headline: a.titulo, description: a.entrada, datePublished: a.fecha, dateModified: a.actualizado || a.fecha, inLanguage: 'es',
    author: { '@type': a.autor === 'Redacción' ? 'Organization' : 'Person', name: a.autor || 'Redacción' },
    publisher: { '@type': 'Organization', name: NOMBRE }, mainEntityOfPage: `${origen}${ruta}`,
  };
  if (esResena) {
    ld.itemReviewed = { '@type': 'VideoGame', name: a.ficha.juego, author: { '@type': 'Organization', name: a.ficha.estudio }, gamePlatform: a.ficha.plataformas };
    if (!a.casa) ld.reviewRating = { '@type': 'Rating', ratingValue: a.ficha.nota, bestRating: 10, worstRating: 0 };
  }
  const cuerpoHTML = `<article class="rv-articulo">
<p class="rv-migas"><a href="${BASE}">Revista</a> › <a href="${BASE}/${esc(a.seccion)}">${esc(s ? s.nombre : a.seccion)}</a></p>
${arte(a.seccion, true)}
<h1>${esc(a.titulo)}</h1>
<p class="rv-entrada">${esc(a.entrada)}</p>
<p class="rv-meta">Por ${esc(a.autor || 'Redacción')} · <time datetime="${esc(a.fecha)}">${esc(fechaLarga(a.fecha))}</time> · ${minutosDeLectura(a.cuerpo)} min de lectura</p>
${avisos(a)}
${ficha.antes}
<div class="rv-cuerpo">${cuerpo.join('\n')}</div>
${ficha.despues}
${fuentes.length ? `<section class="rv-fuentes"><h2>Fuentes</h2><ol>${fuentes.map((x) => `<li><a href="${esc(x.url)}" rel="noopener nofollow" target="_blank">${esc(x.nombre || new URL(x.url).hostname)}</a></li>`).join('')}</ol></section>` : ''}
${(a.etiquetas || []).length ? `<p class="rv-etiquetas">${a.etiquetas.map((t) => `<span>${esc(t)}</span>`).join('')}</p>` : ''}
<p class="rv-compartir"><button class="boton secundario rv-compartir-boton" type="button" data-titulo="${esc(a.titulo)}">Compartir</button></p>
</article>
${anuncio('articulo-final')}
${relacionados.length ? `<section class="rv-bloque"><div class="rv-bloque-cabeza"><h2>Sigue leyendo</h2></div><div class="rv-lista">${relacionados.map((x) => tarjeta(x)).join('')}</div></section>` : ''}`;
  return pagina({ titulo: a.titulo, descripcion: descripcionDe(a.entrada), ruta, origen, cuerpo: cuerpoHTML, activa: a.seccion, jsonld: ld, tipoOg: 'article' });
}

export function paginaSobre(origen) {
  const cuerpo = `<section class="rv-intro"><h1>Sobre la revista</h1><p>${esc(NOMBRE)} cuenta lo que pasa en los videojuegos con mirada latina: noticias, reseñas, entrevistas, eventos, tutoriales para crear y los juegos que nacen del tablero.</p><p class="rv-propuesta">Propuesta: el nombre, la frecuencia y estas reglas esperan la confirmación del equipo.</p></section>
<section class="rv-bloque"><h2>Secciones y frecuencia</h2><ul class="rv-secciones">${SECCIONES.map((s) => `<li><b style="color:var(${s.color})">${esc(s.nombre)}</b> · ${esc(s.frecuencia)}<br><span class="sub">${esc(s.descripcion)}</span></li>`).join('')}</ul></section>
<section class="rv-bloque"><h2>Cómo calificamos</h2><p>Del 0 al 10, de medio en medio punto, con cuatro criterios: ${CRITERIOS.map((c) => esc(c.nombre)).join(', ')}.</p><ul class="rv-secciones">${ESCALA.map((e, i) => `<li><b>${i === 0 ? '9 a 10' : i === 1 ? '7 a 8.5' : i === 2 ? '5 a 6.5' : '0 a 4.5'}</b> · ${esc(e.sello)}: ${esc(e.texto)}</li>`).join('')}</ul></section>
<section class="rv-bloque"><h2>Nuestras reglas</h2><ul class="rv-reglas">
<li>Las calificaciones no se venden. Ningún anunciante ve una reseña antes de publicarse.</li>
<li>Decimos cómo conseguimos cada juego (comprado, cedido por el estudio o de la casa) y cuántas horas lo jugamos.</li>
<li>Los juegos hechos por Genesis se reseñan sin calificación oficial y con aviso.</li>
<li>Toda noticia trae sus fuentes con enlace. Lo que no podemos confirmar, no lo publicamos.</li>
<li>No copiamos textos ni arte de otros: usamos material propio o con licencia y damos crédito.</li>
<li>Las entrevistas se publican cuando la persona entrevistada aprueba el texto.</li>
<li>Si usamos IA para escribir, lo decimos. Una persona de la redacción revisa cada pieza antes de publicarla.</li>
<li>El contenido patrocinado se marca como tal. Las reseñas nunca son patrocinadas.</li>
<li>Las cuentas de niño no ven publicidad.</li>
</ul></section>
<section class="rv-bloque"><h2>Escribe para la revista</h2><p>Si tienes cuenta de creador en Genesis, puedes proponer una pieza desde la <a href="${BASE}/redaccion/">Redacción</a>. El equipo la revisa antes de publicarla.</p></section>`;
  return pagina({ titulo: 'Sobre la revista', descripcion: `Línea editorial, secciones y reglas de ${NOMBRE}.`, ruta: `${BASE}/sobre`, origen, cuerpo });
}

export function paginaAnunciate(origen) {
  const cuerpo = `<section class="rv-intro"><h1>Anúnciate</h1><p>Publicidad mínima, clara y que no estorba. Llega a quienes juegan y crean juegos en Latinoamérica.</p><p class="rv-propuesta">Propuesta: aún no hay anunciantes ni tarifas. Hoy los espacios muestran anuncios de la casa.</p></section>
<section class="rv-bloque"><h2>Espacios</h2><ul class="rv-secciones">${Object.values(ESPACIOS).map((e) => `<li><b>${esc(e.nombre)}</b><br><span class="sub">${esc(e.medida)}</span></li>`).join('')}<li><b>Artículo patrocinado</b><br><span class="sub">Marcado como patrocinado, escrito con la redacción. Nunca una reseña.</span></li></ul></section>
<section class="rv-bloque"><h2>Lo que no aceptamos</h2><ul class="rv-reglas"><li>Anuncios en cuentas de niño o dirigidos a niños.</li><li>Apuestas, alcohol, tabaco, préstamos y contenido para adultos.</li><li>Anuncios que tapan el contenido, suenan solos o se abren en otra ventana.</li><li>Pedir cambios en una reseña o una calificación.</li></ul></section>
<section class="rv-bloque"><h2>Contacto</h2><p class="sub">Muy pronto, un formulario para marcas y estudios.</p></section>`;
  return pagina({ titulo: 'Anúnciate', descripcion: `Espacios de publicidad en ${NOMBRE}.`, ruta: `${BASE}/anunciate`, origen, cuerpo });
}

export function noEncontrada(origen) {
  return pagina({ titulo: 'No encontramos esa página', descripcion: '', ruta: BASE, origen, cuerpo: `<section class="rv-intro"><h1>No encontramos esa página</h1><p><a href="${BASE}">Volver a la portada</a></p></section>` });
}

const xml = (v) => String(v || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function sitemap(articulos, origen) {
  const urls = [BASE, `${BASE}/sobre`, `${BASE}/anunciate`, ...SECCIONES.map((s) => `${BASE}/${s.id}`)].map((u) => `<url><loc>${xml(origen + u)}</loc></url>`)
    .concat(articulos.map((a) => `<url><loc>${xml(origen + urlDe(a))}</loc><lastmod>${xml(a.actualizado || a.fecha)}</lastmod></url>`));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`;
}
export function rss(articulos, origen) {
  const items = articulos.slice(0, 30).map((a) => `<item><title>${xml(a.titulo)}</title><link>${xml(origen + urlDe(a))}</link><guid>${xml(origen + urlDe(a))}</guid><pubDate>${new Date(`${a.fecha}T12:00:00Z`).toUTCString()}</pubDate><category>${xml((seccionPorId(a.seccion) || {}).nombre || a.seccion)}</category><description>${xml(a.entrada)}</description></item>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${xml(NOMBRE)}</title><link>${xml(origen + BASE)}</link><description>${xml(LEMA)}</description><language>es</language>${items}</channel></rss>`;
}
export { enLinea };
