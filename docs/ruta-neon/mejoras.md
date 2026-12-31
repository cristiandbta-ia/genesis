# Persever Z (antes Ruta Neón) · mejoras pedidas por Cristian (aplicadas)

Pedidas y decididas por Cristian el 22-dic-2026. Aplicadas en la rama `prueba-concepto-carrera`; `main` no cambia hasta que un fundador lo diga.
Cómo está hecho por dentro: `docs/ruta-neon/como-esta-hecho.md`.

| # | Lo que pidió | Cómo quedó |
|---|---|---|
| 1 | No entrar a pits sin querer | Hay que cruzar todo el bordillo naranja y sostenerse ahí. En 576 carreras con pilotos que no querían entrar: 0 entradas. |
| 2 | Pits como en Fórmula 1 | Entras rápido, el arreglo es inmediato y la gasolina corre hasta que tocas SALIR. El tanque está medido en vueltas. Llenarlo todo tarda 2.2 s. |
| 3 | Campeonato con eliminación | 30, 25 y 20 autos; siempre sales último. Los últimos 5 de la general salen, tú incluido, y cobras según tu lugar. |
| 4 | Ver la vuelta fácil | «VUELTA 2/5» grande arriba al centro, con una barra por vuelta. |
| 5 | Freno ligero y rebufo de resorte | Botón a la izquierda. Solo, baja al 86 %; con un auto adelante iguala su velocidad sin chocarlo. Los puntos de rebufo se sueltan al rebasar, no al soltar el freno. |
| 6a | Mejor música | 9 temas (uno por pista, menú, garaje y celebración) con 37 instrumentos hechos por código. Sube en la última vuelta y se apaga por dentro en pits. |
| 6b | Grabar desde el inicio | «Campeonato completo» desde el semáforo de la primera carrera y un video por carrera, con sonido. Nunca graba menús. |
| 6c | 3 pistas más y 3 al azar | Salar, Volcán y Feria se suman a Costa, Montaña y Noche. Todas de dificultad media: el piloto queda en promedio entre 5.7 y 6.6 en todas. |
| 6d | 6 autos parejos | Velocidad 100, 100, 102, 105, 115 y 130. Solo el Quetzal junta 3 puntos, carga nitro 50 % más y gasta menos. El Mamut (monster) embiste de lado. |
| 6e | Dinero | Neones: se ganan al terminar el campeonato y se cobran en pantalla. Dos autos gratis. |
| 7a | Garaje y adornos | 8 ranuras y 80 adornos (pintura, vinil, rines, alerón, techo, luz de piso, flama y humo). |
| 7b | Cajas | De madera a oro según tu lugar (top 20). Mientras falte algo de esa rareza, nunca repite. |
| 7c | Trofeos | Casco dorado al ganar tu primer campeonato y copa especial al comprar los 6 autos. |
| 7d | Misiones | 1,800 rebases: 20 % menos en el Mamut (unas 2 h). 1,300 rebufos: 25 % menos en el Quetzal (unas 8 h). |

### Lo que se agregó sin que lo pidiera

- **Copa Leyenda:** se abre al ganar tu primer campeonato. Rivales 20 % más rápidos y premio doble.
- **Clima y hora por pista:** lluvia, neblina, ceniza, pétalos, reflejos en agua y sal, del día a la noche según avanza la carrera.
- **Consejos la primera vez** que pasa cada cosa, pausa con ajustes, vibración, récord por pista y postal de recuerdo al terminar.
- **Gráficos automáticos:** si el teléfono es lento, baja la finura solo y lo recuerda. También se puede fijar en los ajustes.

### Precios y tiempos (medidos con el piloto, unos 13 campeonatos por hora)

| Auto | Precio | Con misión | Se alcanza en |
|---|---|---|---|
| Ocelote | 2,000 | | media hora |
| Jabalí | 5,000 | | 1 h |
| Mamut | 15,000 | 12,000 | 2 h con descuento |
| Quetzal | 130,000 | 97,500 | 8 h con descuento, 9.5 h sin él |

Son tiempos del piloto automático: una persona puede tardar más. Conviene ajustarlos con partidas reales.

### Dónde se guarda

