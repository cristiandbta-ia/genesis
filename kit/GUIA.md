# Kit de desarrolladores de Genesis

Guía para que la IA y los desarrolladores (Claude Code, Codex, Cursor) hagan juegos que se acoplen bien a Genesis. Es inspiración y guía: la filosofía y las mecánicas de la plataforma, cómo es una máquina, cómo se conecta con la economía y cómo avanza un juego en la Incubadora. No describe ni comparte los juegos que ya están en Genesis.

**Privado.** Este kit no se publica en npm ni en ningún sitio, y no abre nada en internet. No lo compartas fuera del equipo.

El kit pide **compatibilidad, no estilo**: lo que hace falta para que el juego corra en Genesis, cobre la moneda y su puntaje se pueda validar. Colores, música, arte, tema y mecánica son libres.

Cada regla tiene un estado, y el probador lo imprime junto a cada resultado:

- **obligatoria:** sin ella el juego no funciona en el salón o el servidor no puede validarlo. Si falta, el probador marca ✗.
- **recomendada:** ayuda a que el juego encaje mejor. Si falta, el probador avisa con !.
- **propuesta:** aún no la deciden los fundadores. Si falta, el probador avisa con !.
- **opcional:** solo se informa.

## 1. La filosofía

- **Comunidad latina primero.** Un lugar para jugar, crear, aprender y compartir, en español, en el celular y la tableta. Primero identidad y valores; ganar dinero no es la prioridad.
- **Seguro y familiar.** Hay perfiles de niño con control parental, y el sitio de niños irá aparte, sin anuncios ni texto libre.
- **Gratis para jugar, sin ventaja por dinero real.** Las monedas se ganan jugando; nadie compra puntos.
- **Respeto a los derechos de autor.** Todo juego declara su inspiración y no usa arte, personajes ni música ajenos sin permiso.
- **Innovación.** Cada juego con una mecánica propia y fácil de explicar.
- **Menos texto.** Cada pantalla dice solo lo que un jugador necesita.

## 2. Cómo trabajamos

- `main` es la versión oficial. Solo cambia cuando un fundador dice que sí.
- **Vista previa por rama:** cada avance va en su rama, y cada push a la rama genera una vista previa privada en Vercel. Ábrela en tu celular y juega antes de pedir el sí.
- Antes de dar algo por terminado: `probar`, `simular` y `npm run probar`.
- Dos nombres para los prototipos: **prueba de concepto** (cómo se ve) y **prueba de mecánica** (cómo se juega). Si una prueba de concepto parece buena idea, primero se propone y se espera el sí.
- Nunca subas claves ni archivos `.env`. Las claves viven en Vercel.
- Si cambian las reglas de una máquina ya publicada, guarda las anteriores en `juegos/<id>/v<n>/` y sube su `version`: las repeticiones viejas se siguen viendo con sus reglas.

## 3. Dos caminos para publicar

- **Máquina del salón:** el juego corre dentro de Genesis con el motor común, cobra la moneda y entra a la Gran Tabla. Es lo que arma este kit, y tiene las reglas obligatorias de la sección 5.
- **Juego de la Incubadora con enlace:** el juego vive en su propio sitio y la Incubadora guarda el enlace de la demo y del juego (https). No tiene que seguir las reglas del salón: ni repetición, ni lienzo, ni controles. Las monedas de demo y juego se cobran en Genesis al dar acceso.

## 4. Cómo es una máquina del salón

Una máquina son unos archivos en `juegos/<id>/` más su registro. Lo demás lo pone el motor común (`comun/maquina.js`) sin que el juego haga nada:

| Lo pone el motor | Cómo funciona |
|---|---|
| Moneda por partida | 1 moneda básica por partida libre; cada día que el jugador entra recibe 50, que se acumulan. |
| Moneda dorada | Una al día, en la máquina rankeable que elija el jugador; esa partida va a Competitivo con repetición. |
| Repetición | Se guardan la semilla y los toques, no un video. El servidor vuelve a jugar la partida y el puntaje es el suyo. |
| Gran Tabla | Competitivo (40), Libre (50), Semanal (30) y Personal; un puntaje por cuenta y máquina. |
| XP, niveles e insignias | Al terminar cada partida (`comun/progreso.js`). |
| Clip para reels | Últimos 30 s en vertical. Con `clips` (abajo), los tramos que diga el juego y con su sonido. |

