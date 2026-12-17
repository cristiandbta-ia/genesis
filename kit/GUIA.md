# Kit de desarrolladores de Genesis

Guía para que la IA y los desarrolladores (Claude Code, Codex, Cursor) hagan juegos que se acoplen bien a Genesis. Es inspiración y guía: la filosofía y las mecánicas de la plataforma, cómo es una máquina, cómo se conecta con la economía y cómo avanza un juego en la Incubadora. No describe ni comparte los juegos que ya están en Genesis.

**Privado.** Este kit no se publica en npm ni en ningún sitio, y no abre nada en internet. No lo compartas fuera del equipo.

Lo marcado como **(propuesta)** todavía no lo deciden los fundadores: sirve mientras tanto y puede cambiar.

## 1. La filosofía

- **Comunidad latina primero.** Un lugar para jugar, crear, aprender y compartir, en español, en el celular y la tableta. Primero identidad y valores; ganar dinero no es la prioridad.
- **Seguro y familiar.** Juegos familiares y cooperativos. Hay perfiles de niño con control parental, y el sitio de niños irá aparte, sin anuncios ni texto libre.
- **Gratis para jugar, sin ventaja por dinero real.** Las monedas se ganan jugando; nadie compra puntos.
- **Respeto a los derechos de autor.** Todo juego declara su inspiración. Se usa solo arte, música y nombres que haga tu equipo. Nada de arte, personajes, nombres ni música de otros juegos, ni siquiera de inspiración.
- **Innovación con huella latina.** Partidas cortas tipo arcade, cada máquina con una mecánica propia y fácil de explicar.
- **Menos texto.** Cada pantalla dice solo lo que un jugador necesita. Entre menos, mejor.

## 2. Cómo trabajamos

- `main` es la versión oficial. Solo cambia cuando un fundador dice que sí.
- Cada avance va en su rama. Vercel la despliega como vista previa privada.
- Antes de dar algo por terminado: `node kit/genesis-kit.mjs probar <id>` y `npm run probar`.
- Dos nombres para los prototipos: **prueba de concepto** (cómo se ve) y **prueba de mecánica** (cómo se juega). Si una prueba de concepto parece buena idea, primero se propone y se espera el sí.
- Nunca subas claves ni archivos `.env`. Las claves viven en Vercel.
- Si cambian las reglas de una máquina ya publicada, guarda las anteriores en `juegos/<id>/v<n>/` y sube su `version`: las repeticiones viejas se siguen viendo con sus reglas.

## 3. Cómo es una máquina

Una máquina del salón son tres archivos en `juegos/<id>/` más una entrada en el catálogo. Lo demás lo pone el motor común (`comun/maquina.js`) sin que el juego haga nada:

| Lo pone el motor | Cómo funciona |
|---|---|
| Moneda por partida | 1 moneda de la semana por partida libre (70 cada lunes). |
| Moneda dorada | Una al día, en la máquina rankeable que elija el jugador; esa partida va a Competitivo con repetición. |
| Repetición idéntica | Se guardan la semilla y los toques, no un video. El servidor vuelve a jugar la partida y el puntaje es el suyo. |
| Gran Tabla | Competitivo (40), Libre (50), Semanal (30) y Personal; un puntaje por cuenta y máquina. |
| XP, niveles e insignias | Al terminar cada partida (`comun/progreso.js`). |
| Clip para reels | Últimos 30 s en vertical. |

Lo que hace tu juego:

- **`sim.js`, las reglas.** Exporta `ID`, `ACCIONES`, `ANCHO = 360`, `ALTO = 640`, `PASOS_POR_SEGUNDO = 60`, `PASOS_MAX`, `crear(semilla)` y `avanzar(e, accion)`. El estado lleva `paso`, `puntos` (enteros), `fin` y `ultimo` (lo que pasó en este paso).
- **`dibujo.js`, lo que se ve y se oye.** Exporta `dibujar(g, e, C, f)` y, si quieres, `sonar(e, audio)`. No cambia la partida.
- **`index.html`**, la página. La crea el comando `nuevo`.
- **La entrada en `juegos/catalogo.js`** (nombre, género, ayuda, controles) y su línea en `api/_lib/juegos.js` para que el servidor valide.

