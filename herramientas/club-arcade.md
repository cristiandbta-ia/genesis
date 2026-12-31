# La casa del club arcade

`comun/img/club-arcade-1600.webp` y `club-arcade-2560.webp` son una foto fija de una casa de guild, armada con el motor 3D de las guilds (`comun/club/`, rama `zona-de-guild`) y sus muebles.

- Medidas de la sala: las de `SALA` en `comun/club/mapa.js`. Tema de las repisas: dulces.
- Cámara: 37°, en (0, 4, 14.4), mirando a (0, 1.66, 0), en 16:9.
- Máquinas (x, z, giro): Salto (-5.82, 2.2, .42), Carrera (-4.5, 1.45, .3), Torre (-3.2, .9, .19), Meteoros (3.2, .9, -.19), Ritmo (4.5, 1.45, -.3). Quedan a los lados porque el juego tapa el centro: de 35 % a 65 % del ancho.
- Nada se para enfrente de las máquinas: se tocan para cambiar de arcade.

Si se cambia la foto o se suma una máquina, actualizar `EN_LA_FOTO` en `comun/club-arcade.js` con la caja de cada una, en % del ancho y alto.