Lo que pone tu juego:

- **`sim.js`, las reglas.** Exporta `ID`, `ACCIONES`, `ANCHO = 360`, `ALTO = 640`, `PASOS_POR_SEGUNDO = 60`, `PASOS_MAX`, `crear(semilla)` y `avanzar(e, accion)`. El estado lleva `paso`, `puntos` (enteros), `fin` y `ultimo` (lo que pasó en este paso).
- **`dibujo.js`, lo que se ve y se oye.** Exporta `dibujar(g, e, C, f)` y, si quieres, `sonar(e, audio)`. No cambia la partida. El dibujo es tuyo: `C` trae los colores del salón por si te sirven, y `comun/musica.js` está disponible si quieres usarlo.
- **`piloto.js`**, un jugador automático para `simular`. No lo usa el salón.
- **`index.html`**, la página. La crea `nuevo`.
- **El registro** en `juegos/catalogo.js` (nombre, género, ayuda, controles) y en `api/_lib/juegos.js` (para que el servidor valide). Lo hace `nuevo`, o `registrar` si creaste la carpeta a mano.

## 5. Reglas de compatibilidad

| Regla | Estado | Por qué |
|---|---|---|
| Todo el azar sale de `azar(semilla)`; nada de `Math.random`, la hora, seno, coseno, potencias ni logaritmos en `sim.js` (solo sumas, restas, multiplicaciones, divisiones y `Math.floor`, `min`, `max`, `abs`, `round`) | obligatoria | El servidor repite la partida y debe dar exactamente lo mismo |
| Una acción por paso, guardada como `[paso, accion]`; `0` es «no hizo nada» | obligatoria | Así se guardan los toques |
| `sim.js` no toca el navegador ni la red, y solo importa `../motor.js` y sus propios archivos | obligatoria | También corre en el servidor |
| Lienzo de 360×640 y 60 pasos por segundo | obligatoria | Es el lienzo y el reloj del salón |
| Puntos enteros | obligatoria | La Gran Tabla guarda enteros |
| Tope de 20 min por partida (`PASOS_MAX`) | obligatoria | El servidor repite cada partida para validarla |
| Cada control usa una acción de `ACCIONES`, y `toque` es `mitades`, `uno` o `tablero` | obligatoria | Son los toques que entiende el salón |
| Registrado en el catálogo y en el servidor, con las mismas versiones | obligatoria | Sin eso no aparece o no se valida |
| Partidas de 90 s como máximo, contando menús y cuenta regresiva (o `sinLimite`) | recomendada | El salón es de partidas cortas |
| Da puntos con toques al azar y con el piloto | recomendada | Un juego que casi nunca da puntos no engancha |
| Todo dentro de la carpeta del juego, nada cargado de internet | recomendada | Funciona igual siempre y sin depender de otro sitio |
| Ayuda de hasta 200 letras | propuesta | Textos cortos |
| Hasta 500 KB por juego, sin contar lo común | propuesta | Que cargue rápido en el celular |
| Sonido | opcional | Libre |

### Elecciones antes de jugar (menús)

Si el jugador elige algo antes de jugar (mapa, personaje, dificultad), esa elección va **dentro de `sim.js`** como acciones, con fases en el estado (por ejemplo `e.fase = 'elegir'` y luego `'jugar'`). Así la repetición sale idéntica. El tiempo de esas pantallas cuenta para la duración, así que conviene que cada pantalla elija sola después de unos segundos. La plantilla no trae menú porque no todo juego lo necesita.

### Controles con niveles

Si un control tiene niveles (por ejemplo, girar poco o mucho), cada nivel es una acción distinta y todas van en `ACCIONES`; si no, el probador lo rechaza como acción inventada. Usa una acción para el centro y ponla en `soltar` del control.

### Opciones del motor para juegos con más pantalla **(propuesta)**

Son opcionales: si el juego no las usa, el salón funciona igual que siempre.

