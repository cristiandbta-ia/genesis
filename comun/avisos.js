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

// Subir de nivel: pantalla amplia que dice de qué nivel a cuál subiste, con un botón Seguir.
// Si sube varios niveles de golpe, se ve el salto completo (por ejemplo, del 4 al 6).
export function pantallaNivel(desde, hasta) {
  if (typeof document === 'undefined' || !document.body || !(hasta > desde)) return null;
  const viejo = document.querySelector('.pantalla-nivel');
  if (viejo) { desde = Math.min(desde, Number(viejo.dataset.desde) || desde); viejo.remove(); }
  const hacer = (tag, clase, texto) => { const n = document.createElement(tag); if (clase) n.className = clase; if (texto != null) n.textContent = texto; return n; };
  const fondo = hacer('div', 'pantalla-nivel'); fondo.dataset.desde = String(desde);
  const caja = hacer('div', 'pantalla-nivel-caja'); caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-labelledby', 'pantalla-nivel-titulo');
  const titulo = hacer('p', 'pantalla-nivel-titulo', '¡SUBISTE DE NIVEL!'); titulo.id = 'pantalla-nivel-titulo';
  const salto = hacer('div', 'pantalla-nivel-salto');
  const de = hacer('div', 'pantalla-nivel-de'); de.append(hacer('span', 'pantalla-nivel-pal', 'Nivel'), hacer('b', null, String(desde)));
  const a = hacer('div', 'pantalla-nivel-a'); a.append(hacer('span', 'pantalla-nivel-pal', 'Nivel'), hacer('b', null, String(hasta)));
  salto.append(de, hacer('span', 'pantalla-nivel-flecha', '→'), a);
  salto.setAttribute('aria-label', `Del nivel ${desde} al nivel ${hasta}`);
  const detalle = hacer('p', 'pantalla-nivel-sub', hasta - desde > 1 ? `Subiste ${hasta - desde} niveles de una vez.` : 'Sigue jugando para llegar al siguiente.');
  const seguir = hacer('button', 'boton pantalla-nivel-seguir', 'Seguir'); seguir.type = 'button';
  const cerrar = () => { fondo.classList.add('sale'); setTimeout(() => fondo.remove(), 250); document.removeEventListener('keydown', tecla); };
  const tecla = (ev) => { if (ev.key === 'Escape' || ev.key === 'Enter') { ev.preventDefault(); cerrar(); } };
  seguir.addEventListener('click', cerrar); document.addEventListener('keydown', tecla);
  caja.append(titulo, salto, detalle, seguir); fondo.append(caja); document.body.append(fondo);
  try { seguir.focus({ preventScroll: true }); } catch (_) {}
  return fondo;
}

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
