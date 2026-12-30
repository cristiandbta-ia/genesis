// Los lugares de los pendones (a los lados, en pantallas muy anchas) y la cartelera de la Plaza y de la TV. Lo que dicen está en config/pendones.json.
import { el } from './util.js';
import { conMovimiento } from './mundos.js';

const propia = (u) => (typeof u === 'string' && /^\/(?!\/)/.test(u) ? u : null); // solo rutas de este sitio
const pendon = (p, titulo) => {
  const arte = el('span', { className: 'pendon-arte' }); if (propia(p.imagen)) arte.style.backgroundImage = `url(${p.imagen})`; else arte.classList.add('logo');
  return el('a', { className: `pendon ${p.color === 'jade' ? 'jade' : 'coral'} ${p.lado === 'derecha' ? 'der' : 'izq'}`, href: propia(p.enlace) || '#salon' }, el('span', { className: 'pendon-tela' }, arte, el('strong', { textContent: titulo }), el('span', { textContent: p.texto })));
};
function cartelera(c, lista, primera = 0) {
  if (!c || !lista.length) { if (c) c.remove(); return; }
  let k = 0; let reloj = 0; const pantalla = el('div', { className: 'cartelera-pantalla' }); const titulo = el('h2'); const texto = el('p'); const ir = el('a', { className: 'boton' }); const marcas = el('div', { className: 'cartelera-marcas' });
  c.append(pantalla, el('div', { className: 'cartelera-pie' }, el('div', {}, titulo, texto), marcas, ir));
  const ver = (n) => {
    k = (n + lista.length) % lista.length; const x = lista[k]; pantalla.textContent = ''; clearTimeout(reloj);
    if (propia(x.imagen)) pantalla.append(el('img', { src: x.imagen, alt: '', decoding: 'async' }));
    if (propia(x.video) && conMovimiento()) { const v = el('video', { src: x.video, muted: true, loop: true, playsInline: true, preload: 'metadata', 'aria-hidden': 'true' }); pantalla.append(v); const p = v.play(); if (p && p.catch) p.catch(() => {}); }
    titulo.textContent = x.titulo; texto.textContent = x.texto; ir.textContent = x.boton || 'Ver'; ir.href = propia(x.enlace) || '#salon';
    [...marcas.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === k)));
    programar();
  };
  // Pasa sola cada 9 s, menos si la estás viendo de cerca o no está a la vista.
  function programar() { if (conMovimiento() && lista.length > 1) reloj = setTimeout(() => { if (document.hidden || c.matches(':hover,:focus-within') || !c.offsetParent) programar(); else ver(k + 1); }, 9000); }
  if (lista.length > 1) lista.forEach((x, i) => { const b = el('button', { type: 'button', 'aria-label': `Ver ${x.titulo}` }); b.addEventListener('click', () => ver(i)); marcas.append(b); });
  ver(primera);
}
export async function armarPendones() {
  let c = null; try { c = await (await fetch('/config/pendones.json')).json(); } catch (_) { c = null; }
  const enPlaza = document.getElementById('cartelera'); const anuncios = (c && c.cartelera) || [];
  cartelera(enPlaza, anuncios);
  // La misma cartelera, en la pantalla grande de la TV; abre con el primer video.
  const tv = document.getElementById('t-repes'); if (tv && anuncios.length) { const caja = el('div', { className: 'cartelera', id: 'cartelera-tv' }); tv.after(caja); cartelera(caja, anuncios, Math.max(0, anuncios.findIndex((x) => x.video))); }
  if (!c) return;
  const lista = c.pendones || []; let temporada = '';
  if (lista.some((p) => p.temporada)) { const t = await fetch('/api/tabla?juego=salto&tipo=competitivo').then((r) => r.json()).catch(() => null); temporada = (t && t.temporada && t.temporada.nombre) || ''; }
  for (const p of lista) {
    const titulo = p.temporada && temporada ? temporada : p.titulo; const plaza = document.getElementById('plaza');
    if (plaza) plaza.append(pendon(p, titulo)); const fijo = pendon(p, titulo); fijo.classList.add('fijo'); document.body.append(fijo);
  }
}
