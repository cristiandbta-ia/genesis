// Revista · Redacción: quien escribe arma su pieza con el formato fijo de su sección y la manda a revisión;
// el equipo (fundadores y administradores) la publica o pide cambios. Todo se escribe con textContent.
import { cuenta } from './genesis.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...hijos) => { const e = Object.assign(document.createElement(tag), props); for (const h of hijos) if (h != null) e.append(h); return e; };
const ESTADOS = { borrador: 'Borrador', revision: 'En revisión', cambios: 'Con cambios pedidos', publicado: 'Publicado', retirado: 'Retirado' };
let datos = null; let vista = 'mias'; let editando = null;

async function api(cuerpo) {
  const r = await fetch('/api/biblioteca', { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify(cuerpo) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'No se pudo.');
  return j;
}
function aviso(t) { const a = $('rd-aviso'); a.textContent = t || ''; a.classList.toggle('oculto', !t); }

async function cargar() {
  const r = await fetch('/api/biblioteca?revista=_redaccion', { headers: await cuenta.cabeceras() });
  datos = await r.json();
  pintar();
}

function pestanas() {
  const p = $('rd-pestanas'); p.textContent = '';
  const lista = [['mias', 'Mis piezas'], ...(datos.equipo ? [['revisar', `Por revisar${datos.porRevisar ? ` (${datos.porRevisar.filter((x) => x.estado === 'revision').length})` : ''}`], ['promos', `Promociones (${(datos.promos || []).filter((x) => x.estado === 'revision').length})`]] : [])];
  p.classList.toggle('oculto', lista.length < 2);
  p.style.gridTemplateColumns = `repeat(${lista.length},minmax(0,1fr))`;
  for (const [id, n] of lista) {
    const b = el('button', { className: `chip${vista === id ? ' activo' : ''}`, type: 'button', textContent: n });
    b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(vista === id));
    b.onclick = () => { vista = id; editando = null; pintar(); };
    p.append(b);
  }
}

function pintar() {
  const c = $('rd-cuerpo'); c.textContent = '';
  if (!datos.conCuenta) { c.append(el('section', { className: 'tarjeta' }, el('p', { textContent: 'Entra a tu cuenta para escribir en la revista.' }), el('a', { className: 'boton', href: '/#perfil', textContent: 'Ir a Perfil' }))); return; }
  if (!datos.puede) { c.append(el('section', { className: 'tarjeta' }, el('p', { textContent: 'Para escribir en la revista, date de alta como creador.' }), el('a', { className: 'boton', href: '/#perfil-creadores', textContent: 'Ir a Creadores' }))); misPromos(c); return; }
  pestanas();
  if (!datos.activa) aviso('La redacción se activa con un cambio en la base de datos que falta aplicar. Puedes ver los formatos, pero aún no guardar.');
  if (editando) return editor(c);
  if (vista === 'revisar') return revisar(c);
  if (vista === 'promos') return promos(c);
  c.append(el('button', { className: 'boton', type: 'button', textContent: 'Escribir una pieza', disabled: !datos.activa, onclick: () => { editando = { seccion: 'noticias', ficha: {}, fuentes: [] }; pintar(); } }));
  const lista = el('div', { className: 'rd-lista' });
  if (!datos.mios.length) lista.append(el('p', { className: 'sub', textContent: 'Aún no tienes piezas.' }));
  for (const a of datos.mios) {
    const sec = datos.secciones.find((s) => s.id === a.seccion);
    const fila = el('div', { className: 'rd-fila' },
      el('div', {}, el('strong', { textContent: a.titulo }), el('br'), el('span', { className: 'sub', textContent: `${sec ? sec.nombre : a.seccion}${a.nota ? ` · Equipo: ${a.nota}` : ''}` })),
      el('span', { className: `estado rd-estado-${a.estado}`, textContent: ESTADOS[a.estado] || a.estado }));
    if (['borrador', 'cambios'].includes(a.estado)) { fila.style.cursor = 'pointer'; fila.tabIndex = 0; fila.onclick = () => { editando = { ...a, conIA: a.con_ia }; pintar(); }; }
    if (a.estado === 'publicado' && a.slug) fila.append(el('a', { href: `/revista/${a.seccion}/${a.slug}`, textContent: 'Ver' }));
    lista.append(fila);
  }
  c.append(lista);
  misPromos(c);
}

