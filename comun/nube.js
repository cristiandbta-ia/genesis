// Génesis · guardados por cuenta («la nube»). Con cuenta, lo que el juego guarda en el teléfono también se guarda
// en la cuenta, y al abrir el juego en otro dispositivo se carga lo último. El teléfono queda como copia por si no hay señal.
// Sin cuenta, todo sigue solo en el teléfono, como antes.
//
// Cada guardado es una «ranura» con su número de versión. Al escribir se manda la versión conocida: si otro dispositivo
// guardó después, el servidor no pisa lo más nuevo y aquí se pausa el guardado hasta cargar la versión más reciente.
import { cuenta, claveDe, mezclarRepeticiones, mezclarNumeros } from './genesis.js';
export { mezclarRepeticiones };

const CADA_MS = 20000;      // sube los cambios cada 20 s como mucho, todos en un solo pedido
const ESPERA_MS = 4000;     // al abrir, espera a la cuenta hasta 4 s; si no responde, sigue con la copia del teléfono
const KEEPALIVE_MAX = 60000; // al salir, el navegador solo deja mandar ~64 KB

// Almacén del teléfono que no truena si el navegador no lo deja usar.
const memoria = new Map();
export const telefono = (() => {
  try { const k = '__nube'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return localStorage; }
  catch (_) { return { getItem: (k) => (memoria.has(k) ? memoria.get(k) : null), setItem: (k, v) => memoria.set(k, String(v)), removeItem: (k) => memoria.delete(k), key: (i) => [...memoria.keys()][i] ?? null, get length() { return memoria.size; } }; }
})();
const leerJSON = (k, d) => { try { const v = telefono.getItem(k); return v ? JSON.parse(v) : d; } catch (_) { return d; } };
const escribirJSON = (k, v) => { try { telefono.setItem(k, JSON.stringify(v)); } catch (_) {} };

// Huella corta de un texto (para saber si cambió desde la última vez que se subió).
export function huella(t) {
  if (t == null) return '';
  let h = 2166136261; for (let i = 0; i < t.length; i += 1) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
  return `${t.length}:${(h >>> 0).toString(36)}`;
}

const uidDe = (s) => (s && s.perfil && s.perfil.id) || null;

async function pedir(cuerpo, { cab, keepalive = false, ms = 0 } = {}) {
  const ctl = ms && typeof AbortController !== 'undefined' ? new AbortController() : null;
  const t = ctl ? setTimeout(() => ctl.abort(), ms) : null;
  try {
    const r = await fetch('/api/progreso', { method: 'POST', headers: cab, body: JSON.stringify(cuerpo), keepalive, signal: ctl ? ctl.signal : undefined });
    const j = await r.json().catch(() => ({}));
    return { estado: r.status, ...j };
  } finally { if (t) clearTimeout(t); }
}

