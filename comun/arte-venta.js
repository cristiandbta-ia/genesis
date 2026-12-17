// Arte (JPG) y audio (MP3) a la venta: vender en Perfil › Creadores (desde nivel 16), comprar en Mercado › Bazar
// y revisar en Equipo. Del audio solo se oye una muestra de 30 segundos, sin botón de descarga.
import { cuenta } from './genesis.js';

const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null) n.append(h);
  return n;
};
async function api(ruta, cuerpo) {
  const r = await fetch(ruta, cuerpo ? { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify(cuerpo) } : { headers: await cuenta.cabeceras() });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error || 'No se pudo. Inténtalo de nuevo.');
  return j;
}
const MONEDAS = [['comun', 'Plata'], ['dorada', 'Monedas doradas'], ['diamante', 'Diamantes'], ['bq', 'BitQuest (BQ)']];
const nombreMoneda = (m) => ({ comun: 'de plata', dorada: 'doradas', diamante: 'diamantes', bq: 'BQ' }[m] || m);
// Plata y dorada se ven como ícono y número; diamantes y BQ siguen con su nombre.
const precioVisible = (n, m) => (m === 'comun' || m === 'dorada'
  ? el('span', { className: 'cifra-moneda' }, el('span', { className: m === 'dorada' ? 'ico-moneda dorada-mini' : 'ico-moneda', 'aria-hidden': 'true' }), el('b', { textContent: String(n) }), el('span', { className: 'solo-lector', textContent: ` ${nombreMoneda(m)}` }))
  : `${n} ${nombreMoneda(m)}`);
const duracion = (s) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '');
const ESTADO = { revision: 'En revisión del equipo', aprobada: 'A la venta', rechazada: 'Rechazada', retirada: 'Retirada' };

// Reproductor de la muestra: sin descarga, sin menú y se detiene a los 30 segundos.
export function reproductorMuestra(src, conCuenta = false) {
  const a = el('audio', { controls: true, preload: 'none' });
  a.setAttribute('controlsList', 'nodownload noplaybackrate'); a.addEventListener('contextmenu', (e) => e.preventDefault());
  a.addEventListener('timeupdate', () => { if (a.currentTime >= 30) { a.pause(); a.currentTime = 0; } });
  if (conCuenta) {
    // Para revisar obras que aún no están a la venta hace falta la cuenta: se pide con la sesión.
    (async () => { try { const r = await fetch(src, { headers: await cuenta.cabeceras() }); if (r.ok) a.src = URL.createObjectURL(await r.blob()); } catch (_) {} })();
  } else a.src = src;
  return a;
}
const vistaObra = (o, conCuenta = false) => (o.tipo === 'imagen'
  ? (o.imagen || o.ver ? el('img', { className: 'arte-img', src: o.imagen || o.ver, alt: o.nombre, loading: 'lazy', draggable: false }) : null)
  : el('div', { className: 'arte-audio' }, reproductorMuestra(o.muestra || o.ver, conCuenta), el('span', { className: 'sub', textContent: `Dura ${duracion(o.duracion)} · muestra de 30 s` })));

// ---------- Vender (Perfil › Creadores) ----------
export async function pintarVenderArte(idCaja = 'arte-vender') {
  const c = document.getElementById(idCaja); if (!c) return;
  c.textContent = '';
  if (!cuenta.actual()) return;
  let d; try { d = await api('/api/creadores?arte=mias'); } catch (_) { return; }
  if (!d || !d.activo || d.nino || !Array.isArray(d.obras)) return;
  const t = el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'VENDE TU ARTE Y AUDIO' }),
    el('p', { className: 'sub', textContent: 'Imágenes en JPG (Pegaso) y audios en MP3 (Nigromante). Cada copia es un coleccionable numerado (1/100) con tu nombre; si alguien revende una, recibes el 5 %.' }));
  c.append(t);
  if (d.nivel < d.nivelMinimo) { t.append(el('p', { textContent: `Se abre en el nivel ${d.nivelMinimo}. Vas en el nivel ${d.nivel}.` })); }
  else t.append(formularioArte(d.limites, idCaja, d.monedas));
  if (d.obras.length) {
    const lista = el('div', { className: 'arte-lista' });
    for (const o of d.obras) {
      const quitar = o.estado === 'aprobada' ? el('button', { type: 'button', className: 'boton secundario chico', textContent: 'Dejar de vender' }) : null;
      if (quitar) quitar.addEventListener('click', async () => { if (!confirm('¿Dejar de vender esta obra? Las copias vendidas siguen siendo de quien las compró.')) return; quitar.disabled = true; try { await api('/api/creadores', { accion: 'arte-retirar', id: o.id }); pintarVenderArte(idCaja); } catch (_) { quitar.disabled = false; } });
      lista.append(el('div', { className: 'arte-obra' }, vistaObra(o, true),
        el('strong', { textContent: o.nombre }),
        el('span', { className: 'sub', textContent: `${ESTADO[o.estado] || o.estado} · ${o.vendidas} de ${o.copias} vendidas · ${o.precio} ${nombreMoneda(o.moneda)}${o.estado === 'aprobada' ? ` · serie ${o.serie}` : ''}` }),
        o.nota ? el('span', { className: 'sub', textContent: `Nota del equipo: ${o.nota}` }) : null, quitar));
    }
    c.append(el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'TUS OBRAS A LA VENTA' }), lista));
  }
}

