// Genesis · perfil público de un jugador (/jugador/?u=<id>; sin ?u= muestra el tuyo).
// Arriba lo básico: nombre, nivel, rol, título, frase, intereses y fans. Después sus mejores logros,
// lo que vende, sus proyectos, sus publicaciones y quiénes lo siguen. Las cuentas de niño solo muestran su juego.
import { MAX_REDES } from './redes.js';
import { cuenta } from './genesis.js';
import { etiquetaDe, ROLES, PERSONAJES, INTERESES, etapaDe } from './progreso.js';
import { COLOR_DIFICULTAD, medalla } from './progreso-cliente.js';
import { tarjetaGamer } from './perfil-gamer.js';
import { reproductorMuestra } from './arte-venta.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null) n.append(h);
  return n;
};
async function api(cuerpo, ruta = '/api/progreso') {
  const r = await fetch(ruta, cuerpo ? { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify(cuerpo) } : { headers: await cuenta.cabeceras() });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error || 'No se pudo. Inténtalo de nuevo.');
  return j;
}
const tarjeta = (titulo, ...hijos) => el('section', { className: 'tarjeta' }, el('p', { className: 'etiqueta', textContent: titulo }), ...hijos);
const ETAPAS_INC = { idea: 'Idea', prototipo: 'Prototipo', produccion: 'Producción', demo: 'Demo', qa: 'QA', lanzamiento: 'Lanzamiento' };
const TIPO_PRODUCTO = { libro: 'Libro', juego: 'Juego', demo: 'Demo', participacion: 'Participación' };
const fecha = (x) => new Date(x).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
const moneda = (n) => el('span', { className: 'precio-moneda' }, el('span', { className: 'ico-moneda', 'aria-hidden': 'true' }), ` ${n}`);

let id = new URLSearchParams(location.search).get('u');

async function cargar() {
  const c = $('jugador');
  if (!id) {
    const p = cuenta.actual() ? await cuenta.perfil() : null;
    if (!p || !p.id) { c.textContent = ''; c.append(tarjeta('PERFIL', el('p', { textContent: 'Entra a tu cuenta para ver tu perfil público.' }), el('a', { className: 'boton', href: '/#perfil', textContent: 'Ir a mi cuenta' }))); return; }
    id = p.id; history.replaceState(null, '', `?u=${id}`);
  }
  let d;
  try { d = await api(null, `/api/progreso?publico=${encodeURIComponent(id)}`); } catch (err) { c.textContent = ''; c.append(tarjeta('PERFIL', el('p', { textContent: err.message }))); return; }
  if (!d.perfil) { c.textContent = ''; c.append(tarjeta('PERFIL', el('p', { textContent: d.error || 'El perfil no está disponible ahora.' }))); return; }
  pintar(d.perfil);
}

