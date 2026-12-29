// Panel «Arte»: comparar antes y después, prender o apagar cada técnica y medir cuánto pesa en este equipo.
import { TECNICAS, APAGADAS, MOVIL, arte, deFabrica, cambiar, medir } from './efectos.js';

const CLAVE = 'querencia.arte'; // solo el gusto visual de este equipo; la granja no se toca. Lo guardado con v 1 no vuelve a prender las APAGADAS
const $ = id => document.getElementById(id);
export const estado = { midiendo: false };
let costos = null, paso = 0;
try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g?.v === 1 || g?.v === 2) { for (const [id] of TECNICAS) if (typeof g.on?.[id] === 'boolean' && !(g.v === 1 && APAGADAS.includes(id))) arte.on[id] = g.on[id]; arte.antes = !!g.antes; } } catch (e) { }
const q = new URLSearchParams(location.search).get('arte'); if (q === 'antes') arte.antes = true; if (q === 'despues') arte.antes = false;
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify({ v: 2, on: arte.on, antes: arte.antes })); } catch (e) { } };
const ms = v => v < .05 ? 'casi nada' : `+${v.toFixed(v < 10 ? 1 : 0)} ms`;

export function iniciarArte({ clic, dia, gente }) {
  const p = $('arte');
  const pinta = () => {
    const n = TECNICAS.filter(([id]) => arte.on[id] && !arte.auto.has(id)).length;
    p.innerHTML = `<div class="ah"><b>Arte</b><div class="seg" role="group" aria-label="Comparar"><button data-r="antes" aria-pressed="${arte.antes}">Antes</button><button data-r="ya" aria-pressed="${!arte.antes}">Después</button></div><button class="ax" data-r="cerrar" aria-label="Cerrar">×</button></div>
      <div class="al${arte.antes ? ' off' : ''}">${TECNICAS.map(([id, nombre, que]) => { const on = arte.on[id] && !arte.auto.has(id); return `<button class="at" role="switch" aria-checked="${on}" data-t="${id}"><span><b>${nombre}</b><small>${arte.auto.has(id) ? 'Se apagó sola: el juego iba lento' : que}</small></span>${costos ? `<i>${ms(costos.cada[id])}</i>` : ''}<em></em></button>`; }).join('')}</div>
      <div class="af"><span id="arteF">${estado.midiendo ? `Midiendo ${paso} de ${TECNICAS.length + 1}` : costos ? `Antes ${costos.antes.toFixed(1)} ms, ahora ${costos.ya.toFixed(1)} ms` : `${n} de 12 prendidas`}</span><button class="btn q" data-r="${costos ? 'fabrica' : 'medir'}"${estado.midiendo ? ' disabled' : ''}>${costos ? 'Como venía' : 'Medir'}</button></div>`;
  };
  const lista = () => p.querySelector('.al'), conLugar = f => { const y = lista()?.scrollTop || 0; f(); if (lista()) lista().scrollTop = y; };
  const cerrar = () => { p.hidden = true; $('ar').classList.remove('on'); };
  $('ar').onclick = () => { clic(); if (!p.hidden) return cerrar(); p.hidden = false; $('ar').classList.add('on'); pinta(); };
  p.addEventListener('click', async ev => {
    const b = ev.target.closest('button'); if (!b || estado.midiendo) return; clic();
    if (b.dataset.t) { const id = b.dataset.t, on = arte.on[id] && !arte.auto.has(id); arte.auto.delete(id); arte.on[id] = !on; arte.antes = false; }
    if (b.dataset.r === 'cerrar') return cerrar();
    if (b.dataset.r === 'antes') arte.antes = true; if (b.dataset.r === 'ya') arte.antes = false;
    if (b.dataset.r === 'fabrica') { arte.on = deFabrica(); arte.auto.clear(); arte.aoCompleta = !MOVIL; arte.antes = false; costos = null; }
    if (b.dataset.r === 'medir') {
      estado.midiendo = true; conLugar(pinta);
      try { costos = await medir(dia(), gente(), k => { paso = k; const f = $('arteF'); if (f) f.textContent = `Midiendo ${k} de ${TECNICAS.length + 1}`; }); } finally { estado.midiendo = false; }
      conLugar(pinta); return;
    }
    guardar(); cambiar(); conLugar(pinta);
  });
  return { cerrar };
}
