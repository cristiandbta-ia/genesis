// Barra de arriba, igual en todo Génesis: la G, tus monedas, tu moneda dorada, tu nivel y tu nombre.
// Se dibuja al instante con lo último que se vio y luego se pone al día con la cuenta.
import { bolsa, dorada, cuenta, guardado, esNinos, monedasDeCuenta } from './genesis.js';
import { leer } from './progreso-cliente.js';
import { etiquetaDe } from './progreso.js';
import { pantallaNivel, fraccionesDe } from './avisos.js';
import { ponerCampana } from './campana.js';
export { fraccionesDe };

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
}
const nombreActual = () => ((cuenta.actual() || {}).perfil || {}).nombre || 'Invitado';

// xp (opcional): cuánto llevabas del nivel antes y cuánto llevas del nuevo, para llenar la barra al subir.
export function actualizarBarra(cambios, xp = null) {
  const antes = guardado.leer(CLAVE, null);
  const d = { ...(antes || { monedas: bolsa().saldo, doradas: dorada.disponible() ? 1 : 0, nivel: 0, nombre: nombreActual() }), ...cambios };
  guardado.escribir(CLAVE, d); pintar(d);
  // Solo avisa si es la misma persona y su nivel subió (no al entrar a otra cuenta).
  if (antes && antes.nombre === d.nombre && antes.nivel && d.nivel > antes.nivel) {
    pantallaNivel(antes.nivel, d.nivel, xp);
    const n = $('hud-nivel'); if (n) { n.classList.remove('subio'); void n.offsetWidth; n.classList.add('subio'); }
  }
}

export async function refrescarBarra() {
  ponerCampana();
  const nombre = nombreActual();
  if ((guardado.leer(CLAVE, {}) || {}).nombre !== nombre) { const v = guardado.leer(CLAVE, {}); guardado.escribir(CLAVE, { ...v, nombre, nivel: 0, titulo: null, elite: null }); }
  const [m, p] = await Promise.all([monedasDeCuenta(), leer().catch(() => null)]);
  actualizarBarra({
    monedas: m ? m.saldo : bolsa().saldo,
    doradas: esNinos() ? 0 : (m ? m.dorada : dorada.disponible()) ? 1 : 0,
    ...(p ? { nivel: p.nivel, titulo: p.deCuenta ? p.titulo || null : null, elite: p.deCuenta ? p.elite || null : null } : {}),
  });
}

if (typeof window !== 'undefined') window.addEventListener('genesis:nivel', (ev) => { const x = ev.detail || {}; actualizarBarra({ nivel: typeof x === 'number' ? x : x.nivel }, x.xp || null); });
actualizarBarra({});
ponerCampana();
refrescarBarra();
