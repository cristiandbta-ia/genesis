// Incubadora: lista por etapas, proyecto con equipo, comentarios, likes, Hype, demo, participaciones y reclamos.
// También pinta «Apoyos» en el Perfil: cuánto ganaste por cada juego que apoyaste.
import { cuenta } from './genesis.js';
import { refrescarBarra } from './barra.js';
import { JUEGOS } from '../juegos/catalogo.js';
import { MULTI } from '../multi/catalogo.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null && h !== false) n.append(h);
  return n;
};
async function api(cuerpo, consulta = '') {
  const r = await fetch(`/api/incubadora${consulta}`, cuerpo ? { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify(cuerpo) } : { headers: await cuenta.cabeceras() });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.activo === false) throw new Error(j.error || 'No se pudo. Inténtalo de nuevo.');
  return j;
}
const n2 = (x) => Number(x || 0).toLocaleString('es-MX', { maximumFractionDigits: 2 });
const monedas = (x) => `${Math.floor(Number(x || 0) + 1e-9).toLocaleString('es-MX')} de plata`;
export const ETAPAS = [['idea', 'Ideas'], ['prototipo', 'Prototipo'], ['produccion', 'Producción'], ['demo', 'Demo'], ['qa', 'QA'], ['lanzamiento', 'Lanzados']];
// Etapas con mercado de participaciones (desde aquí el reparto del equipo queda fijo).
const CON_MERCADO = ['demo', 'qa', 'lanzamiento'];
const NOMBRE_ETAPA = { idea: 'Idea', prototipo: 'Prototipo', produccion: 'Producción', demo: 'Demo', qa: 'QA', lanzamiento: 'Lanzado' };
const TIPO_COMENTARIO = { comentario: '', mejora: 'Mejora', bug: 'Error', esbozo: 'Esbozo', equipo: 'Equipo Genesis', novedad: 'Novedad' };
const boton = (texto, alTocar, clase = 'boton secundario') => { const b = el('button', { type: 'button', className: clase, textContent: texto }); b.addEventListener('click', alTocar); return b; };
const aviso = () => el('p', { className: 'sub', role: 'status' });
const tarjeta = (titulo, ...hijos) => el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: titulo }), ...hijos);
// Corre una acción y avisa; si sale bien, vuelve a pintar.
const hacer = (a, cuerpo, luego) => async () => {
  a.textContent = 'Un momento…';
  try { const r = await api(cuerpo); a.textContent = ''; if (r.saldo !== undefined) refrescarBarra(); if (luego) luego(r); }
  catch (err) { a.textContent = err.message; }
};

let etapa = 'idea'; let abierto = null; let modo = 'explorar'; let gestion = null; let generos = ['Arcade', 'Acción', 'Aventura', 'Plataformas', 'Puzzle', 'Ritmo', 'Estrategia', 'Deportes', 'Carreras', 'RPG', 'Simulación', 'Narrativo', 'Multijugador', 'Otro'];

// Sube una imagen del proyecto (PNG, JPG o WebP, hasta 4 MB) y devuelve su ruta en el almacén.
async function subirImagen(id, archivo) {
  const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[archivo.type];
  if (!ext) throw new Error('Usa una imagen PNG, JPG o WebP.');
  if (archivo.size > 4 * 1024 * 1024) throw new Error('La imagen pesa más de 4 MB.');
  const r = await api({ accion: 'imagen', id, ext });
  const s = await fetch(r.subida, { method: 'PUT', headers: { 'Content-Type': archivo.type, 'x-upsert': 'true' }, body: archivo });
  if (!s.ok) throw new Error('No se pudo subir la imagen.');
  return r.ruta;
}

// Un enlace como /#incubadora-12 abre ese proyecto directo (desde un perfil público).
export function irAProyecto(id) { gestion = null; abierto = Number(id) || null; }
export async function abrirIncubadora(chips) {
  const c = $('incubadora-cuerpo'); if (!c) return;
  if (gestion) return pintarGestion(gestion.id, chips);
  if (abierto) return pintarProyecto(abierto, chips);
  const m = $('incubadora-modo');
  if (m) { m.classList.remove('oculto'); chips(m, [['explorar', 'Explorar'], ['mios', 'Mis proyectos'], ['mercado', 'Mercado']], modo, (v) => { modo = v; abierto = null; gestion = null; abrirIncubadora(chips); }); }
  if (modo === 'mios') return pintarMios(chips);
  if (modo === 'mercado') return pintarMercado(chips);
  chips($('incubadora-etapas'), ETAPAS, etapa, (v) => { etapa = v; abrirIncubadora(chips); });
  $('incubadora-etapas').classList.remove('oculto');
  c.textContent = ''; c.append(el('p', { className: 'sub', textContent: 'Cargando…' }));
  let d; try { d = await api(null, `?etapa=${etapa}`); } catch (err) { c.textContent = ''; c.append(el('p', { className: 'sub', textContent: err.message })); return; }
  c.textContent = '';
  generos = d.generos || generos;
  const iniciar = boton('+ Iniciar una idea', () => { c.textContent = ''; $('incubadora-etapas').classList.add('oculto'); c.append(boton('‹ Volver', () => abrirIncubadora(chips), 'boton secundario volver-lista'), formularioIdea(chips, d.cuenta)); }, 'boton iniciar-idea');
  c.append(iniciar);
  const lista = tarjeta(`${(ETAPAS.find((x) => x[0] === etapa) || ['', ''])[1].toUpperCase()}`);
  if (!d.proyectos.length) lista.append(el('p', { className: 'sub', textContent: 'Aún no hay proyectos aquí.' }));
  for (const p of d.proyectos) {
    const a = el('a', { href: `#incubadora`, className: 'proyecto-fila' },
      p.portada ? el('img', { className: 'proyecto-mini', src: p.portada, alt: '', loading: 'lazy' }) : null,
      el('strong', { textContent: p.titulo }), el('span', { className: 'sub', textContent: ` · ${p.creador}${p.genero ? ` · ${p.genero}` : ''}` }),
      el('br'), el('span', { className: 'sub', textContent: p.descripcion }),
      el('br'), el('span', { className: 'proyecto-cifras', textContent: `♥ ${p.likes} · ★ ${p.wishlist}${p.hypes ? ` · ⚡ ${p.hypes} Hype` : ''}${p.abierto ? ' · Equipo abierto' : ''}${p.generado ? ` · ${monedas(p.generado)} generadas` : ''}` }));
    a.addEventListener('click', (ev) => { ev.preventDefault(); abierto = p.id; pintarProyecto(p.id, chips); });
    lista.append(a);
  }
  c.append(lista);
}

