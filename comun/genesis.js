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

export const fechaLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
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

// Moneda dorada: una al día, se usa en la máquina rankeable que tú elijas.
export const dorada = {
  disponible() { return guardado.leer('genesis.dorada', '') !== fechaLocal(); },
  usar() { guardado.escribir('genesis.dorada', fechaLocal()); },
};

// Coleccionables: insignias que se ganan jugando (viven en este teléfono).
export const logros = {
  leer() { return guardado.leer('genesis.logros', {}); },
  ganar(id) { const t = this.leer(); if (t[id]) return false; t[id] = fechaLocal(); guardado.escribir('genesis.logros', t); return true; },
};

// Repeticiones guardadas en este teléfono: semilla + acciones + versión de las reglas, nunca video.
// Las de antes no traían versión (son v1) y las de Fichas ahora son de Carrera.
export const MAX_REPETICIONES = 10; // las últimas 10 partidas jugadas
const ALIAS = { fichas: 'carrera' };
export const repeticiones = {
  lista() { return guardado.leer(esNinos() ? 'genesis.repes.ninos' : 'genesis.repes', []).slice(0, MAX_REPETICIONES).map((r) => { const x = { j: 'fichas', v: 1, ...r }; x.j = ALIAS[x.j] || x.j; return x; }); },
  agregar(r) { const l = [r, ...this.lista()].slice(0, MAX_REPETICIONES); guardado.escribir(esNinos() ? 'genesis.repes.ninos' : 'genesis.repes', l); },
};

// Números del jugador en este teléfono: partidas y mejor puntaje por máquina.
export const estadisticas = {
  leer() { const t = guardado.leer('genesis.numeros', {}); if (t.fichas && !t.carrera) { t.carrera = t.fichas; delete t.fichas; } return t; },
  sumar(juego, puntos) {
    const t = this.leer(); const x = t[juego] || { partidas: 0, mejor: 0 };
    x.partidas += 1; x.mejor = Math.max(x.mejor, puntos); t[juego] = x; guardado.escribir('genesis.numeros', t);
    return x;
  },
};

export function enlaceRepeticion(juego, semilla, entradas, version = 1) {
  const datos = btoa(JSON.stringify({ s: semilla, e: entradas, v: version })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${location.origin}/juegos/${juego}/?modo=ver#r=${datos}`;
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

// Cuenta de jugador: la sesión vive en este teléfono; el servidor guarda perfil, saldo y retos.
const CLAVE_SESION = 'genesis.sesion';
export const cuenta = {
  actual() { return guardado.leer(CLAVE_SESION, null); },
  guardar(sesion, perfil) { guardado.escribir(CLAVE_SESION, { ...sesion, perfil: perfil || (this.actual() || {}).perfil || null }); },
  salir() { try { localStorage.removeItem(CLAVE_SESION); } catch (_) {} },
  async pedir(accion, datos) {
    const r = await fetch(`/api/cuenta?accion=${accion}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'No se pudo.');
    this.guardar(j.sesion, j.perfil);
    return j.perfil;
  },
  crear(nombre, correo, clave) { return this.pedir('crear', { nombre, correo, clave }); },
  entrar(correo, clave) { return this.pedir('entrar', { correo, clave }); },
  // Cabeceras para el servidor; renueva la sesión si ya venció. Sin sesión, va como invitado.
  async cabeceras() {
    const h = { 'Content-Type': 'application/json' };
    let s = this.actual();
    if (!s) return h;
    if (s.expires_at && s.expires_at - 60 < Date.now() / 1000) {
      try {
        const r = await fetch('/api/cuenta?accion=renovar', { method: 'POST', headers: h, body: JSON.stringify({ refresh_token: s.refresh_token }) });
        if (!r.ok) { this.salir(); return h; }
        this.guardar((await r.json()).sesion); s = this.actual();
      } catch (_) { return h; }
    }
    return { ...h, Authorization: `Bearer ${s.access_token}` };
  },
  async perfil() {
    if (!this.actual()) return null;
    const h = await this.cabeceras();
    if (!h.Authorization) return null;
    try {
      const r = await fetch('/api/cuenta?accion=yo', { headers: h });
      if (r.status === 401) { this.salir(); return null; }
      const j = await r.json(); if (j.perfil) this.guardar(this.actual(), j.perfil);
      return j.perfil;
    } catch (_) { return (this.actual() || {}).perfil || null; }
  },
};

// Monedas de la cuenta (las cuenta el servidor: las mismas en el teléfono y en la PC). null = juegas con las del teléfono.
export async function monedasDeCuenta() {
  if (esNinos() || !cuenta.actual()) return null;
  try {
    const r = await fetch('/api/monedas', { headers: await cuenta.cabeceras() });
    const j = await r.json();
    return j.activo && !j.sinCuenta && typeof j.saldo === 'number' ? j : null;
  } catch (_) { return null; }
}
