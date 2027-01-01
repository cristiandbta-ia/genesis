// Génesis · utilidades compartidas del salón (sin dependencias).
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

// ---------- Cada cuenta, con lo suyo ----------
// Lo que es de un jugador y no del teléfono se guarda aparte para cada cuenta («clave.u.cuenta»). Sin cuenta, va en la clave sola:
// es lo del invitado. Al salir o cambiar de cuenta no hay nada que borrar ni que mezclar, y lo que falte por subir se queda esperando.
const DE_CUENTA = new Set(['genesis.repes', 'genesis.repes.ninos', 'genesis.numeros', 'genesis.nombre', 'genesis.progreso', 'genesis.logros', 'genesis.visita-dia', 'genesis.hype', 'genesis.gusto',
  'genesis.bolsa', 'genesis.bolsa.ninos', 'genesis.dorada', 'genesis.dorada-elegida', 'genesis.avisos-vistos', 'genesis.lectura', 'genesis.bq.nivel', 'genesis.por-unir', 'genesis-rol-meta', 'genesis-nave-tutorial']);
const CLAVE_SESION = 'genesis.sesion';
const crudo = { leer(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }, poner(k, v) { try { localStorage.setItem(k, v); return true; } catch (_) { return false; } }, quitar(k) { try { localStorage.removeItem(k); } catch (_) { /* sin almacén */ } } };
const json = (v, d) => { try { return v ? JSON.parse(v) : d; } catch (_) { return d; } };
export function idDeCuenta() { const s = json(crudo.leer(CLAVE_SESION), null); return s ? (s.perfil && s.perfil.id) || 'cuenta' : null; }
export const claveDe = (clave, id = idDeCuenta()) => (id && DE_CUENTA.has(clave) ? `${clave}.u.${id}` : clave);

export const guardado = {
  leer(clave, porDefecto) { return json(crudo.leer(claveDe(clave)), porDefecto); },
  escribir(clave, valor) { crudo.poner(claveDe(clave), JSON.stringify(valor)); },
};

// Las repeticiones de dos lados se juntan: sin repetir, las más recientes primero, hasta 10.
export function mezclarRepeticiones(local, servidor, max = 10) {
  const a = JSON.parse(local || '[]'), b = JSON.parse(servidor || '[]');
  const firma = (r) => JSON.stringify([r.j, r.s, r.puntos, r.fecha, r.pasos]);
  const vistas = new Set(); const todas = [];
  for (const r of [...a, ...b]) { if (!r || vistas.has(firma(r))) continue; vistas.add(firma(r)); todas.push(r); }
  todas.sort((x, y) => String(y.fecha || '').localeCompare(String(x.fecha || '')));
  return JSON.stringify(todas.slice(0, max));
}
// Los números de dos lados. sumar = eran partidas distintas (invitado + cuenta); si no, es la misma cuenta en dos dispositivos.
export function mezclarNumeros(local, otro, sumar = false) {
  const t = { ...json(local, {}) };
  for (const [id, x] of Object.entries(json(otro, {}))) { const y = t[id] || { partidas: 0, mejor: 0 }; t[id] = { ...x, ...y, partidas: sumar ? y.partidas + x.partidas : Math.max(y.partidas, x.partidas), mejor: Math.max(y.mejor, x.mejor) }; }
  return JSON.stringify(t);
}
// Lo jugado sin cuenta pasa, una sola vez, a la cuenta que entra: se junta con lo suyo y deja de estar suelto en el teléfono.
// Las monedas del invitado y su visita del día no pasan.
const JUNTAR = {
  'genesis.repes': mezclarRepeticiones, 'genesis.repes.ninos': mezclarRepeticiones,
  'genesis.numeros': (a, b) => mezclarNumeros(a, b, true),
  'genesis.hype': (a, b) => JSON.stringify([...new Set([...json(a, []), ...json(b, [])])]),
  'genesis.gusto': (a, b) => { const t = json(a, {}); for (const [id, x] of Object.entries(json(b, {}))) { const y = t[id] || { p: 0 }; t[id] = { ...x, ...y, p: (y.p || 0) + (x.p || 0) }; } return JSON.stringify(t); },
};
const NO_PASAN = new Set(['genesis.bolsa', 'genesis.bolsa.ninos', 'genesis.dorada', 'genesis.dorada-elegida', 'genesis.visita-dia', 'genesis.avisos-vistos', 'genesis.por-unir']);
function recibirInvitado(id) {
  for (const k of DE_CUENTA) {
    if (NO_PASAN.has(k)) continue;
    const v = crudo.leer(k); if (v == null) continue;
    const mia = claveDe(k === 'genesis.progreso' ? 'genesis.por-unir' : k, id); const ya = crudo.leer(mia); let queda = ya == null ? v : ya; // la experiencia la junta el servidor (progreso-cliente.js)
    if (ya != null && JUNTAR[k]) { try { queda = JUNTAR[k](ya, v); } catch (_) { /* dañado: se queda lo de la cuenta */ } }
    if (queda === ya || crudo.poner(mia, queda)) crudo.quitar(k);
  }
}
// Teléfonos de antes del 31 dic 2026: todo estaba suelto, sin decir de quién. Se reparte una vez.
//   · Solo jugó una cuenta aquí: es suyo.   · Varias cuentas: está revuelto; se aparta y cada una sigue con lo que ya tiene guardado en su cuenta.
const REPARTIDO = 'genesis.repartido';
export function cuentasDelTelefono() {
  const ids = new Set(); const yo = idDeCuenta(); if (yo) ids.add(yo);
  try { for (let i = 0; i < localStorage.length; i += 1) { const m = /^genesis\.nube\.([^.]+)\.([a-z0-9-]+)$/.exec(localStorage.key(i) || ''); if (m && m[2] !== 'dueno') ids.add(m[1]); } } catch (_) { /* sin almacén */ }
  const dueno = crudo.leer('genesis.nube.genesis.dueno'); if (dueno) ids.add(dueno);
  return [...ids];
}
function repartir() {
  if (crudo.leer(REPARTIDO)) return;
  const ids = cuentasDelTelefono();
  if (ids.length) {
    for (const k of DE_CUENTA) {
      const v = crudo.leer(k); if (v == null) continue;
      if (k === 'genesis.avisos-vistos') for (const id of ids) crudo.poner(claveDe(k, id), v);
      if (crudo.poner(ids.length === 1 ? claveDe(k, ids[0]) : `genesis.antes.${k}`, v)) crudo.quitar(k);
    }
  }
  crudo.quitar('genesis.nube.genesis.dueno'); crudo.poner(REPARTIDO, '1');
}
repartir();