function formularioIdea(chips, conCuenta) {
  const t = tarjeta('INICIA UNA IDEA');
  if (!conCuenta) { t.append(el('p', { className: 'sub', textContent: 'Entra a tu cuenta para postular.' })); return t; }
  const f = el('form', { className: 'formulario' });
  const tipo = el('select', { name: 'inspiracionTipo' }); for (const [v, x] of [['ninguna', 'Ninguno'], ['interna', 'Un juego de Genesis'], ['externa', 'Otro juego']]) tipo.append(el('option', { value: v, textContent: x }));
  const interna = el('select', { name: 'inspiracionInterna' }); interna.append(el('option', { value: '', textContent: 'No aplica' })); for (const j of [...JUEGOS, ...MULTI]) interna.append(el('option', { value: j.id, textContent: j.nombre }));
  const externa = el('input', { name: 'inspiracionExterna', maxLength: 80, placeholder: 'Nombre del juego' });
  const campoInterna = el('label', {}, 'Cuál', interna); const campoExterna = el('label', {}, 'Cómo se llama', externa);
  // «Cuál» se ve siempre (salvo con otro juego) y dice «No aplica» cuando no hay juego de Genesis.
  const ver = () => { campoInterna.hidden = tipo.value === 'externa'; campoExterna.hidden = tipo.value !== 'externa'; if (tipo.value === 'ninguna') interna.value = ''; };
  interna.addEventListener('change', () => { if (interna.value && tipo.value === 'ninguna') tipo.value = 'interna'; if (!interna.value && tipo.value === 'interna') tipo.value = 'ninguna'; });
  tipo.addEventListener('change', ver); ver();
  const a = aviso();
  const genero = el('select', { name: 'genero', required: true }); genero.append(el('option', { value: '', textContent: 'Elige…' })); for (const g of generos) genero.append(el('option', { value: g, textContent: g }));
  const plataforma = el('select', { name: 'plataforma' }); for (const [v, x] of [['', 'Aún no sé'], ['genesis', 'En Genesis'], ['exclusivo', 'Exclusivo de Genesis'], ['externo', 'Solo fuera de Genesis (sin Hype)']]) plataforma.append(el('option', { value: v, textContent: x }));
  const oficialSi = el('select', { name: 'tieneOficial' }); for (const [v, x] of [['no', 'No'], ['si', 'Sí']]) oficialSi.append(el('option', { value: v, textContent: x }));
  const campoOficial = el('label', {}, 'Link oficial del juego', el('input', { name: 'enlaceOficial', type: 'url', placeholder: 'https://' }));
  const verOficial = () => { campoOficial.hidden = oficialSi.value !== 'si'; }; oficialSi.addEventListener('change', verOficial); verOficial();
  const abiertoBox = el('input', { type: 'checkbox', name: 'abierto' });
  const roles = el('label', {}, 'Qué roles buscas', el('input', { name: 'buscamos', maxLength: 120, placeholder: 'Ej.: arte, música, programación' }));
  const verRoles = () => { roles.hidden = !abiertoBox.checked; }; abiertoBox.addEventListener('change', verRoles); verRoles();
  f.append(el('label', {}, 'Nombre del juego', el('input', { name: 'titulo', required: true, minLength: 3, maxLength: 60 })),
    el('label', {}, 'Nombre del estudio', el('input', { name: 'estudio', maxLength: 60, placeholder: 'Si trabajas solo, puedes dejarlo vacío' })),
    el('label', {}, '¿Tiene link oficial del juego?', oficialSi), campoOficial,
    el('label', {}, 'La idea en una frase', el('input', { name: 'resumen', required: true, minLength: 10, maxLength: 160 })),
    el('label', {}, 'Cómo se juega', el('textarea', { name: 'descripcion', required: true, minLength: 10, maxLength: 1500, rows: 4 })),
    el('label', {}, 'Género', genero),
    el('label', {}, 'Se inspira en', tipo), campoInterna, campoExterna,
    el('label', {}, 'Dónde se publicaría', plataforma),
    el('label', { className: 'casilla' }, abiertoBox, ' Busco equipo'), roles,
    el('button', { type: 'submit', className: 'boton', textContent: 'Iniciar proyecto' }), a);
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); const d = Object.fromEntries(new FormData(f)); a.textContent = 'Enviando…';
    try {
      const r = await api({ accion: 'crear', titulo: d.titulo, resumen: d.resumen, descripcion: d.descripcion, genero: d.genero, plataforma: d.plataforma, buscamos: d.buscamos, abierto: Boolean(d.abierto), inspiracionTipo: d.inspiracionTipo, inspiracion: d.inspiracionTipo === 'interna' ? d.inspiracionInterna : d.inspiracionExterna, estudio: d.estudio, enlaceOficial: d.tieneOficial === 'si' ? d.enlaceOficial : '' });
      modo = 'mios'; gestion = { id: r.id }; seccionGestion = 'datos'; pintarGestion(r.id, chips);
    } catch (err) { a.textContent = err.message; }
  });
  t.append(f);
  return t;
}

