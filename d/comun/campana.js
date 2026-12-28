// Avisos: la campana de la barra y su lista. Hoy avisa de seguidores nuevos, con «Ver perfil» y «Seguir».
// Los datos salen de /api/progreso?avisos=1 (api/_lib/avisos.js). Solo con cuenta; las cuentas de niño no la tienen.
import { cuenta, esNinos } from './genesis.js';
import { avatarSVG } from './avatar.js';
import { aviso } from './avisos.js';
import { hace, textoConexion } from './conexion.js';
import { pedirProgreso, verAqui, vistosAqui } from './presencia.js';
import { ICONO_CAMPANA, ICONO_SEGUIR, conIcono } from './iconos-persona.js';

const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'role' || k.includes('-')) n.setAttribute(k, v); else n[k] = v; }
  for (const h of hijos) if (h != null) n.append(h);
  return n;
};

// Un aviso: { id, nombre, nivel, avatar, fecha, nuevo, sigo, linea }. seguir(id) es una promesa.
export function filaAviso(x, { seguir }) {
  const cara = el('span', { className: `cara-mini${x.linea && x.linea.enLinea ? ' en-linea' : ''}`, 'aria-hidden': 'true' }); cara.innerHTML = avatarSVG(x.avatar, x.id);
  const con = textoConexion(x.linea);
  const texto = el('div', { className: 'aviso-quien' },
    el('p', {}, el('strong', { textContent: x.nombre }), ' te sigue'),
    el('p', { className: 'sub', textContent: `${hace(Date.now() - Date.parse(x.fecha)).replace('h', 'H')} · Nivel ${x.nivel}` }),
    con ? el('p', { className: `sub conexion${x.linea.enLinea ? ' activa' : ''}`, textContent: con }) : null);
  const error = el('p', { className: 'sub', role: 'status' });
  const botones = el('div', { className: 'aviso-botones' }, el('a', { className: 'boton secundario', href: `/jugador/?u=${x.id}`, textContent: 'Ver perfil', 'aria-label': `Ver el perfil de ${x.nombre}` }));
  const amigos = () => el('span', { className: 'aviso-amigos', textContent: 'Ya son amigos' });
  if (x.sigo) botones.append(amigos());
  else {
    const b = conIcono(el('button', { type: 'button', className: 'boton con-icono', 'aria-label': `Seguir a ${x.nombre}` }), ICONO_SEGUIR, 'Seguir');
    b.addEventListener('click', async () => { b.disabled = true; error.textContent = ''; try { await seguir(x.id); x.sigo = true; b.replaceWith(amigos()); } catch (err) { error.textContent = err.message; b.disabled = false; } });
    botones.append(b);
  }
  return el('li', { className: x.nuevo ? 'nuevo' : '' }, cara, texto, botones, error);
}
export function listaAvisos(avisos, opciones) {
  if (!avisos.length) return el('div', { className: 'amigos-vacio' }, el('p', { textContent: 'Aún no hay avisos.' }), el('p', { className: 'sub', textContent: 'Cuando alguien te siga, lo verás aquí.' }));
  return el('ul', { className: 'avisos-lista' }, ...avisos.map((x) => filaAviso(x, opciones)));
}

let boton = null; let panel = null; let anunciados = 0;
function cifra(n) {
  if (!boton) return;
  const c = boton.querySelector('b'); c.textContent = n > 99 ? '99+' : String(n); c.hidden = !n;
  boton.setAttribute('aria-label', n ? `Avisos: ${n} ${n === 1 ? 'nuevo' : 'nuevos'}` : 'Avisos');
}
function cerrar(foco = true) { if (!panel) return; panel.remove(); panel = null; boton.setAttribute('aria-expanded', 'false'); document.removeEventListener('click', fuera, true); document.removeEventListener('keydown', tecla); if (foco) boton.focus({ preventScroll: true }); }
const fuera = (ev) => { if (panel && !panel.contains(ev.target) && !boton.contains(ev.target)) cerrar(false); };
const tecla = (ev) => { if (ev.key === 'Escape') cerrar(); };

async function abrir() {
  if (panel) { cerrar(); return; }
  const cuerpo = el('div', {}, el('p', { className: 'sub', role: 'status', textContent: 'Cargando avisos…' }));
  const x = el('button', { type: 'button', className: 'avisos-cerrar', textContent: '×', 'aria-label': 'Cerrar avisos' }); x.addEventListener('click', () => cerrar());
  panel = el('section', { className: 'avisos-panel', id: 'avisos-panel', role: 'dialog', 'aria-label': 'Avisos' }, el('div', { className: 'avisos-titulo' }, el('h2', { className: 'etiqueta', textContent: 'AVISOS' }), x), cuerpo);
  boton.closest('.barra').append(panel); boton.setAttribute('aria-expanded', 'true');
  document.addEventListener('click', fuera, true); document.addEventListener('keydown', tecla); x.focus({ preventScroll: true });
  const este = panel; const desde = vistosAqui();
  try {
    const j = await pedirProgreso(null, `/api/progreso?avisos=1${desde ? `&desde=${encodeURIComponent(desde)}` : ''}`);
    if (panel !== este) return;
    if (!j.activo || !j.avisos) throw new Error('Los avisos no están disponibles ahora.');
    cuerpo.textContent = ''; cuerpo.append(listaAvisos(j.avisos, { seguir: (id) => pedirProgreso({ accion: 'seguir', id, seguir: true }) }));
    cifra(0); anunciados = 0; verAqui(); pedirProgreso({ accion: 'avisos-vistos' }).catch(() => {});
  } catch (err) { if (panel === este) { cuerpo.textContent = ''; cuerpo.append(el('p', { className: 'sub', role: 'status', textContent: err.message })); } }
}

// Solo en las páginas con la barra nueva.
export function ponerCampana() {
  const hud = document.querySelector('.barra .hud'); const conCuenta = Boolean(cuenta.actual()) && !esNinos();
  if (!hud || !document.querySelector('.barra .marca-palabra')) return;
  if (!conCuenta) { if (boton) { cerrar(false); boton.remove(); boton = null; } return; }
  if (boton && boton.isConnected) return;
  boton = el('button', { type: 'button', className: 'campana', 'aria-label': 'Avisos', 'aria-expanded': 'false' }); boton.innerHTML = ICONO_CAMPANA; boton.append(el('b', { hidden: true }));
  boton.addEventListener('click', abrir); hud.before(boton);
}
if (typeof window !== 'undefined') window.addEventListener('genesis:avisos', (ev) => {
  const n = (ev.detail || {}).nuevos || 0; ponerCampana(); if (panel) return; cifra(n);
  if (n > anunciados && boton) { let ya = 0; try { ya = Number(sessionStorage.getItem('genesis.avisos-dichos')) || 0; sessionStorage.setItem('genesis.avisos-dichos', String(n)); } catch (_) {} if (n > ya) aviso(n === 1 ? 'Tienes un seguidor nuevo' : `Tienes ${n} seguidores nuevos`, { tipo: 'insignia', icono: '♥' }); }
  anunciados = n;
});
