# Persever Z (`ruta-neon`) · cómo está hecho

> El código legible vive en `fuentes/ruta-neon/`. Lo que hay en `juegos/ruta-neon/*.js` está comprimido y se genera con `node herramientas/comprimir.mjs ruta-neon`.

Para quien vaya a cambiarlo. Todo el arte, la música y los sonidos salen del código: no hay imágenes ni audios (salvo la miniatura).

## Mapa de archivos (`juegos/ruta-neon/`)

| Archivo | Qué tiene |
|---|---|
| `datos.js` | Pistas, autos, copas, pilotos y el carácter de cada rival. Solo números y nombres. |
| `sim.js` | Las reglas. Solo cuentas exactas: el servidor repite cada partida. |
| `piloto.js` | Jugador automático para medir. Destreza de 0 a 1. |
| `garaje.js` | Neones, precios, adornos, cajas, misiones y trofeos. Funciones puras: las usan el teléfono y el servidor. |
| `banco.js` | Dónde vive el garaje: cuenta o teléfono. Se ve al instante y luego lo confirma el servidor. |
| `musica.js` / `sintes.js` | Partituras / instrumentos. |
| `dibujo.js` | Qué pantalla toca, efectos que solo se ven y finura automática. |
| `arte/marco.js` | Lienzo por software: una lista de pixeles que se vuelca de una vez. |
| `arte/almacen.js` + `obrero.js` (en la raíz del juego) | Forja dibujos e instrumentos en otro hilo y los guarda. |
| `arte/escena.js`, `pista.js`, `cielos.js`, `horizontes.js` | La carrera: autos, ruta, cielo y fondo. |
| `arte/cosas.js`, `cosas2.js`, `escenarios.js` | Objetos y las zonas donde aparecen. |
| `arte/autos.js`, `adornos.js`, `estilo.js` | Carrocerías, ruedas (`llanta`, `rodar`), pinturas, viniles, calcomanías y piezas. |
| `arte/vestibulo.js`, `taller.js`, `portada.js`, `carteles.js`, `toque.js` | Menús, garaje, cajas, sorteo y presentación. |
| `arte/tablero.js`, `tablas.js`, `fiesta.js`, `trofeos.js`, `pausa.js` | Tablero y arranque, tablas, celebración, copas y pausa. |
| `arte/banda.js`, `sonido.js` | Toca la música / motor y efectos. |
| `v1/` | Las reglas del estreno, congeladas. |
| `v2/`, `v3/` | Las reglas de ahora con los rivales (2) o el MAMUT (2 y 3) de antes. |
| `api/_lib/rutaneon.js` | El garaje en la cuenta (servidor), un lugar por temporada. |

## Cómo agregar

- **Una pista:** una entrada al final de `MAPAS` (tramos, zonas y pits), su tema en `musica.js` con el mismo `id`, y su color y postal en `carteles.js` (`TINTE`, `VISTA`). Mide que el piloto quede entre 5.5 y 7 en promedio.
- **Un auto:** una entrada en `AUTOS`, su carrocería en `autos.js`, su precio en `PRECIOS` y su voz de motor en `sonido.js` (`VOZ`).
- **Un adorno:** al **final** de su lista en `RANURAS`. El número viaja en las partidas guardadas: nunca se reordena.
- **Una calcomanía:** además de su nombre en `RANURAS`, una función en `CALCA` (`arte/adornos.js`) que dice qué color va en cada punto de la carrocería, y su recorte para la lista en `RECORTE` (`arte/taller.js`). De la 12 en adelante se mueven: su dibujo no cambia, rota la paleta (`RONDA`).
- **Un rival:** su nombre y país en `PILOTOS`; su lugar en la lista le da el carácter (`ES`).
- **Un tema:** secciones A, B, C y D con capas. La C es la de espera (tablas y presentación).

## Reglas que no se rompen