// Motor común: mapa clave del teléfono ↔ ranura de la cuenta, versiones conocidas y cambios por subir.
function motor({ juego, uid, claveMeta, ranuraDe, claveDe }) {
  const meta = leerJSON(claveMeta, {}); // { [ranura]: { v, h } }
  const guardarMeta = () => escribirJSON(claveMeta, meta);
  const sucias = new Set();
  let cab = null, timer = null, pausada = false, alConflicto = null, subiendo = null;

  // Si mientras tanto salió de la cuenta o entró otra, aquí no se lee ni se sube nada: se queda en el teléfono hasta que vuelva la suya.
  const sigueAqui = () => uidDe(cuenta.actual()) === uid;
  async function cabeceras() { let h = null; try { h = await cuenta.cabeceras(); } catch (_) { h = cab; } cab = sigueAqui() ? h : null; return cab; }
  const programar = () => { if (!timer && !pausada) timer = setTimeout(() => { timer = null; empujar(); }, CADA_MS); };
  function marcar(clave) { const r = ranuraDe(clave); if (r) { sucias.add(r); programar(); } }

  // Pone en el teléfono lo que dice la cuenta (filas = [{ ranura, datos, version }]).
  function aplicarServidor(filas, { forzar = false } = {}) {
    const vistas = new Set();
    let cambio = false;
    for (const f of filas) {
      const k = claveDe(f.ranura); if (!k) continue; vistas.add(f.ranura);
      const m = meta[f.ranura] || { v: 0, h: '' };
      const local = telefono.getItem(k); const hl = huella(local); const hs = huella(f.datos);
      if (hl === hs) { meta[f.ranura] = { v: f.version, h: hs }; sucias.delete(f.ranura); continue; }
      const cambioLocal = local != null && hl !== m.h;
      if (!forzar && f.version === m.v && cambioLocal) { sucias.add(f.ranura); continue; } // lo nuevo es lo del teléfono
      if (local != null && cambioLocal) { try { telefono.setItem(`${k}.anterior`, local); } catch (_) {} } // copia de lo que se reemplaza
      try { telefono.setItem(k, f.datos); } catch (_) {}
      meta[f.ranura] = { v: f.version, h: hs }; sucias.delete(f.ranura); cambio = true;
    }
    // Lo que el teléfono tenía de la cuenta y ya no está en la cuenta: se borró en otro dispositivo.
    for (const r of Object.keys(meta)) {
      if (vistas.has(r)) continue;
      const k = claveDe(r); const local = k ? telefono.getItem(k) : null;
      if (local != null && huella(local) !== meta[r].h && !forzar) { meta[r] = { v: 0, h: '' }; sucias.add(r); continue; } // cambió aquí: se vuelve a subir
      if (k && local != null) { try { if (forzar && huella(local) !== meta[r].h) telefono.setItem(`${k}.anterior`, local); telefono.removeItem(k); } catch (_) {} cambio = true; } // al recargar, lo que solo estaba aquí queda apartado (no se pierde)
      delete meta[r]; sucias.delete(r);
    }
    guardarMeta();
    return cambio;
  }

  async function leer(ms = ESPERA_MS) {
    if (!(await cabeceras()) || !cab.Authorization) return null;
    const r = await pedir({ accion: 'nube-leer', juego }, { cab, ms });
    return r && r.activo && Array.isArray(r.filas) ? r.filas : null;
  }

  // Los cambios pendientes, listos para mandar (h = huella de lo que se manda; datos null = borrar).
  function pendientes() {
    const cambios = [];
    for (const r of [...sucias]) {
      const k = claveDe(r); const m = meta[r] || { v: 0, h: '' }; const val = k ? telefono.getItem(k) : null;
      if (val == null) { if (!m.v) { delete meta[r]; sucias.delete(r); continue; } cambios.push({ ranura: r, datos: null, base: m.v, h: '' }); continue; }
      const h = huella(val); if (h === m.h && m.v) { sucias.delete(r); continue; }
      cambios.push({ ranura: r, datos: val, base: m.v || 0, h });
    }
    return cambios;
  }
  // En tandas de 12; al salir, sin pasar de ~60 KB por pedido (lo que deja el navegador).
  function tandasDe(cambios, urgente) {
    const tandas = []; let t = [], tam = 0;
    for (const c of cambios) {
      const n = (c.datos || '').length + 120;
      if (t.length && (t.length >= 12 || (urgente && tam + n > KEEPALIVE_MAX))) { tandas.push(t); t = []; tam = 0; }
      t.push(c); tam += n;
    }
    if (t.length) tandas.push(t);
    return tandas;
  }
  // Anota lo que la cuenta ya tiene. Devuelve true si hubo conflicto (otro dispositivo guardó después).
  function anotar(tanda, r) {
    let choque = false;
    for (const x of (r && r.resultados) || []) {
      const c = tanda.find((y) => y.ranura === x.ranura); if (!c) continue;
      if (x.conflicto) { choque = true; continue; }
      const k = claveDe(x.ranura); const igual = huella(k ? telefono.getItem(k) : null) === c.h; // ¿no cambió mientras se mandaba?
      if (x.version) { meta[x.ranura] = { v: x.version, h: c.h }; if (igual) sucias.delete(x.ranura); }
      else if (x.ok) { delete meta[x.ranura]; if (igual) sucias.delete(x.ranura); }
    }
    guardarMeta();
    return choque;
  }
  const mandar = (tanda, urgente) => {
    const cuerpo = { accion: 'nube-varias', juego, cambios: tanda.map(({ ranura, datos, base }) => ({ ranura, datos, base })) };
    return pedir(cuerpo, { cab, keepalive: urgente && JSON.stringify(cuerpo).length < KEEPALIVE_MAX });
  };
  function enConflicto() { pausada = true; guardarMeta(); if (alConflicto) alConflicto(); }

  async function empujarYa(urgente) {
    if (pausada || !sucias.size) return;
    if (!urgente || !cab || !sigueAqui()) await cabeceras();
    if (!cab || !cab.Authorization) return;
    const tandas = tandasDe(pendientes(), urgente);
    if (urgente) { // al salir: todo a la vez, sin esperar (el navegador puede cerrar la página en cualquier momento)
      for (const t of tandas) mandar(t, true).then((r) => { if (anotar(t, r)) enConflicto(); }).catch(() => {});
      return;
    }
    for (const t of tandas) {
      let r = null; try { r = await mandar(t, false); } catch (_) {}
      if (!r || !r.activo) break; // sin señal o sin servidor: se intenta después
      if (anotar(t, r)) { enConflicto(); return; }
    }
    if (sucias.size) programar();
  }
  // Sube lo que cambió. urgente = al salir de la página (no espera respuestas).
  function empujar(urgente = false) {
    if (timer) { clearTimeout(timer); timer = null; }
    if (urgente) { empujarYa(true); return Promise.resolve(); }
    subiendo = (subiendo || Promise.resolve()).then(() => empujarYa(false)).catch(() => {});
    return subiendo;
  }
  // Tras un conflicto: trae lo más reciente de la cuenta y lo deja en el teléfono.
  async function recargar() {
    const filas = await leer(10000); if (!filas) return false;
    sucias.clear(); aplicarServidor(filas, { forzar: true }); pausada = false; return true;
  }
  return {
    meta, sucias, marcar, aplicarServidor, leer, empujar, recargar,
    get pausada() { return pausada; },
    set alConflicto(fn) { alConflicto = fn; },
  };
}

