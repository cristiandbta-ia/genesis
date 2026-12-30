// Semana de prueba: si esta cuenta canjeó un código de tester y aceptó el aviso, junta qué secciones y juegos abre y cuánto tiempo,
// y lo manda cada minuto. Con cualquier otra cuenta, sin cuenta o al terminar la semana, no junta ni manda nada.
// Solo cuenta con la página a la vista y con algún toque en los últimos 2 minutos. Nunca manda texto, enlaces ni a quién mira.
import { cuenta, guardado, esNinos } from './genesis.js';

const CLAVE = 'genesis.tester'; const TIC = 5; const QUIETO = 120e3; const CADA = 60e3;
const yo = () => ((cuenta.actual() || {}).perfil || {}).id || null;
export const semana = () => { const t = guardado.leer(CLAVE, null); return t && t.id && t.id === yo() && Date.parse(t.fin) > Date.now() ? t.fin : null; };
export function ponerSemana(fin) {
  const antes = semana();
  if (fin && yo()) guardado.escribir(CLAVE, { id: yo(), fin }); else if (guardado.leer(CLAVE, null)) guardado.escribir(CLAVE, null);
  if (semana() !== antes) window.dispatchEvent(new CustomEvent('genesis:semana'));
}

// Dónde está: { t: 'seccion' | 'juego', c }.
const TV = { repeticiones: 'tv', genesis: 'portada' };
const visible = (n) => n && !n.classList.contains('oculto');
export function lugar(ruta = location.pathname, doc = document) {
  const j = /^\/(?:juegos|multi)\/([a-z0-9-]+)/.exec(ruta); if (j) return { t: 'juego', c: j[1] };
  const s = (c) => ({ t: 'seccion', c });
  if (ruta !== '/' && ruta !== '/index.html') return s(/^\/revista/.test(ruta) ? 'revista' : /^\/jugador/.test(ruta) ? 'otro-perfil' : /^\/mesa/.test(ruta) ? 'mesa' : 'otra');
  if (visible(doc.getElementById('lector'))) return s('lector');
  const p = [...doc.querySelectorAll('.pestana')].find(visible); if (!p) return s('salon');
  if (p.id === 'perfil' || p.id === 'mercado') {
    const sub = [...p.querySelectorAll(p.id === 'perfil' ? '.servicio' : '[id^="m-"]')].find(visible);
    return s(`${p.id}-${sub ? sub.id.slice(2) : p.id === 'perfil' ? 'cuenta' : 'biblioteca'}`);
  }
  return s(TV[p.id] || p.id);
}

let cosas = {}; let antes = ''; let toque = Date.now(); let mandado = Date.now(); let ocupado = false;
export function tic(ahora = Date.now()) {
  if (!semana() || esNinos()) { cosas = {}; antes = ''; return; }
  if (document.hidden) { antes = ''; return; }
  if (ahora - toque > QUIETO) return;
  const { t, c } = lugar(); const k = `${t}:${c}`; const x = cosas[k] || (cosas[k] = { t, c, s: 0, n: 0 });
  x.s += TIC; if (k !== antes) { x.n += 1; antes = k; }
  if (ahora - mandado >= CADA) mandar();
}
export async function mandar() {
  const lista = Object.values(cosas); if (!lista.length || ocupado || !semana()) return;
  ocupado = true; cosas = {}; mandado = Date.now();
  try {
    const r = await fetch('/api/progreso', { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify({ accion: 'rastro', cosas: lista }), keepalive: true });
    const j = await r.json(); if (!r.ok || !j.activo) throw new Error(); ponerSemana(j.tester);
  } catch (_) { // se intenta otra vez con lo siguiente
    for (const y of lista) { const k = `${y.t}:${y.c}`; const x = cosas[k] || (cosas[k] = { ...y, s: 0, n: 0 }); x.s = Math.min(600, x.s + y.s); x.n += y.n; }
  }
  ocupado = false;
}
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  for (const e of ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchmove']) window.addEventListener(e, () => { toque = Date.now(); }, { passive: true, capture: true });
  const reloj = setInterval(tic, TIC * 1000); if (reloj && reloj.unref) reloj.unref();
  document.addEventListener('visibilitychange', () => { if (document.hidden) mandar(); else toque = Date.now(); });
  window.addEventListener('pagehide', () => mandar());
}
