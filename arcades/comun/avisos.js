// Avisos pequeños arriba de la pantalla: experiencia ganada, insignias nuevas y subidas de nivel.
// Se apilan y se van solos. Lo usa todo Génesis.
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

// Fracciones de la barra de XP antes y después (r.antes / r.ahora vienen del servidor o del teléfono).
export const fraccionesDe = (r) => (r && r.antes && r.ahora && r.antes.paraSubir && r.ahora.paraSubir ? { inicio: r.antes.dentro / r.antes.paraSubir, fin: r.ahora.dentro / r.ahora.paraSubir } : null);

// Sonido de la subida (con el mismo motor de música de los juegos). Si el navegador no deja sonar, no pasa nada.
let audio = null;
async function sonar(nombre, k = 0) {
  try {
    if (typeof window === 'undefined') return;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const S = window.genesisSonido; if (S && S.apagado) return; // apagó el sonido del juego
    if (!audio || audio.state !== 'running') audio = (S && S.vivo()) || audio || new AC(); // en el teléfono, uno nuevo sin toque nace mudo: mejor el del juego
    if (audio.state !== 'running') { const p = audio.resume(); if (p && p.catch) p.catch(() => {}); }
    const { musica } = await import('./musica.js'); const M = musica(audio); if (!M) return;
    if (nombre === 'sube') M.efecto('nivel', k * 4); else if (nombre === 'llena') M.efecto('moneda', k * 4);
  } catch (_) {}
}

