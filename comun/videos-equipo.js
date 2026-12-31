// Equipo › Videos (solo fundadores): pegar el enlace, elegir la fila, ponerlo primero, pasarlo a la otra fila o quitarlo.
import { FILAS, abrirVideo } from './videos.js';

const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null && h !== false) n.append(h);
  return n;
};
const sub = (t) => el('p', { className: 'sub', textContent: t });
export function panelVideos(api) {
  const enlace = el('input', { name: 'enlace', type: 'text', inputMode: 'url', autocapitalize: 'off', autocomplete: 'off', spellcheck: false, required: true, maxLength: 300, placeholder: 'https://www.youtube.com/watch?v=…' });
  const fila = el('select', { name: 'fila' }, ...FILAS.map(([k, x]) => el('option', { value: k, textContent: x })));
  const enviar = el('button', { type: 'submit', className: 'boton', textContent: 'Agregar' }); const aviso = el('p', { className: 'sub', role: 'status' });
  const f = el('form', { className: 'formulario' }, el('label', {}, 'Enlace de YouTube', enlace), el('label', {}, 'Fila', fila), enviar, aviso);
  const listas = el('div', { 'aria-live': 'polite' }); const cuerpo = el('div', {}, f, listas);
  const t = el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'EQUIPO · VIDEOS DE TV' }), sub('Solo salen los que agregues aquí. Los cambios se ven en TV en un minuto.'), cuerpo);
  const pedir = async (cuerpoPeticion) => {
    const r = await api('/api/creadores', cuerpoPeticion);
    if (r.pendiente) { cuerpo.textContent = ''; cuerpo.append(sub('Falta crear la tabla de videos. Después podrás agregarlos aquí.')); return false; }
    if (!r.activo) throw new Error(r.error || 'No se pudo. Inténtalo de nuevo.');
    pintar(r.videos); return true;
  };
  const boton = (texto, alTocar) => { const b = el('button', { type: 'button', className: 'boton secundario', textContent: texto }); b.addEventListener('click', () => alTocar(b)); return b; };
  function pintar(videos) {
    listas.textContent = '';
    for (const [k, nombre] of FILAS) {
      const suyos = videos.filter((x) => x.fila === k); const otra = FILAS.find(([o]) => o !== k);
      listas.append(el('p', { className: 'etiqueta', textContent: `${nombre.toUpperCase()} (${suyos.length})` }));
      if (!suyos.length) listas.append(sub('Aún no hay videos. La fila no sale en TV.'));
      if (suyos.length > 12) listas.append(sub('En TV se ven los primeros 12.'));
      suyos.forEach((x, i) => {
        const hacer = async (b, accion, extra = {}) => { b.disabled = true; aviso.textContent = ''; try { await pedir({ accion, id: x.id, ...extra }); } catch (err) { aviso.textContent = err.message; b.disabled = false; } };
        const quitar = boton('Quitar', (b) => { if (b.dataset.seguro) { hacer(b, 'video-quitar'); return; } b.dataset.seguro = '1'; b.textContent = '¿Quitar?'; setTimeout(() => { delete b.dataset.seguro; b.textContent = 'Quitar'; }, 4000); });
        listas.append(el('div', { className: 'obra' }, el('p', {}, el('strong', { textContent: x.titulo }), x.canal ? ` · ${x.canal}` : '', x.vertical ? ' · Short' : ''),
          el('div', { className: 'acciones' }, boton('Ver', () => abrirVideo({ v: x.youtube, titulo: x.titulo, canal: x.canal, vertical: x.vertical })), i ? boton('Poner primero', (b) => hacer(b, 'video-primero')) : null, boton(`Pasar a ${otra[1]}`, (b) => hacer(b, 'video-mover', { fila: otra[0] })), quitar)));
      });
    }
  }
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); enviar.disabled = true; aviso.textContent = 'Buscando el video…';
    try { if (await pedir({ accion: 'video-agregar', enlace: enlace.value, fila: fila.value })) { enlace.value = ''; aviso.textContent = 'Agregado.'; } } catch (err) { aviso.textContent = err.message; }
    enviar.disabled = false;
  });
  listas.append(sub('Cargando…')); pedir({ accion: 'video-lista' }).catch((err) => { listas.textContent = ''; listas.append(sub(err.message)); });
  return t;
}
