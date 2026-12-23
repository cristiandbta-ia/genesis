# Ruta Neón · mejoras pedidas (pendientes, sin aplicar)

Pedidas por Cristian el 22-dic-2026. **Nada de esto está implementado.** El juego sigue como en el commit `3998c9f`.

Cada punto tiene: lo que se pide, cómo está hoy (leído del código) y qué hay que resolver antes de hacerlo.

---

## 1. Entrada a pits por error

**Se pide:** que no se entre sin querer; sigue muy sensible.

**Hoy:** si hay menos de 70 de gasolina o daño, se entra en la boca de pits con solo tocar la orilla derecha (`x > 800`), o incluso antes (`x > 380`) si se está girando a la derecha.

**A resolver:** ya pasó lo contrario (no alcanzaba a entrar). La entrada debe ser amplia pero **intencional**.
Propuesta: cruzar por completo la línea naranja y sostenerse ahí unos 0.25 s, con confirmación en pantalla; quitar el atajo de `x > 380`.

## 2. Pits como en Fórmula 1

**Se pide:**
- El jugador decide cuándo salir, estimando la gasolina que ya le cargaron.
- Los daños y la vida se recuperan muy rápido.
- Entrar sin ir tan lento y sin perder tiempo estacionándose.

**Hoy:** carril limitado al 45 % de la velocidad tope, frena hasta el cajón, parada de 0.8 s más hasta 1.7 s de carga, sale sola al 60 %.

**A resolver:**
- Botón «SALIR» durante la carga (puede ser la misma acción del NITRO).
- Medidor de tanque con marcas de vuelta, para estimar sin que el juego diga la respuesta.
- Si sale con poca gasolina, asume el riesgo.
- Revisar la parada de los rivales para que la comparación siga siendo justa.

## 3. Campeonato con eliminación

**Se pide:**
| Carrera | Autos | Sales |
|---|---|---|
| 1 | 30 | último (30.º) |
| 2 | 25 (se eliminan los últimos 5 de la general) | 25.º |
| 3 | 20 (otros 5 fuera) | 20.º |

**Hoy:** 30 autos en las tres y siempre sales al final.

**Decidido:** si el jugador queda entre los últimos 5, queda eliminado.
Propuesta: el campeonato termina ahí y se cobra el premio del lugar en que quedó.

## 4. Vuelta visible

**Se pide:** ver más fácil en qué vuelta vas y cuántas son.

**Propuesta:** «VUELTA 2/5» grande, con barra de avance de la carrera.

## 5. Freno ligero y rebufo de resorte

**Se pide:**
- Botón de freno al lado izquierdo, muy ligero: baja un poco la velocidad y no detiene el auto.
- Mantenerlo presionado no frena más.
- Detrás de otro auto iguala su velocidad, para no chocar, y acumula rebufo.
- Se acumulan hasta 3 puntos, que funcionan como resorte.
- El impulso se activa al rebasar (el texto dice «cuando lo revises»), **no** al soltar el freno.

**Hoy:** no hay freno. El rebufo es automático al ir detrás y da hasta 9 % más de velocidad.

**A resolver:**
- **Decidido:** el impulso se activa al rebasar.
- El motor del salón solo pone botones abajo a la derecha: hace falta una opción nueva para uno a la izquierda.
- Acción nueva en `ACCIONES`, con aviso al soltar.
- Cuántos puntos caben depende del auto (ver 6).

## 6. Música, pistas, autos y dinero

### Música
- Componer mejor y con más libertad: emocionante y desafiante, en menús y carreras.

### Grabación
- Guardar desde el inicio del campeonato.
- **Hoy:** «Grabar clip» guarda solo los últimos 30 s; «Ver repetición» muestra todo, menús incluidos.
- **A resolver:** el motor común necesita una opción para que el juego marque dónde empieza el campeonato. Se graba en tiempo real: unos 4–5 min de espera, con un archivo que puede rondar 300 MB a la calidad actual (9 Mbps). Además, pasa del máximo de 3 min de un Short.

### Pistas
- Crear 3 nuevas (6 en total). El campeonato usa 3 al azar.
- Todas de dificultad media, cada una con identidad, música y trazado propios.
- El sorteo debe salir de `azar(semilla)` para que la repetición sea igual.
- **Hoy:** Montaña es más difícil (nivel 3) que las otras; habrá que emparejarlas.

