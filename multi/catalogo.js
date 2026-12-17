// Genesis · juegos en línea: 5 en equipo (cooperativos) y 3 de 1 vs 1.
// Se juegan en salas: quien crea la sala es el anfitrión, comparte el código y los demás entran desde su teléfono.
// Todos corren la misma simulación con la misma semilla; el anfitrión ordena los toques de cada jugador.
export const MULTI = [
  { id: 'galactica', nombre: 'Galactica', tipo: 'equipo', min: 1, max: 4, genero: 'Naves en equipo', color: '--a2', practicaConBanda: true,
    ayuda: 'Cada quien con su nave: dispara sola y tú te mueves y activas tu escudo. Juntos en un carril hacen un rayo doble para los meteoros grandes. Protejan a la Galactica y reparen a quien quede averiado poniéndose en su carril.' },
  { id: 'tripulacion2', nombre: 'Tripulación 2', tipo: 'equipo', min: 1, max: 4, genero: 'Artilleros en equipo', color: '--a3', practicaConBanda: true, prueba: true, // en pausa (16 dic): fuera del Salón hasta retomarla
    ayuda: 'Empiezan dentro de la nave: caminen entre los cuartos y mantengan USAR para operarlos. Cuando suene la alerta de meteoros, corran a la artillería y mantengan USAR para subir a los cañones. Cada quien cuida su zona: mueve tu mira con el control redondo y mantén DISPARAR. Los grises solo caen con misiles. Al terminar la oleada, vuelven a la nave.' },
  // Prueba de mecánica: no sale en el Salón, se entra desde el mapa de la G.
  { id: 'nave', nombre: 'Tripulación 2 · La nave', tipo: 'equipo', min: 1, max: 4, genero: 'Prueba de mecánica', color: '--a2', prueba: true, practicaConBanda: true,
    ayuda: 'Toda la tripulación dentro de la nave. Camina con el thumbstick o tocando un cuarto y mantén USAR para operarlo: puente, radar, artillería, eléctrico, reactor, trajes y comedor. Apaguen incendios, tapen fugas y no dejen que el reactor se caliente.' },
  { id: 'vitral', nombre: 'Vitral', tipo: 'equipo', min: 1, max: 4, genero: 'Armar en equipo', color: '--a1',
    ayuda: 'Juntos arman un vitral. Atrapa con tu canasta los vidrios de tu color con las figuras que te faltan; lo que no sirve rebota y lo que se escapa no quita nada. Las doradas ayudan a quien más le falta. Son 5 vitrales: mientras más rápido, más puntos.' },
  { id: 'banda', nombre: 'Banda', tipo: 'equipo', min: 1, max: 4, genero: 'Ritmo en grupo', color: '--acento', practicaConBanda: true,
    ayuda: 'Cada quien con su pantalla de Ritmo y su instrumento: koto, flauta, tambores y bajo. Notas largas, monedas y la estrella ×2. Arriba va el top con puntos y rachas; aguanta hasta el final.' },
  { id: 'expedicion', nombre: 'Expedición', tipo: 'equipo', min: 1, max: 4, genero: 'Corredor en equipo', color: '--a3',
    ayuda: 'Un explorador y cada quien con un movimiento: saltar, agacharse, disparar y escudo. Avisen a tiempo.' },
  // Página propia en 3D (Three.js), con sus salas por código: no usa el motor de multi.js.
  { id: 'ajedrez', nombre: 'Ajedrez contrarreloj', tipo: 'duelo', min: 2, max: 2, genero: '1 vs 1 · ajedrez 3D', color: '--a3', propia: true,
    ayuda: 'Ajedrez clásico en 3D con 30 segundos por jugada: si no mueves a tiempo, pierdes. Una moneda decide quién empieza.' },
  // Juego propio para una persona, con su página en 3D (Three.js): da experiencia por el tiempo que juegas.
  { id: 'querencia', nombre: 'Querencia', tipo: 'solo', min: 1, max: 1, genero: 'Granja · 1 jugador', color: '--a2', propia: true, miniatura: '/multi/querencia/img/miniatura.webp',
    ayuda: 'Tu granja junto al mar: siembra, cría animales, hornea y vende. Cumple pedidos de vecinos, camiones y barcos, y concursa con tus calabazas.' },
  { id: 'rebote', nombre: 'Rebote', tipo: 'duelo', min: 2, max: 2, genero: '1 vs 1 · pelota', color: '--a1',
    ayuda: 'Mantén presionado ◀ o ▶ para mover tu paleta. Si la mueves al pegarle, la pelota sale con efecto. Gana quien llegue a 5.' },
  { id: 'frente', nombre: 'Frente a frente', tipo: 'duelo', min: 2, max: 2, genero: '1 vs 1 · naves', color: '--a2',
    ayuda: 'Dos naves cara a cara. Muévete de carril, escóndete tras los asteroides y dispara. Gana quien acierte 5 veces.' },
];
export const multiPorId = (id) => MULTI.find((j) => j.id === id) || null;
// Colores de los jugadores (variables de la paleta).
export const COLORES = ['--a1', '--a2', '--acento', '--a3'];