// Aviso de que otro dispositivo guardó después: no se sigue guardando aquí hasta cargar lo más reciente.
function avisoConflicto(texto, alCargar) {
  if (typeof document === 'undefined' || document.getElementById('nube-conflicto')) return;
  const fondo = document.createElement('div');
  fondo.id = 'nube-conflicto'; fondo.setAttribute('role', 'alertdialog');
  fondo.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(10,8,20,.78);padding:24px;font-family:system-ui,sans-serif';
  const caja = document.createElement('div');
  caja.style.cssText = 'max-width:340px;background:#1c1830;color:#fff;border-radius:16px;padding:20px;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.5)';
  const p = document.createElement('p'); p.textContent = texto; p.style.cssText = 'margin:0 0 16px;line-height:1.4';
  const b = document.createElement('button'); b.textContent = 'Cargar la más reciente'; b.type = 'button';
  b.style.cssText = 'border:0;border-radius:12px;padding:12px 18px;font-weight:700;font-size:16px;background:#ffd84a;color:#1c1830;cursor:pointer';
  b.addEventListener('click', async () => { b.disabled = true; b.textContent = 'Cargando…'; const ok = await alCargar(); if (!ok) { b.disabled = false; b.textContent = 'Sin conexión, intenta de nuevo'; } });
  caja.append(p, b); fondo.append(caja); document.body.append(fondo);
}