- **Palanca.** Con `palanca` en el catálogo, el motor pone un thumbstick translúcido abajo al centro de la pantalla: empujar a un lado manda -1 o 1 y repite si se mantiene; con `niveles` y `centro` funciona como volante y manda su posición. Los controles con `palanca: true` van como botones translúcidos abajo a la derecha, y con `palanca: 'izquierda'`, a la izquierda; si llevan `soltar`, avisan al levantar el dedo. `teclas` les da teclas propias. Con `toqueHasta` (0 a 1), los toques debajo de esa altura solo cuentan en la palanca y sus botones. El juego deja libre esa franja. En `mitades`, si el control de un lado lleva `soltar`, levantar el dedo de la pantalla también lo avisa.
- **Menús que se tocan.** Si `dibujo.js` exporta `zonas(e)` y devuelve una lista de `{ x, y, w, h, accion }`, el juego está en un menú: tocar una zona manda su acción (que va en `ACCIONES`), la palanca se esconde y las flechas y Enter mueven y confirman (-1, 1 y 2). Una zona con `tecla` también responde a esa tecla (por ejemplo `Escape` para volver). Mientras se juega, devuelve `null`.
- **Movimiento parejo.** `dibujar(g, e, C, f, resto)` recibe en `resto` (de 0 a 1) cuánto falta para el siguiente paso. Si el juego adelanta las posiciones con ese dato, se ve fluido en pantallas de 60, 90 y 120 Hz. No cambia la partida.
- **Portada.** Si `dibujo.js` exporta `portada(g, C, f, ms)`, se anima detrás del botón «Jugar».
- **Lienzo más nítido.** En `index.html` el lienzo puede medir 720×1280: el motor lo escala y el juego sigue dibujando en 360×640.
- **Resumen.** Si `dibujo.js` exporta `resumen(e)`, ese texto abre el final de la partida.
- **Vestíbulo.** Si `dibujo.js` exporta `vestibulo(ctx)`, el juego trae sus propias pantallas antes de pagar la moneda (portada, menú, garaje, ajustes) y después de la partida (premio). `ctx` da `telefono` (leer y escribir en este teléfono), `cuenta()`, `plata()`, `pedir(accion, datos)` al servidor, `ninos` y `verVideo()` (enseña debajo la repetición y el video de la última partida). Devuelve `{ abrir(), pagando(), sinPlata(), volver(), terminar(datos), dibujar(g, ms), sonar(audio), puntero(tipo, x, y, dedo), tecla(k) }`: `abrir()` es una promesa con las acciones con que empieza la partida, y `terminar()` se cumple cuando el jugador ya vio su premio; de ahí se vuelve al menú del juego, nunca se le saca. Lo que se elige aquí viaja como las primeras acciones, así que la repetición sigue idéntica.
- **Pausa.** Con `pausa = { boton, dibujar(g, e, ms, cuenta), zonas(), tocar(accion) }`, ese botón, `Escape`, `p` o salir de la pestaña detienen la partida. La zona `seguir` la retoma tras 3, 2, 1 y `dejar` la abandona. La repetición no la registra: el tiempo del juego simplemente no avanza.
- **Tramos para grabar.** Con `clips(e)` → `[{ nombre, archivo, desde, hasta }]` (en pasos) y un `<div id="clips"></div>` en la página, el final ofrece un botón por tramo. Se graba en tiempo real y con el sonido del juego. `sello(g, e)` pone la marca del video en lugar de la del salón; solo se llama al repetir.
- **Rótulos.** Con `rotulos(e)` → `{ accion: 'TEXTO' }` cambia el nombre de un botón de la palanca según el momento (por ejemplo, NITRO pasa a SALIR en pits).
- **Sensibilidad.** Con `sensibilidad()` el juego da la curva de la palanca que eligió el jugador (`1` es lineal; más alto, más suave en el centro).

Si el juego guarda algo en la cuenta, lo escribe **solo el servidor** y a partir de volver a jugar la partida; lo que diga el teléfono no cuenta. Ejemplo completo: `api/_lib/rutaneon.js` y `juegos/ruta-neon/garaje.js` (las mismas funciones puras en los dos lados).

### Diseñar el puntaje

- Nunca premies abandonar ni quedarte quieto. `simular` compara el piloto con una partida sin tocar nada y avisa si quedarse quieto da lo mismo o más.
- Un abandono vale lo mismo que el peor resultado normal, nunca el lugar o los puntos que llevabas.
- Piensa en topes y empates: la Gran Tabla guarda un puntaje entero por cuenta, así que un puntaje con más rango desempata mejor.
- Si un recurso se agota (vidas, gasolina, tiempo), que ninguna estrategia gane sin usarlo.

### Calibrar con `simular`