async function pintarProyecto(id, chips) {
  const c = $('incubadora-cuerpo'); ocultarFilas();
  c.textContent = ''; c.append(el('p', { className: 'sub', textContent: 'Cargando…' }));
  let p; try { p = (await api(null, `?id=${id}`)).proyecto; } catch (err) { c.textContent = ''; c.append(el('p', { className: 'sub', textContent: err.message })); return; }
  const otra = () => pintarProyecto(id, chips);
  c.textContent = '';
  c.append(el('div', { className: 'acciones' }, boton('‹ Volver', () => { abierto = null; abrirIncubadora(chips); }, 'boton secundario'), p.yo.equipo || p.yo.fundador ? boton('Gestionar', () => { abierto = null; gestion = { id }; pintarGestion(id, chips); }, 'boton') : null));

  // Cabecera: nombre, etapa, creador, inspiración, likes y Hype.
  const a = aviso();
  const cab = el('section', { className: 'tarjeta' },
    el('p', { className: 'etiqueta', textContent: `${NOMBRE_ETAPA[p.etapa].toUpperCase()}${p.abierto ? ' · EQUIPO ABIERTO' : ''}` }),
    p.portada ? el('img', { className: 'proyecto-portada', src: p.portada, alt: `Portada de ${p.titulo}` }) : null,
    el('h2', { className: 'proyecto-titulo', textContent: p.titulo }),
    p.resumen ? el('p', { className: 'proyecto-resumen', textContent: p.resumen }) : null,
    el('p', { className: 'sub', textContent: `De ${p.creador}${p.estudio ? ` · ${p.estudio}` : ''}${p.genero ? ` · ${p.genero}` : ''}${p.inspiracion.tipo !== 'ninguna' && p.inspiracion.nombre ? ` · inspirado en ${p.inspiracion.nombre}${p.inspiracion.tipo === 'interna' ? ' (Genesis)' : ''}` : ''}` }),
    el('p', { textContent: p.descripcion }),
    p.abierto && p.buscamos ? el('p', { className: 'sub', textContent: `Buscamos: ${p.buscamos}` }) : null,
    p.enlaceOficial ? el('p', {}, el('a', { href: p.enlaceOficial, target: '_blank', rel: 'noopener noreferrer', textContent: 'Sitio oficial del juego ↗' })) : null);
  const acciones = el('div', { className: 'acciones' });
  if (p.yo.cuenta) acciones.append(boton(`${p.meGusta ? '♥' : '♡'} ${p.likes}`, hacer(a, { accion: 'like', id, quitar: p.meGusta }, otra)), boton(`${p.enWishlist ? '★ En tu wishlist' : '☆ Wishlist'} · ${p.wishlist}`, hacer(a, { accion: 'wishlist', id, quitar: p.enWishlist }, otra)));
  else acciones.append(el('span', { className: 'sub', textContent: `♥ ${p.likes}` }));
  if (p.etapa === 'produccion' && p.plataforma === 'externo' && !p.conHype) acciones.append(el('span', { className: 'sub', textContent: `Se publica solo fuera de Genesis: no recibe Hype${p.hypes ? ` · ⚡ ${p.hypes}` : ''}.` }));
  else if (p.etapa === 'produccion' && p.yo.cuenta && !p.yo.equipo) acciones.append(p.conHype ? el('span', { className: 'hype-dado', textContent: `⚡ Jugador Beta · ${p.hypes}` }) : boton(`⚡ Hype (1 de plata) · ${p.hypes}`, hacer(a, { accion: 'hype', id }, otra), 'boton'));
  else if (p.hypes) acciones.append(el('span', { className: 'sub', textContent: `⚡ ${p.hypes} Hype` }));
  if (p.abierto && ['idea', 'prototipo', 'produccion'].includes(p.etapa) && p.yo.cuenta && !p.yo.equipo) {
    if (p.miPostulacion) acciones.append(el('span', { className: 'sub', textContent: p.miPostulacion === 'pendiente' ? 'Te postulaste' : p.miPostulacion === 'aceptada' ? 'Estás en el equipo' : 'Postulación no aceptada' }));
  }
  cab.append(acciones, a);
  if (p.abierto && ['idea', 'prototipo', 'produccion'].includes(p.etapa) && p.yo.cuenta && !p.yo.equipo && !p.miPostulacion) {
    const f = el('form', { className: 'formulario' });
    const rol = el('input', { maxLength: 30, required: true, placeholder: 'Ej.: arte, música, programación' });
    const resumen = el('textarea', { maxLength: 300, rows: 2, placeholder: 'Qué sabes hacer y por qué te interesa' });
    f.append(el('p', { className: 'etiqueta', textContent: 'ÚNETE AL EQUIPO' }), el('label', {}, 'Tu rol', rol), el('label', {}, 'Tu resumen', resumen), el('button', { type: 'submit', className: 'boton secundario', textContent: 'Postularme' }));
    f.addEventListener('submit', (ev) => { ev.preventDefault(); hacer(a, { accion: 'postular', id, rol: rol.value, resumen: resumen.value }, otra)(); });
    cab.append(f);
  }
  c.append(cab);

  // Fechas y dónde se publica (desde producción).
  if (p.fechaDemo || p.fechaLanzamiento || p.plataforma) {
    const donde = { genesis: 'En Genesis', externo: `Fuera de Genesis${p.plataformaNombre ? ` (${p.plataformaNombre})` : ''}`, exclusivo: 'Exclusivo de Genesis' }[p.plataforma];
    c.append(tarjeta('PLAN', el('p', { className: 'sub', textContent: [donde, p.fechaDemo && `Demo: ${p.fechaDemo}`, p.fechaLanzamiento && `Lanzamiento: ${p.fechaLanzamiento}`].filter(Boolean).join(' · ') })));
  }

  // Demo y juego.
  if (['demo', 'qa'].includes(p.etapa)) {
    const t = tarjeta('DEMO'); const ad = aviso();
    if (p.enlaceDemo) t.append(el('a', { className: 'boton', href: p.enlaceDemo, target: '_blank', rel: 'noopener noreferrer', textContent: 'Jugar la demo' }), p.demoHasta ? el('p', { className: 'sub', textContent: `Hasta el ${p.demoHasta}.` }) : null);
    else if (p.conHype) t.append(boton(`Entrar a la demo (${p.precioDemo ? monedas(p.precioDemo) : 'gratis'})`, hacer(ad, { accion: 'acceso', id, tipo: 'demo' }, otra), 'boton'));
    else t.append(el('p', { className: 'sub', textContent: 'Para quienes dieron Hype.' }));
    t.append(ad); c.append(t);
  }
  if (p.etapa === 'lanzamiento') {
    const t = tarjeta('JUEGO'); const aj = aviso();
    if (p.enlaceJuego) t.append(el('a', { className: 'boton', href: p.enlaceJuego, target: '_blank', rel: 'noopener noreferrer', textContent: 'Jugar' }));
    else if (p.yo.cuenta) t.append(boton(`Comprar (${monedas(p.precioJuego)})`, hacer(aj, { accion: 'acceso', id, tipo: 'juego' }, otra), 'boton'));
    else t.append(el('p', { className: 'sub', textContent: 'Entra a tu cuenta para jugar.' }));
    t.append(aj); c.append(t);
  }

  // Equipo.
  const te = tarjeta('EQUIPO');
  for (const m of p.equipo) te.append(el('p', {}, el('strong', { textContent: m.nombre }), ` · ${m.rol || 'Equipo'}${m.pct ? ` · ${n2(m.pct)} %` : ''}`));
  if (p.beta && p.beta.length) te.append(el('p', { className: 'sub', textContent: `Jugadores Beta: ${p.beta.join(', ')}` }));
  c.append(te);

  // Participaciones y mercado (en demo, QA y lanzamiento).
  if (CON_MERCADO.includes(p.etapa) || p.generado > 0) c.append(panelParticipaciones(p, otra));

  // Comentarios, mejoras, errores y esbozos.
  c.append(panelComentarios(p, otra));

  // Lo que solo ve el creador y los fundadores.

  // Reclamo de autoría.
  const tr = tarjeta('AUTORÍA'); const ar = aviso();
  const abiertos = p.reclamos.filter((r) => r.estado === 'abierto');
  if (abiertos.length) tr.append(el('p', { className: 'sub', textContent: 'Hay un reclamo de autoría en revisión. Las ganancias de los creadores quedan retenidas.' }));
  if (p.yo.fundador) {
    for (const r of p.reclamos) {
      tr.append(el('div', { className: 'obra' }, el('p', {}, el('strong', { textContent: r.quien }), ` · ${r.estado}`), r.texto ? el('p', { textContent: r.texto }) : null,
        r.estado === 'abierto' ? el('div', { className: 'acciones' }, boton('Rechazar', hacer(ar, { accion: 'resolver-reclamo', id, reclamo: r.id, aceptar: false }, otra)), boton('Aceptar', hacer(ar, { accion: 'resolver-reclamo', id, reclamo: r.id, aceptar: true }, otra))) : null));
    }
    if (p.retenido > 0 && !abiertos.length) tr.append(boton(`Liberar ${monedas(p.retenido)} retenidas`, hacer(ar, { accion: 'liberar', id }, otra)));
  }
  if (p.yo.cuenta && !p.yo.creador) {
    const f = el('form', { className: 'formulario' });
    const t = el('textarea', { required: true, minLength: 10, maxLength: 800, rows: 2, placeholder: '¿La idea es tuya? Cuéntanos.' });
    f.append(t, el('button', { type: 'submit', className: 'boton secundario', textContent: 'Reclamar autoría' }));
    f.addEventListener('submit', (ev) => { ev.preventDefault(); hacer(ar, { accion: 'reclamar', id, texto: t.value }, otra)(); });
    tr.append(f);
  }
  tr.append(ar);
  if (tr.childNodes.length > 2) c.append(tr);
}

