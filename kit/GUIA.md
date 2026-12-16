# Kit de desarrolladores de Genesis

Guía de trabajo para personas y agentes de código (Claude Code, Codex, Cursor) que hacen máquinas para el salón de Genesis.

**Privado.** Este kit vive solo en el repositorio privado de Genesis. No se publica en npm ni en ningún sitio, y no abre nada en internet. No lo compartas fuera del equipo.

Lo marcado como **(propuesta)** todavía no lo decide Cristian: sirve mientras tanto y puede cambiar.

## 1. La filosofía

- **Comunidad latina primero.** Un lugar para jugar, crear, aprender y compartir, en español, en el celular y la tableta. Primero identidad y valores; ganar dinero no es la prioridad.
- **Seguro y familiar.** Juegos familiares y cooperativos. Hay perfiles de niño con control parental, y el sitio de niños irá aparte, sin anuncios ni texto libre.
- **Gratis para jugar, sin ventaja por dinero real.** Las monedas se ganan jugando; nadie compra puntos.
- **Respeto a los derechos de autor.** Todo juego declara su inspiración. Se usa solo arte propio: el de los juegos de Cristian (Aldea Shinobi, las máquinas de Genesis) y el que haga tu equipo. Nada de arte, personajes, nombres ni música de juegos de otras empresas, ni siquiera de inspiración.
- **Innovación con huella latina.** Partidas cortas tipo arcade, cada máquina con una mecánica propia y fácil de explicar.
- **Menos texto.** Cada pantalla dice solo lo que un jugador necesita. Entre menos, mejor.

## 2. Cómo trabajamos

- `main` es la versión oficial. Solo cambia cuando Cristian dice que sí.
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
5. **Controles táctiles** de tres tipos: `mitades` (izquierda y derecha), `uno` (un toque) o `tablero` (carril y franja, como Ritmo). Los botones van en fila y tocar la pantalla también juega. Para notas que se mantienen, el control lleva `soltar`.
6. **La simulación no toca el navegador ni la red:** también corre en el servidor.
7. **Paleta Neón violeta.** Usa los colores que llegan en `C` (vienen de `comun/estilo.css`): fondo #2A1A4A, panel #5B3A8C, magenta #FF3DCB, cian #2EE6E6, lima #7CFF4F, naranja #FF8A1F, texto #F3EAFF.
8. **Sonido con el motor de Genesis** (`comun/musica.js`, el mismo de Aldea Shinobi): `pulso` para el acompañamiento, `nota` para los aciertos y `efecto` (moneda, estrella, fallo, sección, nivel, fin). Suena solo después del primer toque del jugador.
9. **Solo arte propio**, dentro de la carpeta del juego. Nada cargado de internet.
10. **Ayuda corta:** hasta 200 letras **(propuesta)**.
11. **Peso:** hasta 500 KB por juego, sin contar lo común **(propuesta)**.

## 5. La Incubadora

Un juego nuevo entra como idea y avanza por etapas: idea, prototipo, producción, demo, QA y lanzamiento.

- Al iniciar una idea se piden: nombre, la idea en una frase, cómo se juega, género, inspiración (ninguna, un juego de Genesis o uno externo con su nombre), dónde se publicaría (Genesis, externo o exclusivo) y si buscas equipo y qué roles.
- Reparto de lo que gana el juego: 75 % creadores (el creador lo reparte en su equipo), 10 % Jugadores Beta (quienes dieron Hype), 15 % fundadores. Un reclamo de autoría retiene la parte de los creadores.
- El equipo gana 1 XP por cada moneda gastada en su juego.
- Hoy el creador avanza hasta producción y un fundador autoriza demo, QA y lanzamiento (así quedó construido; Cristian puede cambiarlo).
- `node kit/genesis-kit.mjs ficha <id>` te arma la ficha. Se pega en Genesis › Incubadora › Iniciar una idea, con tu cuenta.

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
