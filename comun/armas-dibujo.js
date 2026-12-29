// Dibujo plano de cada arma, en línea gruesa: vertical, con la punta hacia arriba y sin fondo. Es el que se ve sin 3D y en las listas.
// Con nivel 4 o 5 se enciende, igual que su modelo 3D (comun/perfil3d/arma.js).
import { armaPorId } from './armas.js';
const R = 'stroke-linejoin="round" stroke-linecap="round"', L = `stroke="#170A2C" stroke-width="5" ${R}`;
let serie = 0; // cada dibujo recorta con su propio id: puede haber varios en la misma página
const DIBUJOS = {
  'espada-astral': [114, 312, (alta) => {
    const [cla, bri, som, vio, hon, est] = alta ? ['#8CF0F7', '#E9FEFF', '#58C6E6', '#8E6BEA', '#6244C0', '#FFE28A'] : ['#9FAFCB', '#D3DCEB', '#7B8CB0', '#78709F', '#5A5383', '#EDE8FF'], k = `arma${++serie}`;
    const hoja = 'M57 6C64 19 80 31 81 45C82 58 74 63 74 76V192H40V76C40 63 32 58 33 45C34 31 50 19 57 6Z', luna = 'M57 214C40 220 14 216 6 188C16 199 32 199 42 190C48 186 66 186 72 190C82 199 98 199 108 188C100 216 74 220 57 214Z';
    return `<defs><clipPath id="${k}h"><path d="${hoja}"/></clipPath><clipPath id="${k}g"><path d="${luna}"/></clipPath></defs>`
      + `<path d="M48 214H66V272H48Z" fill="#6A3E86" ${L}/><path d="M49 230L65 220M49 245L65 235M49 260L65 250" stroke="#3E2056" stroke-width="4.5" ${R}/><path d="M52 218V268" stroke="#9A6BB4" stroke-width="3" ${R} opacity=".7"/>`
      + `<path d="M57 267L62.8 278L75.1 280.1L66.4 289.1L68.2 301.4L57 295.9L45.8 301.4L47.6 289.1L38.9 280.1L51.2 278Z" fill="#F2B544" ${L}/><path d="M57 272L52 281L43 283" fill="none" stroke="#FFE28A" stroke-width="3.5" ${R}/>`
      + `<path d="${hoja}" fill="${cla}"/><g clip-path="url(#${k}h)" fill="none"><path d="M57 0H100V200H57Z" fill="${som}"/><path d="M57 20C64 34 68 44 67 56C66 68 64 72 64 82V200H50V82C50 72 48 68 47 56C46 44 50 34 57 20Z" fill="${vio}"/><path d="M57 20C64 34 68 44 67 56C66 68 64 72 64 82V200H57Z" fill="${hon}"/><path d="M37 44C39 32 50 24 57 8M44 80V186" stroke="${bri}" stroke-width="5" ${R}/><path d="M66 112L80 96M66 160L80 144" stroke="${cla}" stroke-width="4" ${R}/><path d="M34 126L49 141" stroke="${bri}" stroke-width="4" ${R}/></g><path d="${hoja}" fill="none" ${L}/>`
      + `<path d="M57 45Q59 54 68 56Q59 58 57 67Q55 58 46 56Q55 54 57 45ZM57 96Q58.3 101.7 64 103Q58.3 104.3 57 110Q55.7 104.3 50 103Q55.7 101.7 57 96ZM57 136Q58.8 144.2 67 146Q58.8 147.8 57 156Q55.2 147.8 47 146Q55.2 144.2 57 136Z" fill="${est}"/>`
      + `<path d="${luna}" fill="#F2B544"/><g clip-path="url(#${k}g)" fill="none"><path d="M0 209C30 214 84 214 114 209V230H0Z" fill="#B26C34"/><path d="M10 193C20 204 34 203 43 196" stroke="#FFE28A" stroke-width="4" ${R}/></g><path d="${luna}" fill="none" ${L}/>`
      + '<circle cx="57" cy="203" r="16" fill="#F2B544" stroke="#170A2C" stroke-width="5"/><circle cx="57" cy="203" r="9" fill="#63D4AA" stroke="#170A2C" stroke-width="3"/><path d="M57 210A7.4 7.4 0 0 0 64 203" stroke="#268C76" stroke-width="3.4" fill="none"/><circle cx="54" cy="200" r="2.8" fill="#E2FFF3"/>';
  }],
};
// null si no hay arma con ese id (por ejemplo, una más nueva que esta página).
export function armaSVG(id, nivel = 1) {
  const d = armaPorId(id) && DIBUJOS[id]; if (!d) return null;
  return `<svg class="arma-plana" viewBox="0 0 ${d[0]} ${d[1]}" aria-hidden="true">${d[2](nivel > 3)}</svg>`;
}
