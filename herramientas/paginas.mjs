// Genera las páginas de cada máquina y de cada juego en línea: node herramientas/paginas.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { JUEGOS } from '../juegos/catalogo.js';
import { MULTI } from '../multi/catalogo.js';
import { miniaturaDe } from '../comun/arte.js';
const raiz = new URL('../', import.meta.url);
const SITIO = 'https://genesis-ebon-nine.vercel.app';
const cabeza = (j, ruta) => `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="robots" content="noindex">
<title>${j.nombre} · Génesis</title>
<meta name="description" content="${j.lema || j.ayuda}">
<meta name="theme-color" content="#5B3A8C">
<link rel="icon" href="/comun/img/icono.svg?v=2" type="image/svg+xml">
<link rel="apple-touch-icon" href="/comun/img/icono-180.png?v=2">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Génesis">
<meta property="og:site_name" content="Génesis">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_MX">
<meta property="og:title" content="${j.nombre} · Génesis">
<meta property="og:description" content="${j.lema || j.ayuda}">
<meta property="og:url" content="${SITIO}${ruta}">
<meta property="og:image" content="${SITIO}${miniaturaDe(j)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Silkscreen&family=Rubik:wght@400;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/comun/estilo.css">
<link rel="stylesheet" href="/comun/maquina.css">
<script src="/comun/sonido.js"></script>
</head>`;
for (const j of JUEGOS.filter((x) => !x.propia)) { // propia: la página del juego se escribe a mano
  const html = `${cabeza(j, `/juegos/${j.id}/`)}
<body data-juego="${j.id}">
<header class="barra">
<a class="marca" id="volver" href="/">GÉNESIS</a>
<div class="bolsa"><span id="modo"></span></div>
</header>
<main class="juego">
<p class="etiqueta" id="titulo">${j.nombre.toUpperCase()}</p>
<div class="pantalla">
<canvas id="lienzo" width="${j.nitido ? 720 : 360}" height="${j.nitido ? 1280 : 640}" role="img" aria-label="Juego ${j.nombre}"></canvas>
<div class="inicio oculto" id="inicio">
<p class="etiqueta" id="inicio-titulo"></p>
<p id="inicio-texto"></p>
<button type="button" class="boton" id="empezar">Jugar</button>
</div>
</div>
<p id="aviso" aria-live="polite"></p>
<div class="mandos oculto" id="mandos"></div>
<section class="tarjeta oculto" id="final" aria-live="polite">
<p class="etiqueta" id="final-titulo">FIN DE LA PARTIDA</p>
<p id="final-texto"></p>
<div class="acciones">
<button type="button" class="boton" id="otra">Otra partida · 1</button>
<button type="button" class="boton secundario" id="ver">Ver repetición</button>
<button type="button" class="boton secundario" id="compartir">Copiar enlace</button>
<a class="boton secundario" id="al-salon" href="/">Volver al salón</a>
</div>
</section>
<section class="tarjeta oculto" id="clip">
<p class="etiqueta">CLIP DE TUS ÚLTIMOS 30 SEGUNDOS</p>
<div class="acciones">
<button type="button" class="boton" id="grabar">Crear clip</button>
<a class="boton secundario oculto" id="bajar" download>Descargar clip</a>
</div>
</section>
</main>
<script type="module" src="/comun/maquina.js"></script>
</body>
</html>
`;
  mkdirSync(new URL(`juegos/${j.id}/`, raiz), { recursive: true });
  writeFileSync(new URL(`juegos/${j.id}/index.html`, raiz), html);
}
for (const j of MULTI.filter((x) => !x.propia)) {
  const html = `${cabeza(j, `/multi/${j.id}/`)}
<body data-juego="${j.id}" data-tipo="multi">
<header class="barra">
<a class="marca" href="/">GÉNESIS</a>
<div class="bolsa"><span>${j.tipo === 'duelo' ? '1 vs 1' : 'En equipo'}</span></div>
</header>
<main class="juego">
<p class="etiqueta" id="titulo">${j.nombre.toUpperCase()}</p>
<section class="tarjeta" id="sala">
<img class="sala-portada" src="${miniaturaDe(j)}" alt="" width="640" height="480">
<p id="sala-ayuda"></p>
<label class="campo">Tu nombre<input id="nombre" maxlength="16" autocomplete="nickname"></label>
<button type="button" class="boton" id="crear">Crear sala</button>
<div class="unirse"><input id="codigo" maxlength="4" placeholder="CÓDIGO" autocapitalize="characters" aria-label="Código de la sala"><button type="button" class="boton secundario" id="unirse">Unirme</button></div>
<button type="button" class="boton secundario" id="practicar">Practicar</button>
<a class="boton secundario" href="/#salon">Volver al salón</a>
</section>
<section class="tarjeta oculto" id="espera">
<p class="etiqueta">SALA <span id="sala-codigo" class="codigo"></span></p>
<p class="sub" id="espera-texto"></p>
<ul class="jugadores" id="jugadores"></ul>
<div class="acciones">
<button type="button" class="boton" id="empezar">Empezar</button>
<button type="button" class="boton secundario" id="invitar">Invitar</button>
<button type="button" class="boton secundario" id="salir">Salir</button>
</div>
</section>
<div class="pantalla oculto" id="pantalla">
<canvas id="lienzo" width="360" height="640" role="img" aria-label="Juego ${j.nombre}"></canvas>
</div>
<p id="aviso" aria-live="polite"></p>
<div class="mandos filas oculto" id="mandos"></div>
<section class="tarjeta oculto" id="final" aria-live="polite">
<p class="etiqueta" id="final-titulo">FIN DE LA PARTIDA</p>
<p id="final-texto"></p>
<p class="sub oculto" id="final-espera">Espera a que empiece otra partida.</p>
<div class="acciones">
<button type="button" class="boton" id="otra">Otra partida</button>
<button type="button" class="boton secundario" id="a-la-sala">Volver a la sala</button>
</div>
</section>
</main>
<script type="module" src="/comun/multi.js"></script>
</body>
</html>
`;
  writeFileSync(new URL(`multi/${j.id}/index.html`, raiz), html);
}
console.log('páginas listas:', [...JUEGOS, ...MULTI].map((j) => j.id).join(', '));
