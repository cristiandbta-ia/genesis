// Revista · artículos que viven en el repositorio (los de la redacción llegan de la base, tabla «articulos»).
// muestra: pieza de muestra del formato. casa: habla de un juego de Genesis (se avisa al lector).
// conIA: escrito con ayuda de IA. Toda cifra o dato de un juego real sale de las fuentes que se citan.
export const ARTICULOS = [
  {
    slug: 'pixi-y-la-ficha-de-luna-a-la-venta',
    seccion: 'noticias',
    titulo: '«Pixi y la ficha de Luna» ya está a la venta en la Biblioteca de Genesis',
    entrada: 'El primer cuento de la Colección Genesis se puede comprar por 2 monedas y leer en el lector del Mercado.',
    autor: 'Redacción',
    fecha: '2026-12-16',
    casa: true,
    imagen: '/comun/img/revista/luna-libro.svg', imagenAlt: 'Ilustración de un libro abierto con una ficha dorada',
    etiquetas: ['Libros', 'Biblioteca'],
    ficha: {
      por_que_importa: 'Es el primer libro publicado en la Biblioteca de Genesis: se compra con las monedas que ganas jugando.',
    },
    enlace: { texto: 'Ir a la Biblioteca', url: '/#mercado' },
    cuerpo: `**«Pixi y la ficha de Luna»** ya está en la Biblioteca de Genesis, dentro del Mercado. Lo firma Luna y es el primer cuento de la Colección Genesis.

> Antes de las luces y las filas, el salón Genesis tuvo una sola máquina. Luna decide gastar su única ficha en ella, y descubre que lo suyo no es ganar el juego, sino hacerlo.

Cuesta **2 monedas** y es para todo público. Se compra una vez, queda en tu cuenta y se lee en el lector del Mercado, que pasa las páginas como un libro.`,
    fuentes: [{ nombre: 'Biblioteca de Genesis, en el Mercado', url: '/#mercado' }],
  },
  {
    slug: 'lags-awards-2026-ganadores',
    seccion: 'noticias',
    titulo: 'Tenebris Somnia y Colorbound se llevan lo más alto de los primeros LAGS Awards',
    entrada: 'Los primeros premios del Latin American Games Showcase, hechos con The Game Awards, repartieron 20 galardones entre 12 juegos independientes de la región.',
    autor: 'Redacción',
    fecha: '2026-12-16',
    conIA: true,
    imagen: '/comun/img/revista/lags-2026.svg', imagenAlt: 'Ilustración de un trofeo dorado',
    etiquetas: ['Premios', 'Argentina', 'Chile', 'México'],
    ficha: {
      por_que_importa: 'Un jurado de fuera de la región puso la lupa en juegos latinoamericanos pequeños. La lista es un buen mapa de lo que hoy destaca: horror con arte cuidado, juegos amables y accesibles, y proyectos de una sola persona.',
    },
    cuerpo: `La noche del 8 de diciembre (hora de México) se entregaron los primeros **LAGS Awards**, los premios del Latin American Games Showcase. La ceremonia se hizo junto con The Game Awards y se grabó en Panamá. Hubo 20 premios: 18 categorías y 2 premios especiales de aliados, repartidos entre 12 juegos.

**Tenebris Somnia**, de Saibot Studios (Argentina), fue el Juego del Año. También ganó dirección de arte, mejor campaña de marketing y el premio especial al juego oscuro del año, que entregó 2 Wedges. Son cuatro premios en total.

**Colorbound**, de Panpipe Studio (Chile), también se llevó cuatro: jugabilidad, accesibilidad, identidad latinoamericana y el premio especial de Wholesome Games al juego latinoamericano más reconfortante.

## Otros ganadores

- **Desktop Explorer**, de Recurring Dream: narrativa e interfaz (UI/UX). Es uno de los juegos con presencia mexicana que destacó KeenGamer antes de la ceremonia.
- **Mexican Ninja**: mejor música.
- **Dunjungle**, de Patapez Interactive (Argentina): mejor juego de una sola persona.

Según Cultura Geek, los ganadores vienen de cinco países: Argentina, Brasil, Chile, Colombia y México. KeenGamer explicó antes del evento que los elige una academia de profesionales de la industria de fuera de Latinoamérica.

La lista completa de categorías está en las fuentes de abajo.`,
    fuentes: [
      { nombre: 'Cultura Geek · LAGS Awards 2026: ganadores (9 dic 2026)', url: 'https://culturageek.com.ar/lags-awards-2026-ganadores/' },
      { nombre: 'Inven Global · Tenebris Somnia Named Game of the Year (8 dic 2026)', url: 'https://invenglobal.com/articles/29734/lags-awards-tenebris-somnia-named-game-of-the-year' },
      { nombre: 'KeenGamer · Cuatro videojuegos con presencia mexicana en los LAGS Awards 2026 (26 nov 2026)', url: 'https://www.keengamer.com/es/articulos/noticias/cuatro-videojuegos-con-presencia-mexicana-destacan-en-los-lags-awards-2026/' },
    ],
  },
  {
    slug: 'primera-maquina-arcade-con-un-prompt',
    seccion: 'devlog',
    titulo: 'Tu primera máquina arcade con un prompt en español: un juego de apilar bloques',
    entrada: 'Un juego de un solo toque, en un solo archivo, que puedes probar en tu celular hoy. Con los prompts listos para copiar.',
    autor: 'Redacción',
    fecha: '2026-12-16',
    conIA: true,
    imagen: '/comun/img/revista/devlog-apilar.svg', imagenAlt: 'Ilustración de bloques de colores apilados y un editor de código',
    etiquetas: ['Prompts', 'Arcade', 'Primeros pasos'],
    ficha: {
      herramienta: 'Cualquier asistente de IA que escriba código',
      nivel: 'Primeros pasos',
      tiempo: '1 hora',
      resultado: 'Un juego de apilar bloques en un archivo HTML que corre en el navegador del celular.',
    },
    cuerpo: `Una máquina arcade buena cabe en una idea: **un toque, una regla y una razón para intentarlo otra vez**. En este devlog armamos un juego de apilar bloques, la misma familia que Torre, la máquina de apilar del salón de Genesis.

## 1. Pide la versión más chica que se pueda jugar

Copia este prompt tal cual. Está escrito para que la IA no se adelante a meter menús, tiendas ni pantallas de opciones.

\`\`\`prompt
Haz un juego en un solo archivo HTML con canvas, para jugar en el navegador de un celular en vertical.
Mecánica: un bloque se mueve de lado a lado sobre la torre. Al tocar la pantalla, el bloque cae.
La parte que no queda encima del piso de abajo se corta y se cae. El bloque siguiente tiene el ancho que quedó.
Puntos: +1 por piso. Si cae exacto (diferencia menor a 3 píxeles), +3 y no se corta nada.
La partida termina cuando el bloque no toca nada o a los 90 segundos.
Muestra el puntaje arriba y un botón grande "Otra vez" al terminar.
Sin librerías externas. Colores: fondo violeta oscuro, bloques en magenta y cian.
\`\`\`

Abre el archivo en el celular y juega cinco partidas antes de cambiar nada. Anota qué te dio ganas de repetir y qué te aburrió.

## 2. Ajusta con prompts cortos, uno por cambio

Pedir diez cambios juntos es la forma más rápida de romper un juego que ya funcionaba. Ve de uno en uno:

\`\`\`prompt
Cada 5 pisos, el bloque se mueve un 10 % más rápido. No cambies nada más.
\`\`\`

\`\`\`prompt
Si caen tres bloques exactos seguidos, el bloque siguiente crece 20 píxeles de ancho, sin pasar del ancho inicial. No cambies nada más.
\`\`\`

En Torre usamos esa misma idea: tres exactos seguidos ensanchan la torre. Es un premio que se siente justo porque devuelve lo que la habilidad te había quitado.

## 3. Haz que la partida se pueda repetir igual

Si quieres que tu juego tenga repeticiones o tabla de puntajes, la partida tiene que poder repetirse paso a paso. Pide que el azar salga de una **semilla** y que se guarden los toques con su número de cuadro:

\`\`\`prompt
Usa un generador de azar con semilla (por ejemplo mulberry32) en lugar de Math.random.
Guarda cada toque como el número de cuadro en que pasó. Agrega un botón "Ver repetición"
que vuelva a jugar la partida con la misma semilla y los mismos toques, sin que el jugador toque nada.
\`\`\`

## 4. Revisa el balance con esta lista

- ¿Una partida dura entre 30 y 90 segundos?
- ¿El primer error es culpa del jugador y no del juego?
- ¿Se entiende cómo jugar sin leer nada?
- ¿El puntaje de tu quinta partida es mejor que el de la primera?

## 5. Llévalo a la Incubadora

Si te gustó lo que salió, súbelo como idea en la Incubadora de Genesis con **Iniciar una idea** y declara tu inspiración. Ahí la comunidad lo juega, comenta y te ayuda a llevarlo a la siguiente etapa.`,
    fuentes: [],
  },
  {
    slug: 'ritmo-una-cancion-que-no-se-detiene',
    seccion: 'resenas',
    titulo: 'Ritmo: una canción que no se detiene y te pide cada vez más',
    entrada: 'La máquina musical del salón mezcla notas que se tocan en la línea con notas que se atrapan al vuelo.',
    autor: 'Redacción',
    fecha: '2026-12-16',
    casa: true, conIA: true,
    imagen: '/comun/img/revista/ritmo.jpg', imagenAlt: 'Captura de Ritmo: una nota magenta baja hacia la línea de tres carriles',
    etiquetas: ['Ritmo', 'Arcade', 'Celular'],
    ficha: {
      juego: 'Ritmo',
      estudio: 'Genesis',
      plataformas: 'Navegador en celular, tableta y PC',
      precio: '1 moneda por partida',
      jugado_en: 'Celular',
      copia: 'Juego de la casa',
      edad: 'Todo público',
      veredicto: 'Fácil de entender en diez segundos y difícil de dominar cuando la canción acelera.',
      lo_mejor: ['Tocar en la línea o atrapar la nota al vuelo da dos formas de jugar', 'La música sigue el pulso de tu partida', 'La estrella ×2 cambia el ritmo de la partida en el momento justo'],
      lo_que_falla: ['Desde la sección 16 la energía se gasta sola y puede frustrar a quien empieza'],
      si_te_gusto: 'Prueba Banda, la versión en grupo con cuatro instrumentos.',
    },
    cuerpo: `**Ritmo** es la máquina musical del salón de Genesis. Tres carriles, notas que bajan y una línea abajo. Si tocas la nota justo en la línea ganas 3 puntos, si la tocas cerca ganas 1, y si te adelantas y la atrapas mientras baja también te llevas 1. Esa última regla es la que le da personalidad: no te castiga por ir rápido, solo te paga menos.

## Una canción que sigue

No hay canciones de tres minutos que terminan. La pieza sigue y se acelera por secciones, y tu energía baja con cada nota que se te escapa. Cuando llegas a la sección 16 la energía empieza a gastarse sola, así que ya no basta con no fallar: tienes que ganar puntos para seguir vivo.

Las notas largas se tocan en la línea y se mantienen presionadas. Las monedas dan 5 puntos y la estrella multiplica todo por dos durante 10 segundos. Es el mejor momento de cada partida: la pantalla se llena y la tentación de tocar todo es enorme.

## Cómo suena

La música está hecha en el propio juego, con un koto y un acompañamiento que siguen el pulso de la partida. Cuando juegas bien, se nota.

## Para quién es

Para cualquiera que tenga dos minutos y un pulgar libre. Quien busca reto encuentra la Gran Tabla y la moneda dorada; quien solo quiere relajarse puede jugar las primeras secciones sin presión.`,
    fuentes: [],
  },
];