function panelParticipaciones(p, otra) {
  const t = tarjeta('PARTICIPACIONES'); const a = aviso();
  t.append(el('p', { className: 'sub', textContent: `Generado: ${monedas(p.generado)} · repartido: ${monedas(p.distribuido)}${p.retenido ? ` · retenido: ${monedas(p.retenido)}` : ''}` }));
  const tb = el('table', { className: 'tabla' });
  for (const x of p.participaciones) { const tr = tb.insertRow(); tr.insertCell().textContent = `${x.nombre}${x.mio ? ' (tú)' : ''}`; tr.insertCell().textContent = `${n2(x.pct)} %`; }
  if (p.sinDueno > 0) { const tr = tb.insertRow(); tr.insertCell().textContent = 'Sin dueño aún'; tr.insertCell().textContent = `${n2(p.sinDueno)} %`; }
  t.append(tb);
  if (!CON_MERCADO.includes(p.etapa)) return t;
  t.append(el('p', { className: 'sub', textContent: `Precio por 1 %: compra promedio ${p.promedioCompra !== null ? n2(p.promedioCompra) : '—'} · venta promedio ${p.promedioVenta !== null ? n2(p.promedioVenta) : '—'}` }));
  for (const o of p.ordenes) {
    const cant = el('input', { type: 'number', min: 0.0001, step: 0.0001, max: o.restante, value: o.restante, 'aria-label': 'Porcentaje a comprar' });
    const fila = el('div', { className: 'obra' }, el('p', {}, el('strong', { textContent: `${n2(o.restante)} %` }), ` a ${n2(o.precio)} por 1 % · ${o.vendedor}`));
    if (o.mia) fila.append(el('div', { className: 'acciones' }, boton('Quitar venta', hacer(a, { accion: 'cancelar-orden', id: p.id, orden: o.id }, otra))));
    else if (p.yo.cuenta) fila.append(el('div', { className: 'acciones' }, cant, boton('Comprar', () => hacer(a, { accion: 'comprar', id: p.id, orden: o.id, pct: Number(cant.value) }, otra)())));
    t.append(fila);
  }
  if (p.participaciones.some((x) => x.mio)) {
    const pct = el('input', { type: 'number', min: 0.0001, step: 0.0001, placeholder: '%', 'aria-label': 'Porcentaje a vender' });
    const precio = el('input', { type: 'number', min: 0.0001, step: 0.0001, placeholder: 'Monedas por 1 %', 'aria-label': 'Precio por 1 %' });
    t.append(el('div', { className: 'acciones' }, pct, precio, boton('Vender', () => hacer(a, { accion: 'vender', id: p.id, pct: Number(pct.value), precio: Number(precio.value) }, otra)())));
  }
  t.append(a);
  return t;
}