export const esNinos = () => new URLSearchParams(location.search).get('ninos') === '1' || location.pathname.startsWith('/ninos');

export const fechaLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const MONEDAS_DIA = 50;

// Monedas temporales del invitado: viven en este teléfono. Cada día que entra suma 50 y se acumulan.
export function bolsa() {
  const clave = esNinos() ? 'genesis.bolsa.ninos' : 'genesis.bolsa';
  let b = guardado.leer(clave, null);
  const hoy = fechaLocal();
  if (!b) { b = { saldo: MONEDAS_DIA, dia: hoy }; guardado.escribir(clave, b); }
  else if (b.dia !== hoy) { b = { saldo: (Number(b.saldo) || 0) + MONEDAS_DIA, dia: hoy }; guardado.escribir(clave, b); }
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
  // Números que quedaron apartados porque aquí jugaron varias cuentas: cada juego vuelve a la cuenta que jugó al menos la mitad de esas partidas.
  recuperar(porJuego) {
    const k = 'genesis.antes.genesis.numeros'; const antes = json(crudo.leer(k), null); if (!antes) return;
    const mios = {};
    for (const [id, x] of Object.entries(antes)) { const s = (porJuego || {})[id]; if (s && s.partidas && s.partidas * 2 >= x.partidas) { mios[id] = x; delete antes[id]; } }
    if (!Object.keys(mios).length) return;
    guardado.escribir('genesis.numeros', JSON.parse(mezclarNumeros(JSON.stringify(this.leer()), JSON.stringify(mios)))); crudo.poner(k, JSON.stringify(antes));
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
export const cuenta = {
  actual() { return guardado.leer(CLAVE_SESION, null); },
  guardar(sesion, perfil) { guardado.escribir(CLAVE_SESION, { ...sesion, perfil: perfil || (this.actual() || {}).perfil || null }); },
  salir() { crudo.quitar(CLAVE_SESION); try { sessionStorage.removeItem('genesis.avisos-dichos'); } catch (_) {} },
  async pedir(accion, datos) {
    const r = await fetch(`/api/cuenta?accion=${accion}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'No se pudo.');
    if (!j.perfil) this.salir(); // sin perfil nuevo no se hereda el de la cuenta anterior
    this.guardar(j.sesion, j.perfil); recibirInvitado(idDeCuenta());
    return j.perfil;
  },
  crear(nombre, correo, clave) { return this.pedir('crear', { nombre, correo, clave }); },
  entrar(nombre, clave) { return this.pedir('entrar', { nombre, clave }); },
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