// ---------- Para un juego (Querencia): todo lo que guarda bajo una clave base ----------
// Devuelve { base, st, conCuenta, invitado, marcarAdoptado(), empujar(urgente) }.
// Con cuenta, la base es propia de la cuenta (dos cuentas en el mismo teléfono no se mezclan).
// invitado = lo que este teléfono jugó sin cuenta y aún no pasó a ninguna cuenta: { actual, granjas: [texto] }.
export async function abrirNube(juego, baseInvitado, { soloTelefono = ['respaldo', 'anterior'], textoConflicto, elegir = null, alRecargar = null } = {}) {
  const sinNube = { base: baseInvitado, st: telefono, conCuenta: false, invitado: null, marcarAdoptado() {}, empujar() { return Promise.resolve(); } };
  const s = cuenta.actual(); const uid = uidDe(s);
  if (!uid) return sinNube;
  const base = `${baseInvitado}.u.${uid}`;
  const ranuraDe = (k) => {
    if (k === base) return 'actual';
    if (!k.startsWith(`${base}.`)) return null;
    const r = k.slice(base.length + 1);
    if (soloTelefono.some((x) => r === x || r.endsWith(`.${x}`))) return null;
    return /^[A-Za-z0-9._-]{1,80}$/.test(r) ? r : null;
  };
  const claveDe = (r) => (r === 'actual' ? base : `${base}.${r}`);
  const m = motor({ juego, uid, claveMeta: `genesis.nube.${uid}.${juego}`, ranuraDe, claveDe });

  // elegir(aquí, cuenta) → { aqui, copia }: cuando los dos avanzaron por su lado, dice cuál sigue. El otro no se pierde: queda como copia en la cuenta (las 5 últimas).
  function elegirAvance(f) {
    const aqui = telefono.getItem(base); const sabia = m.meta.actual || { v: 0, h: '' };
    if (!f || aqui == null || aqui === f.datos || f.version === sabia.v || huella(aqui) === sabia.h) return;
    const e = elegir(aqui, f.datos);
    if (e.copia) {
      const k = `${base}.copia.${Date.now().toString(36)}`; try { telefono.setItem(k, e.aqui ? f.datos : aqui); } catch (_) { return; } m.marcar(k);
      const todas = [...filas.map((x) => x.ranura).filter((r) => r.startsWith('copia.')).map((r) => `${base}.${r}`), k].sort();
      for (const vieja of todas.slice(0, -5)) { telefono.removeItem(vieja); m.marcar(vieja); }
    }
    if (e.aqui) { m.meta.actual = { v: f.version, h: huella(f.datos) }; m.marcar(base); }
  }
  // Lo que dice la cuenta manda; lo que cambió aquí sin subirse, se sube.
  let filas = null; try { filas = await m.leer(); } catch (_) {}
  if (filas && elegir) elegirAvance(filas.find((f) => f.ranura === 'actual'));
  if (filas) m.aplicarServidor(filas);
  // Lo de la cuenta que existe en el teléfono pero nunca se subió (por ejemplo, sin señal al guardar).
  for (let i = 0; i < telefono.length; i += 1) { const k = telefono.key(i); const r = k && ranuraDe(k); if (r && !(m.meta[r] && m.meta[r].h === huella(telefono.getItem(k)))) m.sucias.add(r); }
  if (m.sucias.size) m.empujar();

  let quieta = false; // ya se cargó lo más reciente y la página se va a abrir de nuevo: lo que tenía en memoria no lo pisa
  const st = {
    getItem: (k) => telefono.getItem(k),
    setItem(k, v) { if (quieta) return; telefono.setItem(k, v); m.marcar(k); },
    removeItem(k) { if (quieta) return; telefono.removeItem(k); m.marcar(k); },
  };
  // Lo jugado sin cuenta en este teléfono pasa a una cuenta una sola vez.
  const claveAdoptada = `${baseInvitado}.adoptada`;
  let invitado = null;
  let actual = null, granjas = [];
  // Marca de antes («uid» solo): pudo perderse en una recarga, así que se revisa otra vez, solo si va más adelante que lo de la cuenta.
  const marca = telefono.getItem(claveAdoptada);
  const soloSiMayor = marca === uid;
  if (!marca || soloSiMayor) {
    actual = telefono.getItem(baseInvitado);
    granjas = (leerJSON(`${baseInvitado}.granjas`, []) || []).map((g) => g && g.id && telefono.getItem(`${baseInvitado}.granja.${g.id}`)).filter(Boolean);
  }
  // Copias de esta cuenta que se apartaron aquí cuando otro dispositivo guardó después: vuelven a Mis granjas.
  const clavesAnteriores = [];
  for (let i = 0; i < telefono.length; i += 1) { const k = telefono.key(i); if (k && k.startsWith(`${base}.`) && k.endsWith('.anterior') && !k.startsWith(`${base}.granjas`)) clavesAnteriores.push(k); }
  if (!filas) clavesAnteriores.length = 0; // sin señal no se toca nada: se revisa la próxima vez
  const anteriores = clavesAnteriores.map((k) => telefono.getItem(k)).filter(Boolean);
  if (actual || granjas.length || anteriores.length) invitado = { actual, granjas, anteriores, soloSiMayor };
  m.alConflicto = () => avisoConflicto(textoConflicto || 'Hay una versión más reciente de otro dispositivo. Cárgala para no perder nada.', async () => {
    const ok = await m.recargar(); if (ok) { quieta = true; if (alRecargar) alRecargar(); location.reload(); } return ok;
  });
  return {
    base, st, conCuenta: true, invitado, enLinea: Boolean(filas),
    marcarAdoptado() { try { if (actual || granjas.length) telefono.setItem(claveAdoptada, `${uid}|2`); for (const k of clavesAnteriores) telefono.removeItem(k); } catch (_) {} invitado = null; },
    empujar: (urgente) => m.empujar(urgente),
    recargar: () => m.recargar(), // lo mismo que el botón «Cargar la más reciente», sin recargar la página
    get pausada() { return m.pausada; },
  };
}

