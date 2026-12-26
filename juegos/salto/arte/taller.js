// Salto · taller: pinta los fondos y materiales de un mundo fuera del hilo del juego y los entrega listos.
import { piezasDe } from './escenarios.js';
onmessage = (ev) => { for (const p of piezasDe(ev.data)) postMessage(p, [p.px.buffer]); };
