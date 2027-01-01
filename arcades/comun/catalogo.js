// Catálogo de juegos en Perfil › Comunidad: fichas de juegos de afuera (no se juegan aquí) con el link de dónde
// están y de su trailer; reseñas con estrellas del 1 al 5, me gusta y «lo compré».
// Aquí no se invita a publicar: el formulario está en Perfil › Creadores (pintarPublicarCatalogo), para quien lo busque.
import { cuenta } from './genesis.js';

const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null) n.append(h);
  return n;
};
async function api(cuerpo, ruta = '/api/biblioteca') {
  const r = await fetch(ruta, cuerpo ? { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify(cuerpo) } : { headers: await cuenta.cabeceras() });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error || 'No se pudo. Inténtalo de nuevo.');
  return j;
}
const estrellas = (n) => (n == null ? 'Sin reseñas' : `${'★'.repeat(Math.round(n))}${'☆'.repeat(5 - Math.round(n))} ${n}`);
const enlace = (url, texto) => el('a', { className: 'boton secundario chico', href: url, target: '_blank', rel: 'noopener noreferrer nofollow ugc', textContent: texto });
const fecha = (x) => new Date(x).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });

let orden = 'recientes'; let buscar = '';
export async function pintarCatalogo(idCaja = 'catalogo') {
  const c = document.getElementById(idCaja); if (!c) return;
  c.textContent = '';
  const cuerpo = el('div', {}, el('p', { className: 'sub', textContent: 'Cargando…' }));
  const caja = el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'CATÁLOGO DE JUEGOS' }),
    el('p', { className: 'sub', textContent: 'Juegos de otros sitios que recomienda la comunidad.' }), cuerpo);
  c.append(caja);
  let d;
  try { d = await api(null, `/api/biblioteca?catalogo=1&orden=${orden}${buscar ? `&buscar=${encodeURIComponent(buscar)}` : ''}`); } catch (err) { cuerpo.textContent = err.message; return; }
  if (!d.activo) { cuerpo.textContent = d.error || 'El catálogo no está disponible ahora.'; return; }
  cuerpo.textContent = '';
  // Buscar y ordenar.
  const texto = el('input', { maxLength: 40, value: buscar, placeholder: 'Buscar un juego', 'aria-label': 'Buscar un juego' });
  const ord = el('select', { 'aria-label': 'Ordenar' }, ...[['recientes', 'Más recientes'], ['estrellas', 'Mejor calificados'], ['gusta', 'Más me gusta']].map(([v, t]) => el('option', { value: v, textContent: t, selected: v === orden })));
  const f = el('form', { className: 'formulario grupo-crear' }, texto, ord, el('button', { type: 'submit', className: 'boton secundario', textContent: 'Buscar' }));
  f.addEventListener('submit', (ev) => { ev.preventDefault(); buscar = texto.value.trim(); pintarCatalogo(idCaja); });
  ord.addEventListener('change', () => { orden = ord.value; pintarCatalogo(idCaja); });
  cuerpo.append(f);
  if (!d.juegos.length) { cuerpo.append(el('p', { className: 'sub', textContent: buscar ? 'No hay juegos con ese nombre.' : 'Aún no hay juegos.' })); return; }
  if (!d.cuenta) cuerpo.append(el('p', { className: 'sub', textContent: 'Entra a tu cuenta para reseñar.' }));
  const lista = el('div', { className: 'cat-lista' });
  for (const j of d.juegos) {
    const fila = el('button', { type: 'button', className: 'cat-juego' },
      el('strong', { textContent: j.titulo }),
      el('span', { className: 'sub', textContent: `${j.genero} · ${estrellas(j.promedio)}${j.resenas ? ` (${j.resenas})` : ''} · ♥ ${j.gusta} · 🛒 ${j.comprado}` }));
    const ficha = el('div', { className: 'cat-ficha oculto' });
    fila.addEventListener('click', () => { const abrir = ficha.classList.contains('oculto'); ficha.classList.toggle('oculto', !abrir); if (abrir) pintarFicha(ficha, j.id, idCaja); });
    lista.append(el('div', {}, fila, ficha));
  }
  cuerpo.append(lista);
}

// Perfil › Creadores: agregar un juego de otro sitio al catálogo. Las cuentas de niño no publican.
export async function pintarPublicarCatalogo(caja) {
  let d; try { d = await api(null, '/api/biblioteca?catalogo=1'); } catch (_) { return; }
  if (!d.activo || !d.cuenta || d.nino) return;
  caja.append(el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'CATÁLOGO DE JUEGOS' }), formularioPublicar(d.generos)));
}
function formularioPublicar(generos) {
  const det = el('details', { className: 'cat-publicar' }, el('summary', { textContent: 'Agregar un juego de otro sitio' }));
  const titulo = el('input', { maxLength: 60, required: true, placeholder: 'Nombre del juego' });
  const genero = el('select', {}, ...generos.map((g) => el('option', { value: g, textContent: g })));
  const desc = el('textarea', { maxLength: 500, rows: 3, placeholder: '¿De qué se trata? (opcional)' });
  const link = el('input', { maxLength: 300, required: true, inputMode: 'url', autocapitalize: 'off', placeholder: 'https:// (tienda o página oficial)' });
  const trailer = el('input', { maxLength: 300, inputMode: 'url', autocapitalize: 'off', placeholder: 'https:// (opcional)' });
  const av = el('p', { className: 'sub', role: 'status' });
  const f = el('form', { className: 'formulario' },
    el('label', {}, 'Nombre', titulo), el('label', {}, 'Género', genero), el('label', {}, 'Descripción', desc),
    el('label', {}, 'Dónde está', link), el('label', {}, 'Trailer o demo', trailer),
    el('button', { type: 'submit', className: 'boton', textContent: 'Publicar' }), av);
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); av.textContent = 'Publicando…';
    try { await api({ accion: 'cat-publicar', titulo: titulo.value, genero: genero.value, descripcion: desc.value, enlace: link.value, trailer: trailer.value }); f.reset(); av.textContent = 'Listo. Ya está en Comunidad.'; } catch (err) { av.textContent = err.message; }
  });
  det.append(f);
  return det;
}

