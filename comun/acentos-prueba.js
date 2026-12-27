// TEMPORAL: para comparar acentos en la vista previa, en la G y en el Perfil. Se quita al elegir.
// No aparece en el sitio oficial.
import { guardado } from './genesis.js';
const OPCIONES = { morado: ['Morado actual', {}], jade: ['Con jade y coral', { '--p-1': '#FF8463', '--p-1t': '#2A0E07', '--p-2': '#63D4AA', '--p-3': '#F0CF8E' }] };
if (location.hostname !== 'genesis-ebon-nine.vercel.app') {
  const botones = [];
  const poner = (id) => {
    for (const [n, v] of Object.entries(OPCIONES.jade[1])) { if (id === 'jade') document.documentElement.style.setProperty(n, v); else document.documentElement.style.removeProperty(n); }
    for (const b of botones) { const si = b.dataset.acento === id; b.classList.toggle('activo', si); b.setAttribute('aria-pressed', String(si)); }
    guardado.escribir('genesis.acentos', id);
  };
  for (const lugar of [document.querySelector('#genesis'), document.querySelector('#s-cuenta')]) {
    if (!lugar) continue;
    const caja = document.createElement('div'); caja.className = 'chips'; caja.setAttribute('role', 'group'); caja.setAttribute('aria-label', 'Comparar acentos'); caja.style.cssText = 'justify-content:center;margin-bottom:14px';
    for (const [id, [nombre]] of Object.entries(OPCIONES)) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.acento = id; b.textContent = nombre;
      b.addEventListener('click', () => poner(id)); caja.append(b); botones.push(b);
    }
    lugar.prepend(caja);
  }
  poner(guardado.leer('genesis.acentos', 'morado') === 'jade' ? 'jade' : 'morado');
}