- **Con cuenta:** en la tabla `guardados`, que ya existía. No se tocó la base. Solo escribe el servidor, después de volver a jugar la partida, y cada partida se cobra una vez.
- **Sin cuenta:** en el teléfono. Pasa a la cuenta la primera vez que entra con una, si las cifras cuadran.
- **Nada se compra con dinero real.**

### Queda por decidir (fundadores)

1. **Cajas al azar y perfiles de niño:** hoy las cajas funcionan igual para todos.
2. **Gran Tabla:** el juego no entra (autos comprados serían ventaja) y ya no da insignias de podio.

### Queda por probar

- En teléfonos de verdad: manejo, vibración, calor y batería. Las medidas son de un navegador con el tamaño de un teléfono.
- La música y los efectos, escuchados por una persona. Se midieron volumen, picos y choques de notas, no el gusto.

---

## Gasolina por cuadros (23-dic-2026)

> Ajusta valores para que sea claro que un cuadro de indicador de gasolina es el equivalente a una vuelta y un turbo activado, eso debe durar un cuadro. Cuando se quede sin gasolina permite que se mueva lento por cerca de un 10% de vuelta antes de parar completamente.

- Un cuadro = una vuelta con un nitro. Antes una vuelta así gastaba cerca de 1.2 rayas y sobraba un pedazo al final del tanque.
- El tanque se dibuja con 4 cuadros iguales. Debajo de las vueltas, una raya dice hasta dónde llega la gasolina. En pits, una bandera marca cuánto falta cargar.
- Seco, avanza un 10.1 % de vuelta (unos 4 s con los autos normales) y se detiene.
- Al día siguiente la vuelta pasó a gastar 0.92 y el nitro 0.08, para dar lugar al ahorro.
- Medido con el piloto en 600 campeonatos por auto: NEÓN gana 9 % (antes 9 %), OCELOTE 10 % (antes 10 %), JABALÍ 40 % (antes 33 %; en parte porque ya casi nunca se queda sin gasolina). El tiempo para comprar cada auto no cambió.

---

## Puntos, arranque, ahorro, calcomanías y rivales (24-dic-2026)

> 1. Puntuacion del campeonato: los puntos obtenidos deben ajustarse. El primero obtendra 30 puntos, El segundo recibe 29 y así sucesivamente y el último 30mo recibe 1 punto y es eliminado como actualmente se elimina a los últimos 5. Los puntos no cambian en la segunda carrera con 25 participantes, se mantiene el orden entonces el primero gana 30 puntos y el 25to gana 6, los 5 que tengan menos puntos son eliminados y lo mismo en la 3ra carrera donde son solo 20 autos pero el primero sigue ganando 30.
> Desempates: el desempate se medira con la posicion en la última carrera, luego el lugar de inicio en la última carrera (si empieza en una posición mas atras gana el desempate) y por último al azar.
>
> Añadir un aviso para meter la aceleración inicial en el momento adecuado, pero que no parezca el nitro como un acelerador.
>
> Añadir ahorros intencionales de gasolina: si estas cargando el rebufo quemas menos gasolina, un 10% menos por distancia mientras estés cargando o frenes para mantenerte atras del rival.
> Que el nitro se cargue muy ligeramente si vamos en una recta y dejamos recto el auto en su recorrido, esto porque se queda nitro sin usar por no poder completarse.
> Añade calcomanias de flamas o espectrales o de cualquier tipo como cosmético adorno.
> 1er auto. Dejemos el auto 1 gratuito y el amarillo que tenga costo pero muy bajo, de solo 900. Con descuento del 10% al completar 100 rebases y 100 rebufos.
>
> Reinicia todas las sesiones al principio de todo.
>
> Crea rivales mas variables en su desempeño , siempre malos, promedios a la baja, promedios a la alta y buenos pero que no son constantes. solo 3 rivales que siempre jueguen bien pero uno inicia siempre de 5to, el otro empieza siempre de 10mo y el 3ro siempre empieza de 19vo.

