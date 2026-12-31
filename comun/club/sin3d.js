// La zona de guild sin 3D, para teléfonos que no pueden dibujarla: los mismos lugares en una lista.
import { CLUB, HALL, LOTES } from './mapa.js';
import { emblemaSVG } from './emblema.js';
export function sin3d(raiz, fuente, paneles) {
  for (const e of raiz.querySelectorAll('.club-lienzo,.club-rotulos,.club-telon')) e.remove(); raiz.classList.add('plano'); let dentro = null;
  const lugares = () => (dentro ? CLUB.lugares : [...HALL.lugares, ...LOTES.map((l, k) => ({ id: `casa-${k}`, casa: k }))]); const caja = document.createElement('div'); caja.className = 'club-lista club-planos'; raiz.prepend(caja);
  const pinta = () => { caja.replaceChildren(...lugares().map((l) => { const g = l.casa !== undefined ? fuente.guilds()[l.casa] : null; const b = document.createElement('button'); b.type = 'button'; b.className = 'club-fila'; const s = document.createElement('strong'); s.className = 'club-dato'; s.textContent = l.casa === undefined ? l.nombre : g ? g.nombre : 'Lote libre'; if (g) { const e = document.createElement('span'); e.className = 'club-emblema'; e.innerHTML = emblemaSVG(g.emblema, { lado: 34 }); b.append(e); } b.append(s); if (g) { const n = document.createElement('span'); n.className = 'club-estrellas'; n.textContent = '★'.repeat(g.nivel); n.setAttribute('aria-label', `Nivel ${g.nivel} de 5`); b.append(n); } b.onclick = () => paneles.abre(l); return b; })); };
  const nada = () => {}; const m = { tactil: true, lugares, dentroDe: () => dentro, voy: (l) => paneles.abre(l), usa: nada, conPanel: nada, sientaMesa: nada, dice: nada, gesto: nada, saluda: nada, entraPersona: nada, saca: nada, async construye() { pinta(); }, async alHall() { dentro = null; pinta(); paneles.enLugar('hall', null); }, async alClub(id) { dentro = id; pinta(); paneles.enLugar('club', fuente.guild(id)); }, cierra: nada };
  m.alHall(); return m;
}
