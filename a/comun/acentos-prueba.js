// TEMPORAL: para comparar acentos en la vista previa. Los botones van al pie de cada sección. Se quita al elegir.
// No aparece en el sitio oficial.
import { guardado } from './genesis.js';
const DE_ANTES = { '--p-1': '#FF3DCB', '--p-1t': '#1A0F2E', '--p-2': '#2EE6E6', '--p-3': '#FF8A1F' };
if (location.hostname !== 'genesis-ebon-nine.vercel.app') {
  const botones = [];
  const poner = (id) => {
    for (const [n, v] of Object.entries(DE_ANTES)) { if (id === 'antes') document.documentElement.style.setProperty(n, v); else document.documentElement.style.removeProperty(n); }
    for (const b of botones) { const si = b.dataset.acento === id; b.classList.toggle('activo', si); b.setAttribute('aria-pressed', String(si)); }
    guardado.escribir('genesis.acentos', id);
  };
  for (const lugar of ['#salon', '#genesis', '#tabla', '#repeticiones', '#mercado', '#s-cuenta'].map((s) => document.querySelector(s))) {
    if (!lugar) continue;
    const caja = document.createElement('div'); caja.className = 'chips'; caja.setAttribute('role', 'group'); caja.setAttribute('aria-label', 'Comparar acentos'); caja.style.cssText = 'justify-content:center;margin-top:18px';
    for (const [id, nombre] of [['jade', 'Jade y coral'], ['antes', 'Colores actuales']]) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.acento = id; b.textContent = nombre;
      b.addEventListener('click', () => poner(id)); caja.append(b); botones.push(b);
    }
    lugar.append(caja);
  }
  poner(guardado.leer('genesis.acentos', 'jade') === 'antes' ? 'antes' : 'jade');
}
