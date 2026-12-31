// Buzón de cartas (/#buzon): escribirle al equipo de Génesis, con hasta 3 imágenes PNG o JPG, y la bandeja del equipo (Perfil › Equipo › Buzón).
// Antes de salir del teléfono, cada imagen se vuelve a dibujar más chica: así no lleva ubicación ni datos de la cámara. El servidor la revisa otra vez.
import { cuenta } from './genesis.js';
import { LIMITES, limpiarTexto, tipoDe, nombreSirve } from './buzon-reglas.js';

const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null && h !== false) n.append(h);
  return n;
};
const sub = (t) => el('p', { className: 'sub', textContent: t });
const etiqueta = (t) => el('p', { className: 'etiqueta', textContent: t });
const cuando = (x) => new Date(x).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const nuevaClave = () => (crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))).toString(16)));
const SOLO = 'Solo imágenes PNG, JPG o JPEG.';

async function pedir(ruta, cuerpo) {
  let r; try { r = await fetch(ruta, { headers: await cuenta.cabeceras(), ...(cuerpo ? { method: 'POST', body: JSON.stringify(cuerpo) } : {}) }); } catch (_) { throw new Error('Sin internet. Tu carta sigue aquí: inténtalo de nuevo.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.activo === false) throw new Error(j.error || 'No se pudo. Inténtalo de nuevo.');
  return j;
}
// Lo que usa la pantalla. En las pruebas se cambia por otro igual.
export const servidor = {
  mias: () => pedir('/api/creadores?carta=mias'),
  enviar: (x) => pedir('/api/creadores', { accion: 'carta-enviar', ...x }),
  lista: (estado, antes) => pedir('/api/creadores', { accion: 'carta-lista', estado, antes }),
  leida: (id, leida) => pedir('/api/creadores', { accion: 'carta-leida', id, leida }),
  borrar: (id) => pedir('/api/creadores', { accion: 'carta-borrar', id }),
  // La imagen llega con tu sesión, no con un enlace que se pueda pasar.
  async imagen(id, n) {
    const r = await fetch(`/api/creadores?carta=imagen&id=${id}&n=${n}`, { headers: await cuenta.cabeceras() });
    if (!r.ok) throw new Error('No se pudo abrir la imagen.'); return URL.createObjectURL(await r.blob());
  },
};

// ---------- Preparar una imagen: revisar que lo sea, hacerla chica y quitarle sus datos ----------
const aBlob = (c, tipo, q) => new Promise((ok) => { c.toBlob(ok, tipo, q); });
export async function prepararImagen(archivo) {
  if (!nombreSirve(archivo.name)) throw new Error(SOLO);
  const tipo = tipoDe(new Uint8Array(await archivo.slice(0, 4).arrayBuffer())); if (!tipo) throw new Error(SOLO);
  const url = URL.createObjectURL(archivo); const img = new Image();
  try {
    await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('Esa imagen no se pudo abrir.')); img.src = url; });
    let escala = Math.min(1, LIMITES.lado / Math.max(img.naturalWidth, img.naturalHeight));
    for (let k = 0; k < 6; k += 1) {
      const c = el('canvas', { width: Math.max(1, Math.round(img.naturalWidth * escala)), height: Math.max(1, Math.round(img.naturalHeight * escala)) });
      const g = c.getContext('2d'); if (!g) break; g.imageSmoothingQuality = 'high';
      if (tipo === 'png' && !k) { g.drawImage(img, 0, 0, c.width, c.height); const b = await aBlob(c, 'image/png'); if (b && b.size <= LIMITES.peso) return b; }
      g.globalCompositeOperation = 'source-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      for (const q of [0.86, 0.72, 0.58]) { const b = await aBlob(c, 'image/jpeg', q); if (b && b.type === 'image/jpeg' && b.size <= LIMITES.peso) return b; }
      escala *= 0.75;
    }
    throw new Error('Esa imagen no se pudo abrir.');
  } finally { URL.revokeObjectURL(url); }
}
const aBase64 = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(b); });

