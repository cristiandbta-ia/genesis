// Avisos pequeños arriba de la pantalla: experiencia ganada, insignias nuevas y subidas de nivel.
// Se apilan y se van solos. Lo usa todo Genesis.
let caja = null;
function contenedor() {
  if (caja && caja.isConnected && caja.ownerDocument === document) return caja;
  caja = document.createElement('div'); caja.className = 'avisos'; caja.setAttribute('aria-live', 'polite');
  document.body.append(caja); return caja;
}
export function aviso(texto, { tipo = 'xp', detalle = '', icono = '' } = {}) {
  if (typeof document === 'undefined' || !document.body) return;
  const a = document.createElement('div'); a.className = `aviso-chico aviso-${tipo}`; a.setAttribute('role', 'status');
  if (icono) { const i = document.createElement('span'); i.className = 'aviso-icono'; i.setAttribute('aria-hidden', 'true'); i.textContent = icono; a.append(i); }
  const t = document.createElement('span'); t.className = 'aviso-texto'; t.textContent = texto; a.append(t);
  if (detalle) { const d = document.createElement('span'); d.className = 'aviso-detalle'; d.textContent = detalle; a.append(d); }
  const c = contenedor(); c.append(a);
  while (c.children.length > 4) c.firstChild.remove();
  setTimeout(() => a.classList.add('sale'), 2800);
  setTimeout(() => a.remove(), 3400);
}
export const avisoNivel = (nivel) => aviso(`¡Subiste al nivel ${nivel}!`, { tipo: 'nivel', icono: '▲' });

// r = { xp, detalle, insignias, antes, ahora }. Avisa la XP (con de dónde salió) y cada insignia nueva.
// La subida de nivel la avisa la barra de arriba al ver el nivel nuevo.
export function avisarProgreso(r) {
  if (!r) return;
  const insignias = r.insignias || [];
  const otros = (r.detalle || []).filter(([, x]) => x > 0);
  if (r.xp > 0) aviso(`+${r.xp} XP`, { tipo: 'xp', detalle: otros.length ? otros.map(([t]) => t).join(' · ') : insignias.length ? 'por tus insignias' : '' });
  for (const [t, x] of r.detalle || []) if (!x) aviso(t, { tipo: 'insignia', icono: '●' });
  for (const b of insignias) aviso(`Insignia: ${b.nombre}`, { tipo: 'insignia', detalle: `+${b.xp} XP`, icono: '★' });
  if (r.ahora && typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('genesis:nivel', { detail: r.ahora.nivel }));
}