function formularioArte(limites, idCaja, permitidas) {
  const tipo = el('select', {}, el('option', { value: 'imagen', textContent: 'Imagen (JPG, hasta 5 MB)' }), el('option', { value: 'audio', textContent: 'Audio (MP3, hasta 10 MB y 5 min)' }));
  const archivo = el('input', { type: 'file', accept: '.jpg,.jpeg,image/jpeg' });
  const nombre = el('input', { maxLength: 40, required: true, placeholder: 'Nombre de la obra' });
  const desc = el('textarea', { maxLength: 300, rows: 2, placeholder: 'Descripción (opcional)' });
  const copias = el('input', { type: 'number', min: 1, max: 1000, value: 10, required: true });
  const moneda = el('select', {}, ...MONEDAS.filter(([v]) => !permitidas || permitidas.includes(v)).map(([v, t]) => el('option', { value: v, textContent: t })));
  const precio = el('input', { type: 'number', min: 0.0001, step: 'any', value: 5, required: true });
  const av = el('p', { className: 'sub', role: 'status' });
  tipo.addEventListener('change', () => { archivo.accept = tipo.value === 'imagen' ? '.jpg,.jpeg,image/jpeg' : '.mp3,audio/mpeg'; archivo.value = ''; });
  const medir = (f) => new Promise((ok) => { const a = new Audio(); a.preload = 'metadata'; a.onloadedmetadata = () => { ok(Math.round(a.duration)); URL.revokeObjectURL(a.src); }; a.onerror = () => ok(0); a.src = URL.createObjectURL(f); });
  const f = el('form', { className: 'formulario' },
    el('label', {}, '¿Qué vendes?', tipo), el('label', {}, 'Archivo', archivo), el('label', {}, 'Nombre', nombre), el('label', {}, 'Descripción', desc),
    el('label', {}, 'Ejemplares a la venta (1 = pieza única, legendaria)', copias), el('label', {}, 'Moneda', moneda), el('label', {}, 'Precio por ejemplar', precio),
    el('p', { className: 'sub', textContent: 'Sube solo obras tuyas. El equipo las revisa antes de ponerlas a la venta.' }),
    el('button', { type: 'submit', className: 'boton', textContent: 'Enviar a revisión' }), av);
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const a = archivo.files[0]; const L = limites[tipo.value];
    if (!a) { av.textContent = 'Elige el archivo.'; return; }
    const mime = a.type || (/\.jpe?g$/i.test(a.name) ? 'image/jpeg' : /\.mp3$/i.test(a.name) ? 'audio/mpeg' : '');
    if (mime !== L.mime) { av.textContent = tipo.value === 'imagen' ? 'Solo se aceptan imágenes JPG.' : 'Solo se aceptan audios MP3.'; return; }
    if (a.size > L.bytes) { av.textContent = `El archivo pesa más de ${L.bytes / 1024 / 1024} MB.`; return; }
    let dur = null;
    if (tipo.value === 'audio') { dur = await medir(a); if (!dur || dur > L.segundos) { av.textContent = dur ? 'El audio puede durar hasta 5 minutos.' : 'No se pudo leer el audio. Prueba con otro MP3.'; return; } }
    const boton = f.querySelector('button[type=submit]'); boton.disabled = true;
    try {
      av.textContent = 'Preparando…';
      const r = await api('/api/creadores', { accion: 'arte-subir', tipo: tipo.value, nombre: nombre.value, descripcion: desc.value, copias: Number(copias.value), moneda: moneda.value, precio: Number(precio.value), bytes: a.size, duracion: dur, mime });
      av.textContent = 'Subiendo el archivo…';
      const s = await fetch(r.subida, { method: 'PUT', headers: { 'Content-Type': mime, 'x-upsert': 'true' }, body: a });
      if (!s.ok) throw new Error('No se pudo subir el archivo. Inténtalo de nuevo.');
      await api('/api/creadores', { accion: 'arte-listo', id: r.id });
      av.textContent = 'Listo: tu obra está en revisión del equipo.';
      setTimeout(() => pintarVenderArte(idCaja), 1200);
    } catch (err) { av.textContent = err.message; boton.disabled = false; }
  });
  return f;
}

