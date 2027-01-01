// «¿Te gustó?»: al perder 3 veces un juego, o al completarlo, invita a darle Hype. Sale una sola vez por juego y nunca a media partida.
// Los arcade no llevan Hype: su página (maquina.js) ya no lo llama, aunque aquí siga cómo termina cada uno.
// Va aparte del resultado: en las páginas del Salón, en su propio cuadro; en los juegos a pantalla completa, flotando donde no tape botones.
import { cuenta, guardado, esNinos } from './genesis.js';
import { leer as leerProgreso, hypeLocal, darHype, gustoVisto } from './progreso-cliente.js';
import { enlaceEntrar } from './volver.js';
import { HYPE } from './progreso.js';
import { juegoPorId } from '../juegos/catalogo.js';
import { multiPorId } from '../multi/catalogo.js';

const CLAVE = 'genesis.gusto'; // { salto: { p: 2, v: 1 } }: veces que perdiste; v = ya salió
export const DERROTAS = 3;

// Cómo terminó una partida: { perdio, completo }. «yo»: tu lugar en los juegos en línea.
export function comoTermino(id, e, yo = 0) {
  const fin = {
    salto: () => Boolean(e.completo) || e.mundo >= 6, // pasó los seis mundos
    carrera: () => Boolean(e.meta), torre: () => e.ultimo !== 'caida', meteoros: () => e.escudos > 0, ritmo: () => e.energia > 0, // llegó hasta el final
    'ruta-neon': () => Boolean(e.campeon), // ganó la copa
    vitral: () => (e.completos || []).length >= 5, expedicion: () => e.vidas > 0,
    galactica: () => e.base > 0 && !(e.naves || []).every((v) => v.averiada), banda: () => !((e.jug || [])[yo] || {}).fuera,
  }[id];
  if (fin) { const completo = fin(); return { completo, perdio: !completo }; }
  if ('ganador' in e) return { completo: e.ganador === yo, perdio: e.ganador >= 0 && e.ganador !== yo }; // 1 contra 1
  return { completo: false, perdio: true };
}
// Anota el final y dice si toca preguntar.
export function anotarFinal(juego, { perdio = false, completo = false } = {}) {
  const l = guardado.leer(CLAVE, {}); const x = { p: 0, ...(l[juego] || {}) };
  if (perdio) x.p += 1; if (completo) x.c = 1;
  l[juego] = x; guardado.escribir(CLAVE, l);
  return !x.v && Boolean(x.c || x.p >= DERROTAS);
}
const marcarVisto = (juego) => { const l = guardado.leer(CLAVE, {}); l[juego] = { ...(l[juego] || {}), v: 1 }; guardado.escribir(CLAVE, l); };

const el = (tag, props = {}, ...hijos) => { const n = Object.assign(document.createElement(tag), props); n.append(...hijos.filter(Boolean)); return n; };
const ESTILO = `.te-gusto{display:grid;gap:8px;box-sizing:border-box;width:100%;padding:12px 14px;border:2px solid #63D4AA;border-radius:12px;background:#2B1D4A;color:#F6F0FF;font:15px/1.35 Rubik,system-ui,sans-serif;text-align:left;text-transform:none;letter-spacing:0}
.te-gusto p{margin:0}.te-gusto .tg-titulo{font-weight:700;font-size:17px;color:#63D4AA}.te-gusto .tg-botones{display:flex;flex-wrap:wrap;gap:8px}
.te-gusto button,.te-gusto a{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-height:44px;margin:0;padding:0 16px;border-radius:8px;border:2px solid #7B55C7;background:transparent;color:#F6F0FF;font:700 15px/1.2 Rubik,system-ui,sans-serif;text-decoration:none;cursor:pointer;box-shadow:none;text-shadow:none}
.te-gusto .tg-si{border-color:#FF8562;background:#FF8562;color:#2A0F08}.te-gusto button:disabled{opacity:.6}.te-gusto :focus-visible{outline:3px solid #FFD84A;outline-offset:2px}
.te-gusto.flota{position:fixed;z-index:2147483000;width:min(340px,calc(100vw - 24px));box-shadow:0 10px 30px rgba(0,0,0,.5)}`;
function estilo() { if (!document.getElementById('estilo-te-gusto')) document.head.append(el('style', { id: 'estilo-te-gusto', textContent: ESTILO })); }

