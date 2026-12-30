// Salto · los seis mundos: ritmo, largo, piezas del camino y habitantes. Lo leen las reglas (sim.js) y el dibujo.
// v0 → v1: velocidad al entrar y antes del cierre (px por paso). pasos: su largo aproximado.
// piezas: qué aparece en el camino y con qué frecuencia (ver PIEZAS en sim.js). tunel: en qué partes del mundo hay túnel (0 a 1).
export const MUNDOS = [
  { id: 'barrio', nombre: 'BARRIO NEÓN', lema: 'Azoteas y metro', v0: 4.2, v1: 6.4, pasos: 2000, tunel: [0.55],
    piezas: { bajo: 5, alto: 2, andante: 4, volador: 2, escalon: 4, baja: 3, rampa: 3, colina: 1, hueco: 3, doble: 1, alta: 1 } },
  { id: 'selva', nombre: 'SELVA DE JADE', lema: 'Pirámides y lianas', v0: 4.4, v1: 6.9, pasos: 2200, tunel: [0.6],
    piezas: { bajo: 3, alto: 1, andante: 4, volador: 2, rasante: 2, escalera: 4, escalon: 2, baja: 2, rampa: 1, hueco: 2, islas: 2, alta: 1 } },
  { id: 'cueva', nombre: 'CUEVA DE CRISTAL', lema: 'Hongos que rebotan', v0: 4.5, v1: 7.1, pasos: 2300, tunel: [0.22, 0.68],
    piezas: { bajo: 4, alto: 2, andante: 3, volador: 2, rasante: 2, resorte: 3, escalon: 2, baja: 2, rampa: 2, hueco: 2, islas: 1, doble: 1 } },
  { id: 'dunas', nombre: 'DUNAS DEL SOL', lema: 'Subidas, bajadas y una mina', v0: 4.7, v1: 7.6, pasos: 2400, tunel: [0.5],
    piezas: { bajo: 3, alto: 3, rodante: 4, volador: 2, colina: 6, rampa: 3, hueco: 2, doble: 2, alta: 1 } },
  { id: 'volcan', nombre: 'VOLCÁN DORMIDO', lema: 'No toques la lava', v0: 4.9, v1: 8, pasos: 2500, tunel: [0.35, 0.8],
    piezas: { bajo: 3, alto: 2, andante: 3, rodante: 1, rasante: 2, escalon: 2, baja: 2, colina: 1, hueco: 4, islas: 4, doble: 1 } },
  { id: 'cielo', nombre: 'CIELO DE PAPEL', lema: 'La fiesta en las nubes', v0: 5, v1: 8.3, pasos: 2700, tunel: [0.62],
    piezas: { bajo: 2, alto: 1, andante: 3, volador: 3, rasante: 2, resorte: 3, islas: 5, hueco: 3, alta: 3, escalera: 1, colina: 1 } },
];
// El cierre: desde qué parte del mundo empieza, el jalón que da al entrar, cuánto suma en total al llegar a la meta (partes de v1) y el tope.
export const CIERRE = 0.6, JALON = 0.24, EMPUJON = 0.52, V_MAX = 12;
export const VUELTA_EXTRA = 1.1; // cada vuelta completa empieza más rápido
export const mundoDe = (n) => MUNDOS[n % MUNDOS.length];
