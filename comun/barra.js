// Barra de arriba, igual en todo Génesis: la G, tus monedas, tu moneda dorada, tu nivel y tu nombre.
// Se dibuja al instante con lo último que se vio y luego se pone al día con la cuenta.
import { bolsa, dorada, cuenta, guardado, esNinos, monedasDeCuenta } from './genesis.js';
import { leer, guardarNivelVisto } from './progreso-cliente.js';
import { etiquetaDe } from './progreso.js';
import { pantallaNivel, fraccionesDe } from './avisos.js';
import { ponerCampana } from './campana.js';

const CLAVE = 'genesis.barra';
const $ = (id) => document.getElementById(id);

function pintar(d) {
  if (!$('hud-monedas')) return;
  $('hud-monedas').textContent = typeof d.monedas === 'number' ? d.monedas.toLocaleString('es-MX') : d.monedas;
  $('hud-doradas').textContent = d.doradas;
  $('hud-dorada').classList.toggle('usada', !d.doradas);
  $('hud-nivel').textContent = `Nv ${Math.max(1, d.nivel || 1)}`;
  // El título y la Élite van arriba del nombre, en letra chica.
  const n = $('hud-nombre'); n.textContent = '';
  const etiqueta = etiquetaDe(d.titulo, d.elite);
  if (etiqueta) { const t = document.createElement('span'); t.className = 'hud-titulo'; t.textContent = etiqueta; n.append(t); }
  n.append(d.nombre);
  $('hud-dorada-item').title = d.doradas ? 'Tienes tu moneda dorada de hoy' : 'Ya usaste tu moneda dorada de hoy';
  acomodar(); vigilar();
}

// La plata nunca se sale del panel: si el renglón no cabe, primero se junta y, si aún falta, el nivel baja junto al nombre.
// Se mide con la maquinita a la vista, también donde está escondida: así el panel queda igual en el Perfil y en las demás secciones.
function acomodar() {
  const fila = document.querySelector('.barra'); const hud = fila && fila.querySelector('.hud'); const plata = hud && hud.querySelector('.hud-item');
  if (!plata || !hud.offsetWidth) return;
  const cabe = () => plata.getBoundingClientRect().left + 0.5 >= hud.getBoundingClientRect().left + hud.clientLeft + parseFloat(getComputedStyle(hud).paddingLeft);
  fila.classList.add('midiendo'); hud.style.maxWidth = ''; hud.classList.remove('hud-junta', 'hud-doble');
  if (!cabe()) { hud.classList.add('hud-junta'); if (!cabe()) hud.classList.add('hud-doble'); }
  const ancho = hud.getBoundingClientRect().width; fila.classList.remove('midiendo'); hud.style.maxWidth = `${ancho}px`;
}
// Se revisa también al girar el teléfono, al llegar la letra y al aparecer la campana o la maquinita.
let vigila = null;
function vigilar() {
  if (vigila || typeof ResizeObserver === 'undefined') return;
  vigila = new ResizeObserver(acomodar);
  for (const e of document.querySelectorAll('.barra, .barra .marca-g, .barra .hud, #hud-monedas, #hud-nivel')) vigila.observe(e);
}
const nombreActual = () => ((cuenta.actual() || {}).perfil || {}).nombre || 'Invitado';

export function actualizarBarra(cambios) {
  const antes = guardado.leer(CLAVE, null);
  const d = { ...(antes || { monedas: bolsa().saldo, doradas: dorada.disponible() ? 1 : 0, nivel: 0, nombre: nombreActual(), quien: quien() }), ...cambios };
  guardado.escribir(CLAVE, d); pintar(d);
}

// ---------- Subir de nivel ----------
// Se festeja una vez. El último nivel que cada persona ya vio se guarda en su cuenta (igual en todos sus dispositivos) y en este teléfono.
// Sin ese dato (dispositivo nuevo, primera vez) el nivel sale directo, sin festejo.
const VISTOS = 'genesis.nivel-visto'; // { <cuenta o «invitado»>: nivel }
const quien = () => (cuenta.actual() ? (cuenta.actual().perfil || {}).id || 'cuenta' : 'invitado');
const vistoAqui = () => Number(guardado.leer(VISTOS, {})[quien()]) || 0;
const anotarVisto = (nivel) => { if (vistoAqui() !== nivel) guardado.escribir(VISTOS, { ...guardado.leer(VISTOS, {}), [quien()]: nivel }); };
function festejar(desde, hasta, xp) {
  pantallaNivel(desde, hasta, xp);
  const n = $('hud-nivel'); if (n) { n.classList.remove('subio'); void n.offsetWidth; n.classList.add('subio'); }
}
let resultados = 0;
// Lo que acaba de pasar en este teléfono (una partida, la visita del día, un logro): r = { antes, ahora, … } dice desde qué nivel subiste.
export function nivelDeResultado(r) {
  if (!r || !r.ahora || (r.delTelefono && cuenta.actual())) return; // con cuenta, lo que contó el teléfono por su lado no es tu nivel
  resultados += 1;
  const hasta = r.ahora.nivel; const antes = r.antes ? r.antes.nivel : hasta; const desde = Math.max(antes, vistoAqui());
  actualizarBarra({ nivel: hasta });
  if (hasta > desde) { const xp = fraccionesDe(r); festejar(desde, hasta, xp && desde > antes ? { ...xp, inicio: 0 } : xp); }
  if (hasta > desde || r.yaVisto) { anotarVisto(hasta); if (cuenta.actual()) guardarNivelVisto(); }
}

export async function refrescarBarra() {
  ponerCampana();
  const yo = quien(); const nombre = nombreActual(); const v = guardado.leer(CLAVE, null) || {};
  if (v.nombre !== nombre || (v.quien && v.quien !== yo)) guardado.escribir(CLAVE, { ...v, nombre, quien: yo, nivel: 0, titulo: null, elite: null });
  const deAntes = resultados;
  const [m, p] = await Promise.all([monedasDeCuenta(), leer().catch(() => null)]);
  if (quien() !== yo) return; // entró o salió de su cuenta mientras tanto: esta lectura es de otra persona
  const vale = p && p.deCuenta === Boolean(cuenta.actual()); // con cuenta y sin conexión, el nivel de este teléfono no es el suyo
  actualizarBarra({
    nombre, quien: yo,
    monedas: m ? m.saldo : bolsa().saldo,
    doradas: esNinos() ? 0 : (m ? m.dorada : dorada.disponible()) ? 1 : 0,
    ...(vale ? { titulo: p.titulo || null, elite: p.elite || null } : {}),
    ...(vale && resultados === deAntes ? { nivel: p.nivel } : {}),
  });
  if (!vale || resultados !== deAntes) return; // si mientras tanto terminó algo, ese resultado es más nuevo
  // Subió en otro momento: se festeja desde el último nivel que vio, en este dispositivo o en otro.
  const visto = Math.max(Number(p.nivelVisto) || 0, vistoAqui());
  anotarVisto(p.nivel);
  if (p.deCuenta && p.nivelVisto !== p.nivel) guardarNivelVisto();
  if (visto && p.nivel > visto) festejar(visto, p.nivel, p.paraSubir ? { inicio: 0, fin: p.dentro / p.paraSubir } : null);
}

if (typeof window !== 'undefined') window.addEventListener('genesis:nivel', (ev) => nivelDeResultado(ev.detail));
actualizarBarra({});
ponerCampana();
refrescarBarra();
