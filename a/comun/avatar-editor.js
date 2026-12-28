// Editor de avatar: vista en vivo y, por cada parte, su estilo (‹ ›) y su paleta de colores.
// Guarda en tu cuenta con { accion: 'avatar' } en /api/progreso.
import { cuenta } from './genesis.js';
import { PARTES, avatarSVG, normalizar, alAzar, paletaDe, propiosDe } from './avatar.js';
import { dibujoObjeto } from './dibujo-objeto.js';
import { nombreRareza, NIVEL_MAX } from './armas.js';
import { armaSVG } from './armas-dibujo.js';

const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null) n.append(h);
  return n;
};

// Guarda tu avatar en tu cuenta y devuelve el que quedó (el servidor revisa cada pieza).
export async function guardarAvatar(cfg) {
  const r = await fetch('/api/progreso', { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify({ accion: 'avatar', avatar: cfg }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok) throw new Error(j.error || 'No se pudo guardar. Inténtalo de nuevo.');
  return j.avatar;
}

// viva: tu avatar en 3D (comun/perfil3d/escena.js), si está puesto en el Perfil; se ve junto al dibujo mientras lo cambias.
export function abrirEditorAvatar(actual, id, alGuardar = () => {}, viva = null) {
  if (document.querySelector('.avatar-editor')) return;
  let cfg = normalizar(actual, id);
  const dibujo = el('div', { className: 'avatar-plano' });
  const vista = el('div', { className: 'avatar-vista' }, dibujo);
  let puesto = null; // lo que la figura en 3D trae puesto
  const filas = el('div', { className: 'avatar-filas' });
  const aviso = el('p', { className: 'sub', role: 'status' });
  const pintar = () => {
    dibujo.innerHTML = avatarSVG(cfg, id);
    if (viva && puesto !== cfg) { puesto = cfg; viva.viste(cfg, id); }
    filas.textContent = '';
    for (const parte of PARTES) {
      const fila = el('div', { className: 'avatar-fila' }, el('p', { className: 'etiqueta', textContent: parte.nombre.toUpperCase() }));
      if (parte.estilos) {
        const n = parte.estilos.length; const k = cfg[parte.estilo];
        const mover = (d) => { cfg = normalizar({ ...cfg, [parte.estilo]: (k + d + n) % n }, id); pintar(); };
        const menos = el('button', { type: 'button', className: 'avatar-flecha', 'aria-label': `${parte.nombre} anterior`, textContent: '‹' });
        const mas = el('button', { type: 'button', className: 'avatar-flecha', 'aria-label': `${parte.nombre} siguiente`, textContent: '›' });
        menos.addEventListener('click', () => mover(-1)); mas.addEventListener('click', () => mover(1));
        fila.append(el('div', { className: 'avatar-estilo' }, menos, el('span', { textContent: `${parte.estilos[k]} · ${k + 1}/${n}` }), mas));
      }
      if (parte.paleta) {
        const paleta = paletaDe(parte, cfg); const propios = propiosDe(parte.id, cfg); // la túnica y el amuleto traen sus colores, con nombre
        const tonos = el('div', { className: 'avatar-tonos', role: 'radiogroup', 'aria-label': `Color de ${parte.nombre.toLowerCase()}` });
        tonos.style.setProperty('--cols', String(paleta.length > 5 ? Math.ceil(paleta.length / 2) : paleta.length)); // dos filas parejas; una si son pocos
        paleta.forEach((color, k) => {
          const b = el('button', { type: 'button', className: `avatar-tono${cfg[parte.color] === k ? ' elegido' : ''}`, role: 'radio', 'aria-checked': String(cfg[parte.color] === k), 'aria-label': propios ? `Color ${propios[k][0]}` : `Color ${k + 1}` });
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
  const cerrar = (final = actual) => { if (viva) { viva.devuelve(); viva.viste(final, id); } capa.remove(); };
  azar.addEventListener('click', () => { cfg = normalizar(alAzar(), id); pintar(); });
  cancelar.addEventListener('click', () => cerrar());
  capa.addEventListener('click', (ev) => { if (ev.target === capa) cerrar(); });
  guardar.addEventListener('click', async () => {
    guardar.disabled = true; aviso.textContent = 'Guardando…';
    try {
      const puesta = await guardarAvatar(cfg);
      alGuardar(puesta); cerrar(puesta);
    } catch (err) { aviso.textContent = err.message; guardar.disabled = false; }
  });
  document.body.append(capa);
  if (viva) viva.presta(vista);
  pintar();
  guardar.focus({ preventScroll: true }); capa.querySelector('.avatar-panel').scrollTop = 0;
}

// Editor de la vitrina del perfil: la repisa (6 lugares para objetos decorativos) o el arma.
// Lee tus objetos de /api/progreso y guarda con { accion: 'vitrina' }. Solo se pueden poner objetos que tienes.
export async function abrirEditorVitrina(tipo, alGuardar = () => {}) {
  if (document.querySelector('.avatar-editor')) return;
  const repisa = tipo === 'repisa';
  const cuerpo = el('div', { className: 'vitrina-cuerpo' }, el('p', { className: 'sub', textContent: 'Cargando tus objetos…' }));
  const aviso = el('p', { className: 'sub', role: 'status' });
  const cancelar = el('button', { type: 'button', className: 'boton secundario', textContent: 'Cancelar' });
  const guardar = el('button', { type: 'button', className: 'boton', textContent: 'Guardar', disabled: true });
  const capa = el('div', { className: 'avatar-editor', role: 'dialog', 'aria-modal': 'true', 'aria-label': repisa ? 'Editar repisa' : 'Editar arma' },
    el('div', { className: 'avatar-panel tarjeta' },
      el('p', { className: 'etiqueta', textContent: repisa ? 'TU REPISA' : 'TU ARMA' }), cuerpo,
      el('div', { className: 'acciones' }, cancelar, guardar), aviso));
  const cerrar = () => capa.remove();
  cancelar.addEventListener('click', cerrar);
  capa.addEventListener('click', (ev) => { if (ev.target === capa) cerrar(); });
  document.body.append(capa);

  let datos;
  try {
    const r = await fetch('/api/progreso', { headers: await cuenta.cabeceras() });
    datos = await r.json();
    if (!r.ok || !datos.vitrina) throw new Error();
  } catch (_) { cuerpo.textContent = ''; cuerpo.append(el('p', { className: 'sub', textContent: 'No se pudieron cargar tus objetos. Inténtalo de nuevo.' })); return; }
  const sigue = datos.armaSiguiente; const mios = repisa ? datos.inventario.decorativos : datos.inventario.armas;
  let deco = datos.vitrina.decoracion.map((o) => (o ? o.id : null));
  let arma = datos.vitrina.arma ? datos.vitrina.arma.id : null;
  let lugar = 0;
  const porId = (id) => mios.find((o) => o.id === id);
  const pintar = () => {
    cuerpo.textContent = '';
    if (repisa) {
      cuerpo.append(el('div', { className: 'vitrina-huecos' }, ...deco.map((id, k) => {
        const o = porId(id);
        const b = el('button', { type: 'button', className: `vitrina-hueco${k === lugar ? ' elegido' : ''}`, 'aria-label': o ? `Lugar ${k + 1}: ${o.nombre}` : `Lugar ${k + 1}: vacío`, textContent: o && !o.dibujo ? o.icono : '' });
        if (o && o.dibujo) b.innerHTML = dibujoObjeto(o.dibujo, 46);
        b.addEventListener('click', () => { lugar = k; pintar(); });
        return b;
      })));
      const quitar = el('button', { type: 'button', className: 'boton secundario chico', textContent: 'Vaciar este lugar', disabled: !deco[lugar] });
      quitar.addEventListener('click', () => { deco[lugar] = null; pintar(); });
      cuerpo.append(quitar);
    } else {
      const o = porId(arma);
      const ve = el('p', { className: 'vitrina-actual vitrina-arma' }); ve.innerHTML = (o && armaSVG(o.id, o.nivel)) || ''; ve.append(el('strong', { textContent: o ? o.nombre : 'Sin arma' })); if (o) ve.append(el('span', { className: 'sub', textContent: `${nombreRareza(o.rareza)} · Nivel ${o.nivel} de ${NIVEL_MAX}` })); cuerpo.append(ve);
      if (arma) { const q = el('button', { type: 'button', className: 'boton secundario chico', textContent: 'Quitar arma' }); q.addEventListener('click', () => { arma = null; pintar(); }); cuerpo.append(q); }
    }
    cuerpo.append(el('p', { className: 'etiqueta', textContent: repisa ? 'TUS OBJETOS DECORATIVOS' : 'TUS ARMAS' }));
    if (!mios.length) {
      cuerpo.append(el('p', { className: 'sub', textContent: repisa ? 'Aún no tienes objetos. Se ganan en los juegos, como Querencia y Persever Z.' : sigue ? `Aún no tienes armas. ${sigue.nombre}: ${sigue.como} Llevas ${sigue.llevas}.` : 'Aún no tienes armas.' }));
      return;
    }
    cuerpo.append(el('div', { className: 'vitrina-objetos' }, ...mios.map((o) => {
      const puesto = repisa ? deco.includes(o.id) : arma === o.id;
      const b = el('button', { type: 'button', className: `vitrina-objeto${puesto ? ' elegido' : ''}`, title: o.descripcion || o.nombre, textContent: o.dibujo || !repisa ? ` ${o.nombre}` : `${o.icono} ${o.nombre}` });
      if (!repisa) { const d = el('span', { className: 'vitrina-dibujo' }); d.innerHTML = armaSVG(o.id, o.nivel) || o.icono; b.prepend(d); b.setAttribute('aria-pressed', String(puesto)); }
      if (o.dibujo) { const d = el('span', { className: 'vitrina-dibujo' }); d.innerHTML = dibujoObjeto(o.dibujo, 34); b.prepend(d); }
      b.addEventListener('click', () => {
        if (repisa) { deco = deco.map((x) => (x === o.id ? null : x)); deco[lugar] = o.id; lugar = Math.min(5, lugar + 1); } else arma = o.id;
        guardar.disabled = false; pintar();
      });
      return b;
    })));
  };
  cuerpo.addEventListener('click', () => { guardar.disabled = !mios.length; });
  pintar();
  guardar.addEventListener('click', async () => {
    guardar.disabled = true; aviso.textContent = 'Guardando…';
    try {
      const r = await fetch('/api/progreso', { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify(repisa ? { accion: 'vitrina', parte: 'repisa', decoracion: deco } : { accion: 'vitrina', parte: 'arma', arma }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || 'No se pudo guardar. Inténtalo de nuevo.');
      alGuardar(j.vitrina, j.prueba); cerrar();
    } catch (err) { aviso.textContent = err.message; guardar.disabled = false; }
  });
}