// ---------- Una carta: texto tal cual (nunca como código) y sus imágenes, que se piden al tocar ----------
function verGrande(src, alt) {
  const d = el('dialog', { className: 'carta-grande', 'aria-label': alt }, el('img', { src, alt }), el('button', { type: 'button', className: 'boton', textContent: 'Cerrar' }));
  d.addEventListener('click', () => d.close()); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
}
function imagenesDe(c, api) {
  const n = c.imagenes.length; if (!n) return null;
  const caja = el('div', { className: 'carta-imagenes' }); const aviso = el('p', { className: 'sub', role: 'status' });
  const b = el('button', { type: 'button', className: 'boton secundario', textContent: n === 1 ? 'Ver imagen' : `Ver ${n} imágenes` });
  b.addEventListener('click', async () => {
    b.disabled = true; aviso.textContent = 'Abriendo…';
    try {
      const urls = await Promise.all(c.imagenes.map((_, k) => api.imagen(c.id, k)));
      urls.forEach((src, k) => { const alt = `Imagen ${k + 1} de ${n}`; const v = el('button', { type: 'button', className: 'carta-mini', 'aria-label': `Ver grande: ${alt}` }, el('img', { src, alt: '', width: c.imagenes[k].w, height: c.imagenes[k].h })); v.addEventListener('click', () => verGrande(src, alt)); caja.append(v); });
      b.remove(); aviso.remove();
    } catch (err) { aviso.textContent = err.message; b.disabled = false; }
  });
  return el('div', {}, b, aviso, caja);
}
const texto = (c) => el('p', { className: 'carta-texto', textContent: c.texto });

// ---------- Lado del jugador ----------
function formulario(api, nino, enviada) {
  const imagenes = []; let clave = nuevaClave(); let ocupado = false;
  const area = el('textarea', { name: 'texto', required: true, minLength: LIMITES.min, maxLength: LIMITES.max, rows: 7 });
  const cuenta1 = el('span', { className: 'carta-cuenta', 'aria-hidden': 'true' }); const contar = () => { cuenta1.textContent = `${area.value.length} / ${LIMITES.max}`; };
  area.addEventListener('input', contar); contar();
  const aviso = el('p', { className: 'sub', role: 'status' }); const minis = el('ul', { className: 'carta-elegidas' });
  const entrada = el('input', { type: 'file', accept: 'image/png,image/jpeg,.png,.jpg,.jpeg', multiple: true, className: 'solo-lector', id: 'carta-archivos' });
  const agregar = el('label', { className: 'boton secundario carta-agregar', htmlFor: 'carta-archivos', textContent: 'Agregar imágenes' });
  const mandar = el('button', { type: 'submit', className: 'boton', textContent: 'Enviar carta' });
  const estado = () => { mandar.disabled = ocupado; entrada.disabled = ocupado || imagenes.length >= LIMITES.imagenes; agregar.classList.toggle('apagado', entrada.disabled); agregar.textContent = imagenes.length ? `Agregar imágenes (${imagenes.length} de ${LIMITES.imagenes})` : 'Agregar imágenes'; };
  const pintar = () => {
    minis.textContent = '';
    imagenes.forEach((x, k) => {
      const q = el('button', { type: 'button', textContent: '×', 'aria-label': `Quitar imagen ${k + 1}` });
      q.addEventListener('click', () => { if (ocupado) return; URL.revokeObjectURL(x.src); imagenes.splice(k, 1); aviso.textContent = ''; pintar(); entrada.focus({ preventScroll: true }); });
      minis.append(el('li', {}, el('img', { src: x.src, alt: `Imagen ${k + 1}` }), q));
    });
    estado();
  };
  entrada.addEventListener('change', async () => {
    const archivos = [...entrada.files]; entrada.value = ''; if (!archivos.length) return;
    const sobran = imagenes.length + archivos.length > LIMITES.imagenes; let error = ''; ocupado = true; estado(); aviso.textContent = 'Preparando…';
    for (const a of archivos) {
      if (imagenes.length >= LIMITES.imagenes) break;
      try { const b = await prepararImagen(a); imagenes.push({ b, src: URL.createObjectURL(b) }); } catch (err) { error = err.message; }
    }
    ocupado = false; aviso.textContent = error || (sobran ? `Caben hasta ${LIMITES.imagenes} imágenes por carta.` : ''); pintar();
  });
  const f = el('form', { className: 'formulario', autocomplete: 'off' }, el('label', {}, 'Tu carta', area), cuenta1,
    nino ? sub('Las cuentas de niño mandan solo texto.') : el('div', { className: 'carta-adjuntos' }, entrada, agregar, el('p', { className: 'sub', textContent: `Hasta ${LIMITES.imagenes}, en PNG, JPG o JPEG.` }), minis),
    mandar, aviso);
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); if (ocupado) return;
    const t = limpiarTexto(area.value); if (t.length < LIMITES.min) { aviso.textContent = 'Cuéntanos un poco más.'; area.focus(); return; }
    ocupado = true; area.readOnly = true; estado(); aviso.textContent = 'Enviando…';
    try {
      const r = await api.enviar({ clave, texto: t, imagenes: await Promise.all(imagenes.map((x) => aBase64(x.b))) });
      if (r.pendiente) throw new Error('El buzón todavía no abre. Vuelve pronto.');
      f.reset(); contar(); imagenes.splice(0).forEach((x) => URL.revokeObjectURL(x.src)); clave = nuevaClave();
      aviso.textContent = '¡Gracias! Tu carta ya está con el equipo.'; enviada();
    } catch (err) { aviso.textContent = err.message; }
    ocupado = false; area.readOnly = false; pintar();
  });
  estado(); return f;
}