function panelComentarios(p, otra) {
  const t = tarjeta(p.etapa === 'qa' ? 'ERRORES Y MEJORAS' : 'COMENTARIOS'); const a = aviso();
  if (p.yo.cuenta) {
    const f = el('form', { className: 'formulario' });
    const tipo = el('select', { 'aria-label': 'Tipo' });
    const tipos = [['comentario', 'Comentario'], ['mejora', 'Propuesta de mejora']];
    if (['demo', 'qa', 'lanzamiento'].includes(p.etapa)) tipos.push(['bug', 'Error']);

    if (p.yo.admin) tipos.push(['equipo', 'Mensaje del equipo Genesis']);
    for (const [v, x] of tipos) tipo.append(el('option', { value: v, textContent: x }));
    const texto = el('textarea', { required: true, maxLength: 800, rows: 2, 'aria-label': 'Tu comentario' });
    const link = el('input', { type: 'url', placeholder: 'Enlace (opcional, https://)', 'aria-label': 'Enlace' });
    f.append(tipo, texto, link, el('button', { type: 'submit', className: 'boton secundario', textContent: 'Publicar' }));
    f.addEventListener('submit', (ev) => { ev.preventDefault(); hacer(a, { accion: 'comentar', id: p.id, tipo: tipo.value, texto: texto.value, enlace: link.value }, otra)(); });
    t.append(f, a);
  }
  if (!p.comentarios.length) t.append(el('p', { className: 'sub', textContent: 'Sé el primero en comentar.' }));
  for (const x of p.comentarios) {
    t.append(el('div', { className: `comentario ${x.tipo}` },
      el('p', {}, el('strong', { textContent: x.quien }), TIPO_COMENTARIO[x.tipo] ? el('span', { className: 'estado pronto', textContent: TIPO_COMENTARIO[x.tipo] }) : null),
      el('p', { textContent: x.texto }),
      x.imagen ? el('img', { className: 'comentario-imagen', src: x.imagen, alt: '', loading: 'lazy' }) : null,
      x.enlace ? el('a', { href: x.enlace, target: '_blank', rel: 'noopener noreferrer nofollow', textContent: 'Ver enlace' }) : null));
  }
  return t;
}

// ---------- Área de creadores: cada sección de la gestión de un proyecto ----------
function secAvances(p, otra) {
  const t = tarjeta('ETAPA'); const a = aviso();
  t.append(el('p', {}, el('strong', { textContent: NOMBRE_ETAPA[p.etapa] }), el('span', { className: 'sub', textContent: ` · ${ETAPAS.map(([k]) => k).indexOf(p.etapa) + 1} de 6` })));
  const siguiente = { idea: 'Pasar a prototipo', prototipo: 'Pasar a producción', produccion: 'Abrir la demo', demo: 'Pasar a QA', qa: 'Autorizar el lanzamiento' }[p.etapa];
  const necesitaFundador = ['produccion', 'demo', 'qa'].includes(p.etapa);
  if (siguiente && (!necesitaFundador || p.yo.fundador)) t.append(el('div', { className: 'acciones' }, boton(siguiente, hacer(a, { accion: 'etapa', id: p.id }, otra), 'boton')), el('p', { className: 'sub', textContent: 'Se publica como novedad y se avisa a quienes lo siguen.' }));
  else if (siguiente) t.append(el('p', { className: 'sub', textContent: 'La siguiente etapa la autoriza un fundador.' }));
  t.append(a);
  if (!p.yo.creador) return t;
  // Fechas, dónde se publica, demo y juego.
  const f = el('form', { className: 'formulario' }); const campos = []; const af = aviso();
  const campo = (nombre, etiqueta, control) => { campos.push([nombre, control]); f.append(el('label', {}, etiqueta, control)); };
  f.append(el('p', { className: 'etiqueta', textContent: 'FECHAS Y PUBLICACIÓN' }));
  const plat = el('select'); for (const [v, x] of [['', 'Sin definir'], ['genesis', 'En Genesis'], ['exclusivo', 'Exclusivo de Genesis'], ['externo', 'Fuera de Genesis (Steam u otra)']]) plat.append(el('option', { value: v, textContent: x, selected: (p.plataforma || '') === v }));
  campo('plataforma', 'Dónde se publica', plat);
  campo('plataformaNombre', 'Tienda externa', el('input', { value: p.plataformaNombre || '', maxLength: 40 }));
  campo('estudio', 'Nombre del estudio', el('input', { value: p.estudio || '', maxLength: 60 }));
  campo('enlaceOficial', 'Link oficial del juego', el('input', { type: 'url', placeholder: 'https://', value: p.enlaceOficial || '' }));
  campo('fechaDemo', 'Fecha de la demo', el('input', { type: 'date', value: p.fechaDemo || '' }));
  campo('fechaLanzamiento', 'Fecha de lanzamiento', el('input', { type: 'date', value: p.fechaLanzamiento || '' }));
  if (['produccion', 'demo', 'qa', 'lanzamiento'].includes(p.etapa)) {
    campo('precioDemo', 'Precio de la demo (plata)', el('input', { type: 'number', min: 0, step: 0.0001, value: p.precioDemo }));
    campo('enlaceDemo', 'Enlace de la demo', el('input', { type: 'url', placeholder: 'https://', value: p.enlaceDemo || '' }));
    campo('demoHasta', 'Demo disponible hasta', el('input', { type: 'date', value: p.demoHasta || '' }));
  }
  if (['qa', 'lanzamiento'].includes(p.etapa)) {
    campo('precioJuego', 'Precio del juego (plata)', el('input', { type: 'number', min: 0, step: 0.0001, value: p.precioJuego }));
    campo('enlaceJuego', 'Enlace del juego', el('input', { type: 'url', placeholder: 'https://', value: p.enlaceJuego || '' }));
  }
  f.append(el('button', { type: 'submit', className: 'boton secundario', textContent: 'Guardar' }), af);
  f.addEventListener('submit', (ev) => { ev.preventDefault(); const cuerpo = { accion: 'editar', id: p.id }; for (const [k, ctl] of campos) cuerpo[k] = ctl.value; hacer(af, cuerpo, otra)(); });
  return el('div', {}, t, el('section', { className: 'tarjeta' }, f));
}