const ESTADO_PROMO = { revision: 'En revisión', aceptada: 'Aceptada', rechazada: 'No aceptada', terminada: 'Terminada' };
function misPromos(c) {
  const l = datos.misPromos || [];
  c.append(el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'TUS JUEGOS POSTULADOS' }),
    ...(l.length ? l.map((p) => el('div', { className: 'rd-fila' }, el('div', {}, el('strong', { textContent: p.juego }), el('br'), el('span', { className: 'sub', textContent: [p.inicio && `${p.inicio} a ${p.fin}`, p.nota && `Equipo: ${p.nota}`].filter(Boolean).join(' · ') })), el('span', { className: `estado rd-estado-${p.estado === 'aceptada' ? 'publicado' : p.estado === 'rechazada' ? 'retirado' : p.estado}`, textContent: ESTADO_PROMO[p.estado] || p.estado })))
      : [el('p', { className: 'sub', textContent: 'Aún no postulas ningún juego.' })]),
    el('a', { className: 'boton secundario', href: '/revista/promociona', textContent: 'Promociona tu juego' })));
}

function promos(c) {
  const lista = datos.promos || [];
  if (!lista.length) { c.append(el('p', { className: 'sub', textContent: 'No hay juegos postulados ni en promoción.' })); return; }
  const accion = async (cuerpo) => { try { await api(cuerpo); aviso('Listo.'); await cargar(); } catch (e) { aviso(e.message); } };
  for (const p of lista) {
    const d = p.datos || {};
    const nota = el('textarea', { rows: 2, placeholder: 'Nota para el estudio (obligatoria para no aceptar)' });
    const inicio = el('input', { type: 'date', value: new Date().toISOString().slice(0, 10) });
    const resena = el('input', { type: 'text', placeholder: '/revista/resenas/…', value: p.resena || '' });
    const enlace = (u, t) => (u ? el('a', { href: u, target: '_blank', rel: 'noopener nofollow', textContent: t }) : null);
    c.append(el('details', { className: 'tarjeta' },
      el('summary', { textContent: `${p.juego} · ${p.estudio} · ${ESTADO_PROMO[p.estado]}${p.inicio ? ` · ${p.inicio} a ${p.fin}` : ''}` }),
      el('p', { textContent: d.descripcion || '' }),
      el('p', { className: 'sub', textContent: [d.pais, d.genero, d.etapa, d.lanzamiento, d.precio, d.edad, d.copia].filter(Boolean).join(' · ') }),
      el('p', { className: 'sub', textContent: `Dónde: ${(d.donde || []).join(', ') || 'sin marcar'}` }),
      el('p', { className: 'sub', textContent: `Quiere: ${(d.pide || []).join(', ') || 'todo'}` }),
      el('p', { className: 'rd-botones' }, enlace(p.tienda, 'Enlace oficial'), ...(d.enlaces || []).map((u, i) => enlace(u, `Tienda ${i + 2}`)), enlace(d.trailer, 'Tráiler'), enlace(d.prensa, 'Kit de prensa')),
      (d.redes || []).length ? el('p', { className: 'rd-botones' }, ...d.redes.map((u) => enlace(u, (() => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'Red'; } })()))) : null,
      ...(p.estado === 'revision'
        ? [el('label', {}, 'Empieza el', inicio), nota, el('div', { className: 'rd-botones' },
          el('button', { className: 'boton', type: 'button', textContent: 'Aceptar', onclick: () => accion({ accion: 'rev-promo-revisar', id: p.id, decision: 'aceptar', inicio: inicio.value, nota: nota.value }) }),
          el('button', { className: 'boton secundario', type: 'button', textContent: 'No aceptar', onclick: () => accion({ accion: 'rev-promo-revisar', id: p.id, decision: 'rechazar', nota: nota.value }) }))]
        : [el('label', {}, 'Reseña en la revista', resena), el('div', { className: 'rd-botones' },
          el('button', { className: 'boton secundario', type: 'button', textContent: 'Guardar reseña', onclick: () => accion({ accion: 'rev-promo-resena', id: p.id, resena: resena.value }) }),
          el('button', { className: 'boton secundario', type: 'button', textContent: 'Terminar promoción', onclick: () => confirm(`¿Terminar la promoción de ${p.juego}?`) && accion({ accion: 'rev-promo-terminar', id: p.id }) }))])));
  }
}