### Autos
- 6 tipos, con poca diferencia de velocidad y sin ventajas abusivas.
- Velocidad y aceleración se juntan en una sola característica.
- Nueva característica: capacidad de rebufo de 1, 2 o 3 puntos.
- Cada auto tiene precio.
- **El más caro:** el más rápido («muy rápido comparado con los otros»), único con 3 puntos, recarga nitro más fácil y gasta menos gasolina por nitro.
- **Un monster:** caro, rápido, 2 puntos. Recarga nitro al restregar sus costados con otros autos; el otro sale de la vía y pierde tiempo; el golpe lateral no le quita velocidad.
- **Hoy:** 3 autos con velocidad tope 24 / 27 / 30.

**Decidido, puntos de velocidad:**

| Auto | Puntos | Con 100 = Ligero de hoy (24) |
|---|---|---|
| Económico 1 (gratis) | 100 | 24.0 |
| Económico 2 (gratis) | 100 | 24.0 |
| Tercero | 102 | 24.5 |
| Cuarto | 105 | 25.2 |
| Monster | 115 | 27.6 |
| Veloz | 130 | 31.2 |

- Propuesta: anclar 100 en 24. El veloz queda apenas sobre el tope actual (30) y se puede reaccionar. Anclado en el Neón (27) llegaría a 35.
- **Imprescindible:** hoy cada rival corre a una fracción de la velocidad de **tu** auto (`v: A.vmax * ritmo`). Con eso, un auto más rápido no da ventaja. La velocidad de los rivales debe ser fija.

### Grabación y ritmo (decidido)
- La grabación empieza en la salida de la primera carrera, sin menús ni selección.
- Acortar un poco las pantallas entre carreras, sin tocar las carreras. Propuesta de tiempo máximo si nadie toca: llegada 4 → 3 s, tabla 15 → 8 s, general 15 → 8 s, presentación 5 → 4 s.
- Medido (piloto, 12 campeonatos): las carreras suman ~198 s. Aun sin pantallas, un campeonato pasa de los 3 min de un Short. Opción: un clip por carrera (~70 s cada uno).

### Dificultad (decidido)
- Ganar debe depender de administrar bien el rebufo.
- Volver a jugar con autos nuevos debe mejorar el resultado.
- Está bien ganar poco con los autos económicos.
- El piloto de pruebas tiene que aprender a frenar y usar el rebufo, o la simulación no mide nada.

### Dinero
- Al terminar el campeonato se reclama un premio de monedas según el lugar.
- Al inicio hay 2 autos gratis; los demás se compran.

## 7. Garaje, premios y misiones

- Garaje con tus autos, personalizables con decorativos.
- Cajita de premios al azar al terminar en el top 20; mejor calidad cuanto más alto quedes.
- Primer campeonato ganado: casco dorado coleccionable, visible en el garaje.
- Todos los autos comprados: copa dorada especial, visible en el garaje.
- Misión de rebases totales de la cuenta: 20 % de descuento en el monster (equivale a unas 2 h de juego).
- Misión de rebufos totales: 25 % de descuento en el auto más veloz (unas 8 h).
- Precio inflado de esos dos autos para que cueste sin el descuento.

**A resolver:** con 20 autos en la última carrera, todo el que llegue está en el top 20. ¿La caja es por carrera o por campeonato?

### Línea base para calibrar (piloto automático de destreza media, 24 campeonatos)

| Medida | Valor |
|---|---|
| Duración de un campeonato | 4.1 min |
| Rebases por campeonato | 102 |
| Activaciones de rebufo por campeonato | 26 |
| Campeonatos en 2 h / 8 h | ~29 / ~118 |
| Meta orientativa de rebases (2 h) | ~3,000 |
| Meta orientativa de rebufos (8 h) | ~3,000 |

Volver a medir después de los puntos 3 y 5: cambian rebases y rebufos.

---

## Choques con Genesis y con la técnica (resolver antes del punto 6 y 7)

1. **Guardar progreso. Decidido: en la cuenta.** Hoy el juego no puede guardar nada propio: `sim.js` no toca el navegador y el servidor repite la partida sin saber qué autos tienes. Falta:
   - tablas en la base de datos (monedas, autos, decorativos, contadores de misiones);
   - que el servidor calcule el premio al repetir la partida y confirme que el auto es tuyo;
   - definir al invitado (propuesta: los 2 autos gratis, sin guardar compras);
   - **no tocar la base sin el sí de un fundador**, y antes confirmar si la vista previa usa la misma del sitio real.
