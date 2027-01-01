// Revista · páginas armadas en el servidor (HTML completo, legible para buscadores y sin depender de JavaScript).
import { NOMBRE, LEMA, BASE, SECCIONES, seccionPorId, selloDe, CRITERIOS, ESCALA, FORMATOS, ESPACIOS, PROMO, EDADES } from './config.js';
import { esc, bloques, enLinea, enlaceSeguro, enlaceYouTube, textoPlano, minutosDeLectura, fechaLarga } from './texto.js';

export const urlDe = (a) => `${BASE}/${a.seccion}/${a.slug}`;
const descripcionDe = (t) => textoPlano(t).slice(0, 158);

function anuncio(espacio) {
  const e = ESPACIOS[espacio] || { nombre: 'Publicidad' };
  const etiqueta = /patrocinio/.test(espacio) ? 'Patrocinio' : 'Publicidad';
  return `<aside class="rv-anuncio" data-espacio="${esc(espacio)}" aria-label="${etiqueta}"><span class="rv-anuncio-etq">${etiqueta}</span><div class="rv-anuncio-cuerpo"><span>Espacio publicitario · ${esc(e.nombre)}</span></div></aside>`;
}

// Aviso fijo arriba de cada página: la convocatoria para dar a conocer videojuegos está abierta.
function convocatoria() {
  return `<a class="rv-convocatoria" href="${BASE}/promociona"><span class="rv-conv-etq">Convocatoria abierta</span><span class="rv-conv-texto">¿Hiciste un videojuego? Postúlalo y dalo a conocer en Génesis.</span><span class="rv-conv-boton">Postula tu juego</span></a>`;
}

function navegacion(activa) {
  const enlace = ([id, n]) => `<a href="${BASE}${id ? `/${id}` : ''}"${activa === id ? ' aria-current="page" class="activo"' : ''}>${esc(n)}</a>`;
  // «Promociona tu juego» va justo después de Portada, para que se vea sin deslizar el menú en el teléfono.
  const enlaces = enlace(['', 'Portada'])
    + `<a class="rv-nav-cta${activa === 'promociona' ? ' activo' : ''}" href="${BASE}/promociona">Promociona tu juego</a>`
    + SECCIONES.map((s) => enlace([s.id, s.corto])).join('');
  return `<nav class="rv-nav" aria-label="Secciones de la revista">${enlaces}</nav>`;
}

export function pagina({ titulo, descripcion, ruta, origen, cuerpo, jsonld, activa = null, tipoOg = 'website', scripts = [] }) {
  const canonica = `${origen}${ruta}`;
  const tituloCompleto = titulo ? `${titulo} · ${NOMBRE}` : `${NOMBRE} · ${LEMA}`;
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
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
<meta property="og:image" content="${esc(origen)}/comun/img/compartir.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#5B3A8C">
<link rel="icon" href="/comun/img/icono.svg?v=3" type="image/svg+xml">
<link rel="apple-touch-icon" href="/comun/img/icono-180.png?v=3">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Génesis">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Jersey+10&family=Silkscreen&family=Rubik:wght@400;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/comun/estilo.css">
<link rel="stylesheet" href="/comun/identidad.css">
<link rel="stylesheet" href="/comun/revista.css">
</head>
<body class="rv">
<header class="barra">
<a class="marca-g" href="/#genesis" aria-label="Génesis: ver todo lo que hay"><span class="marca-icono">G</span><span class="marca-palabra" aria-hidden="true">GÉNESIS</span></a>
<div class="hud">
<span class="hud-item" title="Tu plata (50 más cada día que entras)"><span class="ico-moneda" aria-hidden="true"></span><b id="hud-monedas">50</b><span class="oculto"> de plata</span></span>
<span class="hud-item" id="hud-dorada-item"><span class="dorada" id="hud-dorada" aria-hidden="true"></span><b id="hud-doradas">1</b><span class="oculto"> moneda dorada</span></span>
<span class="hud-nivel" id="hud-nivel">Nv 1</span>
<a class="hud-nombre" id="hud-nombre" href="/#perfil" aria-label="Tu perfil">Invitado</a>
</div>
</header>
<div class="rv-cabeza"><a class="rv-marca" href="${BASE}">${esc(NOMBRE)}</a><span class="rv-lema">${esc(LEMA)}</span></div>
${navegacion(activa)}
${activa === 'promociona' ? '' : convocatoria()}
<main class="rv-main">
${cuerpo}
</main>
<footer class="rv-pie">
<p><a href="${BASE}/promociona"><strong>Promociona tu juego</strong></a> · <a href="${BASE}/promocionados">Juegos promocionados</a> · <a href="${BASE}/sobre">Sobre la revista</a> · <a href="${BASE}/anunciate">Anúnciate</a> · <a href="/mesa/">Tienda de juegos de mesa</a> · <a href="${BASE}/rss.xml">RSS</a></p>
<p class="sub">${esc(NOMBRE)} es parte de Génesis. Las reseñas no se venden: ningún anunciante ve ni cambia una calificación.</p>
</footer>
<script type="module" src="/comun/revista.js"></script>
${scripts.map((x) => `<script type="module" src="${esc(x)}"></script>`).join('')}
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
  if (a.casa) x.push(a.seccion === 'resenas' ? 'Juego de Génesis: sin calificación' : 'De Génesis');
  if (a.patrocinado) x.push('Contenido patrocinado');
  if (a.ficha && a.ficha.promocion) x.push('Juego promocionado: la calificación es independiente');
  return x.length ? `<p class="rv-avisos">${x.map((t) => `<span>${esc(t)}</span>`).join('')}</p>` : '';
}

