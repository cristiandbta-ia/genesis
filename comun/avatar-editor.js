// Editor de avatar: vista en vivo y, por cada parte, su estilo (‹ ›) y su paleta de colores.
// Guarda en tu cuenta con { accion: 'avatar' } en /api/progreso.
import { cuenta } from './genesis.js';
import { PARTES, avatarSVG, normalizar, alAzar } from './avatar.js';

const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null) n.append(h);
  return n;
};

export function abrirEditorAvatar(actual, id, alGuardar = () => {}) {
  if (document.querySelector('.avatar-editor')) return;
  let cfg = normalizar(actual, id);
  const vista = el('div', { className: 'avatar-vista' });
  const filas = el('div', { className: 'avatar-filas' });
  const aviso = el('p', { className: 'sub', role: 'status' });
  const pintar = () => {
    vista.innerHTML = avatarSVG(cfg, id);
    filas.textContent = '';
    for (const parte of PARTES) {
      const fila = el('div', { className: 'avatar-fila' }, el('p', { className: 'etiqueta', textContent: parte.nombre.toUpperCase() }));
      if (parte.estilos) {
        const n = parte.estilos.length; const k = cfg[parte.estilo];
        const mover = (d) => { cfg = { ...cfg, [parte.estilo]: (k + d + n) % n }; pintar(); };
        const menos = el('button', { type: 'button', className: 'avatar-flecha', 'aria-label': `${parte.nombre} anterior`, textContent: '‹' });
        const mas = el('button', { type: 'button', className: 'avatar-flecha', 'aria-label': `${parte.nombre} siguiente`, textContent: '›' });
        menos.addEventListener('click', () => mover(-1)); mas.addEventListener('click', () => mover(1));
        fila.append(el('div', { className: 'avatar-estilo' }, menos, el('span', { textContent: `${parte.estilos[k]} · ${k + 1}/${n}` }), mas));
      }
      if (parte.paleta) {
        const tonos = el('div', { className: 'avatar-tonos', role: 'radiogroup', 'aria-label': `Color de ${parte.nombre.toLowerCase()}` });
        tonos.style.setProperty('--cols', String(Math.ceil(parte.paleta.length / 2))); // dos filas parejas
        parte.paleta.forEach((color, k) => {
          const b = el('button', { type: 'button', className: `avatar-tono${cfg[parte.color] === k ? ' elegido' : ''}`, role: 'radio', 'aria-checked': String(cfg[parte.color] === k), 'aria-label': `Color ${k + 1}` });
          b.style.setProperty('--tono', color);
          b.addEventListener('click', () => { cfg = { ...cfg, [parte.color]: k }; pintar(); });
          tonos.append(b);
        });
        fila.append(tonos);
      }
      filas.append(fila);
    }
  };
  const azar = el('button', { type: 'button', className: 'boton secundario', textContent: 'Al azar' });
  const cancelar = el('button', { type: 'button', className: 'boton secundario', textContent: 'Cancelar' });
  const guardar = el('button', { type: 'button', className: 'boton', textContent: 'Guardar avatar' });
  const capa = el('div', { className: 'avatar-editor', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Cambiar avatar' },
    el('div', { className: 'avatar-panel tarjeta' },
      el('p', { className: 'etiqueta', textContent: 'CAMBIAR AVATAR' }), vista, filas,
      el('div', { className: 'acciones' }, azar, cancelar, guardar), aviso));
  const cerrar = () => capa.remove();
  azar.addEventListener('click', () => { cfg = normalizar(alAzar(), id); pintar(); });
  cancelar.addEventListener('click', cerrar);
  capa.addEventListener('click', (ev) => { if (ev.target === capa) cerrar(); });
  guardar.addEventListener('click', async () => {
    guardar.disabled = true; aviso.textContent = 'Guardando…';
    try {
      const r = await fetch('/api/progreso', { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify({ accion: 'avatar', avatar: cfg }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || 'No se pudo guardar. Inténtalo de nuevo.');
      alGuardar(j.avatar); cerrar();
    } catch (err) { aviso.textContent = err.message; guardar.disabled = false; }
  });
  pintar();
  document.body.append(capa);
  guardar.focus({ preventScroll: true }); capa.querySelector('.avatar-panel').scrollTop = 0;
}