1. `sim.js` no usa seno, coseno, hora ni azar externo.
2. Lo elegido en el menú viaja como las primeras 22 acciones (`preparacion`), así la repetición sale idéntica.
3. El teléfono nunca dice cuánto ganó: el servidor vuelve a jugar y paga.
4. Las pantallas reciben la hora contada desde que se abrieron (`t`). La hora absoluta es `T.t`. No se mezclan.

## Puntos, empates y eliminados

- `puntosDe(e, lugar)`: 30 al primero y uno menos por cada lugar, igual con 30, 25 y 20 autos (el último de la segunda se lleva 6 y el de la tercera, 11).
- Después de la 1.ª y la 2.ª salen los 5 con menos puntos de la general.
- Empates: va antes quien llegó mejor en la última carrera; si dos llegaron juntos, quien salió más atrás; si no, al azar. En la práctica decide siempre el primero: dos autos no llegan al mismo punto.

## Rivales

- Cada uno tiene un carácter (`CARACTER` en `datos.js`): 3 ases, 6 inconstantes, 7 promedio a la alta, 7 a la baja y 6 siempre malos. `dias` son los rangos de ritmo; en cada carrera toca uno al azar.
- La parrilla se ordena por cómo viene cada quien hoy, con algo de azar. Los ases van siempre 5.º, 10.º y 19.º (VALERIA, EL RAYO y MATEO; en la Copa Leyenda, DAKOTA, KENJI y ZION).
- Cada carrera se sortea el día de cada rival (`caracterDe` en `datos.js`): un as corre muy bien 3 de cada 5 veces y tiene un día malo de cada 5; un promedio a la alta hace una gran carrera de cada 6. Hacerlos más variables facilita la copa al jugador, porque el que es parejo suma más puntos: por eso los días buenos ahora son más rápidos.
- La Copa Leyenda tiene sus 29 pilotos (`LEYENDAS`). Un piloto nuevo necesita su bandera en `BANDERAS` (`arte/ui.js`).
- Las reglas van en la versión 3. `v2/` usa el mismo `sim.js` con los rivales de antes. Si cambias otra cosa de las reglas, congela antes una copia, como `v1/`.
- Para que los tres peleen la copa, el que sale más atrás corre un poco más (`extra`), y en cada campeonato unos llegan mejor que otros (`RACHA`).
- Los finos (los ases, y un inconstante en su buen día) rebasan por el centro y vuelven a la orilla. Los demás no se ponen tres a la par. Sin eso, los ases se quedaban atorados o la ruta se tapaba.
- Si los rebasas, contestan con nitro (`PICA`).

## Arranque

- En la cuenta no hay nitro: el botón se llama ARRANCA y es verde. Una aguja recorre la barra y el anillo del botón; hay que tocar en el verde (`VERDE`: medio segundo alrededor del «¡YA!»).
- Bien: sales con velocidad y aceleras el triple durante 1.3 s. Antes o después: sales normal, sin castigo. No da ni gasta nitro.

## Gasolina

- El tanque son **4 cuadros**. Un cuadro rinde **una vuelta con un nitro**: la vuelta gasta 0.92 y cada nitro 0.08 (`GAS_NITRO`). Con más nitros por vuelta dura menos; con ninguno, un poco más.
- **Ahorro:** mientras cargas rebufo, o frenas para seguir pegado atrás, la vuelta gasta 10 % menos (`AHORRO`, `e.ahorra`).
- Son 5 vueltas. Con un nitro por vuelta alcanza para 4, sin ninguno para 4.35 y ahorrando el 100 % del camino para 4.93 contando la reserva. Siempre hay que cargar una vez. Por eso la vuelta gasta 0.92: con 0.85 el ahorro permitía terminar sin parar.
- Se empieza a gastar al cruzar la línea de meta, no desde el lugar en la parrilla. Así la primera vuelta también es un cuadro exacto.
- Seco, el auto avanza al 35 % de su velocidad durante un 10 % de vuelta (`RESERVA`, `LENTO`) y se detiene. Si en ese tramo hay pits o está la meta, llega.
- `cuadros(e)`, `vueltasQueFaltan(e)`, `alcanza(e)` y `pidePits(e)` viven en `sim.js`: el tablero, el piloto y el sonido preguntan ahí. Los pits solo se avisan si la gasolina no llega a la meta o el auto está dañado.
- El ritmo de carga (`GAS_RITMO`) está puesto para que la parada dure lo mismo que con las reglas del estreno (1 s en la caja). Más rápido hace el campeonato más fácil.