function campoFicha(def, valor) {
  const nombre = `f_${def.id}`;
  if (def.tipo === 'casilla') return el('label', { className: 'rd-casilla' }, el('input', { type: 'checkbox', name: nombre, checked: valor === true }), def.nombre);
  let control;
  if (def.tipo === 'select') { control = el('select', { name: nombre }, el('option', { value: '', textContent: 'Elige…' }), ...def.opciones.map((o) => el('option', { value: o, textContent: o, selected: o === valor }))); }
  else if (def.tipo === 'nota') control = el('input', { type: 'number', name: nombre, min: 0, max: 10, step: 0.5, value: valor ?? '' });
  else if (def.tipo === 'lineas') control = el('textarea', { name: nombre, rows: 3, value: Array.isArray(valor) ? valor.join('\n') : valor || '', placeholder: `Una por renglón (máximo ${def.max})` });
  else control = el('input', { type: def.tipo === 'enlace' && nombre !== 'jugar' ? 'url' : 'text', name: nombre, maxLength: def.max || 300, value: valor || '' });
  return el('label', {}, `${def.nombre}${def.obligatorio ? ' *' : ''}`, control);
}

function editor(c) {
  const a = editando;
  const f = el('form', { className: 'formulario' });
  const seccion = el('select', { name: 'seccion' }, ...datos.secciones.map((s) => el('option', { value: s.id, textContent: s.nombre, selected: s.id === a.seccion })));
  const ficha = el('div', { className: 'rd-ficha' });
  const pintarFicha = () => { ficha.textContent = ''; for (const d of datos.formatos[seccion.value] || []) ficha.append(campoFicha(d, (a.ficha || {})[d.id])); };
  seccion.onchange = () => { a.seccion = seccion.value; pintarFicha(); };
  pintarFicha();
  const L = datos.limites;
  f.append(
    a.nota ? el('p', { className: 'rd-aviso', textContent: `El equipo pidió: ${a.nota}` }) : null,
    el('label', {}, 'Sección', seccion),
    el('label', {}, 'Título *', el('input', { name: 'titulo', maxLength: L.titulo[1], value: a.titulo === 'Sin título' ? '' : a.titulo || '' })),
    el('label', {}, 'Entrada: qué pasó y por qué leerlo *', el('textarea', { name: 'entrada', rows: 3, maxLength: L.entrada[1], value: a.entrada || '' })),
    el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'FICHA' }), ficha),
    el('label', {}, 'Texto *', el('textarea', { name: 'cuerpo', rows: 14, maxLength: L.cuerpo[1], value: a.cuerpo || '' })),
    el('p', { className: 'sub', textContent: 'Formato: ## Subtítulo · ### Pregunta · - lista · > cita · **negrita** · [texto](https://…) · un prompt va entre ```prompt y ```.' }),
    el('label', {}, 'Fuentes: una por renglón, «Nombre | https://…»', el('textarea', { name: 'fuentes', rows: 3, value: (a.fuentes || []).map((x) => `${x.nombre} | ${x.url}`).join('\n') })),
    el('label', { className: 'rd-casilla' }, el('input', { type: 'checkbox', name: 'conIA', checked: Boolean(a.conIA) }), 'Usé IA para escribirla'),
    datos.equipo ? el('label', { className: 'rd-casilla' }, el('input', { type: 'checkbox', name: 'patrocinado', checked: Boolean(a.patrocinado) }), 'Contenido patrocinado (nunca en reseñas)') : null,
  );
  const leer = () => {
    const d = new FormData(f); const fichaV = {};
    for (const def of datos.formatos[seccion.value] || []) fichaV[def.id] = def.tipo === 'casilla' ? d.get(`f_${def.id}`) === 'on' : d.get(`f_${def.id}`);
    return {
      id: a.id, seccion: seccion.value, titulo: d.get('titulo'), entrada: d.get('entrada'), cuerpo: d.get('cuerpo'), ficha: fichaV,
      fuentes: String(d.get('fuentes') || '').split('\n').map((l) => { const [n, ...u] = l.split('|'); return { nombre: (n || '').trim(), url: u.join('|').trim() }; }).filter((x) => x.url),
      conIA: d.get('conIA') === 'on', patrocinado: d.get('patrocinado') === 'on',
    };
  };
  const guardar = async () => { const r = await api({ accion: 'rev-guardar', ...leer() }); editando = { ...r.articulo, conIA: r.articulo.con_ia }; return r.articulo; };
  const botones = el('div', { className: 'rd-botones' },
    el('button', { className: 'boton secundario', type: 'button', textContent: 'Guardar borrador', onclick: async () => { try { await guardar(); aviso('Guardado.'); } catch (e) { aviso(e.message); } } }),
    el('button', { className: 'boton', type: 'button', textContent: 'Enviar a revisión', onclick: async () => {
      try { const g = await guardar(); await api({ accion: 'rev-enviar', id: g.id }); editando = null; aviso('Enviada. El equipo la revisa antes de publicarla.'); await cargar(); } catch (e) { aviso(e.message); }
    } }),
    a.id ? el('button', { className: 'boton secundario', type: 'button', textContent: 'Borrar', onclick: async () => { if (!confirm('¿Borrar este borrador?')) return; try { await api({ accion: 'rev-borrar', id: a.id }); editando = null; await cargar(); } catch (e) { aviso(e.message); } } }) : null,
    el('button', { className: 'boton secundario', type: 'button', textContent: 'Volver', onclick: () => { editando = null; aviso(''); pintar(); } }));
  f.append(botones);
  c.append(f);
}

