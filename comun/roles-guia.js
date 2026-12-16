// Guía de desarrollo de rol (Perfil › Cuenta): tu rol actual, el rol que quieres desarrollar,
// cuánto te falta para el siguiente rango y misiones sugeridas para llegar. Adepto da la insignia «Senda del …».
import { cuenta } from './genesis.js';

const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null) n.append(h);
  return n;
};
const CLAVE = 'genesis-rol-meta';
const barra = (r) => {
  const pct = r.meta ? Math.min(100, Math.round(((r.puntos - r.desde) / (r.meta - r.desde)) * 100)) : 100;
  return el('div', { className: 'rol-barra', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(pct) }, el('span', { style: `width:${pct}%` }));
};

export async function pintarGuiaRoles(idCaja = 'perfil-roles') {
  const c = document.getElementById(idCaja); if (!c) return;
  if (!cuenta.actual()) { c.classList.add('oculto'); return; }
  let d;
  try { const r = await fetch('/api/progreso', { headers: await cuenta.cabeceras() }); d = await r.json(); } catch (_) { d = null; }
  if (!d || !Array.isArray(d.guia)) { c.classList.add('oculto'); return; }
  const guia = d.guia;
  const actual = guia.find((r) => r.actual) || guia[0];
  let meta = localStorage.getItem(CLAVE); if (!guia.some((r) => r.rol === meta)) meta = actual.rol;
  const detalle = el('div', {});
  const elegir = el('select', { 'aria-label': 'Rol que quieres desarrollar' }, ...guia.map((r) => el('option', { value: r.rol, textContent: `${r.personaje} · ${r.nombre}`, selected: r.rol === meta })));
  const pintarMeta = () => {
    const r = guia.find((x) => x.rol === elegir.value) || actual;
    detalle.textContent = '';
    detalle.append(
      el('p', { className: 'rol-rango', textContent: `${r.rango} · ${r.puntos} puntos` }),
      barra(r),
      el('p', { className: 'sub', textContent: r.siguiente ? `Te faltan ${r.meta - r.puntos} puntos para ${r.siguiente}.${r.senda ? '' : r.meta <= 100 ? ' Al llegar a Adepto ganas la insignia de su senda.' : ''}` : 'Llegaste al rango más alto.' }),
      r.senda ? el('p', { className: 'sub', textContent: `Ya tienes la insignia «Senda del ${r.personaje === 'Constructor del reino' ? 'Mago' : r.personaje}».` }) : null,
      el('p', { className: 'etiqueta', textContent: 'MISIONES SUGERIDAS' }),
      el('ul', { className: 'rol-misiones' }, ...r.misiones.map((m) => el('li', {}, el('span', { textContent: m.texto }), el('span', { className: 'rol-pts', textContent: `+${m.puntos} · llevas ${m.llevas}` })))));
  };
  elegir.addEventListener('change', () => { localStorage.setItem(CLAVE, elegir.value); pintarMeta(); });
  const todos = el('details', { className: 'rol-todos' }, el('summary', { textContent: 'Ver todos los roles' }),
    el('ul', {}, ...[...guia].sort((a, b) => b.puntos - a.puntos).map((r) => el('li', {}, el('span', { textContent: `${r.personaje} · ${r.nombre}` }), el('span', { className: 'rol-pts', textContent: `${r.rango} · ${r.puntos}` })))));
  c.textContent = '';
  c.append(el('section', { className: 'tarjeta' },
    el('p', { className: 'etiqueta', textContent: 'TU CAMINO' }),
    el('p', { textContent: `Hoy eres ${actual.personaje} (${actual.nombre}), rango ${actual.rango}.` }),
    el('label', { className: 'rol-elegir' }, '¿Qué quieres llegar a ser?', elegir),
    detalle, todos));
  pintarMeta();
  c.classList.remove('oculto');
}
