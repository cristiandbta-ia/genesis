// Dibujo de un objeto de la repisa, como HTML: calabaza de Querencia, trofeo de Persever Z u obra comprada en el Bazar
// (la miniatura de la imagen, o un casete si es audio). d: el dibujo ya revisado por comun/vitrina.js.
import { calabazaSVG } from '../multi/querencia/calabaza-svg.js';
import { TROFEOS } from './vitrina.js';
const G = 'stroke="#170A2C" stroke-width="3" stroke-linejoin="round"';
const casete = (tam) => `<svg viewBox="0 0 54 54" width="${tam}" height="${tam}" aria-hidden="true"><rect x="4" y="11" width="46" height="32" rx="4" fill="#7A55B5" ${G}/><rect x="10" y="16" width="34" height="17" rx="2" fill="#FFE9C9" ${G}/><path d="M10 20h34" stroke="#FF8463" stroke-width="4"/><circle cx="20" cy="27" r="4" fill="#63D4AA" ${G}/><circle cx="34" cy="27" r="4" fill="#63D4AA" ${G}/><path d="M15 43l3-6h18l3 6z" fill="#B694F0" ${G}/></svg>`;
const imagen = (src, tam, clase = '') => `<img${clase} src="${src}" width="${tam}" height="${tam}" alt="" draggable="false">`;
export const dibujoObjeto = (d, tam) => (d.tipo === 'arte' ? imagen(`/api/creadores?arte=mini&id=${d.obra}`, tam, ' class="mini-obra"') : d.tipo === 'audio' ? casete(tam) : TROFEOS.includes(d.tipo) ? imagen(`/comun/img/trofeos/${d.tipo}.png`, tam) : calabazaSVG(d, tam));
