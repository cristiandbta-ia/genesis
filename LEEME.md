# Genesis

Salón arcade latino para celular y tableta: máquinas para la Gran Tabla, juegos en línea en equipo y 1 vs 1, monedas semanales, moneda dorada diaria (en la máquina que elijas) y un Perfil con sus servicios. Nombre de trabajo; el nombre público está pendiente.

## Ramas
- `main`: versión oficial. Solo se fusiona cuando Cristian lo confirma.
- Una rama por avance (`fase1-...`).

## Despliegue
- Vercel privado, equipo Home. Despliega con cada push; sirve de vista previa y respaldo.

## Estructura (fase 1)
- `index.html` + `comun/salon.js`: el salón con cuatro pestañas (Salón, Gran Tabla, Repeticiones, Perfil), por ancla (#salon, #tabla, #repeticiones, #perfil). Arriba del Salón, «Últimos juegos» muestra los 6 últimos que jugaste (de tu cuenta o de este teléfono; `ultimos` en el progreso). Repeticiones guarda solo las últimas 10 partidas (`MAX_REPETICIONES`). Perfil tiene su menú de servicios: Cuenta, Libros, TV, Coleccionables, Tienda y Comunidad.
- `comun/progreso.js`: niveles, experiencia (XP) y las 148 insignias (por jugar, desempeño, roles y coleccionistas). Lo usan el teléfono y el servidor. Curva: cada nivel cuesta 25 + 30×(1.10^(n−1) − 1) XP; nivel 8 ≈ 250 XP, 21 ≈ 1 600, 42 ≈ 14 400.
- `comun/progreso-cliente.js`: progreso en el teléfono (sin cuenta) o en la cuenta, y la pantalla de premios al terminar cada partida.
- `comun/barra.js`: la barra de arriba en todas las páginas (G, monedas, moneda dorada, nivel y nombre). `comun/avisos.js`: avisos pequeños de XP, insignias y subida de nivel.
- `api/monedas.js` + `api/_lib/monedas.js`: con cuenta, las monedas de la semana (70 cada lunes) y la moneda dorada viven en la cuenta y se cobran en el servidor al pedir la partida.
- Temporadas de la moneda dorada: Competitivo muestra el top 100 de la temporada por máquina, todos con repetición. El equipo cierra la temporada en Perfil › Creadores y se entregan los premios (`ESCALERA_TEMPORADA`, 14 escalones: 1º 250 000 monedas, 7500 XP y 60 doradas … 81º–100º 7000 monedas, 1000 XP y 10 doradas) y las insignias de temporada. Las monedas ganadas van al «banco» y no se borran el lunes; se gasta primero lo de la semana.
- `comun/lector.js` (+ `comun/vendor/fflate.js`, MIT): motor de lectura tipo Kindle. Los libros se publican en EPUB: de diseño fijo (ilustrados, página armada) o de texto (el texto se acomoda en columnas del ancho de la pantalla, con tamaño de letra y fondo claro, sepia u oscuro). Los PDF viejos se abren aparte. pantalla completa con fondo oscuro, lados o deslizar para pasar página, centro para el menú, recuerda la página en la cuenta, dos páginas en tableta horizontal, zoom con dos dedos o doble toque. Las páginas van en marcos aislados sin scripts. Prueba: `JSDOM_DIR=… node pruebas/lector.test.js`.
- Roles y títulos: el rol sale solo de lo que más hace cada cuenta (`puntosDeRoles`, `rolDe` y `personajeDe` en `comun/progreso.js`). Cada rol tiene su personaje: Jugador = Ninja (5 por cada 5 partidas seguidas de la misma máquina, 6 por día que sigue una racha, 3 por día de su mejor racha; jugar mucho no cuenta); Competitivo = Caza demonios (4 por moneda dorada, 15 por premio semanal, 50 por premio de temporada); Tester = Juez (5 por error confirmado); Streamer = Señor de los Dragones (100 con la insignia de streamer que da el equipo); Creador de contenido = Elfo bardo (60 por arte publicado, 2 por publicación en su perfil, 3 por clip, 2 por compartir); Desarrollador = Mago si dirige (30 por proyecto creado en la Incubadora, 15 por etapa que avanza, 60 por juego publicado) o Constructor del reino si suma más como equipo (25 por entrar al equipo de otro); Escritor = Árbol sabio (60 por libro publicado); Lector = Alma elemental (15 por libro comprado, 5 por terminado); Interesado = Visionario (3 por proyecto en wishlist, 1 por me gusta, 3 por proyecto comentado; cada proyecto una vez y no los de su equipo); Mecenas = Mercader del desierto (12 por venta, 6 por compra: participaciones y, cuando abra, el Bazar); Inversionista = Criador de bestias (10 por Hype, 8 por participaciones compradas a otro jugador); Coleccionista = Paladín (1 por insignia desde las 30; 5 por compra en el Bazar y extra por rareza: poco común 5, rara 10, especial 100, única 1 200, magnífica 120 000; `registrarCompraBazar` y `RAREZAS`); Espectador = Vidente (2 por repetición vista). El título lo pone un fundador en Perfil › Equipo (tabla `titulos`): fundador (todo, asigna títulos y cierra temporadas), asociado (acceso de administrador prendido o apagado), interno, PRO (jugador destacado), colega, administrador (lista de cuentas con desempeño, premios y alertas de posible trampa, revisión de obras y códigos). Élite llega sola y nunca baja (`subirElite` en `api/_lib/permisos.js`, columna `titulos.elite`): C al quedar en el top semanal (30) de una máquina arcade, B al estar en el top histórico (Libre, 50) cuando cierra el mes, A al quedar en el top 10 semanal de las 5 máquinas la misma semana, S al quedar en el top 10 de la moneda dorada al cerrar la temporada. Título y Élite se ven en la barra, en Perfil y junto al nombre en la Gran Tabla.
- Navegación: la G abre el mapa de Genesis (#genesis: Juega, Compite, Mercado, TV, Ayuda); el nombre abre el Perfil; abajo 4 íconos (Salón, Tabla, TV, Mercado). Reportar un error (#reportar): el jugador con cuenta elige dónde pasó; hasta 5 al día; tabla `reportes`; los administradores los ven en Perfil › Equipo. Textos cortos: decir solo lo que un jugador necesita.
- Perfil público (`jugador/`, `comun/jugador.js`, `api/_lib/publico.js`; GET `/api/progreso?publico=<id>`): nombre, nivel, rol, título y Élite, frase (160 letras) e intereses (lista fija en `INTERESES`), fans y siguiendo, logros más difíciles, su juego, lo que vende (libros, demos, juegos y participaciones), proyectos de la Incubadora, publicaciones cortas (280 letras, 5 al día; borra quien publicó o un administrador) y fans. Botones Seguir y Reportar conducta (llega a Equipo › Errores › Conducta, no da XP ni suma QA). Las cuentas de niño solo muestran su juego: sin frase, publicaciones, fans ni ventas. Tablas `seguidores` y `publicaciones`; columnas `perfiles.intereses`, `perfiles.bio` y `reportes.sobre`.
- Equipo › Cuentas y títulos: una línea por cuenta (nombre, nivel, rol, título) y «Ver más» con lo demás. Filtros: Mostrar (conducta, alertas, escritores, desarrolladores, streamers, artistas, músicos, Élite, QA, Jugadores Beta, obras en revisión, en venta, nuevos, sin jugar 30 días, niños, con cuántos hay en cada uno), Título, Rol y Orden.
- Subir de nivel: pantalla amplia «Nivel X → Nivel Y» con botón Seguir (`pantallaNivel` en `comun/avisos.js`), la abre la barra de arriba al ver el nivel nuevo. La barra de XP empieza donde ibas, se llena una vez por cada nivel ganado (brillo, destellos, el número salta y suena el efecto «nivel» de `comun/musica.js`) y termina en lo que llevas del nivel nuevo. Con movimiento reducido se ve el resultado sin animación.
- Bazar (Mercado › Bazar, `api/_lib/bazar.js` dentro de `/api/biblioteca`: GET `?bazar=1`, POST `bazar-vender`, `bazar-quitar`, `bazar-comprar`): objetos de los juegos (tabla `objetos`, se crearán con el crafteo de cada juego con rarezas común, poco común, rara, especial, única y magnífica) en la bolsa de cada cuenta (`inventario`). Cualquier cuenta que no sea de niño pone a la venta un objeto en monedas comunes, doradas, diamantes (solo creadores) o BitQuest (BQ, `monedas.bq`, con 8 decimales; se minan). La compra la hace `baz_comprar` en la base: cobra, paga al vendedor el 98 %, el 2 % va a la bolsa interna y el objeto cambia de dueño. Filtros por juego, rareza, moneda y orden. Doradas y diamantes tienen 4 decimales ocultos.
- Bolsa interna de Genesis (`bolsa_interna`, `bolsa_movimientos`, `bolsa_sumar`): empezó con 0 comunes, 0 doradas, 20 000 diamantes y 0 BQ. Suma el 2 % de cada venta del Bazar, cada moneda común o dorada gastada en una máquina de Genesis y el 20 % de cada libro vendido.
- Incubadora (`api/incubadora.js`, `comun/incubadora.js`, #incubadora): etapas idea, prototipo, producción, demo, QA y lanzamiento. Ideas con inspiración (Genesis o externa), likes, comentarios, mejoras, esbozos y errores; equipo abierto con postulaciones; el creador reparte el 75 % entre su equipo hasta QA. Hype (1 moneda, uno por jugador, en producción) = Jugador Beta; el 10 % se reparte en partes iguales entre ellos; 15 % para los fundadores. Demo con precio solo para quienes dieron Hype; lanzamiento con precio. Lo que se paga se reparte con `inc_reparto` (al banco, con decimales) y el equipo gana 1 XP por moneda. En demo, QA y lanzamiento las participaciones se venden y compran con monedas básicas (`inc_comprar`), también desde la vista Incubadora › Mercado (todas las ventas abiertas, filtro por proyecto y tus participaciones; GET `/api/incubadora?mercado=1`); desde la demo el reparto del equipo queda fijo, con precio promedio de compra y de venta. Un reclamo de autoría abierto retiene la parte de los creadores; un fundador lo resuelve y libera (`inc_liberar`). Perfil › Apoyos muestra lo ganado por juego. Las monedas tienen 4 decimales que no se ven.
- Códigos promocionales: se canjean en Perfil › Cuenta (con sesión); el equipo los crea en Perfil › Creadores (bienvenida, editorial, comunidad, premio) con monedas, XP, doradas, usos máximos y vencimiento. Tablas `codigos` y `canjes`.
- `comun/mercado.js`, `api/biblioteca.js`, `api/creadores.js`: Mercado (Biblioteca, Tienda, Bazar, Juegos), tus libros y el lector en Perfil, y Creadores (alta sin datos sensibles, postular libro/juego/arte con archivo al almacén privado «obras», revisión del equipo). Al comprar un libro el autor recibe el 80 % en regalías, fama y XP.
- Premios semanales: al entrar en la semana nueva se paga tu lugar en el top semanal de cada máquina (`ESCALERA_SEMANA`, 11 escalones: 1º 1750 monedas, 160 XP y 5 doradas … 26º–30º 210 monedas, 20 XP y 1 dorada) y la insignia «Del top semanal». La Gran Tabla › Semanal muestra la semana actual y la pasada con el premio de cada lugar.
- `api/progreso.js`, `api/vista.js`: progreso de la cuenta (visita del día con racha, actividad, partidas en línea, unir lo del teléfono) y vistas de repeticiones (1 XP por persona con cuenta, pagadas el lunes).
- `multi/`: juegos en línea (`multi/catalogo.js`, `multi/<id>/sim.js` y `dibujo.js`); `comun/multi.js` (salas) y `comun/tiempo-real.js` (Supabase Realtime); `api/config` entrega la dirección y la clave pública.
- `comun/musica.js`: motor de música sintetizada que viene del motor de sonido de Aldea Shinobi (koto Karplus-Strong, shakuhachi, taiko, shime, hyoshigi, campana, rin, salas de reverberación, compresor y limitador). Acompañamiento que sigue el pulso del juego y notas afinadas con la progresión Re · La · Si menor · Sol.
- `comun/maquina.js` + `comun/maquina.css`: motor común de las máquinas (jugar, repetir, clip de reels, reto y Gran Tabla).
- `juegos/catalogo.js`: lista de máquinas (versión de reglas, rankeable, sin límite) y semana de las marcas.
- `juegos/motor.js`: simulación común (azar con semilla, validar entradas, simular).
- `juegos/<id>/sim.js` (reglas, sin seno ni coseno para que la repetición sea idéntica), `dibujo.js` e `index.html` (se genera con `node herramientas/paginas.mjs`).
- `juegos/<id>/v1/`: reglas viejas. Cada partida guarda la versión con que se jugó, y su repetición y su validación usan esas reglas.
- `api/`: `partida/iniciar` (semilla firmada), `partida/enviar` (el servidor repite la partida y guarda), `tabla`, `repeticion`, `cuenta`.
- `supabase/`: esquema de base de datos y reglas de acceso.

## Máquinas (Gran Tabla)
| Máquina | Género | Control | Puntos |
|---|---|---|---|
| Carrera (antes Fichas, v2) | Carreras | izquierda / derecha | ficha +1; escudo, imán y ×2; nivel cada 20 s con algo nuevo (autos que cambian de carril, camiones, aceite); sin corte por tiempo; 3 choques y se acaba |
| Salto | Corredor | un toque (doble salto en el aire) | obstáculo +1, moneda +3; un golpe y se acaba |
| Torre | Apilar | un toque | piso +1, exacto +3; tres exactos ensanchan |
| Meteoros (v2) | Disparos | izquierda / derecha / bomba | meteoro 1 / 3 / 5; bomba guardable (hasta 3); oleadas de 18 s de calma y 7 s de lluvia; triple disparo al empezar la lluvia; sin corte por tiempo; 3 escudos |
| Ritmo (v3) | Ritmo | toca la nota en la línea o directo en el tablero; notas largas que se mantienen | exacto +3, bien +1, tomada +1, monedas +5, estrella ×2 por 10 s; la canción sigue y se acelera por secciones; la energía baja con cada nota que se escapa y desde la sección 16 se gasta sola. Con música (koto y acompañamiento) |

Salto y Torre duran 90 s como máximo; Carrera y Meteoros siguen mientras aguantes (tope de 20 min). Para agregar una: crear `juegos/<id>/sim.js` y `dibujo.js`, sumarla a `juegos/catalogo.js` y a `api/_lib/juegos.js`, y correr `node herramientas/paginas.mjs`. Si cambian las reglas de una máquina, guarda las anteriores en `juegos/<id>/v<n>/` y sube su `version`.

## Juegos en línea
| Juego | Tipo | Jugadores |
|---|---|---|
| Galactica | En equipo: cada quien con su nave (dispara sola; te mueves y usas tu escudo). Juntos en un carril hacen un rayo doble para los meteoros grandes; protegen a la nave nodriza Galactica y reparan a quien queda averiado poniéndose en su carril. Lluvia de meteoros cada 25 s. Al practicar, la máquina pilotea las otras naves. Reemplaza a Tripulación (/multi/tripulacion lleva a /multi/galactica) | 1 a 4 |
| Tripulación 2 | En equipo: todos en la misma nave, vista de frente desde la cabina. Cada artillero mueve su mira arrastrando el dedo (o con el ratón), mantiene DISPARAR (arma común) y lanza MISILES (3, se recargan solos; buscan el meteoro más cercano a la mira y revientan lo de alrededor). Los meteoros se mueven de lado y crecen al acercarse; los grandes se parten en 3 medianos y los medianos en 2 chicos más rápidos. Cada uno que llega le quita casco a la nave. |
| Vitral | En equipo: juntos arman 5 vitrales (Amanecer, Jardín, Mar, Constelación, Catedral). Cada quien atrapa los vidrios de su color con las figuras que le faltan; lo que no sirve rebota y lo que se escapa no quita nada. Las doradas llenan el vidrio de quien más le falta. Bono por rapidez y música que crece con el vitral. Reemplaza a Colores (/multi/colores lleva a /multi/vitral) | 1 a 4 |
| Banda | En grupo: cada quien con su pantalla de Ritmo de 4 carriles y las mismas reglas (largas, monedas, ×2, energía). Top en vivo con puntos, rachas, ×2 y energía. Cada jugador es un instrumento: koto, flauta, tambores y bajo. Al practicar, la máquina toca los otros instrumentos | 1 a 4 |
| Expedición | En equipo: Kai la exploradora corre por las ruinas; cada quien un movimiento (saltar, agacharse, disparar, escudo) contra el cactus, el tótem y el escarabajo | 1 a 4 |
| Rebote | 1 vs 1: paletas, a 5 | 2 |
| Frente a frente | 1 vs 1: naves cara a cara, a 5 | 2 |

Quien crea la sala es el anfitrión: corre la partida y cada 5 pasos manda los toques de todos por Supabase Realtime (canal `genesis-<juego>-<código>`). Los demás corren la misma simulación con la misma semilla. Se puede practicar sin red (solo, o contra la máquina en 1 vs 1). Los botones van en filas para que quepan en el celular, y tocar la pantalla también mueve (mitad izquierda ◀, mitad derecha ▶).

## Pruebas
- `npm run probar`: simulaciones de todas las máquinas (repetición idéntica cuadro a cuadro), servidor y trampas.
- `JSDOM_DIR=… node pruebas/interfaz.test.js`: navegador simulado; juega cada máquina tocando sus botones, compara la repetición, usa la moneda dorada, practica los juegos en línea y recorre las pestañas y el menú de Perfil.
- `JSDOM_DIR=… node pruebas/salas.test.js`: dos «teléfonos» en hilos distintos juegan cada juego en línea y se comprueba que vieron la misma partida paso a paso.

## Sitio de niños
Se construye después, en otro dominio, recortando funciones y catálogo del sitio general: sin anuncios, sin foro ni tienda y sin texto libre.

## Fase 1
Arcade, monedas semanales, moneda dorada, repeticiones guardadas como acciones y Gran Tabla, primero para adultos. Se juega sin cuenta; el registro llega para competir o guardar. Perfil de niño sin texto libre.

## Arte
Paleta arcade propia, distinta del canal «Latinos juegan» y de los libros de Pixi. Neón violeta (elegida el 10 dic 2026): fondo #2A1A4A, panel #5B3A8C, magenta #FF3DCB, cian #2EE6E6, lima #7CFF4F, naranja #FF8A1F, texto #F3EAFF. Todo vive en variables de `comun/estilo.css`.

## Secretos
Nunca subir claves ni archivos `.env`. Las claves de Supabase viven en las variables de entorno de Vercel.

## Base de datos (Supabase)
- Conectada desde el Marketplace de Vercel el 11 dic 2026 (plan gratis, región Washington iad1). Vista previa y versión oficial comparten la misma base.
- Tablas: `perfiles`, `monedas`, `retos` (moneda dorada: una por cuenta al día, en la máquina que elija), `marcas` (mejor partida de la semana por cuenta y máquina), `anuncios_config`. `retos` y `marcas` guardan la `version` de las reglas. El esquema vive en `supabase/esquema.sql` y se puede volver a aplicar sin romper nada.
- Cuentas: `api/cuenta` (crear, entrar, renovar, yo). La cuenta se crea confirmada, sin correo de verificación; antes de abrir al público conviene activar la verificación por correo.
- La Gran Tabla solo muestra cuentas, un puntaje por cuenta, por máquina y en cuatro secciones: Competitivo (las 40 mejores con moneda dorada, con repetición), Libre (las 50 mejores, sin repetición), Semanal (las 30 mejores desde el lunes, sin repetición) y Personal (tu mejor puntaje en cada juego, con repetición). Las marcas y las monedas doradas se guardan para siempre.

## BitQuest (BQ)
Cadena de bloques simulada, moneda de juego sin valor en dinero. Página `/bitquest/` (`comun/bitquest.js`, `comun/bitquest.css`); el servidor vive en `/api/biblioteca` (`api/_lib/bitquest.js`: GET `?bq=1`, `?bq=admin`; POST `bq-boleto`, `bq-bloque`, `bq-enviar`, `bq-cancelar`, `bq-validar`, `bq-pausa`).
- El teléfono busca la prueba de trabajo con Workers (`comun/bq-minero.js`, SHA-256 en `comun/bq-sha.js`, igual al de pgcrypto): `sha256(semilla|dirección|ceros|nonce)` debe empezar con los ceros de la dificultad.
- La base (funciones `bq_*` en `supabase/esquema.sql`) verifica la prueba, enlaza el bloque al anterior, mete hasta 8 transacciones de la mempool, paga recompensa + comisiones y lleva la auditoría. `bq_validar` revisa toda la cadena.
- Reglas permanentes en `bq_reglas` (un disparador impide cambiarlas): suministro 1 000 000, halving cada 20 000 bloques, D1–D5 = 3–7 ceros con 2, 6, 12.5, 30 y 250 BQ, 20 s entre bloques del mismo minero, comisión mínima 0.01, 8 tx por bloque, sin grifo (todo se mina).
- Monitoreo (fundadores y administradores): métricas, validar la cadena, pausar o reanudar el minado, usuarios, transacciones, bloques y auditoría. No pueden cambiar reglas, saldos ni bloques.
- Hardware (pendiente de la Tienda): cada nivel suma un núcleo minando a la vez (máx. 3).

## Temporada: cierre en dos pasos
Equipo › Temporada: cerrar pide confirmar y queda programado 7 días (`temporadas.cierre_*`), con cuenta regresiva y «Revertir». Se cierra sola con el cron diario de Vercel (`/api/creadores?cron=temporadas`) o al abrir el panel; los premios cuentan hasta el día en que se programó.

## Revista (vista previa, rama `revista`)
Revista digital de videojuegos dentro de Genesis. Nombre «Revista Retro Neón» (lo eligió Cristian el 16 dic) (`NOMBRE` en `api/_lib/revista/config.js`).
- Secciones fijas: Noticias, Reseñas, Entrevistas, Eventos, Devlog y «De la mesa a la pantalla» (videojuegos inspirados en juegos de mesa). Cada una con su formato fijo (`FORMATOS`): la reseña lleva ficha, calificación del 0 al 10 con cuatro criterios, veredicto, lo mejor y lo que falla; la noticia, «Por qué importa» y fuentes; la entrevista, aprobación de la persona entrevistada; el evento, qué, cuándo, dónde y lo destacado; el devlog, prompts para copiar.
- Páginas armadas en el servidor (legibles para buscadores, con datos estructurados, sitemap y RSS): viven dentro de `/api/biblioteca?revista=…` porque Vercel Hobby permite 12 funciones y ya están todas. `vercel.json` manda `/revista` y `/revista/*` ahí. Código en `api/_lib/revista/` (config, texto seguro, plantilla, contenido, rutas).
- Portada (17 dic): 4 banners con imagen y título (los 4 más nuevos) y un patrocinio; neón solo como acento. Imágenes propias en `comun/img/revista/`. Nada interno en lo publicado: solo datos públicos con fuentes.
- Artículos: los del repositorio (`api/_lib/revista/contenido.js`) y los de la Redacción (`/revista/redaccion/`, tabla `articulos` en `supabase/revista.sql`, aplicada el 16 dic). Escriben fundadores, administradores y creadores; publica el equipo o pide cambios.
- Publicidad: espacios marcados «Publicidad» (`ESPACIOS`) que hoy muestran anuncios de la casa (`config/anuncios.json`); nunca en cuentas de niño ni dentro de la ficha de una reseña.
- Promociona tu juego (`/revista/promociona`, botón fijo en la barra de secciones, la portada y el pie): un colega con cuenta de adulto postula su videojuego externo con el enlace a su tienda; el equipo lo acepta con fecha en Redacción › Promociones (4 semanas, 2 a la vez, `PROMO` en config). Recibe ficha en `/revista/promocionados` con botón a su tienda, rotación en los anuncios de la revista y en la pausa entre partidas (`comun/anuncios.js` lee `?revista=_promos`, marcado «Promocionado»; juegos para mayores solo a adultos), reseña honesta y videos con su material. Tabla `promociones` en `supabase/revista.sql`.
- Juegos de mesa: `/mesa/` (tienda paralela del Mercado, `config/tienda-mesa.json`): solo estructura, sin productos ni cobros hasta decidir modelo, pagos y envíos.
- El sitio sigue con `noindex`: quitarlo en `/revista` cuando haya nombre público y dominio.
- Prueba: `node pruebas/revista.test.js`.
