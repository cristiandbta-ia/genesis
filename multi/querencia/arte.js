// Panel «Gráficos»: tres opciones ya armadas. El jugador elige una; no puede cambiar nada del dibujo por separado.
import { arte, cambiar } from './efectos.js';

export const NIVELES = [
  ['bajo', 'Bajo rendimiento', 'Para equipos lentos, sin sombras'],
  ['clasico', 'Clásico', 'Colores lisos y sombras, como antes'],
  ['alta', 'Alta resolución', 'Más luz, textura y detalle'],
];
const CLAVE = 'querencia.arte'; // se guarda en cada equipo, no en la cuenta: un teléfono y una computadora no aguantan lo mismo
const $ = id => document.getElementById(id), vale = n => NIVELES.some(([id]) => id === n);
// Lo guardado por el panel anterior (v 1 y 2) solo sirve si había elegido «Antes», que hoy es Clásico; los interruptores se olvidan
try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g?.v === 3 && vale(g.nivel)) arte.nivel = g.nivel; else if (g?.v < 3 && g.antes) arte.nivel = 'clasico'; } catch (e) { }

export function iniciarArte({ clic, alCambiar }) {
  const p = $('arte');
  const pinta = () => {
    p.innerHTML = `<div class="ah"><b>Gráficos</b><button class="ax" data-r="cerrar" aria-label="Cerrar">×</button></div>
      <div class="al" role="radiogroup" aria-label="Gráficos">${NIVELES.map(([id, nombre, que]) => `<button class="at" role="radio" aria-checked="${arte.nivel === id}" data-n="${id}"><span><b>${nombre}</b><small>${que}</small></span><em></em></button>`).join('')}</div>`;
  };
  const cerrar = () => { p.hidden = true; $('ar').classList.remove('on'); };
  $('ar').onclick = () => { clic(); if (!p.hidden) return cerrar(); p.hidden = false; $('ar').classList.add('on'); pinta(); };
  p.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return; clic(); if (b.dataset.r === 'cerrar') return cerrar();
    if (!vale(b.dataset.n)) return; arte.nivel = b.dataset.n; arte.auto.clear();
    try { localStorage.setItem(CLAVE, JSON.stringify({ v: 3, nivel: arte.nivel })); } catch (e) { }
    alCambiar(); cambiar(); pinta(); p.querySelector('[aria-checked=true]')?.focus();
  });
  return { cerrar };
}