// ---------- Comprar (Mercado › Bazar) ----------
export async function pintarArteBazar(idCaja = 'arte-bazar') {
  const c = document.getElementById(idCaja); if (!c) return;
  let d; try { d = await api('/api/creadores?arte=1'); } catch (_) { d = null; }
  c.textContent = '';
  if (!d || !d.activo || !Array.isArray(d.obras) || !d.obras.length) return;
  const av = el('p', { className: 'sub', role: 'status' });
  const lista = el('div', { className: 'arte-lista' });
  for (const o of d.obras) {
    const quedan = o.copias - o.vendidas;
    const comprar = el('button', { type: 'button', className: 'boton chico', disabled: quedan <= 0 || !cuenta.actual() }, ...(quedan > 0 ? ['Comprar · ', precioVisible(o.precio, o.moneda)] : ['Agotada']));
    comprar.addEventListener('click', async () => {
      if (!confirm(`¿Comprar el ejemplar ${o.siguiente}/${o.copias} de «${o.nombre}» por ${o.precio} ${nombreMoneda(o.moneda)}?`)) return;
      comprar.disabled = true; av.textContent = 'Comprando…';
      try { const r = await api('/api/creadores', { accion: 'arte-comprar', id: o.id }); const k = (r && r.compra) || {}; av.textContent = `Ya es tuyo el ejemplar ${k.ejemplar || o.siguiente}/${o.copias} de «${o.nombre}» (${k.codigo || `${o.serie}-${o.siguiente}`}). Está en tu bolsa del Bazar.`; pintarArteBazar(idCaja); } catch (err) { av.textContent = err.message; comprar.disabled = false; }
    });
    lista.append(el('div', { className: 'arte-obra' }, vistaObra(o),
      el('strong', { textContent: o.nombre }),
      el('span', { className: 'sub' }, 'De ', el('a', { href: `/jugador/?u=${o.autor}`, textContent: o.autorNombre }), ` · ${o.tipo === 'imagen' ? 'Imagen' : 'Audio'} · quedan ${quedan} de ${o.copias}`),
      el('span', { className: 'sub arte-serie', textContent: quedan > 0 ? `Sigue el ejemplar ${o.siguiente}/${o.copias} · ${o.serie}-${o.siguiente}` : `Serie ${o.serie} completa` }),
      o.descripcion ? el('span', { textContent: o.descripcion }) : null, comprar));
  }
  c.append(el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'COLECCIONABLES · ARTE Y AUDIO' }),
    el('p', { className: 'sub', textContent: 'Cada ejemplar es único: lleva su número (1/100) y un código que lo liga a su autor. El autor conserva sus derechos y gana el 5 % cada vez que se revende.' }), lista, av));
}

// ---------- Revisar (Equipo › Obras) ----------
export function panelArteRevision(lista, alTerminar = () => {}) {
  const t = el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: 'EQUIPO · ARTE Y AUDIO POR REVISAR' }));
  if (!lista || !lista.length) { t.append(el('p', { className: 'sub', textContent: 'No hay arte ni audio por revisar.' })); return t; }
  for (const o of lista) {
    const av = el('p', { className: 'sub', role: 'status' });
    const nota = el('input', { maxLength: 200, placeholder: 'Nota si la rechazas (opcional)' });
    const boton = (texto, decision) => { const b = el('button', { type: 'button', className: `boton chico${decision === 'aprobar' ? '' : ' secundario'}`, textContent: texto }); b.addEventListener('click', async () => { b.disabled = true; try { await api('/api/creadores', { accion: 'arte-revisar', id: o.id, decision, nota: nota.value }); av.textContent = decision === 'aprobar' ? 'Aprobada: ya está a la venta.' : 'Rechazada.'; alTerminar(); } catch (err) { av.textContent = err.message; b.disabled = false; } }); return b; };
    t.append(el('div', { className: 'arte-obra' }, vistaObra({ ...o, muestra: o.ver }, true),
      el('strong', { textContent: o.nombre }),
      el('span', { className: 'sub', textContent: `De ${o.autorNombre} · ${o.tipo === 'imagen' ? 'Imagen' : `Audio de ${duracion(o.duracion)}`} · ${o.copias} copias a ${o.precio} ${nombreMoneda(o.moneda)}` }),
      o.descripcion ? el('span', { textContent: o.descripcion }) : null,
      el('span', { className: 'sub', textContent: 'Revisa que sea obra de quien la sube y que sea apta para todo Genesis.' }),
      nota, el('div', { className: 'acciones' }, boton('Aprobar', 'aprobar'), boton('Rechazar', 'rechazar')), av));
  }
  return t;
}