| Lo que pidió | Cómo quedó |
|---|---|
| Puntos 30, 29, 28… | Igual en las tres carreras. El tablero dice cuántos puntos llevas en tu lugar. |
| Desempates | Última carrera, luego quién salió más atrás, luego al azar. Los dos últimos casi nunca deciden: dos autos no terminan en el mismo lugar. La tabla marca los empates. |
| Aviso de arranque | En la cuenta el botón dice ARRANCA, en verde. Una aguja llega a la zona verde: tocar ahí te lanza. Suena, vibra y el motor sube con ella. Fallar no castiga. |
| Ahorro de gasolina | 10 % menos mientras cargas rebufo o frenas para seguir pegado. Aparece «AHORRAS 10 %». Ni ahorrando todo el camino se termina sin parar. |
| Nitro en recta | Un cuarto de carga por vuelta si vas derecho en todas las rectas. Aparece «RECTA +». |
| Calcomanías | 16: flamas de varios colores, tribal, garras, número 10, corazón, serpiente, huesos y las que se mueven (FUEGO FANTASMA, TORMENTA, ÁNIMAS, FUEGO VIVO y FÉNIX). Salen en las cajas. |
| Autos | COLIBRÍ gratis. NEÓN a 900, u 810 con 100 rebases y 40 rebufos (pidió 100 y luego los bajó a 40). |
| Reinicio | Todos empiezan de cero en la temporada 2. Lo anterior no se borró. |
| Rivales | 6 siempre malos, 7 a la baja, 7 a la alta, 6 inconstantes y 3 ases: VALERIA (5.º), EL RAYO (10.º) y MATEO (19.º). Los ases llevan estrella y luz dorada. |

### Medido con el piloto (600 campeonatos por auto)

| Auto | Gana la copa | Podio | Lugar promedio |
|---|---|---|---|
| COLIBRÍ | 3 % | 32 % | 4.2 |
| NEÓN | 4 % | 39 % | 4.0 |
| OCELOTE | 22 % | 77 % | 2.6 |
| JABALÍ | 51 % | 94 % | 1.8 |
| MAMUT | 89 % | 97 % | 1.3 |
| QUETZAL | 81 % | 95 % | 2.3 |

- Cuando no gana el piloto, la copa es de un as en más del 95 % de los casos. Los inconstantes se llevan cerca del 15 % de las carreras sueltas.
- Tiempos para comprar: NEÓN en 2 campeonatos, OCELOTE en 5, JABALÍ en 11, MAMUT en 1.5 h y QUETZAL en 8.3 h.
- **Descuento del NEÓN:** con 100 rebufos llegaba en el quinto campeonato, cuando el auto ya se había comprado en el segundo. Con 40 llega antes de la compra en 7 de cada 10 cuentas que usan el rebufo; quien casi no lo usa no lo alcanza a tiempo.

## Ronda del 25 de diciembre de 2026 (misión, cajas y perfil)

> Para Las misiones del último carro ejecuta una reducción a 1500 rebases y a 500 rebufos. Añade que las dos mejores cajas den monedas también, y bono adicional en caso que ya demos premios repetidos o no de nada.
> O no de nada aun así recibir dinero en compensación.
> Haz que el casco y el otro premio se puedan extraer del juego hacia el perfil en genesis.

| Pedido | Cómo quedó |
|---|---|
| Misión del QUETZAL | 1500 rebases y 500 rebufos (antes 1300 rebufos). Baja 25 %. La del MAMUT bajó a 1200 rebases (antes 1800), porque el descuento llegaba tarde. |
| Monedas en las dos mejores cajas | Oro: de 150 a 300 neones. Leyenda: de 400 a 800. Siempre, además del adorno. |
| Si sale repetida | Paga según la rareza (20, 40, 80, 150, 300 o 600) más un bono según la caja (40, 80, 150, 250 o 500). Ninguna caja se queda en nada. |
| Casco y copa al perfil | En MISIONES Y VITRINA, «LLEVAR A MI PERFIL». Va al primer lugar vacío de la repisa; si está llena, queda entre tus objetos. En el juego también se queda. Pide cuenta, y el servidor revisa que lo hayas ganado. No se vende en el Bazar. |

- Medido con el piloto (6 cuentas, abriendo todas las cajas): la misión del QUETZAL se cumple en 1.7 h (antes 4.6) y el auto se compra en 6.6 h (antes 7.0). Lo que tarda es juntar el dinero.
- **Misión del MAMUT:** Cristian aprobó bajarla a 1200 rebases («Si, baja a 1200 y aplica a oficial»). Se cumple en 1.1 h y el auto se compra en 1.3 h: el descuento llega a tiempo en las 6 cuentas. Con los rivales nuevos, el QUETZAL se compra en 6.4 h.

## Ronda del 25 de diciembre de 2026, segunda parte (rivales)

