// Pase de batalla: se compra en Mercado › Tienda con 1 moneda dorada y sus misiones se ven
// en la Tienda, en el Perfil (Cuenta) y abajo del Salón cuando ya lo compraste.
import { cuenta } from './genesis.js';
import { avisarProgreso } from './avisos.js';
import { refrescarBarra } from './barra.js';
import { PASES, PASE_PREMIO, RAREZAS_PASE } from './progreso.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null) n.append(h);
  return n;
};

async function leer() {
  if (!cuenta.actual()) return { sinCuenta: true };
  try {
    const r = await fetch('/api/progreso', { headers: await cuenta.cabeceras() });
    const d = await r.json();
    return d && d.activo ? d : { sinCuenta: Boolean(d && d.sinCuenta) };
  } catch (_) { return null; }
}

// Lista de misiones con su avance.
function misiones(p) {
  const ul = el('ul', { className: 'pase-misiones' });
  for (const m of p.misiones) {
    const li = el('li', { className: `pase-mision${m.hecha ? ' hecha' : ''}` },
      el('span', { className: 'pase-check', 'aria-hidden': 'true', textContent: m.hecha ? '✓' : '' }),
      el('span', { className: 'pase-texto', textContent: m.texto }),
      el('span', { className: 'pase-cuenta', textContent: m.hecha ? 'Lista' : `${m.avance}/${m.meta}` }));
    const barra = el('span', { className: 'pase-barra' }); barra.style.setProperty('--pct', `${Math.round((m.avance / m.meta) * 100)}%`);
    li.append(barra); ul.append(li);
  }
  return ul;
}
const hechas = (p) => p.misiones.filter((m) => m.hecha).length;
const premioTexto = (pr) => `Cada misión: +${pr.monedas} monedas y +${pr.xp} XP. Las 5: insignia «Pase común».`;

// Tarjeta del pase que ya compraste (Perfil y Salón).
export function tarjetaComprado(p, { enlace = true } = {}) {
  const t = el('section', { className: 'tarjeta pase' },
    el('p', { className: 'etiqueta', textContent: `${p.nombre.toUpperCase()} · ${p.completo ? 'COMPLETO' : `${hechas(p)} DE ${p.misiones.length}`}` }),
    misiones(p),
    el('p', { className: 'sub', textContent: p.completo ? 'Ganaste la insignia del pase. Puedes comprar otro en la Tienda.' : premioTexto(p.premio || PASE_PREMIO) }));
  if (enlace && p.completo) t.append(el('a', { className: 'boton secundario', href: '#mercado-tienda', textContent: 'Ir a la Tienda' }));
  return t;
}

// Perfil y Salón: solo si ya lo compraste.
export async function pintarPaseComprado(id) {
  const c = $(id); if (!c) return;
  const d = await leer();
  c.textContent = '';
  if (d && d.pase) c.append(tarjetaComprado(d.pase));
  c.classList.toggle('oculto', !(d && d.pase));
}

// Tienda: el pase a la venta, o el tuyo con su avance.
export async function pintarTiendaPase(id = 'tienda-pase') {
  const c = $(id); if (!c) return;
  c.textContent = ''; c.append(el('p', { className: 'sub', textContent: 'Cargando…' }));
  const d = await leer();
  c.textContent = '';
  const P = PASES.comun;
  if (d && d.pase && !d.pase.completo) { c.append(tarjetaComprado(d.pase, { enlace: false })); return; }
  const aviso = el('p', { className: 'sub', 'aria-live': 'polite' });
  const t = el('section', { className: 'tarjeta pase venta' },
    el('p', { className: 'etiqueta', textContent: 'PASE DE BATALLA COMÚN' }),
    el('p', {}, el('span', { className: 'ico-moneda dorada-mini', 'aria-hidden': 'true' }), ' 1 moneda dorada · 5 misiones de juegos'),
    misiones({ misiones: P.misiones.map((m) => ({ ...m, avance: 0, hecha: false })) }),
    el('p', { className: 'sub', textContent: premioTexto(PASE_PREMIO) }),
    el('p', { className: 'sub', textContent: `Insignias de pase: ${RAREZAS_PASE.map(([, n], k) => (k ? n : `${n} (ya disponible)`)).join(', ')}. Los demás pases llegan pronto.` }));
  if (!d || d.sinCuenta) { t.append(el('a', { className: 'boton', href: '#perfil', textContent: 'Entra a tu cuenta para comprarlo' })); c.append(t); return; }
  if (d.pase && d.pase.completo) t.append(el('p', { className: 'sub', textContent: 'Ya completaste un pase común. Puedes comprar otro.' }));
  const comprar = el('button', { type: 'button', className: 'boton', textContent: 'Comprar por 1 moneda dorada' });
  const confirmar = el('div', { className: 'acciones oculto' },
    el('button', { type: 'button', className: 'boton', textContent: 'Sí, comprar' }),
    el('button', { type: 'button', className: 'boton secundario', textContent: 'Cancelar' }));
  comprar.addEventListener('click', () => { comprar.classList.add('oculto'); confirmar.classList.remove('oculto'); aviso.textContent = 'Se paga con una moneda dorada guardada; si no tienes, con la de hoy.'; });
  confirmar.lastChild.addEventListener('click', () => { confirmar.classList.add('oculto'); comprar.classList.remove('oculto'); aviso.textContent = ''; });
  confirmar.firstChild.addEventListener('click', async () => {
    confirmar.firstChild.disabled = true; aviso.textContent = 'Comprando…';
    try {
      const r = await fetch('/api/progreso', { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify({ accion: 'pase-comprar', tipo: 'comun' }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'No se pudo comprar. Inténtalo de nuevo.');
      try { avisarProgreso(j); } catch (_) {}
      try { refrescarBarra(); } catch (_) {}
      c.textContent = ''; c.append(tarjetaComprado(j.pase, { enlace: false }));
      pintarPaseComprado('perfil-pase'); pintarPaseComprado('salon-pase');
    } catch (err) { aviso.textContent = err.message; confirmar.firstChild.disabled = false; }
  });
  t.append(comprar, confirmar, aviso);
  c.append(t);
}