`simular` juega muchas partidas con tu `piloto.js` y te da: reparto de puntajes, puntaje sin tocar nada, duración, cuántas partidas llegan al tope de tiempo, cuántas veces pasa cada `e.ultimo` y la peor semilla. Con `--traza <semilla>` ves esa partida evento por evento. Señales que hay que revisar:

- Todas las semillas dan lo mismo: falta variedad o el piloto no reacciona.
- La duración máxima queda cerca de `PASOS_MAX`: deja margen.
- Un evento raro (un choque, un abandono) aparece demasiado: busca la peor semilla y míralo con la traza.

## 6. La Incubadora, paso a paso

La Incubadora es donde un juego nace como idea y llega a lanzarse con la comunidad. Así funciona hoy en el código (`api/incubadora.js` y las funciones `inc_*` de la base).

### Quién hace qué

| Etapa | Quién la abre | Qué se puede hacer |
|---|---|---|
| 1. Idea | El creador, al iniciarla | Comentar, dar me gusta, proponer mejoras, guardar en wishlist y postularse al equipo si está abierto |
| 2. Prototipo | El creador | Lo mismo, más esbozos y primeros vistazos del equipo |
| 3. Producción | El creador | Lo mismo, más el Hype |
| 4. Demo | Un fundador | Acceso a la demo solo para Jugadores Beta, reporte de errores y mercado de participaciones |
| 5. QA | Un fundador | Lo mismo que en la demo: se pulen errores y mejoras antes del lanzamiento |
| 6. Lanzamiento | Un fundador | El juego se compra o se juega gratis, y el mercado sigue abierto |

Hoy el creador avanza hasta producción y un fundador autoriza demo, QA y lanzamiento (así quedó construido; los fundadores pueden cambiarlo). Las etapas solo avanzan una a la vez. Cada cambio de etapa se publica como novedad y avisa a quienes siguen el proyecto (wishlist, Hype y equipo).

### 1. Iniciar una idea

En Genesis › Incubadora › Iniciar una idea, con tu cuenta. Se pide:

- **Nombre** (hasta 60 letras) y **la idea en una frase** (de 10 a 160 letras).
- **Cómo se juega** (de 10 a 1500 letras) y **género**: Arcade, Acción, Aventura, Plataformas, Puzzle, Ritmo, Estrategia, Deportes, Carreras, RPG, Simulación, Narrativo, Multijugador u Otro.
- **Inspiración:** ninguna, un juego de Genesis (se elige de la lista) o uno externo con su nombre. Todo juego declara de dónde viene.
- **Dónde se publicaría:** en Genesis, externo (por ejemplo Steam) o exclusivo.
- **Si buscas equipo** y qué roles.

Hasta 3 ideas al día por cuenta. Al crearla, el creador recibe el 75 % y los fundadores el 15 %, repartido entre ellos. El 10 % de los Jugadores Beta llega con el Hype.

### 2. Armar el equipo (idea, prototipo y producción)

- Si el creador abrió el equipo, cualquiera se postula con su rol y un resumen corto.
- El creador acepta o rechaza a cada quien. Entrar al equipo de otro suma al rol Constructor del reino; dirigir un proyecto suma al rol Mago.
- El creador reparte el 75 % entre su equipo como quiera (debe sumar 75 y él sigue dentro). Puede cambiarlo hasta producción.
- El equipo sube imágenes y publica esbozos y novedades (con aviso a los seguidores). El creador pone la portada y las fechas de demo y lanzamiento.

### 3. Hype (solo en producción)

- Cuesta 1 moneda, uno por jugador. El equipo no da Hype a su propio juego.
- Quien da Hype es **Jugador Beta**: el 10 % se reparte en partes iguales entre todos ellos, y se vuelve a repartir con cada Hype nuevo.
- Esa moneda se reparte como cualquier otra que genere el juego.

### 4. Demo y QA (las autoriza un fundador)

- Para pasar a demo hace falta el enlace de la demo y su precio (puede ser 0).
- La demo es solo para Jugadores Beta, pagando su precio en monedas, y puede tener fecha límite.
- Desde la demo se pueden reportar errores (antes, lo que se reporta cuenta como mejora).
- **Desde la demo el reparto del equipo queda fijo**: ya no se cambian porcentajes, ahora son participaciones.

### 5. Lanzamiento (lo autoriza un fundador)

- Hace falta el enlace del juego. El precio puede ser 0; si cuesta, se paga en monedas y se reparte.

### Cómo se reparte lo que genera un juego

