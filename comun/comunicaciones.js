// Comunicaciones oficiales por correo: el botón que sale al crear tu cuenta y el de tu Perfil. Siempre empiezan apagadas.
// La elección se guarda en la cuenta con su fecha y la versión del texto (api/cuenta.js, acción «correos»). Las cuentas de niño no las tienen.
import { cuenta } from './genesis.js';

const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null) n.append(h);
  return n;
};
async function pedir(quiero) {
  const r = await fetch('/api/cuenta?accion=correos', quiero === undefined ? { headers: await cuenta.cabeceras() } : { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify({ quiero }) });
  const j = await r.json().catch(() => ({})); if (!r.ok || j.error) throw new Error(j.error || 'No se pudo guardar. Inténtalo de nuevo.');
  return j;
}
const dia = (f) => new Date(f).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
const AUN_NO = 'Todavía no se puede guardar tu elección. Muy pronto.';
const enlace = () => el('a', { href: '/terminos/#comunicaciones', textContent: 'Qué te llegaría y cómo quitarlo' });

// Recién creada la cuenta. Devuelve la promesa de que ya eligió, para seguir después con lo que estaba haciendo.
export function ofrecerCorreos(caja) {
  return new Promise((listo) => {
    const aviso = el('p', { className: 'sub', role: 'status' });
    const si = el('button', { type: 'button', className: 'boton', textContent: 'Recibir comunicaciones oficiales' });
    const no = el('button', { type: 'button', className: 'boton secundario', textContent: 'Ahora no' });
    const panel = el('div', { className: 'correos-panel', role: 'group', 'aria-label': 'Comunicaciones oficiales' },
      el('p', {}, el('strong', { textContent: 'Tu cuenta está lista.' })),
      el('p', { textContent: '¿Quieres recibir en tu correo las novedades y los avisos oficiales de Génesis?' }), el('div', { className: 'acciones' }, si, no), aviso,
      el('p', { className: 'sub' }, 'Aún no enviamos correos: guardamos tu elección para cuando empecemos. ', enlace(), '.'));
    si.addEventListener('click', async () => {
      si.disabled = true; no.disabled = true; aviso.textContent = 'Guardando…';
      try { const j = await pedir(true); aviso.textContent = j.pendiente ? AUN_NO : 'Listo. Puedes quitarlas en tu Perfil cuando quieras.'; no.textContent = 'Seguir'; no.disabled = false; si.remove(); }
      catch (err) { aviso.textContent = err.message; si.disabled = false; no.disabled = false; }
    });
    no.addEventListener('click', () => { panel.remove(); listo(); });
    caja.textContent = ''; caja.append(panel); caja.classList.remove('oculto'); si.focus({ preventScroll: true });
    if (panel.scrollIntoView) panel.scrollIntoView({ block: 'nearest' });
  });
}

// En el Perfil: si las recibes, desde cuándo, y el botón para cambiarlo.
export async function pintarCorreos(caja) {
  const p = (cuenta.actual() || {}).perfil;
  if (!p || p.tipo === 'nino') { caja.textContent = ''; caja.classList.add('oculto'); return; }
  let j; try { j = await pedir(); } catch (_) { caja.textContent = ''; caja.classList.add('oculto'); return; }
  const aviso = el('p', { className: 'sub', role: 'status', textContent: j.pendiente ? AUN_NO : '' });
  const b = el('button', { type: 'button', className: 'boton secundario', textContent: j.si ? 'Dejar de recibirlas' : 'Recibir comunicaciones oficiales', disabled: Boolean(j.pendiente) });
  b.addEventListener('click', async () => {
    b.disabled = true; aviso.textContent = 'Guardando…';
    try { await pedir(!j.si); await pintarCorreos(caja); const otro = caja.querySelector('button'); if (otro) otro.focus({ preventScroll: true }); }
    catch (err) { aviso.textContent = err.message; b.disabled = false; }
  });
  caja.textContent = ''; caja.classList.remove('oculto');
  caja.append(el('p', { className: 'correos-estado' }, el('strong', { textContent: 'Comunicaciones por correo: ' }), j.si ? `activadas desde el ${dia(j.fecha)}` : 'apagadas'), b, aviso, el('p', { className: 'sub' }, enlace()));
}