## Nitro en recta

En una recta, con el volante quieto y el auto derecho, el nitro se carga solo muy despacio (`CARGA_RECTA`): un cuarto por vuelta si vas derecho en todas. Sirve para completar lo que falta. El tablero dice «RECTA +».

## Temporadas del garaje

- `TEMPORADA` en `garaje.js` dice en qué lugar se guarda (`garaje2`, en la cuenta y en el teléfono). Al subirla, todos empiezan de cero. Lo de antes no se borra: queda como respaldo en su lugar de siempre.
- El casco y la copa salen al perfil de Génesis: `llevar()` en `garaje.js` anota el día en `perfil`, `trofeosDe()` en `api/_lib/rutaneon.js` los da como objetos de la repisa y `api/_lib/coleccion.js` los junta con los de otros juegos. Su imagen está en `comun/img/trofeos/`, sacada del mismo dibujo del juego.
- Ninguna caja se queda en nada: si sale repetida paga por rareza más un bono, y las de oro, leyenda y mítica dan neones siempre (`CAJAS` en `garaje.js`).
- Lo que paga cada copa son tres listas en `garaje.js`, una fila por copa: `PREMIOS` (por lugar), `EXTRA_PODIO` y `PUESTOS` (qué caja toca). La prueba revisa que la Leyenda pague más del doble que la Neón en los 30 lugares.
- Una caja ganada se guarda como `[número, semilla]`. La mítica va como `[4, semilla, 1]`: la oficial de antes la lee como una de leyenda y no la borra, porque la vista previa y la oficial comparten la base. Para saber cuál es, usa `tipoCaja(c)`, nunca `c[0]`.
- El teléfono manda su temporada en cada pedido. Una página abierta desde antes sigue viendo la suya, y cada partida se paga en la temporada de sus reglas.
- Volumen, palanca y gráficos no se reinician; los consejos de la primera vez, sí.

| Temporada | Desde | Qué cambió |
|---|---|---|
| 1 | 23-dic-2026 | Estreno. COLIBRÍ y NEÓN gratis |
| 2 | 24-dic-2026 | Solo COLIBRÍ gratis; NEÓN a 900 (810 con 100 rebases y 40 rebufos); calcomanías |

## Versiones de las reglas

El juego ya es público: cambiar una regla cambia cómo se repiten las partidas guardadas. Va por la **versión 4**.

| Versión | Qué tenía |
|---|---|
| 1 (estreno, 23-dic-2026) | Puntos de 100 a 2, tanque de 4.2 vueltas, salida perfecta con NITRO, rivales por nivel fijo |
| 2 (24-dic-2026) | Puntos de 30 a 1 y desempates, gasolina por cuadros con ahorro, avance lento al quedarse seco, ARRANCA, nitro en recta, ases y caracteres, calcomanías |
| 3 (25-dic-2026) | Ases con carreras malas, promedios que a veces brillan y 29 pilotos propios en la Copa Leyenda |
| 4 (26-dic-2026) | MAMUT con velocidad 124 (antes 115) y 3 puntos de rebufo (antes 2) |