function secPublicaciones(p, otra) {
  const caja = el('div');
  const t = tarjeta('PUBLICAR NOVEDAD'); const an = aviso();
  const fn = el('form', { className: 'formulario' });
  const nTexto = el('textarea', { required: true, maxLength: 800, rows: 3, placeholder: '¿Qué hay de nuevo?' });
  const nImagen = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp' });
  const nAvisar = el('input', { type: 'checkbox', checked: true });
  fn.append(nTexto, el('label', {}, 'Imagen (opcional)', nImagen), el('label', { className: 'casilla' }, nAvisar, ' Avisar a quienes lo siguen'), el('button', { type: 'submit', className: 'boton', textContent: 'Publicar' }), an);
  fn.addEventListener('submit', async (ev) => {
    ev.preventDefault(); an.textContent = 'Publicando…';
    try { const imagen = nImagen.files[0] ? await subirImagen(p.id, nImagen.files[0]) : null; await api({ accion: 'comentar', id: p.id, tipo: 'novedad', texto: nTexto.value, imagen, avisar: nAvisar.checked }); otra(); }
    catch (err) { an.textContent = err.message; }
  });
  t.append(fn); caja.append(t);
  const lista = (titulo, filtro, vacio) => {
    const x = tarjeta(titulo); const a = aviso(); const items = p.comentarios.filter(filtro);
    if (!items.length) x.append(el('p', { className: 'sub', textContent: vacio }));
    for (const c of items) {
      x.append(el('div', { className: `comentario ${c.tipo}` },
        el('p', {}, el('strong', { textContent: c.quien }), TIPO_COMENTARIO[c.tipo] ? el('span', { className: 'estado pronto', textContent: TIPO_COMENTARIO[c.tipo] }) : null, el('span', { className: 'sub', textContent: ` · ${new Date(c.creado).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}` })),
        el('p', { textContent: c.texto }), c.imagen ? el('img', { className: 'comentario-imagen', src: c.imagen, alt: '', loading: 'lazy' }) : null,
        c.borrable ? el('div', { className: 'acciones' }, boton('Borrar', hacer(a, { accion: 'borrar-comentario', id: p.id, comentario: c.id }, otra))) : null));
    }
    x.append(a); return x;
  };
  caja.append(lista('TUS PUBLICACIONES', (c) => c.deEquipo, 'Aún no publicas novedades.'), lista('LO QUE DICEN LOS JUGADORES', (c) => !c.deEquipo, 'Aún no hay comentarios.'));
  return caja;
}

function secEquipo(p, otra) {
  const t = tarjeta('EQUIPO'); const a = aviso();
  const pendientes = (p.postulaciones || []).filter((y) => y.estado === 'pendiente');
  t.append(el('p', { className: 'etiqueta', textContent: `POSTULANTES (${pendientes.length})` }));
  if (!pendientes.length) t.append(el('p', { className: 'sub', textContent: p.abierto ? 'Nadie se ha postulado todavía.' : 'Abre tu equipo en Datos para recibir postulantes.' }));
  for (const x of pendientes) {
    t.append(el('div', { className: 'obra' }, el('p', {}, el('strong', { textContent: x.nombre }), x.rol ? ` · ${x.rol}` : ''), x.resumen ? el('p', { className: 'sub', textContent: x.resumen }) : null,
      el('div', { className: 'acciones' }, boton('Aceptar', hacer(a, { accion: 'decidir', id: p.id, usuario: x.id, aceptar: true }, otra)), boton('No', hacer(a, { accion: 'decidir', id: p.id, usuario: x.id, aceptar: false }, otra)))));
  }
  if (!CON_MERCADO.includes(p.etapa)) {
    const f = el('form', { className: 'formulario' }); const filas = [];
    f.append(el('p', { className: 'etiqueta', textContent: 'REPARTO DEL 75 %' }));
    for (const m of p.equipo) {
      const rol = el('input', { value: m.rol || '', maxLength: 30, 'aria-label': `Rol de ${m.nombre}` });
      const pct = el('input', { type: 'number', min: 0, max: 75, step: 0.0001, value: m.pct, 'aria-label': `Porcentaje de ${m.nombre}` });
      filas.push({ id: m.id, rol, pct });
      f.append(el('div', { className: 'acciones' }, el('strong', { textContent: m.nombre }), rol, pct, el('span', { textContent: '%' })));
    }
    f.append(el('button', { type: 'submit', className: 'boton secundario', textContent: 'Guardar equipo' }));
    f.addEventListener('submit', (ev) => { ev.preventDefault(); hacer(a, { accion: 'equipo', id: p.id, equipo: filas.map((x) => ({ id: x.id, rol: x.rol.value, pct: Number(x.pct.value) })) }, otra)(); });
    t.append(f);
  } else for (const m of p.equipo) t.append(el('p', {}, el('strong', { textContent: m.nombre }), ` · ${m.rol || 'Equipo'} · ${n2(m.pct)} %`));
  if (p.beta && p.beta.length) t.append(el('p', { className: 'sub', textContent: `Jugadores Beta: ${p.beta.join(', ')}` }));
  t.append(a);
  return t;
}

function secDatos(p, otra) {
  const t = tarjeta('DATOS DEL PROYECTO'); const a = aviso();
  const f2 = el('form', { className: 'formulario' }); const campos = [];
  const campo = (nombre, etiqueta, control) => { campos.push([nombre, control]); f2.append(el('label', {}, etiqueta, control)); };
  const abiertoBox = el('input', { type: 'checkbox', checked: p.abierto });
  const portada = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp' });
  if (p.portada) f2.append(el('img', { className: 'proyecto-portada', src: p.portada, alt: 'Portada actual' }));
  f2.append(el('label', {}, 'Portada', portada));
  campo('resumen', 'La idea en una frase', el('input', { value: p.resumen || '', maxLength: 160 }));
  campo('descripcion', 'Cómo se juega', el('textarea', { value: p.descripcion || '', maxLength: 1500, rows: 4 }));
  const gen = el('select'); for (const g of generos) gen.append(el('option', { value: g, textContent: g, selected: g === p.genero })); campo('genero', 'Género', gen);
  f2.append(el('label', { className: 'casilla' }, abiertoBox, ' Busco equipo'));
  campo('buscamos', 'Qué roles buscas', el('input', { value: p.buscamos || '', maxLength: 120 }));
  f2.append(el('button', { type: 'submit', className: 'boton secundario', textContent: 'Guardar' }), a);
  f2.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const cuerpo = { accion: 'editar', id: p.id, abierto: abiertoBox.checked };
    for (const [k, ctl] of campos) cuerpo[k] = ctl.value;
    if (!cuerpo.resumen) delete cuerpo.resumen;
    if (portada.files[0]) { a.textContent = 'Subiendo portada…'; try { cuerpo.portada = await subirImagen(p.id, portada.files[0]); } catch (err) { a.textContent = err.message; return; } }
    hacer(a, cuerpo, otra)();
  });
  t.append(f2);
  return t;
}