## 4. Reglas de diseño

Las revisa el probador.

1. **Repetición idéntica.** Todo el azar sale de `azar(semilla)`. Nada de `Math.random`, la hora, seno, coseno, potencias ni logaritmos en `sim.js`; solo sumas, restas, multiplicaciones, divisiones y `Math.floor`, `min`, `max`, `abs` y `round`.
2. **Una acción por paso**, guardada como `[paso, accion]`. `0` es «no hizo nada».
3. **Partidas cortas:** 90 s como máximo, o `sinLimite` mientras aguantes con tope de 20 min.
4. **Pantalla vertical** de 360×640, pensada para el celular.
5. **Controles táctiles** de tres tipos: `mitades` (izquierda y derecha), `uno` (un toque) o `tablero` (carril y franja de la pantalla). Los botones van en fila y tocar la pantalla también juega. Para notas que se mantienen, el control lleva `soltar`. Con `palanca` en el catálogo, el motor pone además un thumbstick translúcido abajo al centro de la pantalla (empujar a un lado manda -1 o 1 y repite si se mantiene; con `niveles` y `centro` funciona como volante y manda su posición) y los controles con `palanca: true` como botones translúcidos abajo a la derecha; el juego deja libre esa franja. En `mitades`, si el control de un lado lleva `soltar`, levantar el dedo de la pantalla también lo avisa **(propuesta)**.
6. **La simulación no toca el navegador ni la red:** también corre en el servidor.
7. **Paleta Neón violeta.** Usa los colores que llegan en `C` (vienen de `comun/estilo.css`): fondo #2A1A4A, panel #5B3A8C, magenta #FF3DCB, cian #2EE6E6, lima #7CFF4F, naranja #FF8A1F, texto #F3EAFF.
8. **Sonido con el motor de Genesis** (`comun/musica.js`): `pulso` para el acompañamiento, `nota` para los aciertos y `efecto` (moneda, estrella, fallo, sección, nivel, fin). Suena solo después del primer toque del jugador. Una máquina puede traer su propia música hecha por código en su carpeta (por ejemplo, Ruta Neón usa el synthwave del motor de video), con los efectos de Genesis encima **(propuesta)**.
9. **Solo arte propio**, dentro de la carpeta del juego. Nada cargado de internet.
10. **Ayuda corta:** hasta 200 letras **(propuesta)**.
11. **Peso:** hasta 500 KB por juego, sin contar lo común **(propuesta)**.

## 5. La Incubadora, paso a paso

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

## 6. El kit

Desde la raíz del repositorio, con Node 20 o más nuevo:

```
node kit/genesis-kit.mjs guia
node kit/genesis-kit.mjs nuevo esquiva-neon "Esquiva Neón" Arcade
node kit/genesis-kit.mjs probar esquiva-neon
node kit/genesis-kit.mjs ficha esquiva-neon
```

- `nuevo` copia la plantilla (`kit/plantilla/`, un juego de carriles completo, con sonido) y te dice las dos líneas que faltan en el catálogo y en el servidor.
- `probar` sale con ✓, ✗ y ! por cada regla. Con un ✗ el juego no está listo.

### Servidor MCP

Le da a tu agente las mismas acciones: `genesis_guia`, `genesis_nuevo_juego`, `genesis_probar` y `genesis_ficha`. Corre en tu computadora: no abre puertos ni usa la red.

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
Crea juegos con el comando «nuevo» del kit y no des un juego por terminado sin que «probar» salga sin ✗.
Trabaja en una rama propia; nunca en main. Usa solo arte propio.
```

## 7. Lo que el kit no hace todavía

- **Enviar a la Incubadora.** Necesita entrar con tu cuenta; por ahora la ficha se pega a mano.
- **Juegos en línea** (`multi/`): siguen sus propias reglas de salas y todavía no tienen plantilla.
- **Crafteo:** los objetos de los juegos con su rareza (común, poco común, rara, especial, única, magnífica) aún no existen en ninguna máquina.
