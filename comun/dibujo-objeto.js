// Dibujo de un objeto de la repisa, como HTML: calabaza de Querencia o trofeo de Persever Z. d: el dibujo ya revisado por comun/vitrina.js.
import { calabazaSVG } from '../multi/querencia/calabaza-svg.js';
import { TROFEOS } from './vitrina.js';
export const dibujoObjeto = (d, tam) => (TROFEOS.includes(d.tipo) ? `<img src="/cristiandbta-ia/genesis/revision-pantalla/comun/img/trofeos/${d.tipo}.png" width="${tam}" height="${tam}" alt="">` : calabazaSVG(d, tam));