// Gestión de un proyecto: solo su creador y su equipo (los fundadores también entran).
let seccionGestion = 'publicaciones';
async function pintarGestion(id, chips) {
  const c = $('incubadora-cuerpo'); ocultarFilas();
  c.textContent = ''; c.append(el('p', { className: 'sub', textContent: 'Cargando…' }));
  let p; try { p = (await api(null, `?id=${id}`)).proyecto; } catch (err) { c.textContent = ''; c.append(el('p', { className: 'sub', textContent: err.message })); return; }
  if (!p.yo.equipo && !p.yo.fundador) { gestion = null; return pintarProyecto(id, chips); }
  const otra = () => pintarGestion(id, chips);
  const secciones = [['publicaciones', 'Publicaciones'], ['avances', 'Avances'], ...(p.yo.creador ? [['equipo', 'Equipo'], ['datos', 'Datos']] : [])];
  if (!secciones.some(([k]) => k === seccionGestion)) seccionGestion = 'publicaciones';
  c.textContent = '';
  c.append(el('div', { className: 'acciones' },
    boton('‹ Mis proyectos', () => { gestion = null; modo = 'mios'; abrirIncubadora(chips); }, 'boton secundario'),
    boton('Ver como jugador', () => { gestion = null; abierto = id; pintarProyecto(id, chips); }, 'boton secundario')));
  c.append(el('h2', { className: 'proyecto-titulo', textContent: p.titulo }), el('p', { className: 'sub', textContent: `${NOMBRE_ETAPA[p.etapa]} · ♥ ${p.likes} · ★ ${p.wishlist} · ⚡ ${p.hypes}${p.generado ? ` · ${monedas(p.generado)} generadas` : ''}` }));
  const fila = el('div', { className: 'chips', role: 'tablist', 'aria-label': 'Gestión del proyecto' }); c.append(fila);
  const cuerpo = el('div'); c.append(cuerpo);
  const ver = () => {
    chips(fila, secciones, seccionGestion, (v) => { seccionGestion = v; ver(); });
    cuerpo.textContent = '';
    cuerpo.append({ publicaciones: secPublicaciones, avances: secAvances, equipo: secEquipo, datos: secDatos }[seccionGestion](p, otra));
  };
  ver();
}

// Mis proyectos: lo que creaste o donde estás en el equipo, con lo pendiente de cada uno.
// Mercado de participaciones: todas las ventas abiertas de proyectos en demo, QA o lanzamiento,
// filtradas por proyecto, y tus participaciones para ponerlas a la venta.
let filtroMercado = '';
async function pintarMercado(chips) {
  const c = $('incubadora-cuerpo'); $('incubadora-etapas').classList.add('oculto');
  c.textContent = ''; c.append(el('p', { className: 'sub', textContent: 'Cargando…' }));
  let d; try { d = await api(null, '?mercado=1'); } catch (err) { c.textContent = ''; c.append(el('p', { className: 'sub', textContent: err.message })); return; }
  c.textContent = '';
  const otra = () => pintarMercado(chips);
  const a = aviso();
  const proyectos = d.proyectos || [];
  if (!proyectos.length) { c.append(tarjeta('MERCADO DE PARTICIPACIONES', el('p', { className: 'sub', textContent: 'El mercado abre cuando un proyecto llega a la demo. Aún no hay ninguno.' }))); return; }
  // Filtro por proyecto.
  const sel = el('select', { id: 'mercado-proyecto' }, el('option', { value: '', textContent: 'Todos los proyectos' }), ...proyectos.map((x) => el('option', { value: String(x.id), textContent: `${x.titulo} · ${NOMBRE_ETAPA[x.etapa]}`, selected: String(x.id) === filtroMercado })));
  sel.addEventListener('change', () => { filtroMercado = sel.value; otra(); });
  const filtra = (id) => !filtroMercado || String(id) === filtroMercado;
  const t = tarjeta('MERCADO DE PARTICIPACIONES', el('p', { className: 'sub', textContent: 'Compra parte de las ganancias de un juego en demo, QA o ya lanzado. El precio es por cada 1 %.' }), el('div', { className: 'filtros filtros-uno' }, el('label', {}, 'Proyecto', sel)));
  const ventas = d.ventas.filter((o) => filtra(o.proyecto));
  if (!ventas.length) t.append(el('p', { className: 'sub', textContent: 'No hay participaciones en venta.' }));
  for (const o of ventas) {
    const cant = el('input', { type: 'number', min: 0.0001, step: 0.0001, max: o.restante, value: o.restante, 'aria-label': `Porcentaje a comprar de ${o.titulo}` });
    const ver = el('a', { href: `/#incubadora-${o.proyecto}`, textContent: o.titulo });
    const fila = el('div', { className: 'obra mercado-fila' }, el('p', {}, el('strong', {}, ver), ` · ${NOMBRE_ETAPA[o.etapa]}`), el('p', { className: 'sub', textContent: `${n2(o.restante)} % a ${n2(o.precio)} de plata por 1 % · vende ${o.vendedor}` }));
    if (o.mia) fila.append(el('div', { className: 'acciones' }, boton('Quitar venta', hacer(a, { accion: 'cancelar-orden', id: o.proyecto, orden: o.id }, otra))));
    else if (d.cuenta) fila.append(el('div', { className: 'acciones' }, cant, boton('Comprar', () => hacer(a, { accion: 'comprar', id: o.proyecto, orden: o.id, pct: Number(cant.value) }, otra)())));
    t.append(fila);
  }
  t.append(a); c.append(t);
  // Tus participaciones: cuánto tienes y cuánto puedes vender.
  if (!d.cuenta) { c.append(tarjeta('TUS PARTICIPACIONES', el('p', { className: 'sub', textContent: 'Entra a tu cuenta para comprar y vender.' }))); return; }
  const mias = d.mias.filter((x) => filtra(x.proyecto));
  const tm = tarjeta('TUS PARTICIPACIONES'); const am = aviso();
  if (!mias.length) tm.append(el('p', { className: 'sub', textContent: 'Aún no tienes participaciones en estos proyectos.' }));
  for (const x of mias) {
    const pct = el('input', { type: 'number', min: 0.0001, step: 0.0001, max: x.libre, placeholder: '%', 'aria-label': `Porcentaje a vender de ${x.titulo}` });
    const precio = el('input', { type: 'number', min: 0.0001, step: 0.0001, placeholder: 'Monedas por 1 %', value: x.ultimoPrecio || '', 'aria-label': `Precio por 1 % de ${x.titulo}` });
    tm.append(el('div', { className: 'obra mercado-fila' },
      el('p', {}, el('strong', { textContent: x.titulo }), ` · ${n2(x.pct)} %${x.libre < x.pct ? ` (${n2(x.pct - x.libre)} % en venta)` : ''}`),
      el('p', { className: 'sub', textContent: `Último precio: ${x.ultimoPrecio !== null ? `${n2(x.ultimoPrecio)} por 1 %` : 'sin ventas aún'}` }),
      x.libre > 0 ? el('div', { className: 'acciones' }, pct, precio, boton('Vender', () => hacer(am, { accion: 'vender', id: x.proyecto, pct: Number(pct.value), precio: Number(precio.value) }, otra)())) : null));
  }
  tm.append(am); c.append(tm);
}