function revisar(c) {
  const lista = datos.porRevisar || [];
  if (!lista.length) { c.append(el('p', { className: 'sub', textContent: 'No hay piezas esperando.' })); return; }
  for (const a of lista) {
    const sec = datos.secciones.find((s) => s.id === a.seccion);
    const nota = el('textarea', { rows: 2, placeholder: 'Nota para el autor (obligatoria para pedir cambios)' });
    const ficha = Object.entries(a.ficha || {}).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(' / ') : v}`).join('\n');
    const accion = async (cuerpo) => { try { const r = await api({ id: a.id, nota: nota.value, ...cuerpo }); aviso(r.url ? `Publicada en ${r.url}` : 'Listo.'); await cargar(); } catch (e) { aviso(e.message); } };
    c.append(el('details', { className: 'tarjeta' },
      el('summary', { textContent: `${a.titulo} · ${sec ? sec.nombre : a.seccion} · ${a.autor} · ${ESTADOS[a.estado]}` }),
      el('p', { className: 'sub', textContent: a.entrada || '' }),
      ficha ? el('pre', { className: 'rv-codigo', textContent: ficha }) : null,
      el('pre', { className: 'rv-codigo', textContent: a.cuerpo || '' }),
      el('p', { className: 'sub', textContent: `Fuentes: ${(a.fuentes || []).map((x) => x.url).join(' · ') || 'ninguna'}${a.con_ia ? ' · Usó IA' : ''}${a.patrocinado ? ' · Patrocinado' : ''}` }),
      nota,
      el('div', { className: 'rd-botones' }, ...(a.estado === 'revision'
        ? [el('button', { className: 'boton', type: 'button', textContent: 'Publicar', onclick: () => accion({ accion: 'rev-revisar', decision: 'publicar' }) }),
          el('button', { className: 'boton secundario', type: 'button', textContent: 'Pedir cambios', onclick: () => accion({ accion: 'rev-revisar', decision: 'cambios' }) })]
        : [el('a', { className: 'boton secundario', href: `/revista/${a.seccion}/${a.slug}`, textContent: 'Ver' }),
          el('button', { className: 'boton secundario', type: 'button', textContent: 'Retirar', onclick: () => confirm('¿Retirar este artículo de la revista?') && accion({ accion: 'rev-retirar' }) })]))));
  }
}

cargar().catch((e) => { $('rd-cuerpo').textContent = e.message; });
