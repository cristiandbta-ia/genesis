// Dibujo de un objeto de la repisa, como HTML: calabaza de Querencia, trofeo de Persever Z o miniatura de una imagen comprada
// en el Bazar. d: el dibujo ya revisado por comun/vitrina.js.
import { calabazaSVG } from '../multi/querencia/calabaza-svg.js';
import { TROFEOS } from './vitrina.js';
const imagen = (src, tam, clase = '') => `<img${clase} src="${src}" width="${tam}" height="${tam}" alt="" draggable="false">`;
export const dibujoObjeto = (d, tam) => (d.tipo === 'arte' ? imagen(`/api/creadores?arte=mini&id=${d.obra}`, tam, ' class="mini-obra"') : TROFEOS.includes(d.tipo) ? imagen(`/cristiandbta-ia/genesis/revision-portada/arcades2/comun/img/trofeos/${d.tipo}.png`, tam) : calabazaSVG(d, tam));