function imagenDe(a, clase = '') {
  const src = String(a.imagen || '');
  if (!/^\/comun\/img\/[a-z0-9/_-]+\.(svg|jpg|png|webp)$/i.test(src)) return arte(a.seccion, true);
  return `<img class="rv-img ${clase}" src="${esc(src)}" alt="${esc(a.imagenAlt || '')}" loading="lazy" decoding="async">`;
}
export function tarjeta(a, destacada = false) {
  const s = seccionPorId(a.seccion);
  const nota = a.seccion === 'resenas' && a.ficha && a.ficha.nota != null ? `<span class="rv-mini-nota">${esc(String(a.ficha.nota))}</span>` : '';
  return `<article class="rv-tarjeta rv-sec-${esc(a.seccion)}${destacada ? ' destacada' : ''}">
<a href="${urlDe(a)}">${a.imagen ? imagenDe(a, 'rv-img-tarjeta') : arte(a.seccion, destacada)}${nota}</a>
<div class="rv-tarjeta-texto">
<p class="rv-seccion">${esc(s ? s.nombre : a.seccion)}</p>
<h${destacada ? 2 : 3} class="rv-titular"><a href="${urlDe(a)}">${esc(a.titulo)}</a></h${destacada ? 2 : 3}>
${destacada ? `<p class="rv-entrada">${esc(a.entrada)}</p>` : ''}
<p class="rv-meta">${esc(fechaLarga(a.fecha))} · ${minutosDeLectura(a.cuerpo)} min</p>
</div>
</article>`;
}

// Portada: 4 banners grandes con imagen y título, un patrocinio y, si hay más, una lista corta.
function banner(a) {
  const sec = seccionPorId(a.seccion);
  return `<a class="rv-banner rv-sec-${esc(a.seccion)}" href="${urlDe(a)}">${imagenDe(a, 'rv-img-banner')}<span class="rv-banner-texto"><span class="rv-banner-sec">${esc(sec ? sec.nombre : a.seccion)}</span><span class="rv-banner-titulo">${esc(a.titulo)}</span></span></a>`;
}
export function portada(articulos, origen) {
  const cuatro = articulos.slice(0, 4); const resto = articulos.slice(4, 10);
  const cuerpo = `<h1 class="oculto">${esc(NOMBRE)}</h1>
<section class="rv-banners" aria-label="Lo más nuevo">${cuatro.map(banner).join('')}</section>
${anuncio('portada-patrocinio')}
${resto.length ? `<section class="rv-bloque" aria-labelledby="b-mas"><div class="rv-bloque-cabeza"><h2 id="b-mas">Más en la revista</h2></div><ul class="rv-mas">${resto.map((a) => `<li class="rv-sec-${esc(a.seccion)}"><a href="${urlDe(a)}"><span class="rv-banner-sec">${esc((seccionPorId(a.seccion) || {}).nombre || '')}</span>${esc(a.titulo)}</a></li>`).join('')}</ul></section>` : ''}`;
  return pagina({
    titulo: '', descripcion: `${NOMBRE}: noticias, reseñas, entrevistas, eventos, devlog y juegos de mesa. ${LEMA}.`, ruta: BASE, origen, cuerpo, activa: '',
    jsonld: { '@context': 'https://schema.org', '@type': 'WebSite', name: NOMBRE, url: `${origen}${BASE}`, inLanguage: 'es' },
  });
}