> Agrega un poco mas de variación entre el top 3. Casi siempre ya dedde la primera carrera esta 1 2 y 3 los mismos 3 personajes. Haz que ellos tengan varianza , con carreras buenas y unas que se queden mas atras. Además agregar a jugadores promedios medio alto que puedan quedar en el top en una que otra vez. Casi siempre queda primero uno de los 3 excelentes corredores.
> En la copa avanzada haz que sean nuevos nombres y banderas diferentes a los de la copa normal. Agrega de todo el mundo. Pero primordialmente de América.

| Entre los rivales (piloto con OCELOTE) | Antes | Ahora |
|---|---|---|
| Carreras que gana un as | 81 % | 46 % |
| Copas que gana un as | 99 % | 80 % |
| Los tres ases quedan 1-2-3 en una carrera | 25 % | 2 % |
| Los tres ases son el trío de arriba al final | 79 % | 20 % |
| Mismo trío tras la primera y la tercera carrera | 26 % | 5 % |
| Carreras que gana un promedio a la alta | 0 % | 19 % |

- La dificultad casi no cambió. Copas que gana el piloto, antes y ahora: NEÓN 6 % y 3 %, OCELOTE 16 % y 22 %, JABALÍ 51 % y 52 %, QUETZAL en Copa Leyenda 89 % y 93 %.
- Copa Leyenda: 29 pilotos nuevos, 16 de América (Estados Unidos, Canadá, el Caribe, Belice, Guyana y Surinam) y 13 del resto del mundo. Ninguna bandera se repite con la copa normal, que ya usa casi toda Latinoamérica.
- Las reglas pasan a la versión 3. 60 partidas de la versión 2 se repitieron idénticas a las del sitio oficial.

## Ronda del 26 de diciembre de 2026 (MAMUT, premios y caja nueva)

> El mamut le falta mas velocidad base, no logra alcanzar a los primero de la copa avanzada, ademas añade 3 cargas de rebufo. En la copa avanzada has que se gane mas monedas por los primeros lugares y ademas añade en el escalafón una caja mas avanzada para el primero así mejora las recompensas en los siguientes puestos de la pool position
>
> Monedas: mejora toda la escalera en general y asegúrate de si dar mínimo el doble de lo que se gana en la copa basica.

| Pedido | Cómo quedó |
|---|---|
| MAMUT más veloz | Velocidad 124 (antes 115). El QUETZAL sigue en 130. |
| 3 cargas de rebufo | Ahora las juntan el MAMUT y el QUETZAL. |
| Más monedas en la Copa Leyenda | Los 30 lugares pagan entre 2.4 y 3.5 veces lo de la Copa Neón. Podio en carrera: 450, 300 y 180 (antes 300, 200 y 120; en la Neón, 150, 100 y 60). La Neón no cambia. |
| Caja más avanzada | CAJA MÍTICA, solo para quien gana la Copa Leyenda: 40 % especial, 35 % única y 25 % magnífica, de 1000 a 1600 neones y bono de 1000 si sale repetida. Las demás bajan un puesto en la Copa Leyenda. |

La velocidad, los montos, el nombre y las suertes los propuso Claude; Cristian puede cambiarlos.

### MAMUT en la Copa Leyenda (300 campeonatos por fila)

| Manejo del piloto | Gana la copa | Podio final | Lugar promedio |
|---|---|---|---|
| Normal (0.5), antes | 0 % | 3 % | 7.7 |
| Normal (0.5), ahora | 22 % | 67 % | 3.4 |
| Bueno (0.75), antes | 1 % | 13 % | 7.2 |
| Bueno (0.75), ahora | 41 % | 82 % | 3.4 |

- El QUETZAL gana cerca del 80 % de esas mismas copas: sigue siendo el mejor.
- Con velocidad 122 ganaba 8 % con manejo normal; con 125, cerca de 33 %.
- **Efecto en el QUETZAL:** como la Copa Leyenda ya conviene más que la Neón, se compra a las 4 o 5 h de juego (antes, 6.5 h).

### Copa Leyenda, lugar por lugar