function pintar(p) {
  const c = $('jugador'); c.textContent = '';
  document.title = `${p.nombre} · Genesis`;
  const conCuenta = Boolean(cuenta.actual());
  // ---- Tarjeta gamer: avatar, nivel, fans, jugando ahora, más jugados, actividad y sobre mí ----
  const acciones = el('div', { className: 'acciones' }); const aviso = el('p', { className: 'sub', role: 'status' });
  if (p.mio) acciones.append(botonEditar(p));
  else if (conCuenta) {
    if (!p.nino) {
      const seguir = el('button', { type: 'button', className: p.sigo ? 'boton secundario' : 'boton', textContent: p.sigo ? 'Dejar de ser fan' : 'Hacerme fan' });
      seguir.addEventListener('click', async () => { seguir.disabled = true; try { await api({ accion: 'seguir', id: p.id, seguir: !p.sigo }); await cargar(); } catch (err) { aviso.textContent = err.message; seguir.disabled = false; } });
      acciones.append(seguir);
    }
    acciones.append(botonReportar(p, aviso));
  } else acciones.append(el('a', { className: 'boton secundario', href: '/#perfil', textContent: 'Entra para hacerte fan' }));
  c.append(tarjetaGamer(p, { acciones: el('div', {}, acciones, aviso), propio: p.mio }));
  // ---- Arte y audio en venta (Pegaso y Nigromante) ----
  if (p.arte && (p.arte.obras.length || p.arte.vendidas)) {
    const lista = el('div', { className: 'arte-lista' }, ...p.arte.obras.map((o) => el('div', { className: 'arte-obra' },
      o.tipo === 'imagen' ? (o.imagen ? el('img', { className: 'arte-img', src: o.imagen, alt: o.nombre, loading: 'lazy', draggable: false }) : null) : el('div', { className: 'arte-audio' }, reproductorMuestra(o.muestra), el('span', { className: 'sub', textContent: `Dura ${Math.floor(o.duracion / 60)}:${String(o.duracion % 60).padStart(2, '0')}` })),
      el('strong', { textContent: o.nombre }), el('span', { className: 'sub', textContent: `${o.vendidas} de ${o.copias} vendidas` }))));
    c.append(tarjeta('ARTE Y AUDIO EN VENTA', el('p', { textContent: `${p.arte.vendidas} ${p.arte.vendidas === 1 ? 'copia vendida' : 'copias vendidas'} en total.` }), lista, el('a', { className: 'boton secundario', href: '/#mercado-bazar', textContent: 'Comprar en el Bazar' })));
  }
  // ---- Equipo y clan ----
  if (!p.nino && p.grupos) {
    const linea = (tipo) => { const g = p.grupos[tipo]; return g ? `${g.nombre}${g.etiqueta ? ` [${g.etiqueta}]` : ''} · ${g.miembros}/${g.cupo}` : (tipo === 'equipo' ? 'Sin equipo' : 'Sin clan'); };
    const av = el('p', { className: 'sub', role: 'status' });
    const botones = el('div', { className: 'acciones' });
    const accion = (texto, cuerpo, ok) => { const b = el('button', { type: 'button', className: 'boton secundario', textContent: texto }); b.addEventListener('click', async () => { b.disabled = true; try { await api(cuerpo); av.textContent = ok; } catch (err) { av.textContent = err.message; b.disabled = false; } }); botones.append(b); };
    if (p.mio) botones.append(el('a', { className: 'boton secundario', href: '/#perfil-comunidad', textContent: 'Administrar equipo y clan' }));
    else if (conCuenta && p.misGrupos) {
      for (const tipo of ['equipo', 'clan']) {
        const mio = p.misGrupos[tipo]; const suyo = p.grupos[tipo]; const nombre = tipo === 'equipo' ? 'equipo' : 'clan';
        if (mio && mio.lider && !suyo) accion(`Invitar a mi ${nombre}`, { accion: 'grupo-invitar', grupo: mio.id, jugador: p.id }, 'Invitación enviada.');
        if (!mio && suyo && suyo.miembros < suyo.cupo) accion(`Pedir entrar a su ${nombre}`, { accion: 'grupo-pedir', grupo: suyo.id }, 'Solicitud enviada. Quien lidera decide.');
      }
    }
    c.append(tarjeta('EQUIPO Y CLAN', el('p', { textContent: `Equipo: ${linea('equipo')}` }), el('p', { textContent: `Clan: ${linea('clan')}` }), botones.childNodes.length ? botones : null, av));
  }
  // ---- Logros destacados ----
  if (p.logros.length) {
    const g = el('div', { className: 'coleccion' });
    for (const x of p.logros) {
      const d = el('div', { className: 'insignia alcanzada' }, medalla(x, true), el('strong', { textContent: x.nombre }), el('span', { className: 'logro', textContent: x.como }));
      d.style.setProperty('--color', COLOR_DIFICULTAD[x.dificultad] || 'var(--a1)');
      g.append(d);
    }
    c.append(tarjeta('LOGROS DESTACADOS', g));
  }
  if (p.nino) return;
  // ---- En venta ----
  if (p.productos.length) c.append(tarjeta('EN VENTA', el('ul', { className: 'perfil-lista' }, ...p.productos.map((x) => el('li', {}, el('a', { href: x.enlace, textContent: x.nombre }), ` · ${TIPO_PRODUCTO[x.tipo]} · `, moneda(x.precio))))));
  if (p.proyectos.length) c.append(Object.assign(tarjeta('PROYECTOS EN LA INCUBADORA', el('ul', { className: 'perfil-lista' }, ...p.proyectos.map((x) => el('li', {}, el('a', { href: `/#incubadora-${x.id}`, textContent: x.titulo }), ` · ${ETAPAS_INC[x.etapa] || x.etapa}`)))), { id: 'proyectos' }));
  // ---- Publicaciones ----
  const pubs = tarjeta('PUBLICACIONES');
  if (p.mio) {
    const texto = el('textarea', { maxLength: 280, rows: 3, placeholder: '¿Qué estás jugando o haciendo?', 'aria-label': 'Nueva publicación' });
    const av = el('p', { className: 'sub', role: 'status' });
    const f = el('form', { className: 'formulario' }, texto, el('button', { type: 'submit', className: 'boton', textContent: 'Publicar' }), av);
    f.addEventListener('submit', async (ev) => { ev.preventDefault(); av.textContent = 'Publicando…'; try { await api({ accion: 'publicar', texto: texto.value }); await cargar(); } catch (err) { av.textContent = err.message; } });
    pubs.append(f);
  }
  if (!p.publicaciones.length) pubs.append(el('p', { className: 'sub', textContent: p.mio ? 'Aún no publicas nada.' : 'Aún no publica nada.' }));
  for (const x of p.publicaciones) {
    const caja = el('div', { className: 'perfil-pub' }, el('p', { textContent: x.texto }), el('span', { className: 'sub', textContent: fecha(x.creado) }));
    if (p.mio || p.admin) {
      const b = el('button', { type: 'button', className: 'cuenta-mas', textContent: 'Borrar' });
      b.addEventListener('click', async () => { b.disabled = true; try { await api({ accion: 'borrar-publicacion', id: x.id }); await cargar(); } catch (_) { b.disabled = false; } });
      caja.append(b);
    }
    pubs.append(caja);
  }
  c.append(pubs);
  // ---- Fans ----
  if (p.fansNombres.length) c.append(tarjeta('FANS', el('div', { className: 'perfil-intereses' }, ...p.fansNombres.map((f) => el('a', { className: 'chip', href: `/jugador/?u=${f.id}`, textContent: f.nombre }))), p.fans > p.fansNombres.length ? el('p', { className: 'sub', textContent: `y ${p.fans - p.fansNombres.length} más` }) : null));
}

