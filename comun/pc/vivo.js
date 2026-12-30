// Columna «En vivo»: quién anda por Génesis, la Gran Tabla del juego que estás viendo y las últimas partidas doradas. Todo sale de la base.
import { el, svg } from './util.js';
import { mundoPorId } from './mundos.js';
import { avatarSVG } from '../avatar.js';
import { textoConexion } from '../conexion.js';
import { RANKEABLES, juegoPorId } from '../../juegos/catalogo.js';

const PLAY = '<svg viewBox="0 0 12 12"><path d="M3 1.5v9l7-4.5z" fill="currentColor"/></svg>';
const guardadas = new Map(); const DURA = 60e3;
async function pedir(q) {
  const g = guardadas.get(q); if (g && Date.now() - g.t < DURA) return g.v;
  const v = await fetch(`/api/tabla?${q}`).then((r) => r.json()).catch(() => null); guardadas.set(q, { t: Date.now(), v }); return v;
}
const caja = (id, titulo, enlace, texto) => el('section', { className: 'vivo-caja', id: `vivo-${id}`, 'aria-labelledby': `t-vivo-${id}` }, el('header', {}, el('h2', { id: `t-vivo-${id}`, textContent: titulo }), enlace ? el('a', { href: enlace, textContent: texto }) : null), el('div', { className: 'vivo-cuerpo' }, el('p', { className: 'sub', textContent: 'Cargando…' })));
const cuerpo = (id) => document.querySelector(`#vivo-${id} .vivo-cuerpo`);
const poner = (id, ...h) => { const c = cuerpo(id); if (c) { c.textContent = ''; c.append(...h.flat()); } };
const nota = (t) => el('p', { className: 'sub', textContent: t });

async function pintarGente() {
  const t = await pedir('tipo=vivo'); if (!t || !t.activa) { poner('gente', nota('No se pudo cargar.')); return; }
  const n = document.querySelector('#vivo-gente h2'); n.textContent = ''; n.append(el('i', { className: `punto${t.enLinea ? ' si' : ''}`, 'aria-hidden': 'true' }), t.enLinea ? `${t.enLinea} en línea` : 'Últimos en entrar');
  if (!t.personas.length) { poner('gente', nota('Nadie ha entrado esta semana.')); return; }
  poner('gente', el('ul', { className: 'vivo-gente' }, t.personas.map((p) => {
    const cara = el('span', { className: `cara-mini${p.linea.enLinea ? ' en-linea' : ''}`, 'aria-hidden': 'true' }); cara.innerHTML = avatarSVG(p.avatar, p.u);
    const m = p.linea.enLinea && mundoPorId(p.linea.jugando);
    return el('li', {}, el('a', { href: `/jugador/?u=${p.u}` }, cara, el('span', {}, el('strong', { textContent: p.nombre }), el('small', { className: p.linea.enLinea ? 'si' : '', textContent: m ? `Jugando ${m.nombre}` : textoConexion(p.linea).replace('Última conexión: h', 'H') })), el('span', { className: 'nivel', textContent: `Nv ${p.nivel}` })));
  })));
}
let pedida = '';
export async function tablaDe(id) {
  const j = RANKEABLES.find((x) => x.id === id); if (!cuerpo('tabla') || !j || pedida === id) return; pedida = id;
  document.querySelector('#vivo-tabla h2').textContent = `Tabla · ${j.nombre}`;
  let t = await pedir(`juego=${id}&tipo=competitivo`); let modo = 'Competitivo'; if (pedida !== id) return;
  if (t && t.activa && !t.filas.length) { t = await pedir(`juego=${id}&tipo=libre`); modo = 'Modo libre'; if (pedida !== id) return; }
  if (!t || !t.activa) { poner('tabla', nota('No se pudo cargar.')); return; }
  if (!t.filas.length) { poner('tabla', nota('Nadie ha jugado aquí todavía.'), el('a', { className: 'boton secundario', href: `/juegos/${id}/`, textContent: 'Sé el primero' })); return; }
  poner('tabla', el('p', { className: 'vivo-modo', textContent: modo }), el('ol', { className: 'vivo-tabla' }, t.filas.slice(0, 5).map((f, i) => {
    const quien = f.u ? el('a', { href: `/jugador/?u=${f.u}`, textContent: f.nombre_visible || 'Jugador' }) : el('span', { textContent: f.nombre_visible || 'Jugador' });
    return el('li', { className: `lugar-${i + 1}` }, el('b', { textContent: String(i + 1) }), quien, el('span', { className: 'puntos', textContent: Number(f.puntos).toLocaleString('es-MX') }));
  })));
}
async function pintarTV() {
  const t = await pedir('tipo=tv'); if (!t || !t.activa) { poner('tv', nota('No se pudo cargar.')); return; }
  if (!t.filas.length) { poner('tv', nota('No hay partidas doradas esta semana.')); return; }
  poner('tv', el('ul', { className: 'vivo-tv' }, t.filas.slice(0, 3).map((f) => { const m = mundoPorId(f.juego); const foto = el('span', { className: 'vivo-foto' }, svg(PLAY)); if (m) foto.style.backgroundImage = `url(/comun/pc/clips/${m.id}.webp)`; return el('li', {}, el('a', { href: `/juegos/${f.juego}/?modo=ver&de=retos&id=${f.id}` }, foto, el('span', {}, el('strong', { textContent: f.nombre_visible || 'Jugador' }), el('small', { textContent: `${(juegoPorId(f.juego) || {}).nombre} · ${Number(f.puntos).toLocaleString('es-MX')} puntos` })))); })));
}
export function armarVivo(primero) {
  document.querySelector('main').after(el('aside', { className: 'vivo', 'aria-label': 'En vivo' }, caja('gente', 'En línea'), caja('tabla', 'Gran Tabla', '#tabla', 'Ver todo'), caja('tv', 'Partidas doradas', '#repeticiones', 'Ver TV')));
  pintarGente(); pintarTV(); tablaDe(primero);
  setInterval(() => { if (!document.hidden) pintarGente(); }, DURA + 5e3);
}