async function pintarFicha(caja, id, idCaja) {
  caja.textContent = 'Cargando…';
  let d;
  try { d = await api(null, `/api/biblioteca?catalogo=j${id}`); } catch (err) { caja.textContent = err.message; return; }
  const j = d.juego; caja.textContent = '';
  const av = el('p', { className: 'sub', role: 'status' });
  caja.append(
    j.descripcion ? el('p', { textContent: j.descripcion }) : null,
    el('p', { className: 'sub', textContent: `Lo publicó ${j.autorNombre} · ${fecha(j.creado)}` }),
    el('div', { className: 'acciones' }, enlace(j.enlace, 'Dónde está ↗'), j.trailer ? enlace(j.trailer, 'Ver trailer ↗') : null),
  );
  if (d.cuenta && !d.nino) {
    const reaccion = (campo, si, no) => {
      const activo = d.mio[campo];
      const b = el('button', { type: 'button', className: `boton${activo ? '' : ' secundario'} chico`, textContent: activo ? si : no });
      b.addEventListener('click', async () => { b.disabled = true; try { await api({ accion: 'cat-reaccion', juego: id, [campo]: !activo }); await pintarFicha(caja, id, idCaja); } catch (err) { av.textContent = err.message; b.disabled = false; } });
      return b;
    };
    caja.append(el('div', { className: 'acciones' }, reaccion('gusta', '♥ Me gusta', '♡ Me gusta'), reaccion('comprado', '🛒 Lo compré', 'Lo compré')));
    // Tu reseña.
    const mia = d.mio.resena;
    const est = el('select', { 'aria-label': 'Estrellas' }, ...[5, 4, 3, 2, 1].map((n) => el('option', { value: String(n), textContent: `${'★'.repeat(n)} ${n}`, selected: mia ? mia.estrellas === n : n === 5 })));
    const txt = el('textarea', { maxLength: 600, rows: 2, value: (mia && mia.texto) || '', placeholder: 'Tu comentario (opcional)' });
    const f = el('form', { className: 'formulario' }, el('label', {}, mia ? 'Tu reseña' : 'Deja tu reseña', est), txt, el('button', { type: 'submit', className: 'boton', textContent: mia ? 'Cambiar reseña' : 'Publicar reseña' }));
    f.addEventListener('submit', async (ev) => { ev.preventDefault(); av.textContent = 'Guardando…'; try { await api({ accion: 'cat-resena', juego: id, estrellas: Number(est.value), texto: txt.value }); await pintarFicha(caja, id, idCaja); } catch (err) { av.textContent = err.message; } });
    caja.append(f);
  }
  caja.append(el('p', { className: 'etiqueta', textContent: `RESEÑAS · ${estrellas(j.promedio)}` }));
  if (!d.resenas.length) caja.append(el('p', { className: 'sub', textContent: 'Aún nadie lo reseña.' }));
  for (const r of d.resenas) {
    const quitar = d.admin || (d.mio.resena && r.usuario === d.mio.resena.usuario_id) ? el('button', { type: 'button', className: 'cuenta-mas', textContent: 'Quitar' }) : null;
    if (quitar) quitar.addEventListener('click', async () => { quitar.disabled = true; try { await api({ accion: 'cat-borrar-resena', juego: id, usuario: r.usuario }); await pintarFicha(caja, id, idCaja); } catch (err) { av.textContent = err.message; quitar.disabled = false; } });
    caja.append(el('div', { className: 'cat-resena' },
      el('p', {}, el('a', { href: `/jugador/?u=${r.usuario}`, textContent: r.nombre }), ` · ${'★'.repeat(r.estrellas)}${'☆'.repeat(5 - r.estrellas)} · ${fecha(r.fecha)}`),
      r.texto ? el('p', { textContent: r.texto }) : null, quitar));
  }
  if (d.puedoBorrar) {
    const b = el('button', { type: 'button', className: 'boton secundario chico', textContent: 'Quitar del catálogo' });
    b.addEventListener('click', async () => { if (!confirm('¿Quitar este juego del catálogo? Se borran sus reseñas.')) return; b.disabled = true; try { await api({ accion: 'cat-borrar', juego: id }); await pintarCatalogo(idCaja); } catch (err) { av.textContent = err.message; b.disabled = false; } });
    caja.append(b);
  }
  caja.append(av);
}
