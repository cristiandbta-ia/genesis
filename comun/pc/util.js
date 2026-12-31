export const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (v == null) continue; if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos.flat()) if (h != null && h !== false) n.append(h);
  return n;
};
export const svg = (texto) => { const c = document.createElement('span'); c.className = 'ico'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = texto; return c; };
export const escribiendo = (ev) => ev.ctrlKey || ev.metaKey || ev.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName) || document.querySelector('[role=dialog]:not(.oculto),.pantalla-nivel');
export const area = () => document.documentElement.dataset.area || '';
