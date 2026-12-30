// Datos inventados para ver el reporte sin tocar la base. Esta página se quita antes de pasar a la oficial.
import { avisoDeTester, semanaDeTester } from '../../comun/canje.js';
import { panelTesters } from '../../comun/testers-equipo.js';
import { BONO } from '../../comun/testers.js';
import { EJEMPLO } from '../../pruebas/datos-testers.js';

const ahora = Date.now(); const D = 864e5;
const $ = (x) => document.getElementById(x);
$('aviso').append(avisoDeTester(BONO, () => {}, () => {})); $('semana').append(semanaDeTester(new Date(ahora + 4.6 * D).toISOString(), async () => false));
const libre = (k, apodo) => ({ codigo: `TEST-EJEM-PL0${k}`, grupo: 'Ejemplo', descripcion: apodo, ...BONO, usos: 0, usos_max: 1, vence: null, activo: true });
$('reporte').append(panelTesters(async (_, b) => { if (b.accion !== 'tester-reporte') throw new Error('Es un ejemplo: aquí no se crea ni se cambia nada.'); return { activo: true, grupos: ['Ejemplo'], codigos: [libre('2', 'Apodo D'), libre('3', null), ...EJEMPLO(ahora).map((x) => ({ ...libre(x.id, x.apodo), codigo: x.codigo, usos: 1 }))], testers: EJEMPLO(ahora) }; }));
