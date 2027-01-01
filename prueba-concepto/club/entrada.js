// Prueba de concepto de la zona de guild: primero la puerta, que revisa el servidor. Sin cuenta no se descarga nada del club.
import { revisaPuerta, pintaPuerta } from '../../comun/club/puerta.js';
const raiz = document.getElementById('club'); const espera = document.createElement('p'); espera.className = 'club-espera'; espera.textContent = 'Abriendo…'; raiz.append(espera);
const r = await revisaPuerta(); espera.remove();
if (r.pasa) (await import('./arranque.js')).arranca(raiz); else pintaPuerta(raiz, r);
