# Ruta Neón · cómo está hecho

> El código legible vive en `fuentes/ruta-neon/`. Lo que hay en `juegos/ruta-neon/*.js` está comprimido y se genera con `node herramientas/comprimir.mjs ruta-neon`.

Para quien vaya a cambiarlo. Todo el arte, la música y los sonidos salen del código: no hay imágenes ni audios (salvo la miniatura).

## Mapa de archivos (`juegos/ruta-neon/`)

| Archivo | Qué tiene |
|---|---|
| `datos.js` | Pistas, autos, copas y pilotos. Solo números y nombres. |
| `sim.js` | Las reglas. Solo cuentas exactas: el servidor repite cada partida. |
| `piloto.js` | Jugador automático para medir. Destreza de 0 a 1. |
| `garaje.js` | Neones, precios, adornos, cajas, misiones y trofeos. Funciones puras: las usan el teléfono y el servidor. |
| `banco.js` | Dónde vive el garaje: cuenta o teléfono. Se ve al instante y luego lo confirma el servidor. |
| `musica.js` / `sintes.js` | Partituras / instrumentos. |
| `dibujo.js` | Qué pantalla toca, efectos que solo se ven y finura automática. |
| `arte/marco.js` | Lienzo por software: una lista de pixeles que se vuelca de una vez. |
| `arte/almacen.js` + `obrero.js` | Forja dibujos e instrumentos en otro hilo y los guarda. |
| `arte/escena.js`, `pista.js`, `cielos.js`, `horizontes.js` | La carrera: autos, ruta, cielo y fondo. |
| `arte/cosas.js`, `cosas2.js`, `escenarios.js` | Objetos y las zonas donde aparecen. |
| `arte/autos.js`, `adornos.js`, `estilo.js` | Carrocerías, pinturas, viniles y piezas. |
| `arte/vestibulo.js`, `taller.js`, `portada.js`, `carteles.js`, `toque.js` | Menús, garaje, cajas, sorteo y presentación. |
| `arte/tablero.js`, `tablas.js`, `fiesta.js`, `trofeos.js`, `pausa.js` | Tablero, tablas, celebración, copas y pausa. |
| `arte/banda.js`, `sonido.js` | Toca la música / motor y efectos. |
| `api/_lib/rutaneon.js` | El garaje en la cuenta (servidor). |

## Cómo agregar

- **Una pista:** una entrada al final de `MAPAS` (tramos, zonas y pits), su tema en `musica.js` con el mismo `id`, y su color y postal en `carteles.js` (`TINTE`, `VISTA`). Mide que el piloto quede entre 5.5 y 7 en promedio.
- **Un auto:** una entrada en `AUTOS`, su carrocería en `autos.js`, su precio en `PRECIOS` y su voz de motor en `sonido.js` (`VOZ`).
- **Un adorno:** al **final** de su lista en `RANURAS`. El número viaja en las partidas guardadas: nunca se reordena.
- **Un tema:** secciones A, B, C y D con capas. La C es la de espera (tablas y presentación).

## Reglas que no se rompen

1. `sim.js` no usa seno, coseno, hora ni azar externo.
2. Lo elegido en el menú viaja como las primeras 20 acciones (`preparacion`), así la repetición sale idéntica.
3. El teléfono nunca dice cuánto ganó: el servidor vuelve a jugar y paga.
4. Las pantallas reciben la hora contada desde que se abrieron (`t`). La hora absoluta es `T.t`. No se mezclan.

## Cómo se prueba

- `node pruebas/ruta-neon.test.js`: reglas, garaje, servidor con base falsa, dos teléfonos, trampas, todas las pantallas y todo el sonido.
- `node kit/genesis-kit.mjs probar ruta-neon` y `simular ruta-neon`.
- `JSDOM_DIR=/ruta node pruebas/interfaz.test.js`: juega todas las máquinas del salón, incluida esta con su vestíbulo, y compara cada repetición. Correrla cuando cambie `comun/maquina.js`.
- En un navegador de verdad, siempre. Tres errores del 22-dic solo aparecieron ahí: la caja que no abría (el reloj de la pantalla no empezaba en cero) y dos fallas de sonido que el motor tapa con un `try`. Ya tienen su prueba.
- `?finura=1` o `?finura=1.5` en la dirección fija la calidad para comparar.

## Tráiler

`herramientas/trailer-ruta-neon.mjs` y `.py` arman un video vertical de 52 s con momentos reales del juego, su música y sus efectos. Al cambiar el arte o las reglas se vuelve a generar; si cambian las reglas, hay que buscar momentos nuevos (los tramos dependen de la semilla).
