// La Plaza: la portada en computadora. Cada juego es un portal; el del centro es el elegido y se ve en movimiento.
import { el, svg } from './util.js';
import { MUNDOS, GRUPOS_MUNDO, jugadoresDe, cuadroDe, moverClip, pararClip, conMovimiento } from './mundos.js';
import { paisaje, arco } from './fondo.js';
import { RANKEABLES } from '../../juegos/catalogo.js';

const FLECHA = { izq: '<svg viewBox="0 0 12 14" shape-rendering="crispEdges"><path d="M8 0h2v14H8v-2H6v-2H4V8H2V6h2V4h2V2h2z"/></svg>', der: '<svg viewBox="0 0 12 14" shape-rendering="crispEdges"><path d="M4 0H2v14h2v-2h2v-2h2V8h2V6H8V4H6V2H4z"/></svg>' };
export function armarPlaza({ alElegir }) {
  const inicio = document.getElementById('genesis'); const nada = { elegido: () => MUNDOS[0], tecla: () => false }; if (!inicio) return nada;
  let lista = MUNDOS; let k = 0; let encima = null;
  const pista = el('div', { className: 'portales', role: 'group', 'aria-label': 'Mundos de Génesis' });
  const nodos = new Map(MUNDOS.map((m) => {
    const vista = el('span', { className: 'portal-vista' }); vista.style.backgroundImage = `url(${cuadroDe(m)})`;
    const a = el('a', { className: 'portal', href: m.enlace, 'aria-label': m.nombre, draggable: false }, el('span', { className: 'portal-luz' }), vista, el('span', { className: 'portal-brillo' }), svg(arco()), el('span', { className: 'portal-nombre', textContent: m.nombre }));
    a.style.setProperty('--mundo', m.color);
    a.addEventListener('click', (ev) => { if (ev.ctrlKey || ev.metaKey || ev.shiftKey || lista[k] === m) return; ev.preventDefault(); elegir(lista.indexOf(m)); });
    a.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'touch') return; encima = m; if (lista[k] !== m) moverClip(vista, m); });
    a.addEventListener('pointerleave', () => { encima = null; if (lista[k] !== m) pararClip(vista); });
    pista.append(a); return [m.id, { a, vista }];
  }));
  const nombre = el('h2', { className: 'mundo-nombre' }); const lema = el('p', { className: 'mundo-lema' }); const datos = el('p', { className: 'mundo-datos' });
  const entrar = el('a', { className: 'portada-boton mundo-entrar' }); const retar = el('a', { className: 'portada-boton segundo mundo-retar' }, el('span', { className: 'dorada', 'aria-hidden': 'true' }), 'Competir');
  const boton = (lado, paso, texto) => { const b = el('button', { type: 'button', className: `mundo-flecha ${lado}`, 'aria-label': texto }, svg(FLECHA[lado])); b.addEventListener('click', () => elegir(k + paso)); return b; };
  const puntos = el('div', { className: 'mundo-puntos', 'aria-hidden': 'true' });
  const grupos = el('div', { className: 'chips plaza-grupos', role: 'group', 'aria-label': 'Qué mundos ver' }, GRUPOS_MUNDO.map(([g, t]) => {
    const b = el('button', { type: 'button', className: `chip${g ? '' : ' activo'}`, textContent: t, 'aria-pressed': String(!g) });
    b.addEventListener('click', () => { for (const x of grupos.children) { x.classList.toggle('activo', x === b); x.setAttribute('aria-pressed', String(x === b)); } const antes = lista[k]; lista = MUNDOS.filter((m) => !g || m.grupo === g); elegir(Math.max(0, lista.indexOf(antes))); });
    return b;
  }));
  const escena = el('div', { className: 'plaza', id: 'plaza' });
  const fondo = el('div', { className: 'plaza-fondo', 'aria-hidden': 'true' }); fondo.innerHTML = paisaje();
  escena.append(fondo,
    el('div', { className: 'plaza-titulo' }, el('h1', {}, 'Un lugar para ', el('span', { textContent: 'jugar' }), ' y ', el('span', { textContent: 'competir' })), grupos),
    pista, boton('izq', -1, 'Mundo anterior'), boton('der', 1, 'Mundo siguiente'),
    el('div', { className: 'mundo-panel', 'aria-live': 'polite' }, el('div', { className: 'mundo-texto' }, nombre, lema, datos), el('div', { className: 'mundo-botones' }, retar, entrar)), puntos);

  function elegir(n) {
    const total = lista.length; k = ((n % total) + total) % total; const m = lista[k];
    escena.style.setProperty('--mundo', m.color);
    for (const x of MUNDOS) {
      const { a, vista } = nodos.get(x.id); const i = lista.indexOf(x);
      let d = i - k; if (total > 4) { if (d > total / 2) d -= total; if (d < -total / 2) d += total; }
      const fuera = i < 0 || Math.abs(d) > 4; a.classList.toggle('fuera', fuera); a.classList.toggle('elegido', d === 0 && i >= 0);
      if (!fuera) { a.style.setProperty('--d', d); a.style.setProperty('--ad', Math.abs(d)); }
      a.tabIndex = !fuera && d === 0 ? 0 : -1; a.setAttribute('aria-hidden', String(fuera)); if (d === 0 && i >= 0) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      if (d === 0 && i >= 0) moverClip(vista, x); else if (encima !== x) pararClip(vista);
    }
    nombre.textContent = m.nombre; lema.textContent = [m.j.genero, m.j.lema].filter(Boolean).join(' · ');
    datos.textContent = ''; datos.append(el('span', { textContent: jugadoresDe(m) }));
    if (m.costo) datos.append(el('span', { className: 'costo precio', 'aria-label': `${m.costo} de plata por partida` }, el('span', { className: 'ico-moneda', 'aria-hidden': 'true' }), el('b', { textContent: String(m.costo) }), ' por partida'));
    else datos.append(el('span', { textContent: m.demo ? 'Demo gratis' : 'Gratis' }));
    entrar.href = m.enlace; entrar.textContent = m.demo ? 'Jugar la demo' : 'Jugar'; entrar.setAttribute('aria-label', `${entrar.textContent}: ${m.nombre}`);
    const reta = RANKEABLES.some((j) => j.id === m.id); retar.classList.toggle('oculto', !reta); if (reta) { retar.href = `/juegos/${m.id}/?modo=reto`; retar.setAttribute('aria-label', `Competir en ${m.nombre} con tu moneda dorada`); }
    puntos.textContent = ''; lista.forEach((x, i) => puntos.append(el('i', { className: i === k ? 'si' : '' })));
    alElegir(m);
  }
  const hero = inicio.querySelector('.portada-hero'); if (hero) hero.after(escena); else inicio.prepend(escena);
  const bajo = el('div', { className: 'plaza-abajo' }, el('div', { className: 'cartelera', id: 'cartelera' })); const pregunta = inicio.querySelector('.portada-pregunta'); const areas = inicio.querySelector('#areas');
  escena.after(bajo); bajo.append(el('div', { className: 'plaza-areas' }, pregunta, areas));

  // El paisaje sigue al mouse, cada capa a su paso.
  let pide = 0; let mx = 0; let my = 0;
  escena.addEventListener('pointermove', (ev) => {
    if (!conMovimiento() || ev.pointerType === 'touch') return; const r = escena.getBoundingClientRect(); mx = (ev.clientX - r.left) / r.width - 0.5; my = (ev.clientY - r.top) / r.height - 0.5;
    if (!pide) pide = requestAnimationFrame(() => { pide = 0; escena.style.setProperty('--mx', mx.toFixed(3)); escena.style.setProperty('--my', my.toFixed(3)); });
  });
  // Con el dedo o arrastrando: un gesto a los lados cambia de mundo.
  let x0 = null; pista.addEventListener('pointerdown', (ev) => { x0 = ev.clientX; }); window.addEventListener('pointerup', (ev) => { if (x0 !== null && Math.abs(ev.clientX - x0) > 60) elegir(k + (ev.clientX < x0 ? 1 : -1)); x0 = null; });
  let rueda = 0; pista.addEventListener('wheel', (ev) => { if (Math.abs(ev.deltaX) <= Math.abs(ev.deltaY)) return; ev.preventDefault(); const t = Date.now(); if (t - rueda > 260 && Math.abs(ev.deltaX) > 8) { rueda = t; elegir(k + Math.sign(ev.deltaX)); } }, { passive: false });
  elegir(0);
  const alCambiar = () => { const { vista } = nodos.get(lista[k].id); if (location.hash === '#genesis' && !document.hidden) moverClip(vista, lista[k]); else pararClip(vista); };
  window.addEventListener('hashchange', alCambiar); document.addEventListener('visibilitychange', alCambiar);
  return {
    elegido: () => lista[k],
    tecla(ev) {
      if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { const conFoco = document.activeElement && document.activeElement.classList.contains('portal'); elegir(k + (ev.key === 'ArrowLeft' ? -1 : 1)); if (conFoco) nodos.get(lista[k].id).a.focus({ preventScroll: true }); return true; }
      if (ev.key === 'Enter' && (document.activeElement === document.body || !document.activeElement)) { entrar.click(); return true; }
      return false;
    },
  };
}
