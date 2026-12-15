// Genesis · juegos en línea: 4 en equipo (cooperativos) y 2 de 1 vs 1.
// Se juegan en salas: quien crea la sala es el anfitrión, comparte el código y los demás entran desde su teléfono.
// Todos corren la misma simulación con la misma semilla; el anfitrión ordena los toques de cada jugador.
export const MULTI = [
  { id: 'tripulacion', nombre: 'Tripulación', tipo: 'equipo', min: 1, max: 4, genero: 'Nave en equipo', color: '--a2',
    ayuda: 'Una sola nave y cada quien con su puesto: piloto, artillero, escudo y mecánico. Rompan los meteoros antes de que lleguen.' },
  { id: 'colores', nombre: 'Colores', tipo: 'equipo', min: 1, max: 4, genero: 'Atrapar en equipo', color: '--a1',
    ayuda: 'Cada quien atrapa solo lo de su color. La estrella blanca necesita a dos jugadores juntos en el mismo carril. Esquiven las bombas.' },
  { id: 'banda', nombre: 'Banda', tipo: 'equipo', min: 1, max: 4, genero: 'Ritmo en grupo', color: '--acento', practicaConBanda: true,
    ayuda: 'Cada quien con su pantalla de Ritmo y su instrumento: koto, flauta, tambores y bajo. Notas largas, monedas y la estrella ×2. Arriba va el top con puntos y rachas; aguanta hasta el final.' },
  { id: 'expedicion', nombre: 'Expedición', tipo: 'equipo', min: 1, max: 4, genero: 'Corredor en equipo', color: '--a3',
    ayuda: 'Un explorador y cada quien con un movimiento: saltar, agacharse, disparar y escudo. Avisen a tiempo.' },
  { id: 'rebote', nombre: 'Rebote', tipo: 'duelo', min: 2, max: 2, genero: '1 vs 1 · pelota', color: '--a1',
    ayuda: 'Mantén presionado ◀ o ▶ para mover tu paleta. Si la mueves al pegarle, la pelota sale con efecto. Gana quien llegue a 5.' },
  { id: 'frente', nombre: 'Frente a frente', tipo: 'duelo', min: 2, max: 2, genero: '1 vs 1 · naves', color: '--a2',
    ayuda: 'Dos naves cara a cara. Muévete de carril, escóndete tras los asteroides y dispara. Gana quien acierte 5 veces.' },
];
export const multiPorId = (id) => MULTI.find((j) => j.id === id) || null;
// Colores de los jugadores (variables de la paleta).
export const COLORES = ['--a1', '--a2', '--acento', '--a3'];
