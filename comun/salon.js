// Genesis · el salón: pestañas Salón, Gran Tabla, Repeticiones y Perfil.
import { bolsa, dorada, repeticiones, enlaceRepeticion, cuenta, estadisticas, fechaLocal } from './genesis.js';
import { banner } from './anuncios.js';
import { JUEGOS, juegoPorId, juegoDelDia } from '../juegos/catalogo.js';

const $ = (x) => document.getElementById(x);
const el = (tag, props = {}, ...hijos) => { const n = document.createElement(tag); Object.assign(n, props); for (const h of hijos) n.append(h); return n; };
const nombreDe = (id) => (juegoPorId(id) || { nombre: id }).nombre;

// ---------- Pestañas ----------
const PESTANAS = ['salon', 'tabla', 'repeticiones', 'perfil'];
const alAbrir = { tabla: () => cargarTabla(), repeticiones: () => pintarRepeticiones(), perfil: () => pintarNumeros() };
function mostrar() {
  const p = PESTANAS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'salon';
  for (const x of PESTANAS) $(x).classList.toggle('oculto', x !== p);
  document.querySelectorAll('nav.menu a').forEach((a) => { const activo = a.dataset.pestana === p; a.classList.toggle('activo', activo); if (activo) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  window.scrollTo(0, 0);
  if (alAbrir[p]) alAbrir[p]();
}
window.addEventListener('hashchange', mostrar);

// ---------- Salón ----------
const ARTE = {
  fichas: '<circle cx="32" cy="34" r="9" fill="var(--a1)"/><rect x="29" y="29" width="6" height="10" fill="var(--pantalla)"/><rect x="18" y="44" width="28" height="6" fill="var(--a2)"/>',
  salto: '<rect x="18" y="30" width="8" height="12" fill="var(--a2)"/><rect x="36" y="38" width="8" height="12" fill="var(--a1)"/><rect x="12" y="50" width="40" height="2" fill="var(--a2)"/>',
  torre: '<rect x="20" y="44" width="24" height="6" fill="var(--a1)"/><rect x="22" y="37" width="20" height="6" fill="var(--a2)"/><rect x="24" y="30" width="16" height="6" fill="var(--acento)"/><rect x="26" y="24" width="14" height="5" fill="var(--a3)"/>',
  meteoros: '<rect x="36" y="26" width="10" height="10" fill="var(--a3)"/><rect x="30" y="38" width="2" height="6" fill="var(--acento)"/><path d="M31 40 L39 52 L23 52 Z" fill="var(--a1)"/>',
  ritmo: '<rect x="16" y="28" width="10" height="4" fill="var(--a1)"/><rect x="28" y="36" width="10" height="4" fill="var(--a2)"/><rect x="40" y="30" width="10" height="4" fill="var(--acento)"/><rect x="14" y="46" width="38" height="2" fill="var(--tinta)"/>',
};
function maquina(j) {
  const a = el('a', { className: 'maquina', href: `/juegos/${j.id}/` });
  a.innerHTML = `<svg width="64" height="88" viewBox="0 0 64 88" aria-hidden="true"><rect x="6" y="0" width="52" height="88" rx="4" fill="var(${j.color})"/><rect x="10" y="4" width="44" height="12" fill="var(--pantalla)"/><rect x="12" y="20" width="40" height="36" fill="var(--pantalla)"/>${ARTE[j.id] || ''}<circle cx="22" cy="66" r="4" fill="var(--tinta)"/><circle cx="40" cy="66" r="3" fill="var(--pantalla)"/><circle cx="48" cy="66" r="3" fill="var(--pantalla)"/></svg>`;
  a.append(el('span', { className: 'nombre', textContent: j.nombre }), el('span', { className: 'genero', textContent: j.genero }), el('span', { className: 'costo', textContent: '1 moneda' }));
  return a;
}
function pintarSalon() {
  $('saldo').textContent = `${bolsa().saldo} monedas`;
  const hoy = juegoDelDia(fechaLocal());
  $('t-reto').textContent = `RETO DEL DÍA · ${nombreDe(hoy).toUpperCase()}`;
  const b = $('reto-boton');
  if (!dorada.disponible()) {
    $('dorada').classList.add('usada');
    $('reto-texto').textContent = 'Ya usaste tu moneda dorada de hoy. Mañana tienes otra, en otra máquina.';
    b.removeAttribute('href'); b.classList.add('secundario'); b.setAttribute('aria-disabled', 'true'); b.textContent = 'Vuelve mañana';
  } else {
    $('reto-texto').textContent = `Tu moneda dorada de hoy es para ${nombreDe(hoy)}: una sola partida que se graba y entra a la Gran Tabla.`;
    b.href = `/juegos/${hoy}/?modo=reto`;
  }
  const m = $('maquinas'); m.textContent = '';
  for (const j of JUEGOS) m.append(maquina(j));
}

// ---------- Gran Tabla ----------
let tablaElegida = '';
const cache = new Map();
async function leerTabla(juego) {
  const clave = juego || 'reto';
  if (!cache.has(clave)) cache.set(clave, fetch(`/api/tabla${juego ? `?juego=${juego}` : ''}`).then((r) => r.json()).catch(() => null));
  return cache.get(clave);
}
function chips(contenedor, opciones, activo, alElegir) {
  contenedor.textContent = '';
  for (const [valor, texto] of opciones) {
    const b = el('button', { type: 'button', className: `chip${valor === activo ? ' activo' : ''}`, textContent: texto });
    b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(valor === activo));
    b.addEventListener('click', () => alElegir(valor));
    contenedor.append(b);
  }
}
function filasTabla(t) {
  const c = $('tabla-cuerpo'); c.textContent = '';
  if (!t || !t.activa) { c.append(el('p', { textContent: 'La Gran Tabla aún no está encendida.' })); return; }
  if (!t.filas.length) { c.append(el('p', { textContent: t.tipo === 'reto' ? 'Nadie ha jugado el reto de hoy. ¿Serás el primero?' : 'Nadie ha marcado puntos esta semana. ¿Serás el primero?' })); return; }
  const tb = el('table', { className: 'tabla' });
  t.filas.forEach((f, i) => {
    const tr = tb.insertRow();
    tr.insertCell().textContent = `${i + 1}. ${f.nombre_visible || 'Jugador'}`;
    tr.insertCell().textContent = f.puntos;
    const ver = el('a', { href: `/juegos/${t.juego}/?modo=ver&de=${t.de}&id=${f.id}`, textContent: 'Ver', className: 'ver' });
    ver.setAttribute('aria-label', `Ver la partida de ${f.nombre_visible || 'Jugador'}`);
    tr.insertCell().append(ver);
  });
  c.append(tb);
}
async function cargarTabla(juego = tablaElegida) {
  tablaElegida = juego;
  chips($('tabla-chips'), [['', 'Reto de hoy'], ...JUEGOS.map((j) => [j.id, j.nombre])], juego, (v) => cargarTabla(v));
  $('tabla-titulo').textContent = juego ? `${nombreDe(juego).toUpperCase()} · MARCAS DE LA SEMANA` : `RETO DE HOY · ${nombreDe(juegoDelDia(fechaLocal())).toUpperCase()}`;
  $('tabla-sub').textContent = juego ? 'La mejor partida de cada cuenta desde el lunes. Toca «Ver» para ver la repetición.' : 'Una moneda dorada por cuenta al día. Toca «Ver» para ver la repetición.';
  $('tabla-cuerpo').textContent = 'Cargando…';
  const t = await leerTabla(juego);
  if (tablaElegida === juego) filasTabla(t);
}

// ---------- Repeticiones ----------
let filtroRepes = '';
async function pintarDestacada() {
  const c = $('destacada-cuerpo');
  const t = await leerTabla('');
  c.textContent = '';
  const f = t && t.activa && t.filas[0];
  if (!f) { c.append(el('p', { className: 'sub', textContent: 'Cuando alguien juegue el reto de hoy, aquí verás la mejor partida.' })); return; }
  c.append(el('p', { textContent: `${f.nombre_visible || 'Jugador'} · ${nombreDe(t.juego)} · ${f.puntos} puntos` }), el('a', { className: 'boton secundario', href: `/juegos/${t.juego}/?modo=ver&de=${t.de}&id=${f.id}`, textContent: 'Ver la partida' }));
}
function pintarRepeticiones() {
  pintarDestacada();
  const lista = repeticiones.lista();
  const con = [...new Set(lista.map((r) => r.j))];
  chips($('repes-chips'), [['', 'Todas'], ...JUEGOS.filter((j) => con.includes(j.id)).map((j) => [j.id, j.nombre])], filtroRepes, (v) => { filtroRepes = v; pintarRepeticiones(); });
  const c = $('repes-cuerpo'); c.textContent = '';
  const ver = lista.filter((r) => !filtroRepes || r.j === filtroRepes);
  if (!ver.length) { c.append(el('p', { textContent: 'Aún no tienes partidas guardadas. Juega una en el Salón.' })); return; }
  for (const r of ver) {
    const fila = el('div', { className: 'fila-repe' });
    fila.append(el('p', {}, el('strong', { textContent: nombreDe(r.j) }), ` · ${r.puntos} puntos${r.reto ? ' · Reto' : ''} · ${r.fecha}`));
    const acc = el('div', { className: 'acciones' });
    acc.append(el('a', { className: 'boton secundario', href: enlaceRepeticion(r.j, r.s, r.e), textContent: 'Ver' }));
    const copiar = el('button', { type: 'button', className: 'boton secundario', textContent: 'Copiar enlace' });
    copiar.addEventListener('click', async () => { try { await navigator.clipboard.writeText(enlaceRepeticion(r.j, r.s, r.e)); copiar.textContent = 'Copiado'; } catch (_) { copiar.textContent = 'No se pudo copiar'; } });
    acc.append(copiar); fila.append(acc); c.append(fila);
  }
}

// ---------- Perfil ----------
function pintarNumeros() {
  const c = $('numeros'); c.textContent = '';
  c.append(el('p', { textContent: `${bolsa().saldo} monedas esta semana · moneda dorada ${dorada.disponible() ? 'disponible' : 'usada hoy'}` }));
  const t = estadisticas.leer();
  const tb = el('table', { className: 'tabla' });
  const cab = tb.insertRow(); ['Máquina', 'Partidas', 'Mejor'].forEach((x) => { const th = el('th', { textContent: x }); cab.append(th); });
  for (const j of JUEGOS) { const x = t[j.id] || { partidas: 0, mejor: 0 }; const tr = tb.insertRow(); tr.insertCell().textContent = j.nombre; tr.insertCell().textContent = x.partidas; tr.insertCell().textContent = x.partidas ? x.mejor : '—'; }
  c.append(tb, el('p', { className: 'sub', textContent: 'Estos números viven en este teléfono.' }));
}
function verForm(id) { $('f-crear').classList.toggle('oculto', id !== 'f-crear'); $('f-entrar').classList.toggle('oculto', id !== 'f-entrar'); }
function pintarPerfil(p) {
  const c = $('perfil-cuerpo'); c.textContent = '';
  if (!p) { c.append(el('p', { textContent: 'Juegas como invitado: tus monedas viven en este teléfono.' })); verForm('f-crear'); return; }
  verForm(null);
  c.append(el('p', { textContent: `Hola, ${p.nombre}. Tus retos y tus marcas de la semana entran a la Gran Tabla con este nombre.` }));
  const b = el('button', { className: 'boton secundario', type: 'button', textContent: 'Cerrar sesión' });
  b.addEventListener('click', () => { cuenta.salir(); $('perfil-aviso').textContent = 'Cerraste sesión.'; pintarPerfil(null); });
  c.append(b);
}
document.querySelectorAll('[data-ir]').forEach((b) => b.addEventListener('click', () => { $('perfil-aviso').textContent = ''; verForm(b.dataset.ir); }));
for (const [id, accion] of [['f-crear', (d) => cuenta.crear(d.get('nombre'), d.get('correo'), d.get('clave'))], ['f-entrar', (d) => cuenta.entrar(d.get('correo'), d.get('clave'))]]) {
  $(id).addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const boton = ev.target.querySelector('button[type=submit]'); boton.disabled = true; $('perfil-aviso').textContent = 'Un momento…';
    try { const p = await accion(new FormData(ev.target)); ev.target.reset(); $('perfil-aviso').textContent = ''; pintarPerfil(p); }
    catch (err) { $('perfil-aviso').textContent = err.message; }
    finally { boton.disabled = false; }
  });
}

pintarSalon();
pintarPerfil((cuenta.actual() || {}).perfil || null);
cuenta.perfil().then((p) => pintarPerfil(p)).catch(() => {});
banner($('banner'));
mostrar();
