// Perfil › Cuenta: canjear un código. El de tester muestra primero su bienvenida, con lo que se guarda, y solo se canjea al aceptar; durante la semana se ve cuánto falta y cómo salir.
import { cuenta } from './genesis.js';
import { avisarProgreso } from './avisos.js';
import { refrescarBarra } from './barra.js';
import { AVISO, BIENVENIDA } from './testers.js';
import { bono } from './testers-equipo.js';
import { ponerSemana, semana, mandar } from './rastro.js';

const $ = (x) => document.getElementById(x);
const nodo = (tag, clase, texto) => { const n = document.createElement(tag); if (clase) n.className = clase; if (texto) n.textContent = texto; return n; };
const escucha = (antes = '') => { const p = nodo('p', '', `${antes}${BIENVENIDA.escucha} `); const a = nodo('a', '', BIENVENIDA.buzon); a.href = '#buzon'; p.append(a, '.'); return p; };
async function api(cuerpo) {
  const r = await fetch('/api/progreso', { method: 'POST', headers: await cuenta.cabeceras(), body: JSON.stringify(cuerpo) });
  const j = await r.json().catch(() => ({})); if (!r.ok || j.activo === false) throw new Error((r.ok ? null : j.error) || 'Los códigos no están disponibles ahora.'); return j;
}

export function avisoDeTester(r, aceptar, cerrar) {
  const da = Boolean(r.monedas || r.doradas || r.xp);
  const c = nodo('div', 'tester-aviso'); c.setAttribute('role', 'group'); c.setAttribute('aria-label', 'Bienvenida');
  c.append(nodo('h3', '', BIENVENIDA.titulo), nodo('p', '', BIENVENIDA.texto));
  if (da) { const b = nodo('p', '', `${BIENVENIDA.monedas} `); b.append(bono(r)); c.append(b); }
  c.append(escucha());
  const d = nodo('details', 'tester-guardamos'); d.append(nodo('summary', 'sub', AVISO.corto), nodo('p', 'sub', AVISO.detalle)); c.append(d);
  const si = nodo('button', 'boton', da ? 'Aceptar y recibir mis monedas' : 'Aceptar y empezar'); const no = nodo('button', 'boton secundario', 'Ahora no'); si.type = 'button'; no.type = 'button';
  const f = nodo('div', 'acciones'); f.append(si, no); c.append(f);
  si.addEventListener('click', () => { si.disabled = true; no.disabled = true; aceptar(); }); no.addEventListener('click', cerrar);
  return c;
}
export function semanaDeTester(fin, salir) {
  const dias = Math.max(1, Math.ceil((Date.parse(fin) - Date.now()) / 864e5));
  const c = nodo('div', 'tester-aviso'); const b = nodo('button', 'boton secundario', 'Salir de la prueba'); b.type = 'button';
  c.append(nodo('p', 'etiqueta', 'TU PRIMERA SEMANA'), escucha(`${dias === 1 ? 'Te queda 1 día' : `Te quedan ${dias} días`} de prueba. `), nodo('p', 'sub', `Guardamos tu actividad en Génesis hasta el ${new Date(fin).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}.`), b);
  b.addEventListener('click', async () => { b.disabled = true; if (!(await salir())) b.disabled = false; });
  return c;
}

const caja = () => $('codigo-prueba'); const vaciar = () => { if (caja()) caja().textContent = ''; };
// Si estás en tu semana de prueba, se ve junto a los códigos.
export function pintarSemana() {
  const fin = semana(); if (!caja()) return; vaciar(); if (!fin) return;
  caja().append(semanaDeTester(fin, async () => {
    try { await mandar(); await api({ accion: 'tester-salir' }); ponerSemana(null); $('codigo-aviso').textContent = 'Saliste de la prueba. Ya no guardamos tu actividad y conservas tus monedas.'; return true; } catch (err) { $('codigo-aviso').textContent = err.message; return false; }
  }));
}
export function prepararCanje() {
  const f = $('f-codigo'); if (!f) return;
  window.addEventListener('genesis:semana', pintarSemana); pintarSemana();
  const canjear = async (codigo, acepto) => {
    const aviso = $('codigo-aviso'); const boton = f.querySelector('button'); boton.disabled = true; aviso.textContent = 'Canjeando…';
    try {
      const r = await api({ accion: 'canjear', codigo, ...(acepto ? { acepto: true } : {}) });
      if (r.aviso) { aviso.textContent = ''; vaciar(); caja().append(avisoDeTester(r, () => canjear(codigo, true), () => { vaciar(); aviso.textContent = 'No se canjeó. Tu código sigue disponible.'; })); boton.disabled = false; return; }
      if (acepto) vaciar();
      const partes = (r.detalle || []).map(([t]) => t).filter((t) => !t.startsWith('Código'));
      aviso.textContent = `¡Listo! ${[r.xp ? `+${r.xp} XP` : '', ...partes].filter(Boolean).join(' · ')}`;
      if (r.tester) ponerSemana(r.tester);
      avisarProgreso(r); refrescarBarra(); f.reset();
    } catch (err) { aviso.textContent = err.message; if (acepto) vaciar(); }
    boton.disabled = false;
  };
  f.addEventListener('submit', (ev) => {
    ev.preventDefault(); if (!cuenta.actual()) { $('codigo-aviso').textContent = 'Entra a tu cuenta para canjear códigos.'; return; }
    canjear(String(new FormData(f).get('codigo') || ''), false);
  });
}