export function paginaSeccion(sec, articulos, origen) {
  const lista = articulos.filter((a) => a.seccion === sec.id);
  const cuerpo = `<section class="rv-intro rv-sec-${esc(sec.id)}"><h1>${esc(sec.nombre)}</h1><p>${esc(sec.descripcion)}</p></section>
${anuncio('seccion-patrocinio')}
${lista.length ? `<div class="rv-lista">${lista.map((a, i) => tarjeta(a, i === 0)).join('')}</div>` : '<p class="sub">Muy pronto.</p>'}`;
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

// Tráilers o demos en YouTube de los juegos citados (renglones «Juego | enlace»). Apoyan al juego con vistas.
function videosHTML(f) {
  const v = (f && f.videos) || [];
  const items = (Array.isArray(v) ? v : String(v).split('\n')).map((x) => {
    const [nombre, url] = String(x).includes('|') ? String(x).split('|').map((y) => y.trim()) : ['', String(x).trim()];
    const u = enlaceYouTube(url); return u ? { nombre, u } : null;
  }).filter(Boolean).slice(0, 6);
  if (!items.length) return '';
  return `<section class="rv-videos"><h2>Apóyalos con una vista</h2><ul>${items.map((x) => `<li><a href="${esc(x.u)}" rel="noopener nofollow" target="_blank">${esc(x.nombre ? `${x.nombre} (YouTube)` : 'Ver en YouTube')}</a></li>`).join('')}</ul></section>`;
}

// «{plata}» y «{dorada}» en un precio se muestran con el símbolo de la moneda.
function conMonedas(v) {
  return esc(v).replace(/\{plata\}/g, '<span class="ico-moneda rv-moneda" role="img" aria-label="de plata"></span>')
    .replace(/\{dorada\}/g, '<span class="dorada rv-moneda" role="img" aria-label="moneda dorada"></span>');
}

function fichaHTML(a) {
  const f = a.ficha || {}; const campos = FORMATOS[a.seccion] || [];
  const fila = (n, v) => (v === undefined || v === null || v === '' ? '' : `<div><dt>${esc(n)}</dt><dd>${v}</dd></div>`);
  if (a.seccion === 'resenas') {
    const nota = Number(f.nota); const sello = selloDe(nota);
    const datos = campos.filter((c) => ['juego', 'estudio', 'pais', 'plataformas', 'lanzamiento', 'precio', 'jugado_en', 'horas', 'copia', 'edad'].includes(c.id) && !(c.id === 'copia' && f.copia === 'Juego de la casa')).map((c) => fila(c.nombre, c.id === 'precio' ? conMonedas(f[c.id]) : esc(f[c.id]))).join('');
    const criterios = CRITERIOS.filter((c) => f[`c_${c.id}`] != null).map((c) => { const v = Number(f[`c_${c.id}`]); return `<li><span>${esc(c.nombre)}</span><span class="rv-barra" role="img" aria-label="${v} de 10"><i style="width:${Math.max(0, Math.min(10, v)) * 10}%"></i></span><b>${v}</b></li>`; }).join('');
    const lista = (v) => (Array.isArray(v) ? v : String(v || '').split('\n')).filter(Boolean).map((x) => `<li>${esc(x)}</li>`).join('');
    const conNota = Number.isFinite(nota) && f.nota !== undefined && f.nota !== null && f.nota !== '';
    // «Jugar ahora» solo para juegos de Génesis; los externos llevan su tráiler o demo en YouTube.
    const jugarUrl = /^\/(juegos|multi)\/[a-z0-9/_-]*$/i.test(String(f.jugar || '')) ? f.jugar : '';
    const jugar = jugarUrl ? `<p class="rv-jugar"><a class="boton" href="${esc(jugarUrl)}">Jugar ahora</a></p>` : '';
    return {
      antes: `<dl class="rv-ficha">${datos}</dl>${jugar}`,
      despues: `<section class="rv-veredicto${conNota ? '' : ' sin-nota'}" aria-label="Veredicto">
${conNota ? `<div class="rv-nota"><b>${nota}</b><span>de 10</span></div>` : ''}
<div><p class="rv-sello">${conNota ? esc(sello.sello) : 'Veredicto'}</p><p class="rv-veredicto-frase">${esc(f.veredicto)}</p>${conNota ? '' : '<p class="sub">Sin calificación: es un juego de Génesis.</p>'}</div>
${criterios ? `<ul class="rv-criterios">${criterios}</ul>` : ''}
<div class="rv-pros"><h3>Lo mejor</h3><ul>${lista(f.lo_mejor)}</ul></div>
<div class="rv-contras"><h3>Lo que falla</h3><ul>${lista(f.lo_que_falla)}</ul></div>
${f.si_te_gusto ? `<p class="rv-sugerencia"><b>Si te gustó…</b> ${esc(f.si_te_gusto)}</p>` : ''}
${jugar}
${enlaceYouTube(f.video) ? `<p class="rv-jugar"><a class="boton" href="${esc(enlaceYouTube(f.video))}" rel="noopener ${f.promocion ? 'sponsored' : 'nofollow'}" target="_blank">Ver su tráiler en YouTube</a></p>` : ''}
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
  const interno = (u) => (/^\/[a-z0-9#/_-]*$/i.test(String(u || '')) ? u : '');
  const fuentes = (a.fuentes || []).map((x) => ({ nombre: x.nombre, url: enlaceSeguro(x.url) || interno(x.url), interno: Boolean(interno(x.url)) })).filter((x) => x.url);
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
  const kicker = kickerDe(a);
  const mes = (() => { const t = fechaLarga(a.fecha).split(' de '); return t.length === 3 ? `${t[1]} ${t[2]}` : ''; })();
  const conSticker = []; let puesto = false;
  for (const h of cuerpo) { if (!puesto && !a.imagen && h.startsWith('<p>')) { conSticker.push(sticker(a.seccion)); puesto = true; } conSticker.push(h); }
  const cta = a.enlace && /^\/[a-z0-9#/_-]*$/i.test(a.enlace.url || '') ? `<p><a class="boton" href="${esc(a.enlace.url)}">${esc(a.enlace.texto || 'Ver')}</a></p>` : '';
  const cuerpoHTML = `<article class="rv-articulo rv-impreso rv-sec-${esc(a.seccion)}">
<p class="rv-migas"><a href="${BASE}">Revista</a> › <a href="${BASE}/${esc(a.seccion)}">${esc(s ? s.nombre : a.seccion)}</a></p>
<header class="rv-portadilla">
<span class="rv-lomo" aria-hidden="true">${esc(s ? s.corto : a.seccion)}</span>
<div class="rv-marco marco-g">
${kicker ? `<p class="rv-kicker">${esc(kicker)}</p>` : ''}
<h1>${esc(a.titulo)}</h1>
<p class="rv-firma">Por ${esc(a.autor || 'Redacción')}${a.apodo ? ` «${esc(a.apodo)}»` : ''}</p>
</div>
<span class="rv-rombos" aria-hidden="true"><i></i><i></i></span>
</header>
<p class="rv-entrada">${esc(a.entrada)}</p>
${a.imagen ? `<figure class="rv-portada-img">${imagenDe(a)}</figure>` : ''}
<p class="rv-meta"><time datetime="${esc(a.fecha)}">${esc(fechaLarga(a.fecha))}</time> · ${minutosDeLectura(a.cuerpo)} min de lectura${a.conIA ? ' · Escrito con ayuda de IA' : ''}</p>
${avisos(a)}
${ficha.antes}
<div class="rv-cuerpo rv-columnas${/^[«"“¿¡(*]/.test(String(a.cuerpo || '').trim().replace(/^\*\*/, '')) ? ' sin-capital' : ''}">${conSticker.join('\n')}</div>
${cta}
${videosHTML(a.ficha)}
${ficha.despues}
${fuentes.length ? `<section class="rv-fuentes"><h2>Fuentes</h2><ol>${fuentes.map((x) => `<li><a href="${esc(x.url)}"${x.interno ? '' : ' rel="noopener nofollow" target="_blank"'}>${esc(x.nombre || (x.interno ? x.url : new URL(x.url).hostname))}</a></li>`).join('')}</ol></section>` : ''}
${(a.etiquetas || []).length ? `<p class="rv-etiquetas">${a.etiquetas.map((t) => `<span>${esc(t)}</span>`).join('')}</p>` : ''}
<p class="rv-compartir"><button class="boton secundario rv-compartir-boton" type="button" data-titulo="${esc(a.titulo)}">Compartir</button></p>
<p class="rv-folio"><span>${esc(NOMBRE)} · ${esc(s ? s.nombre : a.seccion)}</span><span>${esc(mes)}</span></p>
</article>
${anuncio('articulo-final')}
${relacionados.length ? `<section class="rv-bloque"><div class="rv-bloque-cabeza"><h2>Sigue leyendo</h2></div><div class="rv-lista">${relacionados.map((x) => tarjeta(x)).join('')}</div></section>` : ''}`;
  return pagina({ titulo: a.titulo, descripcion: descripcionDe(a.entrada), ruta, origen, cuerpo: cuerpoHTML, activa: a.seccion, jsonld: ld, tipoOg: 'article' });
}

// Línea corta arriba del título, como «Probado en» de las revistas impresas.
function kickerDe(a) {
  const f = a.ficha || {};
  if (a.seccion === 'resenas') return f.jugado_en ? `Probado en: ${f.jugado_en}` : 'Reseña';
  if (a.seccion === 'eventos') return [f.fecha_evento, f.lugar].filter(Boolean).join(' · ');
  if (a.seccion === 'entrevistas') return f.entrevistado ? `Con ${f.entrevistado}${f.estudio ? ` · ${f.estudio}` : ''}` : 'Entrevista';
  if (a.seccion === 'devlog') return [f.nivel, f.tiempo].filter(Boolean).join(' · ');
  if (a.seccion === 'mesa') return [f.juego_mesa, f.videojuego].filter(Boolean).join(' → ');
  return fechaLarga(a.fecha);
}
// Ilustración «recortada» que flota junto al texto: dibujos propios en SVG, uno por sección.
const STICKERS = {
  noticias: '<rect x="14" y="20" width="68" height="56" rx="6" fill="var(--pantalla)" stroke="var(--a2)" stroke-width="4"/><rect x="22" y="30" width="30" height="20" fill="var(--a2)"/><path d="M58 32h16M58 42h16M22 58h52M22 66h40" stroke="var(--tinta)" stroke-width="4" stroke-linecap="round"/><circle cx="76" cy="18" r="8" fill="var(--a1)"/>',
  resenas: '<rect x="10" y="32" width="76" height="40" rx="20" fill="var(--a1)" stroke="var(--tinta)" stroke-width="4"/><path d="M28 44v16M20 52h16" stroke="var(--tinta)" stroke-width="5" stroke-linecap="round"/><circle cx="62" cy="47" r="5" fill="var(--a2)"/><circle cx="72" cy="57" r="5" fill="var(--acento)"/><path d="M48 12l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" fill="var(--a3)" stroke="var(--tinta)" stroke-width="2"/>',
  entrevistas: '<rect x="34" y="8" width="28" height="46" rx="14" fill="var(--acento)" stroke="var(--tinta)" stroke-width="4"/><path d="M24 40c0 14 10 24 24 24s24-10 24-24M48 64v16M34 82h28" fill="none" stroke="var(--tinta)" stroke-width="5" stroke-linecap="round"/><path d="M40 22h16M40 32h16" stroke="var(--pantalla)" stroke-width="3"/>',
  eventos: '<path d="M30 14h36v20c0 14-8 24-18 24s-18-10-18-24z" fill="var(--a3)" stroke="var(--tinta)" stroke-width="4"/><path d="M30 20H18c0 12 6 18 14 18M66 20h12c0 12-6 18-14 18" fill="none" stroke="var(--tinta)" stroke-width="4"/><path d="M48 58v12M34 82h28l-4-12H38z" fill="var(--a2)" stroke="var(--tinta)" stroke-width="4"/>',
  devlog: '<rect x="10" y="16" width="76" height="60" rx="6" fill="var(--pantalla)" stroke="var(--a2)" stroke-width="4"/><path d="M36 36l-12 10 12 10M60 36l12 10-12 10M52 30l-8 32" fill="none" stroke="var(--a1)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><rect x="10" y="16" width="76" height="10" fill="var(--a2)"/>',
  mesa: '<rect x="12" y="30" width="44" height="44" rx="8" fill="var(--tinta)" stroke="var(--a3)" stroke-width="4" transform="rotate(-12 34 52)"/><rect x="46" y="14" width="38" height="38" rx="7" fill="var(--a1)" stroke="var(--tinta)" stroke-width="4" transform="rotate(14 65 33)"/><circle cx="26" cy="46" r="4" fill="var(--pantalla)"/><circle cx="40" cy="58" r="4" fill="var(--pantalla)"/><circle cx="34" cy="52" r="4" fill="var(--pantalla)"/><circle cx="60" cy="28" r="4" fill="var(--tinta)"/><circle cx="70" cy="38" r="4" fill="var(--tinta)"/>',
};
function sticker(seccion) {
  return `<figure class="rv-sticker" aria-hidden="true"><svg viewBox="0 0 96 96" width="96" height="96">${STICKERS[seccion] || STICKERS.noticias}</svg></figure>`;
}

export function paginaSobre(origen) {
  const cuerpo = `<section class="rv-intro"><h1>Sobre la revista</h1><p>${esc(NOMBRE)} cuenta los videojuegos con mirada latina.</p></section>
<section class="rv-bloque"><h2>Secciones</h2><ul class="rv-secciones">${SECCIONES.map((s) => `<li><b>${esc(s.nombre)}</b><br><span class="sub">${esc(s.descripcion)}</span></li>`).join('')}</ul></section>
<section class="rv-bloque"><h2>Cómo calificamos</h2><p>Del 0 al 10, de medio en medio punto, con cuatro criterios: ${CRITERIOS.map((c) => esc(c.nombre)).join(', ')}.</p><ul class="rv-secciones">${ESCALA.map((e, i) => `<li><b>${i === 0 ? '9 a 10' : i === 1 ? '7 a 8.5' : i === 2 ? '5 a 6.5' : '0 a 4.5'}</b> · ${esc(e.sello)}: ${esc(e.texto)}</li>`).join('')}</ul></section>
<section class="rv-bloque"><h2>Nuestras reglas</h2><ul class="rv-reglas">
<li>Las calificaciones no se venden. Ningún anunciante ve una reseña antes de publicarse.</li>
<li>Decimos cómo conseguimos cada juego (comprado, cedido por el estudio o de la casa) y cuántas horas lo jugamos.</li>
<li>Los juegos hechos por Génesis se reseñan sin calificación oficial y con aviso.</li>
<li>Toda noticia trae sus fuentes con enlace. Lo que no podemos confirmar, no lo publicamos.</li>
<li>No copiamos textos ni arte de otros: usamos material propio o con licencia y damos crédito.</li>
<li>Las entrevistas se publican cuando la persona entrevistada aprueba el texto.</li>
<li>Si usamos IA para escribir, lo decimos. Una persona de la redacción revisa cada pieza antes de publicarla.</li>
<li>El contenido patrocinado se marca como tal. Las reseñas nunca son patrocinadas.</li>
<li>Los juegos de colegas en <a href="${BASE}/promociona">Promociona tu juego</a> se marcan como promocionados, y su reseña se escribe igual que cualquier otra.</li>
<li>Las cuentas de niño no ven publicidad.</li>
</ul></section>
<section class="rv-bloque"><h2>Escribe para la revista</h2><p>Si tienes cuenta de creador en Génesis, puedes proponer una pieza desde la <a href="${BASE}/redaccion/">Redacción</a>. El equipo la revisa antes de publicarla.</p></section>`;
  return pagina({ titulo: 'Sobre la revista', descripcion: `Línea editorial, secciones y reglas de ${NOMBRE}.`, ruta: `${BASE}/sobre`, origen, cuerpo });
}

export function paginaAnunciate(origen) {
  const cuerpo = `<section class="rv-intro"><h1>Anúnciate</h1><p>Llega a quienes juegan y crean juegos en Latinoamérica.</p></section>
<section class="rv-bloque"><h2>Espacios</h2><ul class="rv-secciones">${Object.values(ESPACIOS).map((e) => `<li><b>${esc(e.nombre)}</b><br><span class="sub">${esc(e.medida)}</span></li>`).join('')}<li><b>Artículo patrocinado</b><br><span class="sub">Marcado como patrocinado, escrito con la redacción. Nunca una reseña.</span></li></ul></section>
<section class="rv-bloque"><h2>Lo que no aceptamos</h2><ul class="rv-reglas"><li>Anuncios en cuentas de niño o dirigidos a niños.</li><li>Apuestas, alcohol, tabaco, préstamos y contenido para adultos.</li><li>Anuncios que tapan el contenido, suenan solos o se abren en otra ventana.</li><li>Pedir cambios en una reseña o una calificación.</li></ul></section>
<section class="rv-bloque"><h2>Contacto</h2><p class="sub">Muy pronto, tarifas y un formulario para marcas y estudios.</p></section>`;
  return pagina({ titulo: 'Anúnciate', descripcion: `Espacios de publicidad en ${NOMBRE}.`, ruta: `${BASE}/anunciate`, origen, cuerpo });
}

export function noEncontrada(origen) {
  return pagina({ titulo: 'No encontramos esa página', descripcion: '', ruta: BASE, origen, cuerpo: `<section class="rv-intro"><h1>No encontramos esa página</h1><p><a href="${BASE}">Volver a la portada</a></p></section>` });
}

const xml = (v) => String(v || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function sitemap(articulos, origen) {
  const urls = [BASE, `${BASE}/sobre`, `${BASE}/anunciate`, `${BASE}/promociona`, `${BASE}/promocionados`, ...SECCIONES.map((s) => `${BASE}/${s.id}`)].map((u) => `<url><loc>${xml(origen + u)}</loc></url>`)
    .concat(articulos.map((a) => `<url><loc>${xml(origen + urlDe(a))}</loc><lastmod>${xml(a.actualizado || a.fecha)}</lastmod></url>`));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`;
}
export function rss(articulos, origen) {
  const items = articulos.slice(0, 30).map((a) => `<item><title>${xml(a.titulo)}</title><link>${xml(origen + urlDe(a))}</link><guid>${xml(origen + urlDe(a))}</guid><pubDate>${new Date(`${a.fecha}T12:00:00Z`).toUTCString()}</pubDate><category>${xml((seccionPorId(a.seccion) || {}).nombre || a.seccion)}</category><description>${xml(a.entrada)}</description></item>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${xml(NOMBRE)}</title><link>${xml(origen + BASE)}</link><description>${xml(LEMA)}</description><language>es</language>${items}</channel></rss>`;
}
export { enLinea };

// ---------- Promociona tu juego ----------
export function ctaPromo() {
  return `<section class="rv-cta" aria-label="Promociona tu juego"><p class="rv-cta-etq">¿Hiciste un videojuego?</p><p class="rv-cta-titulo">Promociónalo en Génesis</p><p>Anuncios, reseña honesta y videos.</p><a class="boton" href="${BASE}/promociona">Postula tu juego</a></section>`;
}
const opciones = (lista) => lista.map((o) => `<option>${esc(o)}</option>`).join('');
export function paginaPromociona(origen) {
  const cuerpo = `<section class="rv-intro"><p class="rv-conv-etq">Convocatoria abierta</p><h1>Promociona tu juego</h1><p>¿Hiciste un videojuego? Postúlalo y lo damos a conocer en Génesis. Puede estar en Steam, itch.io, consolas, celular o donde sea.</p><p><a class="boton" href="#postular">Postular mi juego</a></p></section>
<section class="rv-bloque"><h2>Qué recibe tu juego</h2><ol class="rv-paso">${PROMO.paquete.map(([t, d]) => `<li><b>${esc(t)}</b><br><span class="sub">${esc(d)}</span></li>`).join('')}</ol><p class="sub">Dura ${PROMO.semanas} semanas. Si hay fila, te damos fecha.</p></section>
<section class="rv-bloque"><h2>Cómo funciona</h2><ol class="rv-paso">
<li><b>Postulas</b> tu juego con su página oficial y su video.</li>
<li><b>Te respondemos</b> en hasta ${PROMO.diasRevision} días.</li>
<li><b>Jugamos</b> y preparamos la reseña y los videos.</li>
<li><b>Lo promocionamos</b> durante ${PROMO.semanas} semanas.</li>
<li><b>Te contamos</b> cuántas personas lo vieron.</li>
</ol></section>
<section class="rv-bloque"><h2>Reglas</h2><ul class="rv-reglas">${PROMO.reglas.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></section>
<section class="tarjeta" id="postular" aria-labelledby="t-postular">
<p class="etiqueta" id="t-postular">POSTULA TU JUEGO</p>
<p class="sub" id="promo-sesion">Necesitas una cuenta de Génesis para postular.</p>
<form class="formulario" id="f-promo" autocomplete="off">
<label>Nombre del juego *<input name="juego" required maxlength="80"></label>
<label>Estudio o desarrollador *<input name="estudio" required maxlength="80"></label>
<label>País<input name="pais" maxlength="40"></label>
<label>Género<input name="genero" maxlength="60"></label>
<label>Etapa *<select name="etapa" required><option value="">Elige…</option>${opciones(PROMO.etapas)}</select></label>
<fieldset class="rv-pide"><legend>Dónde está o estará tu juego *</legend>${PROMO.tiendas.map((x) => `<label class="rd-casilla"><input type="checkbox" name="donde" value="${esc(x)}"> ${esc(x)}</label>`).join('')}</fieldset>
<label>Fecha de lanzamiento<input name="lanzamiento" maxlength="40" placeholder="Si aún no sale, la fecha o «2027»"></label>
<label>Precio<input name="precio" maxlength="40"></label>
<label>Enlace oficial del juego * <span class="sub">(su página en la tienda o su sitio oficial; lo usamos para revisar tu juego, no se muestra en la vitrina)</span><input name="tienda" type="url" required placeholder="https://"></label>
<label>Más enlaces de tiendas <span class="sub">(uno por renglón, hasta ${PROMO.maxEnlaces}; solo para el equipo)</span><textarea name="enlaces" rows="3" placeholder="https://"></textarea></label>
<label>Redes sociales del juego o del estudio <span class="sub">(uno por renglón, hasta ${PROMO.maxRedes})</span><textarea name="redes" rows="3" placeholder="https://"></textarea></label>
<label>Tu video promocional en YouTube * <span class="sub">(tráiler o demo; es el botón de tu ficha en la vitrina)</span><input name="trailer" type="url" required placeholder="https://www.youtube.com/watch?v="></label>
<label>Kit de prensa o material para usar<input name="prensa" type="url" placeholder="https://"></label>
<label>Cuéntanos tu juego en pocas líneas *<textarea name="descripcion" required minlength="40" maxlength="400" rows="4"></textarea></label>
<label>Para quién es *<select name="edad" required><option value="">Elige…</option>${opciones(EDADES)}</select></label>
<label>Copia para la reseña *<select name="copia" required><option value="">Elige…</option>${opciones(PROMO.copias)}</select></label>
<fieldset class="rv-pide"><legend>Qué te interesa</legend>${PROMO.pide.map((x) => `<label class="rd-casilla"><input type="checkbox" name="pide" value="${esc(x)}" checked> ${esc(x)}</label>`).join('')}</fieldset>
<label class="rd-casilla"><input type="checkbox" name="derechos" required> El juego es mío o tengo permiso del estudio para postularlo.</label>
<label class="rd-casilla"><input type="checkbox" name="material" required> Autorizo usar el tráiler, las capturas y los textos de mi página y mi kit de prensa, con crédito.</label>
<label class="rd-casilla"><input type="checkbox" name="honesta" required> Entiendo que la reseña es honesta y puede no ser favorable.</label>
<button class="boton" type="submit">Enviar postulación</button>
<p class="rd-aviso oculto" id="promo-aviso" role="status"></p>
</form>
</section>`;
  return pagina({ titulo: 'Promociona tu juego', descripcion: 'Postula tu videojuego: publicidad en Génesis, reseña honesta y videos que invitan a ver su tráiler y seguirlo.', ruta: `${BASE}/promociona`, origen, cuerpo, activa: 'promociona', scripts: ['/comun/promocion.js'] });
}

export function paginaPromocionados(promos, origen) {
  const tarjetas = promos.map((p) => {
    const d = p.datos || {}; const video = enlaceYouTube(d.trailer);
    const host = (u) => new URL(u).hostname.replace(/^www\./, '');
    const redes = (d.redes || []).map(enlaceSeguro).filter(Boolean).map((u) => `<a href="${esc(u)}" rel="noopener nofollow" target="_blank">${esc(host(u))}</a>`).join(' · ');
    return `<article class="rv-promo" id="promo-${esc(p.id)}">
<p class="rv-avisos"><span>Promocionado</span></p>
<h2 class="rv-titular">${esc(p.juego)}</h2>
<p class="rv-meta">${esc([p.estudio, d.pais, d.genero].filter(Boolean).join(' · '))}</p>
<p>${esc(d.descripcion || '')}</p>
<p class="rv-meta">${esc([d.etapa, d.lanzamiento, d.precio].filter(Boolean).join(' · '))}${d.edad ? ` · ${esc(d.edad)}` : ''}</p>
${(d.donde || []).length ? `<p class="rv-meta">${d.etapa === 'Próximamente' ? 'Llegará a' : 'Está en'}: ${esc(d.donde.join(', '))}</p>` : ''}
${redes ? `<p class="rv-meta">Síguelo: ${redes}</p>` : ''}
<p class="rd-botones">${video ? `<a class="boton" href="${esc(video)}" rel="sponsored noopener" target="_blank">Ver su video en YouTube</a>` : ''}${p.resena ? `<a class="boton secundario" href="${esc(p.resena)}">Leer la reseña</a>` : ''}</p>
</article>`;
  }).join('');
  const cuerpo = `<section class="rv-intro"><h1>Juegos promocionados</h1><p>Juegos que vale la pena conocer. Apóyalos viendo su video.</p></section>
${tarjetas || '<p class="sub">Muy pronto, los primeros juegos.</p>'}
${ctaPromo()}`;
  return pagina({ titulo: 'Juegos promocionados', descripcion: 'Videojuegos de colegas promocionados en Génesis.', ruta: `${BASE}/promocionados`, origen, cuerpo, activa: 'promocionados' });
}