async function pintarMios(chips) {
  const c = $('incubadora-cuerpo'); $('incubadora-etapas').classList.add('oculto');
  c.textContent = ''; c.append(el('p', { className: 'sub', textContent: 'Cargando…' }));
  let d; try { d = await api(null, '?mios=1'); } catch (err) { c.textContent = ''; c.append(el('p', { className: 'sub', textContent: err.message })); return; }
  c.textContent = ''; generos = d.generos || generos;
  if (!d.cuenta) { c.append(tarjeta('MIS PROYECTOS', el('p', { className: 'sub', textContent: 'Entra a tu cuenta para crear y gestionar proyectos.' }))); return; }
  c.append(boton('+ Iniciar una idea', () => { c.textContent = ''; c.append(boton('‹ Volver', () => abrirIncubadora(chips), 'boton secundario volver-lista'), formularioIdea(chips, true)); }, 'boton iniciar-idea'));
  if (!d.proyectos.length) { c.append(tarjeta('MIS PROYECTOS', el('p', { className: 'sub', textContent: 'Aún no tienes proyectos. Inicia una idea o únete a un equipo.' }))); return; }
  for (const x of d.proyectos) {
    const pend = [x.postulantes && `${x.postulantes} ${x.postulantes === 1 ? 'postulante' : 'postulantes'}`, x.comentariosSemana && `${x.comentariosSemana} comentarios esta semana`].filter(Boolean);
    const t = el('section', { className: 'tarjeta mi-proyecto' },
      x.portada ? el('img', { className: 'proyecto-mini', src: x.portada, alt: '', loading: 'lazy' }) : null,
      el('p', { className: 'etiqueta', textContent: `${NOMBRE_ETAPA[x.etapa].toUpperCase()} · ${x.creador ? 'CREADOR' : (x.rol || 'EQUIPO').toUpperCase()}` }),
      el('h3', { className: 'proyecto-titulo', textContent: x.titulo }),
      el('p', { className: 'sub', textContent: `♥ ${x.likes} · ★ ${x.wishlist} · ⚡ ${x.hypes}${x.generado ? ` · ${monedas(x.generado)}` : ''}${x.fechaDemo ? ` · demo ${x.fechaDemo}` : ''}${x.fechaLanzamiento ? ` · lanzamiento ${x.fechaLanzamiento}` : ''}` }),
      pend.length ? el('p', { className: 'pendiente', textContent: pend.join(' · ') }) : null,
      el('div', { className: 'acciones' }, boton('Gestionar', () => { gestion = { id: x.id }; seccionGestion = x.postulantes && x.creador ? 'equipo' : 'publicaciones'; pintarGestion(x.id, chips); }, 'boton'), boton('Ver', () => { abierto = x.id; pintarProyecto(x.id, chips); })));
    c.append(t);
  }
}
const ocultarFilas = () => { $('incubadora-etapas').classList.add('oculto'); const m = $('incubadora-modo'); if (m) m.classList.add('oculto'); };

// Perfil › Apoyos: cuánto ganaste por cada juego que apoyaste y qué participaciones tienes.
export async function pintarApoyos() {
  const c = $('apoyos-cuerpo'); if (!c) return;
  c.textContent = '';
  if (!cuenta.actual()) { c.append(el('p', { className: 'sub', textContent: 'Entra a tu cuenta para ver tus apoyos.' })); return; }
  c.append(el('p', { className: 'sub', textContent: 'Cargando…' }));
  let d; try { d = await api(null); } catch (err) { c.textContent = ''; c.append(el('p', { className: 'sub', textContent: err.message })); return; }
  c.textContent = '';
  if (d.deseos && d.deseos.length) {
    c.append(el('p', { className: 'etiqueta', textContent: 'TU WISHLIST' }));
    for (const x of d.deseos) c.append(el('p', {}, el('strong', { textContent: x.titulo }), ` · ${NOMBRE_ETAPA[x.etapa] || ''}`));
  }
  if (!d.apoyos || !d.apoyos.length) { c.append(el('p', { className: 'sub', textContent: 'Aún no apoyas ningún juego. Da Hype en la Incubadora.' }), el('a', { href: '#incubadora', textContent: 'Ir a la Incubadora' })); return; }
  const tb = el('table', { className: 'tabla' });
  const h = tb.createTHead().insertRow(); for (const x of ['Juego', 'Tuyo', 'Ganado']) h.append(el('th', { textContent: x }));
  const cuerpo = tb.createTBody();
  for (const x of d.apoyos) { const tr = cuerpo.insertRow(); tr.insertCell().textContent = `${x.titulo || 'Juego'} · ${NOMBRE_ETAPA[x.etapa] || ''}`; tr.insertCell().textContent = `${n2(x.pct)} %`; tr.insertCell().textContent = monedas(x.ganado); }
  c.append(tb);
}