- `v1/sim.js` es una copia congelada (15 KB comprimidos). Comparte `datos.js` y el dibujo; `dibujo.js` y `tablero.js` respetan `e.v === 1` donde hace falta.
- La prueba guarda resultados del juego publicado: si algo mueve la versión 1, falla.
- Si cambias números de `datos.js` que usa una versión vieja (velocidad de un auto, una pista), esa versión también se mueve. Para los autos está `AUTOS_3`, los de las versiones 1 a 3: en las reglas y al dibujar una partida se piden con `autosDe(e)`, nunca directo de `AUTOS`.
- Para el próximo cambio de reglas: crea `v4/` (basta con `crear(semilla, 4)` si el cambio se puede elegir por `e.v`; si no, una copia de `sim.js`), sube `version` en `juegos/catalogo.js` y en `catalogo.json`, y regístrala en `api/_lib/juegos.js`.
- Una pestaña abierta desde antes del cambio sigue jugando con sus reglas y también cobra: el teléfono dice su versión al pedir la partida (`api/partida/iniciar.js`). Solo en juegos sin Gran Tabla.

## Cómo se prueba

- `node pruebas/ruta-neon.test.js`: reglas (puntos, empates, ases, arranque, ahorro, nitro en recta), garaje, temporadas, servidor con base falsa, dos teléfonos, trampas, todas las pantallas y todo el sonido.
- `node kit/genesis-kit.mjs probar ruta-neon` y `simular ruta-neon`.
- `JSDOM_DIR=/ruta node pruebas/interfaz.test.js`: juega todas las máquinas del salón, incluida esta con su vestíbulo, y compara cada repetición. Correrla cuando cambie `comun/maquina.js`.
- En un navegador de verdad, siempre. Tres errores del 22-dic solo aparecieron ahí: la caja que no abría (el reloj de la pantalla no empezaba en cero) y dos fallas de sonido que el motor tapa con un `try`. Ya tienen su prueba.
- `?finura=1` o `?finura=1.5` en la dirección fija la calidad para comparar.

## Tráiler

`herramientas/trailer-ruta-neon.mjs` y `.py` arman un video vertical de 52 s con momentos reales del juego, su música y sus efectos. Al cambiar el arte o las reglas se vuelve a generar; si cambian las reglas, hay que buscar momentos nuevos (los tramos dependen de la semilla). **Pendiente:** los tramos actuales se eligieron con la versión 1 y el nombre anterior.

## Teléfono acostado (prueba de concepto, 30-dic-2026)

- Página: `prueba-concepto/persever-horizontal/`. Se maneja o se ve sola (`?ver=1&auto=0-5&pista=0-5`). No guarda nada ni paga neones.
- `formato(ancho, 360, izquierda, derecha)` en `arte/marco.js` cambia las medidas. Las reglas no cambian: la misma partida vale parada o acostada.
- La cámara acostada es `ACOSTADA` en `arte/pista.js`. El tablero es `tableroAcostado()` en `arte/tablero.js`: usa las mismas piezas, movidas con `origen(x, y)`.
- `lejanas()` en `arte/escena.js` agrega dos filas de decorado a los lados. Solo es dibujo.
- Falta: vestíbulo, garaje, sorteo, presentación, tablas, fiesta, pausa, y conectarlo con `comun/maquina.js`.

## Peso

- `herramientas/comprimir.mjs` junta el código en pocos archivos (`ENTRADAS` dice cuáles se piden desde fuera). Un módulo que se importe desde fuera del juego debe estar en esa lista.
- La imagen de carga es AVIF. Un teléfono que no lo abra (iPhone con iOS 15 o anterior) ve el fondo morado y la barra.

## Pausa y salidas (31-dic-2026)

- Pausa: botón bajo el mapa (`PAUSA_B` en `arte/tablero.js`). Desde ahí se sigue, se va al menú o se sale al Salón; las dos últimas piden confirmar.
- La portada y el menú tienen el botón de salida arriba a la izquierda (`salida()` en `arte/vestibulo.js`).
- Volver al castillo: si el castillo abre el juego con `/juegos/ruta-neon/?volver=/ruta-del-castillo/&lugar=castillo`, el botón dice CASTILLO y regresa ahí. Sirve para cualquier juego con vestíbulo. `LUGARES` en `comun/maquina.js` lista los lugares; solo acepta rutas de este sitio.
