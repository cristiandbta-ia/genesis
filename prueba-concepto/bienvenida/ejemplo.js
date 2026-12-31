import { avisoDeTester, semanaDeTester } from '../../comun/canje.js';
import { BONO } from '../../comun/testers.js';
document.getElementById('aviso').append(avisoDeTester(BONO, () => {}, () => {}));
document.getElementById('semana').append(semanaDeTester(new Date(Date.now() + 5 * 864e5).toISOString(), async () => false));
