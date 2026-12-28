// Las tres ranuras de tu personaje en el Perfil: Cabeza, Cuerpo y Accesorio. Cada toque prueba la pieza que sigue,
// en el dibujo y en el 3D; nada se guarda hasta que tocas «Guardar» (la misma acción «avatar» del editor completo).
import { avatarSVG, normalizar, propiosDe, SOMBREROS, CUELLOS, ROPAS, TELAS, GEMAS, TUNICA, AMULETO } from './avatar.js';

const CABEZA = SOMBREROS.map((n, k) => [k ? n : 'Sin sombrero', { sombrero: k }]);
const CUERPO = [...TELAS.map(([n], k) => [`Túnica ${n}`, { ropa: TUNICA, ropaColor: k }]), ...ROPAS.slice(0, TUNICA).map((n, k) => [n, { ropa: k }])];
const ACCESORIO = [...GEMAS.map(([n], k) => [`Amuleto ${n}`, { cuello: AMULETO, cuelloColor: k }]), ...CUELLOS.slice(0, AMULETO).map((n, k) => [n, { cuello: k }])];
// Nombre, piezas y el recorte del dibujo plano que se ve en el cuadro.
export const RANURAS = [['Cabeza', CABEZA, '34 0 172 172'], ['Cuerpo', CUERPO, '60 160 120 120'], ['Accesorio', ACCESORIO, '80 188 80 92']];
const lugar = (lista, c) => Math.max(0, lista.findIndex(([, o]) => Object.keys(o).every((k) => o[k] === c[k])));
export const nombreDe = (i, c) => (i === 1 && c.ropa === 0 && c.sombrero === 5 ? 'Sudadera de mago' : RANURAS[i][1][lugar(RANURAS[i][1], c)][0]);
// La pieza que sigue. Una túnica o un amuleto traen su color; al volver a otra pieza regresa el color que ya tenías (suelto).
export function siguiente(i, c, suelto) {
  const lista = RANURAS[i][1]; const pieza = lista[(lugar(lista, c) + 1) % lista.length][1];
  return normalizar({ ...c, ...(i === 1 ? { ropaColor: suelto.ropaColor } : i === 2 ? { cuelloColor: suelto.cuelloColor } : {}), ...pieza });
}

// alCambiar(cfg): se probó una pieza. Devuelve los botones y cómo ponerles otro avatar.
export function ranuras(avatar, id, alCambiar) {
  let cfg = normalizar(avatar, id); let suelto = {};
  const recuerda = () => { suelto = { ropaColor: propiosDe('ropa', cfg) ? 0 : cfg.ropaColor, cuelloColor: propiosDe('cuello', cfg) ? 3 : cfg.cuelloColor }; };
  recuerda();
  const caja = document.createElement('div'); caja.className = 'gamer-ranuras';
  const pinta = () => RANURAS.forEach(([titulo, , recorte], i) => {
    const b = caja.children[i]; const nombre = nombreDe(i, cfg);
    b.querySelector('.ranura-plana').innerHTML = avatarSVG(cfg, id).replace('viewBox="0 0 240 280"', `viewBox="${recorte}"`);
    b.querySelector('b').textContent = nombre; b.setAttribute('aria-label', `${titulo}: ${nombre}. Tocar para cambiar`);
  });
  RANURAS.forEach(([titulo], i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ranura';
    b.innerHTML = `<span class="ranura-cuadro" aria-hidden="true"><span class="ranura-plana"></span></span><span class="ranura-texto">${titulo}<b></b></span>`;
    b.addEventListener('click', () => { cfg = siguiente(i, cfg, suelto); pinta(); alCambiar(cfg); });
    caja.append(b);
  });
  pinta();
  return { caja, get cfg() { return cfg; }, pon(nuevo) { cfg = normalizar(nuevo, id); recuerda(); pinta(); } };
}