let armado = null; // de quién es lo que está en pantalla: al volver al buzón no se pierde lo escrito
export async function pintarBuzon(caja, api = servidor, s = cuenta.actual()) {
  const quien = s ? (s.perfil || {}).id || 'cuenta' : '';
  if (armado === `${quien}` && caja.childElementCount && caja.dataset.listo) return;
  armado = quien; caja.textContent = ''; delete caja.dataset.listo;
  if (!s) {
    caja.append(el('section', { className: 'tarjeta' }, el('p', { textContent: 'Para escribirnos necesitas tu cuenta. Es gratis.' }), el('a', { className: 'boton', href: '/#perfil-cuenta', textContent: 'Entrar o crear cuenta' })));
    return;
  }
  caja.append(el('section', { className: 'tarjeta' }, sub('Cargando…')));
  let r; try { r = await api.mias(); } catch (err) { r = { error: err.message }; }
  if (armado !== quien) return; caja.textContent = '';
  if (r.error || r.pendiente) { caja.append(el('section', { className: 'tarjeta' }, sub(r.pendiente ? 'El buzón todavía no abre. Vuelve pronto.' : r.error))); return; }
  const lista = el('div', {}); const mias = el('section', { className: 'tarjeta', hidden: true }, etiqueta('TUS CARTAS'), lista);
  const pintar = (cartas) => { mias.hidden = !cartas.length; lista.textContent = ''; for (const c of cartas) lista.append(el('article', { className: 'obra carta' }, sub(cuando(c.creado)), texto(c), imagenesDe(c, api))); };
  caja.append(el('section', { className: 'tarjeta' }, el('p', { textContent: 'Cuéntanos cómo te ha ido en Génesis: qué te gustó, qué cambiarías y qué te gustaría ver.' }),
    formulario(api, r.nino, async () => { try { pintar((await api.mias()).cartas); } catch (_) { /* la carta sí salió */ } }),
    sub('Solo la leen el equipo de Génesis y tú. No pongas contraseñas.'), el('p', { className: 'sub' }, '¿Falló un juego? ', el('a', { href: '/#reportar', textContent: 'Reporta el error' }), '.')), mias);
  pintar(r.cartas); caja.dataset.listo = '1';
}

