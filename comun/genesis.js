// Genesis · utilidades compartidas del salón (sin dependencias).
window.addEventListener('error', (ev) => mostrarError(ev.message));
window.addEventListener('unhandledrejection', (ev) => mostrarError(String(ev.reason && ev.reason.message || ev.reason)));
function mostrarError(msg) {
  try {
    const d = document.createElement('div');
    d.className = 'error-global'; d.setAttribute('role', 'alert');
    d.textContent = 'Algo falló: ' + msg;
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 6000);
  } catch (_) {}
}

export const guardado = {
  leer(clave, porDefecto) { try { const v = localStorage.getItem(clave); return v ? JSON.parse(v) : porDefecto; } catch (_) { return porDefecto; } },
  escribir(clave, valor) { try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (_) {} },
};

export const esNinos = () => new URLSearchParams(location.search).get('ninos') === '1' || location.pathname.startsWith('/ninos');

const fechaLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function lunesDe(d = new Date()) { const x = new Date(d); const dia = (x.getDay() + 6) % 7; x.setDate(x.getDate() - dia); return fechaLocal(x); }

export const MONEDAS_SEMANA = 70;

// Monedas temporales del invitado: viven en este teléfono hasta que existan las cuentas.
export function bolsa() {
  const clave = esNinos() ? 'genesis.bolsa.ninos' : 'genesis.bolsa';
  let b = guardado.leer(clave, null);
  if (!b || b.semana !== lunesDe()) { b = { saldo: MONEDAS_SEMANA, semana: lunesDe() }; guardado.escribir(clave, b); }
  return {
    saldo: b.saldo,
    gastar(n) { if (b.saldo < n) return false; b.saldo -= n; guardado.escribir(clave, b); return true; },
  };
}

export const dorada = {
  disponible() { return guardado.leer('genesis.dorada', '') !== fechaLocal(); },
  usar() { guardado.escribir('genesis.dorada', fechaLocal()); },
};

export const repeticiones = {
  lista() { return guardado.leer(esNinos() ? 'genesis.repes.ninos' : 'genesis.repes', []); },
  agregar(r) { const l = [r, ...this.lista()].slice(0, 5); guardado.escribir(esNinos() ? 'genesis.repes.ninos' : 'genesis.repes', l); },
};

export function enlaceRepeticion(semilla, entradas) {
  const datos = btoa(JSON.stringify({ s: semilla, e: entradas })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${location.origin}/juegos/fichas/?modo=ver#r=${datos}`;
}
export function leerRepeticionDelEnlace() {
  const m = location.hash.match(/r=([A-Za-z0-9_-]+)/);
  if (!m) return null;
  try { const t = m[1].replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(atob(t + '==='.slice((t.length + 3) % 4))); } catch (_) { return null; }
}

// Cuenta de partidas de esta visita: sirve para la pausa amable y la pausa comercial.
export const visita = {
  partidas() { try { return Number(sessionStorage.getItem('genesis.partidas') || 0); } catch (_) { return 0; } },
  sumar() { try { sessionStorage.setItem('genesis.partidas', String(this.partidas() + 1)); } catch (_) {} return this.partidas(); },
};
export const PAUSA_AMABLE_CADA = 8;
