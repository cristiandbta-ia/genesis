// Tienda de juegos de mesa · lee config/tienda-mesa.json. Sin productos ni cobros hasta decidir proveedor, pagos y envíos.
import { cuenta, esNinos } from './genesis.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...hijos) => { const e = Object.assign(document.createElement(tag), props); for (const h of hijos) if (h != null) e.append(h); return e; };
const esNino = () => esNinos() || (((cuenta.actual() || {}).perfil || {}).tipo === 'nino');
let config = { productos: [], categorias: [] };

function pintar() {
  const f = new FormData($('mesa-filtros'));
  const cat = f.get('categoria'); const jug = Number(f.get('jugadores') || 0); const orden = f.get('orden');
  let lista = (config.productos || []).filter((p) => (!cat || p.categoria === cat) && (!jug || (p.jugadores && p.jugadores[0] <= jug && jug <= p.jugadores[1])));
  if (orden === 'precio') lista = lista.sort((a, b) => a.precio - b.precio);
  if (orden === 'nombre') lista = lista.sort((a, b) => a.nombre.localeCompare(b.nombre));
  const c = $('mesa-productos'); c.textContent = '';
  if (!lista.length) { if (config.productos.length) c.append(el('p', { className: 'sub', textContent: 'Nada con esos filtros.' })); return; }
  for (const p of lista) {
    const comprar = el('button', { className: 'boton', type: 'button', textContent: esNino() ? 'Pide a un adulto' : 'Comprar', disabled: !config.activa || esNino() });
    c.append(el('article', { className: 'mesa-producto' },
      el('div', { className: 'mesa-foto' }, p.foto ? el('img', { src: p.foto, alt: p.nombre, loading: 'lazy' }) : el('span', { textContent: 'FOTO' })),
      el('div', { className: 'mesa-datos' },
        el('h3', { textContent: p.nombre }), el('p', { className: 'sub', textContent: [p.editorial, p.pais].filter(Boolean).join(' · ') }),
        el('ul', { className: 'mesa-chips' }, ...[p.jugadores && `${p.jugadores[0]} a ${p.jugadores[1]} jugadores`, p.edad, p.minutos && `${p.minutos} min`].filter(Boolean).map((t) => el('li', { textContent: t }))),
        el('p', { className: 'mesa-precio', textContent: `$ ${Number(p.precio).toLocaleString('es-MX')} ${config.moneda || 'MXN'}` }),
        p.inspiro ? el('p', { className: 'sub', textContent: `Inspiró a: ${p.inspiro}` }) : null, comprar)));
  }
}

async function iniciar() {
  try { config = await (await fetch('/cristiandbta-ia/genesis/revision-pantalla/config/tienda-mesa.json', { cache: 'no-store' })).json(); } catch (_) {}
  const s = $('mesa-categoria');
  for (const c of config.categorias || []) s.append(el('option', { value: c, textContent: c }));
  $('mesa-filtros').addEventListener('change', pintar);
  $('mesa-filtros').classList.toggle('oculto', !(config.productos || []).length);
  pintar();
}
iniciar();