// Editar tu frase y tus intereses (las cuentas de niño solo eligen intereses).
function botonEditar(p) {
  const b = el('button', { type: 'button', className: 'boton secundario', textContent: 'Editar mi perfil' });
  b.addEventListener('click', () => {
    if (document.querySelector('.perfil-editar')) return;
    const bio = el('input', { maxLength: 160, value: p.bio || '', placeholder: 'Tu frase favorita' });
    const cajas = INTERESES.map(([k, x]) => { const i = el('input', { type: 'checkbox', value: k, checked: p.intereses.includes(k) }); return [i, el('label', { className: 'casilla' }, i, ` ${x}`)]; });
    const av = el('p', { className: 'sub', role: 'status' });
    const redes = Array.from({ length: MAX_REDES }, (_, k) => el('input', { type: 'text', inputMode: 'url', autocapitalize: 'off', maxLength: 200, value: (p.redes || [])[k] || '', placeholder: k ? 'Otro enlace (opcional)' : 'https://www.youtube.com/@tucanal', 'aria-label': `Red social ${k + 1}` }));
    const f = el('form', { className: 'formulario perfil-editar' },
      p.nino ? null : el('label', {}, 'Tu frase favorita', bio),
      p.nino ? null : el('p', { className: 'sub', textContent: 'Tus redes sociales, si quieres mostrarlas (hasta 5 enlaces)' }),
      p.nino ? null : el('div', { className: 'perfil-redes' }, ...redes),
      el('p', { className: 'sub', textContent: 'Tus intereses (hasta 6)' }), el('div', { className: 'perfil-casillas' }, ...cajas.map(([, l]) => l)),
      el('button', { type: 'submit', className: 'boton', textContent: 'Guardar' }), av);
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const elegidos = cajas.filter(([i]) => i.checked).map(([i]) => i.value);
      if (elegidos.length > 6) { av.textContent = 'Elige hasta 6.'; return; }
      av.textContent = 'Guardando…';
      try { await api({ accion: 'perfil-editar', intereses: elegidos, ...(p.nino ? {} : { bio: bio.value, redes: redes.map((i) => i.value) }) }); await cargar(); } catch (err) { av.textContent = err.message; }
    });
    // Justo debajo de los botones, a la vista (antes quedaba al final de la tarjeta y no se veía).
    (b.parentElement || b).after(f);
    if (f.scrollIntoView) f.scrollIntoView({ behavior: 'smooth', block: 'center' });
    (p.nino ? cajas[0][0] : bio).focus({ preventScroll: true });
  });
  return b;
}

// Reportar la conducta de este jugador: llega al equipo en Perfil › Equipo › Errores › Conducta.
function botonReportar(p, aviso) {
  const b = el('button', { type: 'button', className: 'boton secundario', textContent: 'Reportar conducta' });
  b.addEventListener('click', () => {
    if (document.querySelector('.perfil-reporte')) return;
    const texto = el('textarea', { maxLength: 600, rows: 3, placeholder: '¿Qué pasó? (mínimo 10 letras)', 'aria-label': 'Qué pasó' });
    const f = el('form', { className: 'formulario perfil-reporte' }, texto, el('button', { type: 'submit', className: 'boton', textContent: 'Enviar al equipo' }));
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault(); aviso.textContent = 'Enviando…';
      try { await api({ accion: 'reportar', juego: 'conducta', sobre: p.id, texto: texto.value }); f.remove(); aviso.textContent = 'Gracias. El equipo lo va a revisar.'; } catch (err) { aviso.textContent = err.message; }
    });
    (b.parentElement || b).after(f);
    if (f.scrollIntoView) f.scrollIntoView({ behavior: 'smooth', block: 'center' });
    texto.focus({ preventScroll: true });
  });
  return b;
}

cargar();