// ---------- Para el salón: claves sueltas del teléfono (repeticiones, nombre, ajustes) ----------
// mezclar[clave](local, servidor) → texto: para juntar en vez de reemplazar (por ejemplo, las repeticiones).
let pendienteAlSalir = null;
export async function sincronizarClaves(claves, { mezclar = {}, juego = 'genesis' } = {}) {
  const s = cuenta.actual(); const uid = uidDe(s);
  if (!uid) return { cambio: false };
  const mia = (k) => claveDe(k, uid); // cada cuenta tiene su copia en este teléfono
  const deMia = new Map(claves.map((k) => [mia(k), k]));
  const ranuraDe = (k) => deMia.get(k) || null;
  const claveDeRanura = (r) => (claves.includes(r) ? mia(r) : null);
  const m = motor({ juego, uid, claveMeta: `genesis.nube.${uid}.${juego}`, ranuraDe, claveDe: claveDeRanura });
  const porSubir = () => { for (const k of claves) { const v = telefono.getItem(mia(k)); if (v != null && !(m.meta[k] && m.meta[k].h === huella(v))) m.sucias.add(k); } };
  let filas = null; try { filas = await m.leer(); } catch (_) {}
  if (!filas) return { cambio: false, sinConexion: true };
  let cambio = false;
  // Juntar lo que se pueda juntar antes de decidir quién gana.
  for (const f of filas) {
    const k = f.ranura; if (!claves.includes(k)) continue; const local = telefono.getItem(mia(k));
    if (mezclar[k] && local != null && huella(local) !== huella(f.datos)) {
      let junto = null; try { junto = mezclar[k](local, f.datos); } catch (_) {}
      if (junto != null) { telefono.setItem(mia(k), junto); m.meta[k] = { v: f.version, h: huella(f.datos) }; cambio = true; }
    }
  }
  if (m.aplicarServidor(filas)) cambio = true;
  porSubir();
  await m.empujar();
  // Al salir de la página, lo que haya cambiado mientras tanto también sube (de la última cuenta que se sincronizó).
  const escuchando = pendienteAlSalir; pendienteAlSalir = () => { porSubir(); m.empujar(true); };
  if (!escuchando && typeof addEventListener === 'function') addEventListener('pagehide', () => pendienteAlSalir());
  return { cambio };
}

// Lo que el salón y los juegos guardan suelto en el teléfono y debe seguir a la cuenta.
export const CLAVES_CUENTA = ['genesis.repes', 'genesis.repes.ninos', 'genesis.numeros', 'genesis.nombre', 'genesis.lectura', 'genesis.bq.nivel', 'genesis-rol-meta', 'genesis-nave-tutorial'];
export const sincronizarCuenta = () => sincronizarClaves(CLAVES_CUENTA, { mezclar: { 'genesis.repes': mezclarRepeticiones, 'genesis.repes.ninos': mezclarRepeticiones, 'genesis.numeros': mezclarNumeros } }).catch(() => ({ cambio: false }));