Cada moneda que entra (Hype, demo, juego) se reparte al momento según las participaciones:

- 75 % creadores, en la proporción que fijó el creador.
- 10 % Jugadores Beta, en partes iguales.
- 15 % fundadores.

Va al banco de monedas de cada quien, con decimales, y cada jugador ve en Perfil › Apoyos cuánto ganó por juego. Cada persona del equipo gana además 1 XP por cada moneda que genera el juego.

### Mercado de participaciones (demo, QA y lanzamiento)

- Quien tiene participaciones pone a la venta un porcentaje con un precio por cada 1 %, en monedas básicas.
- Cualquiera compra todo o parte de una venta abierta. El proyecto muestra el precio promedio de compra y de venta.
- Las ventas abiertas de todos los proyectos se ven en Incubadora › Mercado, con filtro por proyecto.
- Comprar suma a los roles Mercader del desierto e Inversionista (Criador de bestias); vender, a Mercader del desierto.

### Reclamo de autoría

- Cualquiera que no sea el creador puede reclamar que la idea es suya, explicando por qué.
- Mientras haya un reclamo abierto, la parte de los creadores queda retenida; los demás siguen cobrando.
- Un fundador acepta o rechaza el reclamo. Cuando no queda ninguno abierto, libera lo retenido, que va a los creadores.
- Hoy, si un reclamo se acepta, cambiar quién cobra se hace a mano: el sistema todavía no lo hace solo.

### Desde el kit

`node kit/genesis-kit.mjs ficha <id>` arma la ficha de la idea. Se pega a mano en Iniciar una idea: el kit no envía nada.

## 7. El kit

Desde la raíz del repositorio, con Node 20 o más nuevo:

```
node kit/genesis-kit.mjs guia
node kit/genesis-kit.mjs nuevo esquiva-neon "Esquiva Neón" Arcade
node kit/genesis-kit.mjs probar esquiva-neon
node kit/genesis-kit.mjs simular esquiva-neon --partidas 50
node kit/genesis-kit.mjs ficha esquiva-neon
```

- `nuevo` copia la plantilla (`kit/plantilla/`, un juego de carriles completo con su piloto) y lo registra en el catálogo y en el servidor. Con `--sin-registrar` solo crea la carpeta.
- `registrar` hace el registro de un juego que creaste a mano.
- `probar` y `simular` dicen ✓, ✗, ! o · por cada punto. Con `--json` responden en JSON, con un código estable por resultado (`REPETICION`, `PANTALLA`, `REGISTRO_DISPAREJO`…), para que un agente los lea.
- El catálogo guarda con qué versión del kit se hizo el juego (`kit`); si el kit cambia, `probar` avisa.

### Servidor MCP

Le da a tu agente las mismas acciones, con respuestas en JSON: `genesis_guia`, `genesis_nuevo_juego`, `genesis_registrar`, `genesis_probar`, `genesis_simular` y `genesis_ficha`. Corre en tu computadora: no abre puertos ni usa la red.

Claude Code, desde la raíz del repositorio:

```
claude mcp add genesis -- node kit/mcp/servidor.mjs
```

Codex, en `~/.codex/config.toml` (con la ruta completa a tu copia del repositorio):

```
[mcp_servers.genesis]
command = "node"
args = ["/ruta/a/genesis/kit/mcp/servidor.mjs"]
```

### Instrucción para tu agente

Pégala tú en las instrucciones de tu agente si quieres que trabaje así siempre en este repositorio:

```
En el repositorio de Genesis, lee kit/GUIA.md (o la herramienta genesis_guia) antes de crear o cambiar un juego.
Crea juegos con el comando «nuevo» del kit. No des un juego por terminado sin que «probar» salga sin ✗ y sin revisar «simular».
El estilo es libre; las reglas obligatorias son de compatibilidad. Trabaja en una rama propia; nunca en main.
```

## 8. Lo que el kit no hace todavía

- **Ver el juego:** el probador no mira los pixeles. Juega en la vista previa de tu rama.
- **Enviar a la Incubadora.** Necesita entrar con tu cuenta; por ahora la ficha se pega a mano.
- **Juegos en línea** (`multi/`): siguen sus propias reglas de salas y todavía no tienen plantilla.
- **Crafteo:** los objetos de los juegos con su rareza (común, poco común, rara, especial, única, magnífica) aún no existen en ninguna máquina.