// ---------- Bandeja del equipo ----------
export function panelBuzon(api = servidor) {
  const t = el('section', { className: 'tarjeta' }, etiqueta('EQUIPO · BUZÓN DE CARTAS')); let estado = 'nueva'; let turno = 0;
  const chips = el('div', { className: 'chips', role: 'tablist', 'aria-label': 'Qué cartas ver' }); const lista = el('div', { 'aria-live': 'polite' });
  const vacia = () => sub(estado === 'nueva' ? 'No hay cartas nuevas.' : 'Aún no hay cartas leídas.');
  const fila = (c, fundador) => {
    const error = el('p', { className: 'sub', role: 'status' }); const botones = el('div', { className: 'acciones' });
    const nodo = el('article', { className: 'obra carta' }, el('p', { className: 'carta-de' }, c.de ? el('a', { href: `/jugador/?u=${c.de.id}`, textContent: c.de.nombre }) : el('strong', { textContent: 'Cuenta borrada' }), el('span', { className: 'sub', textContent: `${c.de && c.de.nino ? ' · cuenta de niño' : ''} · ${cuando(c.creado)}` })), texto(c), imagenesDe(c, api), botones, error);
    const boton = (txt, clase, f) => { const b = el('button', { type: 'button', className: `boton ${clase}`, textContent: txt }); b.addEventListener('click', f); return b; };
    const hacer = async (f) => { for (const b of botones.children) b.disabled = true; error.textContent = ''; try { await f(); nodo.remove(); if (!lista.querySelector('.carta')) cargar(); } catch (err) { error.textContent = err.message; for (const b of botones.children) b.disabled = false; } };
    const normales = () => {
      botones.textContent = ''; botones.append(boton(estado === 'nueva' ? 'Marcar como leída' : 'Volver a nuevas', 'secundario', () => hacer(() => api.leida(c.id, estado === 'nueva'))));
      if (fundador) botones.append(boton('Borrar', 'secundario', () => { botones.textContent = ''; error.textContent = '¿Borrar esta carta para siempre?'; const no = boton('No', 'secundario', () => { error.textContent = ''; normales(); }); botones.append(boton('Sí, borrar', '', () => hacer(() => api.borrar(c.id))), no); no.focus(); }));
    };
    normales(); return nodo;
  };
  const cargar = async (antes) => {
    const yo = turno += 1; if (!antes) { lista.textContent = ''; lista.append(sub('Cargando…')); }
    let r; try { r = await api.lista(estado, antes); } catch (err) { r = { error: err.message }; }
    if (yo !== turno) return; if (!antes) lista.textContent = '';
    if (r.error || r.pendiente) { lista.append(sub(r.pendiente ? 'Falta crear las tablas del buzón en la base.' : r.error)); return; }
    if (!r.cartas.length && !antes) { lista.append(vacia()); return; }
    for (const c of r.cartas) lista.append(fila(c, r.fundador));
    if (r.mas) { const b = el('button', { type: 'button', className: 'boton secundario', textContent: 'Ver más' }); b.addEventListener('click', () => { b.remove(); cargar(r.cartas[r.cartas.length - 1].creado); }); lista.append(b); }
  };
  const pintarChips = () => {
    chips.textContent = '';
    for (const [v, n] of [['nueva', 'Nuevas'], ['leida', 'Leídas']]) { const b = el('button', { type: 'button', className: `chip${v === estado ? ' activo' : ''}`, role: 'tab', 'aria-selected': String(v === estado), textContent: n }); b.addEventListener('click', () => { estado = v; pintarChips(); cargar(); }); chips.append(b); }
  };
  t.append(chips, lista); pintarChips(); cargar(); return t;
}