// En pantalla completa: la primera esquina donde no tape botones ni el resultado.
function acomodar(caja) {
  const r = caja.getBoundingClientRect(); const W = innerWidth, H = innerHeight, m = 12; const cx = Math.max(m, (W - r.width) / 2), fx = Math.max(m, W - r.width - m), fy = Math.max(m, H - r.height - m);
  const ocupado = [...document.querySelectorAll('button,a[href],input,select,h1,h2,h3,[role=button],.titulo,.panel')].filter((n) => !caja.contains(n) && n.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) !== false).map((n) => n.getBoundingClientRect()).filter((b) => b.width && b.height && b.bottom > 0 && b.top < H && b.right > 0 && b.left < W);
  const tapa = (x, y) => ocupado.reduce((t, b) => t + Math.max(0, Math.min(x + r.width, b.right) - Math.max(x, b.left)) * Math.max(0, Math.min(y + r.height, b.bottom) - Math.max(y, b.top)), 0);
  let mejor = null; for (const [x, y] of [[cx, m], [cx, fy], [m, m], [fx, m], [m, fy], [fx, fy], [m, (H - r.height) / 2], [fx, (H - r.height) / 2]]) { const t = tapa(x, y); if (!mejor || t < mejor.t) mejor = { x, y, t }; if (!t) break; }
  caja.style.left = `${mejor.x}px`; caja.style.top = `${mejor.y}px`;
}

// Dibuja el aviso. «poner(caja)» lo coloca; sin él, flota.
export function pintarAviso(juego, poner = null) {
  estilo(); const info = juegoPorId(juego) || multiPorId(juego) || { nombre: juego };
  const titulo = el('p', { className: 'tg-titulo', textContent: `¿Te gustó ${info.nombre}?` });
  const texto = el('p', { textContent: 'Apoya su lanzamiento: dale Hype y cuéntanos que ya estás hypeado.' });
  const si = el('button', { type: 'button', className: 'tg-si', textContent: 'Dar Hype' }); const no = el('button', { type: 'button', textContent: 'Ahora no' });
  const botones = el('div', { className: 'tg-botones' }, si, no); const caja = el('section', { className: `te-gusto${poner ? '' : ' flota'}` }, titulo, texto, botones);
  caja.setAttribute('aria-label', '¿Te gustó?'); texto.setAttribute('role', 'status');
  const otraVez = () => { if (!poner) acomodar(caja); };
  no.addEventListener('click', () => caja.remove());
  si.addEventListener('click', async () => {
    si.disabled = true; no.disabled = true; const r = await darHype(juego);
    si.disabled = false; no.disabled = false;
    if (!r) { texto.textContent = 'No se pudo guardar. Inténtalo otra vez.'; return; }
    botones.textContent = ''; const cerrar = el('button', { type: 'button', textContent: 'Cerrar' }); cerrar.addEventListener('click', () => caja.remove());
    titulo.textContent = '¡Gracias por tu Hype!';
    if (r.deCuenta) { texto.textContent = `${r.xp ? `+${r.xp} XP. ` : ''}Ya está en tu wishlist.`; botones.append(cerrar); }
    else { texto.textContent = `Entra a tu cuenta para guardarlo en tu wishlist y recibir ${HYPE.xp} XP. Luego vuelves aquí.`; botones.append(enlaceEntrar('Entrar', 'tg-si'), cerrar); }
    otraVez();
  });
  if (poner) poner(caja); else { document.body.append(caja); acomodar(caja); }
  return caja;
}
// Lo que llama cada juego al terminar. No molesta a quien ya le dio Hype ni a las cuentas de niño.
export async function preguntar(juego, final, poner = null, sigue = () => true) {
  if (esNinos() || !anotarFinal(juego, final)) return null;
  const perfil = (cuenta.actual() || {}).perfil; if (perfil && perfil.tipo === 'nino') return null;
  let dado = hypeLocal().includes(juego);
  if (cuenta.actual()) { const p = await leerProgreso(); if (p.deCuenta) dado = dado || [...(p.hype || []), ...(p.hypeJuegos || []), ...(p.gusto || [])].includes(juego); }
  if (dado) { marcarVisto(juego); return null; }
  if (!sigue()) return null; // ya empezó otra partida: será al terminar esa
  marcarVisto(juego); gustoVisto(juego);
  return pintarAviso(juego, poner);
}
