// Tienda: monedas doradas (20 de plata cada una) y protectores de racha (5 de plata; cada uno cubre un día que no entras).
import { cuenta } from './genesis.js';
import { refrescarBarra } from './barra.js';
import { PROTECTOR } from './progreso.js';

const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null) n.append(h);
  return n;
};
export const PRECIO_DORADA = 20;
async function pedir(cuerpo) {
  const r = await fetch('/api/progreso', cuerpo ? { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify(cuerpo) } : { headers: await cuenta.cabeceras() });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error || 'No se pudo. Inténtalo de nuevo.');
  return j;
}
export async function pintarTiendaMonedas(id = 'tienda-monedas') {
  const c = document.getElementById(id); if (!c) return;
  c.textContent = '';
  const t = el('section', { className: 'tarjeta tienda-monedas' }, el('p', { className: 'etiqueta', textContent: 'MONEDAS Y PROTECTORES' }));
  c.append(t);
  if (!cuenta.actual()) { t.append(el('p', { className: 'sub', textContent: `Moneda dorada: ${PRECIO_DORADA} de plata. Protector de racha: ${PROTECTOR.precio} de plata.` }), el('a', { className: 'boton secundario', href: '#perfil', textContent: 'Entra a tu cuenta para comprar' })); return; }
  let p = null; try { p = await pedir(); } catch (_) { p = null; }
  const aviso = el('p', { className: 'sub', role: 'status' });
  // Doradas.
  const cuantas = el('input', { type: 'number', min: 1, max: 100, value: 1, 'aria-label': 'Cuántas monedas doradas' });
  const comprarDorada = el('button', { type: 'button', className: 'boton', textContent: `Comprar · ${PRECIO_DORADA} de plata` });
  cuantas.addEventListener('input', () => { const n = Math.max(1, Math.min(100, Math.round(Number(cuantas.value) || 1))); comprarDorada.textContent = `Comprar · ${n * PRECIO_DORADA} de plata`; });
  comprarDorada.addEventListener('click', async () => {
    const n = Math.max(1, Math.min(100, Math.round(Number(cuantas.value) || 1)));
    comprarDorada.disabled = true; aviso.textContent = 'Comprando…';
    try { await pedir({ accion: 'tienda-dorada', cantidad: n }); aviso.textContent = n === 1 ? 'Listo: tienes 1 moneda dorada más.' : `Listo: tienes ${n} monedas doradas más.`; refrescarBarra(); }
    catch (err) { aviso.textContent = err.message; }
    comprarDorada.disabled = false;
  });
  t.append(el('div', { className: 'tienda-fila' },
    el('div', {}, el('strong', {}, el('span', { className: 'ico-moneda dorada-mini', 'aria-hidden': 'true' }), ' Moneda dorada'), el('p', { className: 'sub', textContent: `${PRECIO_DORADA} de plata cada una. Sirve para la Gran Tabla competitiva y para el pase de batalla.` })),
    el('div', { className: 'acciones' }, cuantas, comprarDorada)));
  // Protectores de racha.
  const tengo = p ? p.protectores || 0 : 0;
  const estado = el('span', { className: 'sub', textContent: `Tienes ${tengo} de ${PROTECTOR.max}.` });
  const comprarProt = el('button', { type: 'button', className: 'boton', textContent: `Comprar · ${PROTECTOR.precio} de plata`, disabled: tengo >= PROTECTOR.max });
  comprarProt.addEventListener('click', async () => {
    comprarProt.disabled = true; aviso.textContent = 'Comprando…';
    try { const r = await pedir({ accion: 'tienda-protector' }); estado.textContent = `Tienes ${r.protectores} de ${PROTECTOR.max}.`; aviso.textContent = 'Listo: tu racha está protegida un día más.'; refrescarBarra(); comprarProt.disabled = r.protectores >= PROTECTOR.max; }
    catch (err) { aviso.textContent = err.message; comprarProt.disabled = false; }
  });
  t.append(el('div', { className: 'tienda-fila' },
    el('div', {}, el('strong', { textContent: '🛡 Protector de racha' }), el('p', { className: 'sub', textContent: 'Si un día no entras, se usa solo y tu racha sigue. Cada uno cubre un día.' }), estado),
    el('div', { className: 'acciones' }, comprarProt)), aviso);
}
