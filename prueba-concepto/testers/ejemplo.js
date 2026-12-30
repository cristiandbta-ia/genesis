// Datos inventados para ver el reporte sin tocar la base. Esta página se quita antes de pasar a la oficial.
import { avisoDeTester, semanaDeTester } from '../../comun/canje.js';
import { reporte } from '../../comun/testers-equipo.js';
import { BONO } from '../../comun/testers.js';
import { EJEMPLO } from '../../pruebas/datos-testers.js';

const ahora = Date.now(); const D = 864e5;
const $ = (x) => document.getElementById(x);
$('aviso').append(avisoDeTester(BONO, () => {}, () => {})); $('semana').append(semanaDeTester(new Date(ahora + 4.6 * D).toISOString(), async () => false));
$('reporte').append(reporte(EJEMPLO(ahora), ahora));