| Lugar | Copa Neón | Leyenda antes | Leyenda ahora | Caja antes | Caja ahora |
|---|---|---|---|---|---|
| 1.º | 1000 | 2000 | **3500** | Leyenda | Mítica |
| 2.º | 750 | 1500 | **2500** | Leyenda | Leyenda |
| 3.º | 600 | 1200 | **1900** | Leyenda | Leyenda |
| 4.º | 500 | 1000 | **1550** | Bronce | Oro |
| 5.º | 440 | 880 | **1320** | Bronce | Oro |
| 6.º | 390 | 780 | **1150** | Bronce | Oro |
| 7.º | 350 | 700 | **1000** | Bronce | Plata |
| 8.º | 320 | 640 | **900** | Bronce | Plata |
| 9.º | 290 | 580 | **800** | Bronce | Plata |
| 10.º | 270 | 540 | **730** | Bronce | Plata |
| 11.º | 250 | 500 | **670** | Madera | Bronce |
| 12.º | 235 | 470 | **620** | Madera | Bronce |
| 13.º | 220 | 440 | **570** | Madera | Bronce |
| 14.º | 205 | 410 | **530** | Madera | Bronce |
| 15.º | 190 | 380 | **490** | Madera | Bronce |
| 16.º | 175 | 350 | **450** | Madera | Bronce |
| 17.º | 160 | 320 | **410** | Madera | Bronce |
| 18.º | 150 | 300 | **380** | Madera | Bronce |
| 19.º | 140 | 280 | **350** | Madera | Bronce |
| 20.º | 130 | 260 | **325** | Madera | Bronce |
| 21.º | 90 | 180 | **225** | ninguna | ninguna |
| 22.º | 85 | 170 | **210** | ninguna | ninguna |
| 23.º | 80 | 160 | **200** | ninguna | ninguna |
| 24.º | 75 | 150 | **185** | ninguna | ninguna |
| 25.º | 70 | 140 | **175** | ninguna | ninguna |
| 26.º | 55 | 110 | **135** | ninguna | ninguna |
| 27.º | 50 | 100 | **125** | ninguna | ninguna |
| 28.º | 45 | 90 | **110** | ninguna | ninguna |
| 29.º | 40 | 80 | **100** | ninguna | ninguna |
| 30.º | 35 | 70 | **85** | ninguna | ninguna |

## Ronda del 26 de diciembre de 2026, segunda parte (ruedas y la Z de la portada)

> No se ve que rueden las ruedas y parece que flota. Los rines parecen salirse de la rueda.

> Mira lo del rin aquí y tambien mejora la Z conforme a la pantalla de carga

Solo cambia el dibujo: las reglas siguen en la versión 4 y las repeticiones no se tocan.

- **Por qué no rodaban:** la llanta solo alternaba dos tonos casi iguales. Ahora el labrado (en flecha) y los rayos del rin se dibujan en 6 pasos con números de color propios (128 a 157) y `rodar()` los corre en la paleta. No se forja nada de más. Gira según la velocidad, con un tope para que no parezca ir al revés, y se detiene en los pits.
- **Por qué flotaba:** la sombra era una caja calculada aparte y, al ladearse el auto en las curvas, también se alzaban las ruedas. Ahora la carrocería se ladea y las ruedas no (`M.firme`), y la sombra sale del mismo dibujo (`huella`): una para el auto y una bajo cada rueda. La luz de piso queda debajo del chasis.
- **Por qué se salía el rin:** era un disco pintado sobre la cara de la llanta, y además dos de las cuatro se veían volteadas. Ahora cada rueda tiene hombro, costado y el rin hundido.
- **En qué autos:** la causa era la misma en los siete, así que se corrigió en todos, y también en portada, garaje y celebración.
- **La Z:** copia la de `carga.webp`: bloque con canto, marco de cromo, vidrio magenta y rayos rosas y cian que se mueven.

## Ronda del 31 de diciembre de 2026 (pausa y salidas)

> Punto aparte: creaste un stop arriba a la izquierda. Me gustó. Lo podrías recrear para poder tenerlo en el oficial y poder pausar o salir del juego? También en el main title tener opcion de regresar al salón o castillo.

- El botón de pausa ya existía, chico y poco visible: ahora es más grande y con borde cian. La pausa deja ir al menú o al Salón.
- La portada y el menú tienen botón para volver al Salón, o al castillo si el jugador vino de ahí.
- También se publicó la versión más ligera (de 503 a 472 KB). El teléfono acostado sigue como prueba de concepto; le pareció «funcional y bueno, además de vistoso».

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
