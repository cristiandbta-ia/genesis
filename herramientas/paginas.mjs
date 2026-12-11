// Genera juegos/<id>/index.html para cada máquina del catálogo: node herramientas/paginas.mjs
import { writeFileSync } from 'node:fs';
import { JUEGOS } from '../juegos/catalogo.js';
const raiz = new URL('../', import.meta.url);
for (const j of JUEGOS) {
  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, user-scalable=no">
<meta name="robots" content="noindex">
<title>${j.nombre} · Genesis</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Silkscreen&family=Rubik:wght@400;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/comun/estilo.css">
<link rel="stylesheet" href="/comun/maquina.css">
</head>
<body data-juego="${j.id}">
<header class="barra">
<a class="marca" id="volver" href="/">GENESIS</a>
<div class="bolsa"><span id="modo"></span></div>
</header>
<main class="juego">
<p class="etiqueta" id="titulo">${j.nombre.toUpperCase()}</p>
<div class="pantalla">
<canvas id="lienzo" width="360" height="640" role="img" aria-label="Juego ${j.nombre}"></canvas>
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
<button type="button" class="boton" id="otra">Otra partida · 1 moneda</button>
<button type="button" class="boton secundario" id="ver">Ver repetición</button>
<button type="button" class="boton secundario" id="compartir">Copiar enlace</button>
<a class="boton secundario" id="al-salon" href="/">Volver al salón</a>
</div>
</section>
<section class="tarjeta oculto" id="clip">
<p class="etiqueta">CLIP PARA REELS · ÚLTIMOS 30 SEGUNDOS</p>
<div class="acciones">
<button type="button" class="boton" id="grabar">Guardar clip vertical</button>
<a class="boton secundario oculto" id="bajar" download>Descargar clip</a>
</div>
</section>
</main>
<script type="module" src="/comun/maquina.js"></script>
</body>
</html>
`;
  writeFileSync(new URL(`juegos/${j.id}/index.html`, raiz), html);
}
console.log('páginas listas:', JUEGOS.map((j) => j.id).join(', '));