2. **Gran Tabla.** Ruta Neón es `rankeable: false`, pero las partidas libres con cuenta sí entran a la tabla semanal. Un auto comprado daría ventaja ahí.
3. **Monedas.** La guía dice que se ganan jugando y nadie compra puntos. ¿Monedas propias del juego o las de Genesis?
4. **Cajas al azar y niños.** Hay perfiles de niño: conviene que un fundador decida.
5. **Rarezas.** La guía ya nombra común, poco común, rara, especial, única y magnífica, pero ninguna máquina las usa todavía. Usar esos nombres.
6. **Peso.** Hoy 360 KB; el límite propuesto es 500 KB. Tres pistas, tres autos y el garaje pueden pasarlo.

## Orden sugerido

1. **Manejo:** puntos 1, 2, 4 y 5. Se sienten al instante y se prueban en el celular.
2. **Campeonato y contenido:** punto 3, pistas y música.
3. **Economía:** autos, dinero, garaje y misiones, ya decidido dónde se guarda.

---

## Texto original

> 1. Entré sin querer al pits, aun esta muy sensible entrar por error.
> 2. El jugador debe decidir cuando salir de pits estimando la gasolina que ya le cargaron. Los daños y recuperar vida debe ser muy rápido de recuperar para no retrasar. No entrar tan lento en pits, una vez que se entra haz que no pierda tanto tiempo por ir lento y estacionarse.  Que se sienta mas como formula 1.
> 3. En el modo campeonato siempre empiezas de último lugar en la primera carrera. Pero ahora los últimos 5 jugadores de la pol position serán eliminados y ahora inicias 25to y en la última con 20 jugadores empiezas de 20mo.
> 4. Que sea mas facil ver en que vuelta vamos y cuantas son.
> 5. Agrega un botón de freno al lado izquierdo, pero que sea un freno muy ligero, que solo baje un poco la velocidad actual no que detenga el auto dado que no es un boton sensible. Mantenerlo presionado no lo hará frenar mas, pero puede servir h asegúrate de ello, que permita no chocarse con el de al frente sino que se igualen velocidades y acumules  rebufo que se activara solo cuando lo revises, no al soltar el freno. Esta mecánica impedirá estrellarse y acumular 3 puntos de rebuffo para usarlo como resorte.
> 6. Creo que puedes componer mejor musica, tomate mas libertades musicales para las carreras menús y musica emocionante y desafiante. Asegúrate que la grabación si guarde únicamente desde el inicio del campeonato.
> Crea 3 carreras más y que el campeonato sean 3 carreras aleatorias. Todos de dificultad media. Pero con identidades musica y diseño de mapa diferentes.
> Haz que las diferencias entre autos sean menores, de momento no generaremos ventajas abusivas entre autos. Junta velocidad y aceleración y mejor que uno sea la  apacidad de rebufo de 1, 2 puntos y 3 puntos. Añade costo de los autos y crea 6 tipos diferentes de autos con poca diferencia de velocidad, el mas costoso que sea el mas rápido, muy rapido conparado con los otros, el único con 3 puntos de rebufo, que recargue nitro mas fácil y gaste menos gasolina en cada nitro. 1 de los autos que sea un monster tambien costoso, rápido, 2 puntos de rebufo pero con una habilidad especial, recargar nitro al restregar sus lados del monster con otros autos lo que los hace salirse de la vía y perder tiempo. Entonces no gana solo al estar al ras sino al ya chocar de forma lateral, y este choque no le resta velocidad.
> El dinero se obtiene al finalizar campeonatos y reclamar el premio de monedas según el lugar en la carrera. De forma inicial que solo se pueda tener 2 autos gratis. Todos los demas se deben comprar con dinero ganado en los campeonatos.
> 7. Añade un garage para los autos que tienes y que los puedas personalizar en los decorativos. Los decorativos se obtienen en una cajita de premios aleatorios al finalizar en el top 20 mejorando su calidad a medida que finaliza más alto en el podio. Ganar tu primer campeonato obtienes un casco de carreras dorado coleccionable que es visible en tu garaje. Y comprar todos los autos lo cual requiere mucho tiempo de juego, le dará de premio una copa especial dorada reluciente tambien visible en su garage. Tambien que haya una mision interna de un mínimo de rebases totales de la cuenta para obtener un descuento en el monster de 20%, lo equivalente a 2 horas de juego. Tambien otra mision interna de un mínimo de rebufos totales de la cuenta para alcanzar un 25% de descuento en el auto mas veloz equivalente a 8 horas de juego. Infla el precio de estos dos autos para que sea complicado sin el descuento.
