# Guía de diseño de juegos (nivel profesional)

Método para juegos móviles de Genesis y para otros proyectos propios. Sale de construir Ruta Neón (dic 2026): cada regla tiene un porqué y, cuando existe, un ejemplo real.

---

## 1. Flujo de trabajo

| Paso | Entregable | Sale cuando |
|---|---|---|
| 1. Dirección | Una página: fantasía del jugador, 3 pilares, referencia, paleta, cámara, controles | Se puede explicar en una frase |
| 2. Prueba de concepto | Cómo se ve (una escena fija o animada) | El creador dice que sí |
| 3. Prueba de mecánica | Cómo se juega, sin arte final | El control se siente bien en un celular |
| 4. Producción | Juego completo con menús, sonido y cierre | Pasa la lista de la sección 9 |
| 5. Playtest | Notas del jugador, medidas y ajustes | Los cambios se verifican con números |

- Si una prueba de concepto parece buena idea, se propone primero y se espera el sí.
- La referencia inspira ambiente y lenguaje; todo el arte, los nombres y la música son propios.
- Con un kit o plataforma, leer sus reglas antes de diseñar: determinismo, peso, duración y guardado condicionan el diseño.

## 2. Dirección de arte

**Una sola fuente de color.**
- Paleta maestra en rampas; la sombra vira a frío y la luz a cálido.
- Ruta Neón usa 256 colores: la hora, la noche y la niebla se aplican a la paleta, no a cada dibujo. Así un mismo sprite sirve a cualquier hora.

**Silueta antes que detalle.** Un objeto se debe reconocer chico y en movimiento.

**Sprites desde modelos.**
- Modelar por código y «forjar» sprites (muestreo, rampa con tramado, contorno oscuro) da cualquier ángulo y tamaño con estilo parejo.
- El auto del jugador tiene un dibujo por cada posición del volante y una vuelta completa para trompos, garaje y celebración.

**Identidad.**
- Misma tipografía, paneles y colores en título, menús, HUD, tablas y celebración.
- El jugador siempre va resaltado con el mismo color.
- Cada escenario tiene un rasgo que solo él tiene (puente, cañón, neón).

**Revisar por partes.** Capturar cada escenario y pantalla. En Ruta Neón así se vieron gradas sobre el agua y autos rivales diminutos.

## 3. Menús y selección

El menú es la primera pantalla de juego, no un trámite.

**Reglas**
1. El menú principal no se puede confundir con la partida.
2. Pocas opciones arriba de todo (Campeonato, Carrera rápida, Cómo se juega).
3. **Cada opción muestra su resultado antes de confirmar:** la pista se ve en movimiento con su mapa; el auto gira en el garaje con sus características y color.
4. Una decisión por pantalla.
5. Lo elegido late o se enmarca; no depende solo del color.
6. Zonas de toque grandes, que coinciden exactamente con lo dibujado.
7. Siempre hay «atrás».
8. Espera mínima antes de poder saltar una pantalla, para no saltarla sin querer.
9. Si nadie toca, la pantalla elige sola (salón de partidas cortas).
10. Lo bloqueado se ve, con su precio y cómo conseguirlo.

**Pantalla de selección: lista de revisión**
- [ ] ¿Se entiende qué estoy eligiendo sin leer un párrafo?
- [ ] ¿Veo el objeto real que voy a usar, animado?
- [ ] ¿Puedo comparar opciones con 3 medidas o menos?
- [ ] ¿Sé cuál está elegida y cómo confirmar?
- [ ] ¿Puedo volver sin perder lo elegido?
- [ ] ¿Alguien nuevo llega a jugar en menos de 15 segundos?

## 4. Mecánica y sensación

**Separar reglas de dibujo.** Las reglas son deterministas y no conocen la pantalla. Permite repetir partidas, simular miles de pasos y cambiar el arte sin romper el balance.

**Toda acción responde** en pantalla y en sonido: globo, chispa, sacudida, tono. Los avisos repetidos se juntan («¡REBASE! ×3») y los viejos no reaparecen en la repetición.

**Lo que se siente se tiene que ver.** Una curva que solo empuja el auto no se percibe: el camino debe doblar en la imagen.

**Perdonar y pedir intención.**
- Lo que cambia tu estado (entrar a pits, comprar, abandonar) pide una acción clara.
- Lo de puro control (volante, nitro) responde al instante.
- Probar los dos errores: «no pude entrar» y «entré sin querer».

**Riesgo y recompensa.** Lo valioso se gana arriesgando: rebufo pegado al de enfrente, rebase al ras, salida perfecta.

**Extremos.** Probar el mejor y el peor uso de cada mecánica. La salida perfecta provocaba un choque con el auto de enfrente hasta que se limitó el arranque.

## 5. Balance

- Pilotos automáticos de varios niveles; medir lugar promedio, victorias, duración y abandonos.
- Ajustar una palanca a la vez y volver a medir.
- Si los rivales escalan con las características del jugador, las mejoras compradas no valen nada. Fijar primero contra qué se compite.
- El piloto de pruebas debe usar cada mecánica nueva; si no, no la mide.
- Comprobar que **jugar mejor gana más**. Referencia de Ruta Neón (72 carreras por nivel): destreza 0.2 ganó 7; 0.5 y 0.75, 19; 1.0, 18. Entre medio y experto casi no hay diferencia: **pendiente de revisar** si es el piloto o el techo de habilidad.
- Todo recurso que se agota obliga a usarlo: ninguna estrategia gana sin cargar.

## 6. Progresión y economía

- Calcular el precio desde el tiempo real: duración de una partida × partidas por hora.
- Definir la meta en horas y luego traducirla a monedas y misiones.
- Las ventajas compradas rompen las tablas: separar lo cosmético de lo que da velocidad, o competir por categorías.
- Decidir **dónde se guarda el progreso** antes de diseñar la tienda.
- Premios al azar: cuidar a los niños y decir qué puede salir.

## 7. Rendimiento

Presupuesto: 16.6 ms por cuadro a 60 fps.

- Medir el tiempo de dibujo antes de optimizar.
- Calcular una sola vez lo que no cambia (qué pixel toca cada segmento del anillo, capas quietas).
- Preparar sprites en otro hilo mientras se ve la portada y los menús; si falta uno, usar el más parecido: **la carrera nunca se detiene a dibujar**.
- Calidad automática: Ruta Neón baja de 540×960 a 360×640 si el promedio pasa de 13.5 ms.
- Escalado entero o pixeles parejos.
- Probar con la CPU 3× más lenta **y en un celular real**: lo primero no sustituye a lo segundo.

## 8. Audio

- Música por contexto (menú, carrera, celebración), que cambia al empezar un compás.
- Los efectos informan: motor, llantas, nitro, público.
- Medir niveles para no saturar y **escuchar en el teléfono**: medir no es oír.

## 9. Antes de decir «terminado»

- [ ] Pruebas del kit y del repositorio en verde.
- [ ] Simulación con varios niveles de piloto.
- [ ] Flujo completo en pantalla de celular, sin errores en consola.
- [ ] Captura de cada pantalla y escenario.
- [ ] La repetición da lo mismo que la partida.
- [ ] La grabación guarda lo que promete.
- [ ] Peso y duración dentro de los límites.
- [ ] Lista honesta de lo no probado.