// Subir de nivel: pantalla amplia que dice de qué nivel a cuál subiste, con un botón Seguir.
// La barra de experiencia se llena por cada nivel ganado: al llenarse brilla, salta un destello, suena y el
// número sube; luego vuelve a empezar hasta el nivel nuevo y se queda en lo que ya llevas de él.
// xp = { inicio, fin }: cuánto llevabas del nivel de antes y cuánto llevas del nuevo (de 0 a 1), si se sabe.
export const TIEMPOS = { llenar: 850, festejo: 420, final: 600 };
export function pantallaNivel(desde, hasta, xp = null) {
  if (typeof document === 'undefined' || !document.body || !(hasta > desde)) return null;
  const viejo = document.querySelector('.pantalla-nivel');
  if (viejo) { desde = Math.min(desde, Number(viejo.dataset.desde) || desde); if (viejo._parar) viejo._parar(); viejo.remove(); }
  const hacer = (tag, clase, texto) => { const n = document.createElement(tag); if (clase) n.className = clase; if (texto != null) n.textContent = texto; return n; };
  const fondo = hacer('div', 'pantalla-nivel'); fondo.dataset.desde = String(desde);
  const caja = hacer('div', 'pantalla-nivel-caja'); caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-labelledby', 'pantalla-nivel-titulo');
  const titulo = hacer('p', 'pantalla-nivel-titulo', '¡SUBISTE DE NIVEL!'); titulo.id = 'pantalla-nivel-titulo';
  const salto = hacer('div', 'pantalla-nivel-salto');
  const de = hacer('div', 'pantalla-nivel-de'); de.append(hacer('span', 'pantalla-nivel-pal', 'Nivel'), hacer('b', null, String(desde)));
  const numero = hacer('b', null, String(desde));
  const a = hacer('div', 'pantalla-nivel-a'); a.append(hacer('span', 'pantalla-nivel-pal', 'Nivel'), numero);
  salto.append(de, hacer('span', 'pantalla-nivel-flecha', '→'), a);
  salto.setAttribute('aria-label', `Del nivel ${desde} al nivel ${hasta}`);
  // La barra: relleno, brillo que la recorre y destellos que saltan al llenarse.
  const barra = hacer('div', 'pantalla-nivel-barra'); const relleno = hacer('span', 'pantalla-nivel-relleno'); const destellos = hacer('span', 'pantalla-nivel-destellos');
  barra.append(relleno, destellos); barra.setAttribute('aria-hidden', 'true');
  const pie = hacer('p', 'pantalla-nivel-xp', `Nivel ${desde}`);
  const detalle = hacer('p', 'pantalla-nivel-sub', hasta - desde > 1 ? `Subiste ${hasta - desde} niveles de una vez.` : '¡Sigue así!');
  const seguir = hacer('button', 'boton pantalla-nivel-seguir', 'Seguir'); seguir.type = 'button';
  const timers = [];
  const luego = (ms, f) => timers.push(setTimeout(f, ms));
  fondo._parar = () => timers.forEach(clearTimeout);
  const cerrar = () => { fondo._parar(); fondo.classList.add('sale'); setTimeout(() => fondo.remove(), 250); document.removeEventListener('keydown', tecla); };
  const tecla = (ev) => { if (ev.key === 'Escape' || ev.key === 'Enter') { ev.preventDefault(); cerrar(); } };
  seguir.addEventListener('click', cerrar); document.addEventListener('keydown', tecla);
  caja.append(titulo, salto, barra, pie, detalle, seguir); fondo.append(caja); document.body.append(fondo);
  try { seguir.focus({ preventScroll: true }); } catch (_) {}

  const ancho = (f, suave) => { relleno.style.transition = suave ? `width ${suave}ms cubic-bezier(.3,.1,.3,1)` : 'none'; relleno.style.width = `${Math.max(0, Math.min(1, f)) * 100}%`; };
  const inicio = xp && Number.isFinite(xp.inicio) ? xp.inicio : 0; const fin = xp && Number.isFinite(xp.fin) ? xp.fin : 0;
  const quieto = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pasos = hasta - desde;
  if (quieto) { numero.textContent = String(hasta); ancho(fin); pie.textContent = `Nivel ${hasta}`; return fondo; }
  // Muchos niveles de golpe: una sola barra y el número corre hasta el nuevo, para no hacer esperar.
  const corto = pasos > 3; const vueltas = corto ? 1 : pasos;
  ancho(inicio);
  let t = 250;
  if (corto) for (let k = 1; k < 12; k += 1) luego(t + (TIEMPOS.llenar * k) / 12, () => { numero.textContent = String(desde + Math.floor((pasos * k) / 12)); });
  for (let k = 0; k < vueltas; k += 1) {
    const nivel = corto ? hasta : desde + k + 1;
    luego(t, () => { barra.classList.remove('llena'); ancho(1, TIEMPOS.llenar); pie.textContent = `Nivel ${corto ? desde : nivel - 1} → ${nivel}`; sonar('llena', k); });
    t += TIEMPOS.llenar;
    luego(t, () => {
      barra.classList.add('llena'); numero.textContent = String(nivel);
      a.classList.remove('pop'); void a.offsetWidth; a.classList.add('pop');
      destellos.textContent = ''; for (let i = 0; i < 12; i += 1) { const s = hacer('i'); s.style.setProperty('--ang', `${i * 30}deg`); s.style.setProperty('--dist', `${26 + (i % 3) * 12}px`); destellos.append(s); }
      sonar('sube', k);
    });
    t += TIEMPOS.festejo;
    if (k < vueltas - 1) luego(t, () => ancho(0));
  }
  luego(t, () => { ancho(0); luego(40, () => { ancho(fin, TIEMPOS.final); pie.textContent = `Nivel ${hasta}`; }); });
  return fondo;
}

// r = { xp, detalle, insignias, antes, ahora }. Avisa la XP (con de dónde salió) y cada insignia nueva.
// La subida de nivel la avisa la barra de arriba al ver el nivel nuevo.
export function avisarProgreso(r) {
  if (!r) return;
  const insignias = r.insignias || [];
  const otros = (r.detalle || []).filter(([, x]) => x > 0);
  if (r.xp > 0) aviso(`+${r.xp} XP`, { tipo: 'xp', detalle: otros.length ? otros.map(([t]) => t).join(' · ') : insignias.length ? 'por tus logros' : '' });
  for (const [t, x] of r.detalle || []) if (!x) aviso(t, { tipo: 'insignia', icono: '●' });
  for (const b of insignias) aviso(`Logro: ${b.nombre}`, { tipo: 'insignia', detalle: `+${b.xp} XP`, icono: '★' });
  if (r.ahora && typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('genesis:nivel', { detail: r }));
}
